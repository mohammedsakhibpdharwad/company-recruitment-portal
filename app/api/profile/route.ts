import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { sanitizeExternalUrl, verifySameOrigin } from "@/lib/security";
import { telemetry } from "@/lib/telemetry";

const studentProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  universityName: z.string().trim().max(150).optional(),
  degree: z.string().trim().max(60).optional(),
  branch: z.string().trim().min(2).max(100),
  graduationYear: z.number().int().min(2000).max(2035),
  cgpa: z.number().min(0).max(10),
  backlogs: z.number().int().min(0).max(50),
  phone: z.string().trim().max(30).nullable().optional(),
  headline: z.string().trim().max(160).nullable().optional(),
  bio: z.string().trim().max(2000).nullable().optional(),
  skills: z.string().trim().max(1000).optional(),
  technicalInterests: z.string().trim().max(500).optional(),
  projectsJson: z.string().max(15000).optional(),
  certificationsJson: z.string().max(15000).optional(),
  experienceJson: z.string().max(15000).optional(),
  linkedinUrl: z.string().trim().max(300).nullable().optional(),
  githubUrl: z.string().trim().max(300).nullable().optional(),
  portfolioUrl: z.string().trim().max(300).nullable().optional()
});

const recruiterProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  designation: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  companyName: z.string().trim().min(2).max(150).optional(),
  industry: z.string().trim().min(2).max(100).optional(),
  website: z.string().trim().max(250).nullable().optional(),
  headquarters: z.string().trim().max(150).nullable().optional(),
  companySize: z.string().trim().max(60).nullable().optional(),
  description: z.string().trim().max(3000).nullable().optional()
});

const coordinatorProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  designation: z.string().trim().min(2).max(100).optional(),
  department: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  universityName: z.string().trim().min(2).max(150).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  website: z.string().trim().max(250).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional()
});

