import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AUTH_COOKIE_OPTIONS,
  hashPassword,
  signToken,
  validatePasswordStrength
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeExternalUrl, slugify, verifySameOrigin } from "@/lib/security";
import { telemetry } from "@/lib/telemetry";
import { SessionUser } from "@/lib/types";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Invalid email address").max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  role: z.enum(["STUDENT", "RECRUITER", "COORDINATOR"]),
  // Student fields
  universityName: z.string().trim().max(150).optional(),
  degree: z.string().trim().max(60).optional(),
  branch: z.string().trim().max(100).optional(),
  graduationYear: z.number().int().min(2000).max(2035).optional(),
  cgpa: z.number().min(0).max(10).optional(),
  backlogs: z.number().int().min(0).max(50).optional(),
  skills: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(30).optional(),
  // Recruiter fields
  companyName: z.string().trim().max(150).optional(),
  industry: z.string().trim().max(100).optional(),
  website: z.string().trim().max(250).optional(),
  designation: z.string().trim().max(100).optional(),
  // Coordinator fields
  universityCode: z.string().trim().max(40).optional(),
  universityCity: z.string().trim().max(80).optional(),
  universityState: z.string().trim().max(80).optional(),
  department: z.string().trim().max(100).optional()
});

export async function POST(request: Request) {
  const reqStart = Date.now();
  try {
    if (!verifySameOrigin(request)) {
      telemetry.recordRequest("POST", "/api/auth/register", 403, Date.now() - reqStart);
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }

    const ip = getClientIp(request);
    const rate = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      telemetry.recordRequest("POST", "/api/auth/register", 429, Date.now() - reqStart);
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) }
        }
      );
    }

    const body = await request.json();
    const validated = registerSchema.safeParse(body);

    if (!validated.success) {
      telemetry.recordRequest("POST", "/api/auth/register", 400, Date.now() - reqStart);
      return NextResponse.json(
        { error: "Validation failed", details: validated.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const strength = validatePasswordStrength(validated.data.password);
    if (!strength.valid) {
      telemetry.recordRequest("POST", "/api/auth/register", 400, Date.now() - reqStart);
      return NextResponse.json({ error: strength.message }, { status: 400 });
    }

    const normalizedEmail = validated.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      telemetry.recordRequest("POST", "/api/auth/register", 409, Date.now() - reqStart);
      return NextResponse.json(
        { error: "An account with this email address already exists" },
        { status: 409 }
      );
    }

    if (validated.data.role === "RECRUITER" && !validated.data.companyName?.trim()) {
      telemetry.recordRequest("POST", "/api/auth/register", 400, Date.now() - reqStart);
      return NextResponse.json(
        { error: "Company name is required for recruiter registration" },
        { status: 400 }
      );
    }

    if (validated.data.role === "COORDINATOR" && !validated.data.universityName?.trim()) {
      telemetry.recordRequest("POST", "/api/auth/register", 400, Date.now() - reqStart);
      return NextResponse.json(
        { error: "University name is required for placement coordinator registration" },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(validated.data.password);
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: validated.data.name,
          email: normalizedEmail,
          password: passwordHash,
          role: validated.data.role,
          isActive: true,
          emailVerified: false,
          verificationToken,
          verificationExpiresAt
        }
      });

      let studentProfileId: string | undefined;
      let recruiterProfileId: string | undefined;
      let coordinatorProfileId: string | undefined;
      let companyId: string | undefined;
      let companyName: string | undefined;
      let universityId: string | undefined;
      let universityName: string | undefined;
      let approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | undefined;

      if (validated.data.role === "STUDENT") {
        let matchedUniversity = null;
        if (validated.data.universityName?.trim()) {
          matchedUniversity = await tx.university.findFirst({
            where: {
              name: { equals: validated.data.universityName.trim(), mode: "insensitive" }
            }
          });
        }

        const student = await tx.studentProfile.create({
          data: {
            userId: user.id,
            universityId: matchedUniversity?.id ?? null,
            universityName:
              matchedUniversity?.name || validated.data.universityName?.trim() || "",
            degree: validated.data.degree || "B.Tech",
            branch: validated.data.branch || "Computer Engineering",
            graduationYear: validated.data.graduationYear || new Date().getFullYear() + 1,
            cgpa: validated.data.cgpa ?? 0,
            backlogs: validated.data.backlogs ?? 0,
            skills: validated.data.skills || "",
            phone: validated.data.phone || null
          }
        });
        studentProfileId = student.id;
        universityId = matchedUniversity?.id;
        universityName = student.universityName;
      } else if (validated.data.role === "RECRUITER") {
        const requestedCompany = validated.data.companyName!.trim();
        const baseSlug = slugify(requestedCompany) || `company-${Date.now()}`;

        let company = await tx.company.findUnique({ where: { slug: baseSlug } });
        if (!company) {
          company = await tx.company.create({
            data: {
              name: requestedCompany,
              slug: baseSlug,
              industry: validated.data.industry || "Technology",
              website: sanitizeExternalUrl(validated.data.website),
              verificationStatus: "UNVERIFIED"
            }
          });
        }

        const recruiter = await tx.recruiterProfile.create({
          data: {
            userId: user.id,
            companyId: company.id,
            designation: validated.data.designation || "Talent Acquisition",
            phone: validated.data.phone || null,
            approvalStatus: "PENDING"
          }
        });

        recruiterProfileId = recruiter.id;
        companyId = company.id;
        companyName = company.name;
        approvalStatus = recruiter.approvalStatus;
      } else if (validated.data.role === "COORDINATOR") {
        const uniName = validated.data.universityName!.trim();
        const uniCode =
          (validated.data.universityCode?.trim().toUpperCase() ||
            slugify(uniName).toUpperCase().slice(0, 16)) +
          "";

        let university = await tx.university.findFirst({
          where: {
            OR: [{ code: uniCode }, { name: { equals: uniName, mode: "insensitive" } }]
          }
        });

        if (!university) {
          university = await tx.university.create({
            data: {
              name: uniName,
              code: uniCode || `UNI-${Date.now()}`,
              city: validated.data.universityCity || "Not Specified",
              state: validated.data.universityState || "Not Specified",
              placementEmail: normalizedEmail,
              isVerified: false
            }
          });
        }

        const coordinator = await tx.coordinatorProfile.create({
          data: {
            userId: user.id,
            universityId: university.id,
            designation: validated.data.designation || "Placement Coordinator",
            department: validated.data.department || null,
            phone: validated.data.phone || null,
            approvalStatus: "PENDING"
          }
        });

        coordinatorProfileId = coordinator.id;
        universityId = university.id;
        universityName = university.name;
        approvalStatus = coordinator.approvalStatus;
      }

      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Welcome to SAKHINEX",
          message:
            validated.data.role === "STUDENT"
              ? "Complete your profile and upload a private resume to start applying for roles."
              : "Your organization account has been created and is awaiting administrator approval.",
          type: "SYSTEM",
          link: "/dashboard"
        }
      });

      const sessionUser: SessionUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        studentProfileId,
        recruiterProfileId,
        coordinatorProfileId,
        companyId,
        companyName,
        universityId,
        universityName,
        approvalStatus
      };

      return { sessionUser };
    });

    await recordAuditLog({
      req: request,
      actorId: created.sessionUser.id,
      actorEmail: created.sessionUser.email,
      actorRole: created.sessionUser.role,
      action: "USER_REGISTERED",
      targetType: "User",
      targetId: created.sessionUser.id
    });

    const token = signToken(created.sessionUser);
    const response = NextResponse.json(
      {
        success: true,
        message: "Account created successfully.",
        user: created.sessionUser
      },
      { status: 201 }
    );

    response.cookies.set({
      name: AUTH_COOKIE_OPTIONS.name,
      value: token,
      ...AUTH_COOKIE_OPTIONS.options
    });

    telemetry.recordRequest("POST", "/api/auth/register", 201, Date.now() - reqStart);
    return response;
  } catch (err: unknown) {
    telemetry.recordRequest("POST", "/api/auth/register", 500, Date.now() - reqStart);
    const msg =
      process.env.NODE_ENV === "development" && err instanceof Error
        ? err.message
        : "Registration failed. Please check your configuration and try again.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
