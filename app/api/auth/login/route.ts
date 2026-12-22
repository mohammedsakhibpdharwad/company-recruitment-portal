import { NextResponse } from "next/server";
import { z } from "zod";
import { AUTH_COOKIE_OPTIONS, signToken, verifyPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/security";
import { telemetry } from "@/lib/telemetry";
import { SessionUser } from "@/lib/types";

const loginSchema = z.object({
  email: z.string().trim().email("Invalid email format"),
  password: z.string().min(1, "Password is required").max(128)
});

export async function POST(request: Request) {
  const reqStart = Date.now();
  try {
    if (!verifySameOrigin(request)) {
      telemetry.recordRequest("POST", "/api/auth/login", 403, Date.now() - reqStart);
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }

    const body = await request.json();
    const validated = loginSchema.safeParse(body);

    if (!validated.success) {
      telemetry.recordRequest("POST", "/api/auth/login", 400, Date.now() - reqStart);
      return NextResponse.json(
        { error: "Validation failed", details: validated.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const normalizedEmail = validated.data.email.toLowerCase();
    const ip = getClientIp(request);
    const rate = checkRateLimit(`login:${ip}:${normalizedEmail}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      telemetry.recordRequest("POST", "/api/auth/login", 429, Date.now() - reqStart);
      return NextResponse.json(
        { error: "Too many login attempts. Please wait before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) }
        }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        studentProfile: {
          select: { id: true, universityId: true, universityName: true }
        },
        recruiterProfile: {
          include: {
            company: { select: { id: true, name: true } }
          }
        },
        coordinatorProfile: {
          include: {
            university: { select: { id: true, name: true } }
          }
        }
      }
    });

    if (!user) {
      await recordAuditLog({
        req: request,
        actorEmail: normalizedEmail,
        action: "LOGIN_FAILED",
        targetType: "User",
        metadata: { reason: "user_not_found" }
      });
      telemetry.recordRequest("POST", "/api/auth/login", 401, Date.now() - reqStart);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (!user.isActive) {
      await recordAuditLog({
        req: request,
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "LOGIN_BLOCKED_SUSPENDED",
        targetType: "User",
        targetId: user.id
      });
      telemetry.recordRequest("POST", "/api/auth/login", 403, Date.now() - reqStart);
      return NextResponse.json(
        { error: "This account has been suspended. Contact support." },
        { status: 403 }
      );
    }

    const isMatch = await verifyPassword(validated.data.password, user.password);
    if (!isMatch) {
      await recordAuditLog({
        req: request,
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "LOGIN_FAILED",
        targetType: "User",
        targetId: user.id,
        metadata: { reason: "invalid_password" }
      });
      telemetry.recordRequest("POST", "/api/auth/login", 401, Date.now() - reqStart);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    const sessionUser: SessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      studentProfileId: user.studentProfile?.id,
      recruiterProfileId: user.recruiterProfile?.id,
      coordinatorProfileId: user.coordinatorProfile?.id,
      companyId: user.recruiterProfile?.companyId,
      companyName: user.recruiterProfile?.company?.name,
      universityId: user.coordinatorProfile?.universityId ?? user.studentProfile?.universityId ?? undefined,
      universityName:
        user.coordinatorProfile?.university?.name ?? user.studentProfile?.universityName ?? undefined,
      approvalStatus:
        user.recruiterProfile?.approvalStatus ?? user.coordinatorProfile?.approvalStatus ?? undefined
    };

    const token = signToken(sessionUser);

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "LOGIN_SUCCESS",
      targetType: "User",
      targetId: user.id
    });

    const response = NextResponse.json(
      { success: true, message: "Login successful", user: sessionUser },
      { status: 200 }
    );

    response.cookies.set({
      name: AUTH_COOKIE_OPTIONS.name,
      value: token,
      ...AUTH_COOKIE_OPTIONS.options
    });

    telemetry.recordRequest("POST", "/api/auth/login", 200, Date.now() - reqStart);
    return response;
  } catch (err: unknown) {
    telemetry.recordRequest("POST", "/api/auth/login", 500, Date.now() - reqStart);
    const msg =
      process.env.NODE_ENV === "development" && err instanceof Error
        ? err.message
        : "Authentication service unavailable";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