function validateJsonArrayString(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return "[]";
    return JSON.stringify(parsed);
  } catch {
    return "[]";
  }
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (user.role === "STUDENT") {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        include: {
          resumes: { orderBy: { createdAt: "desc" } },
          university: true
        }
      });
      return NextResponse.json({ profile, user });
    }

    if (user.role === "RECRUITER") {
      const profile = await prisma.recruiterProfile.findUnique({
        where: { userId: user.id },
        include: { company: true }
      });
      return NextResponse.json({ profile, user });
    }

    if (user.role === "COORDINATOR") {
      const profile = await prisma.coordinatorProfile.findUnique({
        where: { userId: user.id },
        include: { university: true }
      });
      return NextResponse.json({ profile, user });
    }

    return NextResponse.json({ profile: null, user });
  } catch {
    return NextResponse.json({ error: "Unable to load profile" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const reqStart = Date.now();
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user) {
    telemetry.recordRequest("PUT", "/api/profile", 401, Date.now() - reqStart);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (user.role === "STUDENT") {
      const parsed = studentProfileSchema.safeParse({
        ...body,
        graduationYear: Number(body.graduationYear),
        cgpa: Number(body.cgpa),
        backlogs: Number(body.backlogs)
      });

      if (!parsed.success) {
        telemetry.recordRequest("PUT", "/api/profile", 400, Date.now() - reqStart);
        return NextResponse.json(
          { error: "Invalid profile fields", details: parsed.error.flatten().fieldErrors },
          { status: 400 }
        );
      }

      const d = parsed.data;
      if (d.name) {
        await prisma.user.update({ where: { id: user.id }, data: { name: d.name } });
      }

      let matchedUniversity = null;
      if (d.universityName?.trim()) {
        matchedUniversity = await prisma.university.findFirst({
          where: { name: { equals: d.universityName.trim(), mode: "insensitive" } }
        });
      }

      const updateData = {
        universityId: matchedUniversity?.id ?? undefined,
        universityName: matchedUniversity?.name ?? d.universityName ?? "",
        degree: d.degree || "B.Tech",
        branch: d.branch,
        graduationYear: d.graduationYear,
        cgpa: d.cgpa,
        backlogs: d.backlogs,
        phone: d.phone || null,
        headline: d.headline || null,
        bio: d.bio || null,
        skills: d.skills ?? "",
        technicalInterests: d.technicalInterests ?? "",
        projectsJson: validateJsonArrayString(d.projectsJson) ?? "[]",
        certificationsJson: validateJsonArrayString(d.certificationsJson) ?? "[]",
        experienceJson: validateJsonArrayString(d.experienceJson) ?? "[]",
        linkedinUrl: sanitizeExternalUrl(d.linkedinUrl),
        githubUrl: sanitizeExternalUrl(d.githubUrl),
        portfolioUrl: sanitizeExternalUrl(d.portfolioUrl)
      };

      const profile = await prisma.studentProfile.upsert({
        where: { userId: user.id },
        update: updateData,
        create: {
          userId: user.id,
          ...updateData
        }
      });

      await recordAuditLog({
        req: request,
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "STUDENT_PROFILE_UPDATED",
        targetType: "StudentProfile",
        targetId: profile.id
      });

      telemetry.recordRequest("PUT", "/api/profile", 200, Date.now() - reqStart);
      return NextResponse.json({ success: true, profile });
    }

    if (user.role === "RECRUITER") {
      const parsed = recruiterProfileSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid recruiter profile fields", details: parsed.error.flatten().fieldErrors },
          { status: 400 }
        );
      }

      const d = parsed.data;
      if (d.name) {
        await prisma.user.update({ where: { id: user.id }, data: { name: d.name } });
      }

      const existing = await prisma.recruiterProfile.findUnique({
        where: { userId: user.id },
        include: { company: true }
      });

      if (!existing) {
        return NextResponse.json({ error: "Recruiter profile not found" }, { status: 404 });
      }

      const [updatedRecruiter] = await prisma.$transaction([
        prisma.recruiterProfile.update({
          where: { id: existing.id },
          data: {
            designation: d.designation ?? existing.designation,
            phone: d.phone !== undefined ? d.phone : existing.phone
          },
          include: { company: true }
        }),
        prisma.company.update({
          where: { id: existing.companyId },
          data: {
            name: d.companyName ?? existing.company.name,
            industry: d.industry ?? existing.company.industry,
            website: d.website !== undefined ? sanitizeExternalUrl(d.website) : existing.company.website,
            headquarters: d.headquarters !== undefined ? d.headquarters : existing.company.headquarters,
            companySize: d.companySize !== undefined ? d.companySize : existing.company.companySize,
            description: d.description !== undefined ? d.description : existing.company.description
          }
        })
      ]);

      const refreshed = await prisma.recruiterProfile.findUnique({
        where: { id: updatedRecruiter.id },
        include: { company: true }
      });

      telemetry.recordRequest("PUT", "/api/profile", 200, Date.now() - reqStart);
      return NextResponse.json({ success: true, profile: refreshed });
    }

    if (user.role === "COORDINATOR") {
      const parsed = coordinatorProfileSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid coordinator profile fields", details: parsed.error.flatten().fieldErrors },
          { status: 400 }
        );
      }

      const d = parsed.data;
      if (d.name) {
        await prisma.user.update({ where: { id: user.id }, data: { name: d.name } });
      }

      const existing = await prisma.coordinatorProfile.findUnique({
        where: { userId: user.id },
        include: { university: true }
      });
      if (!existing) {
        return NextResponse.json({ error: "Coordinator profile not found" }, { status: 404 });
      }

      await prisma.$transaction([
        prisma.coordinatorProfile.update({
          where: { id: existing.id },
          data: {
            designation: d.designation ?? existing.designation,
            department: d.department !== undefined ? d.department : existing.department,
            phone: d.phone !== undefined ? d.phone : existing.phone
          }
        }),
        prisma.university.update({
          where: { id: existing.universityId },
          data: {
            name: d.universityName ?? existing.university.name,
            city: d.city ?? existing.university.city,
            state: d.state ?? existing.university.state,
            website:
              d.website !== undefined ? sanitizeExternalUrl(d.website) : existing.university.website,
            description:
              d.description !== undefined ? d.description : existing.university.description
          }
        })
      ]);

      const refreshed = await prisma.coordinatorProfile.findUnique({
        where: { id: existing.id },
        include: { university: true }
      });

      telemetry.recordRequest("PUT", "/api/profile", 200, Date.now() - reqStart);
      return NextResponse.json({ success: true, profile: refreshed });
    }

    if (user.role === "ADMIN" && body.name) {
      await prisma.user.update({
        where: { id: user.id },
        data: { name: String(body.name).trim().slice(0, 100) }
      });
      return NextResponse.json({ success: true, profile: null });
    }

    return NextResponse.json({ error: "Profile update not applicable" }, { status: 400 });
  } catch {
    telemetry.recordRequest("PUT", "/api/profile", 500, Date.now() - reqStart);
    return NextResponse.json({ error: "Error updating profile" }, { status: 500 });
  }
}
