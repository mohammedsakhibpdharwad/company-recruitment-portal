import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const role = url.searchParams.get("role");

  const users = await prisma.user.findMany({
    where: role && role !== "ALL" ? { role: role as "STUDENT" | "RECRUITER" | "COORDINATOR" | "ADMIN" } : undefined,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      emailVerified: true,
      lastLoginAt: true,
      createdAt: true,
      studentProfile: {
        select: {
          id: true,
          universityName: true,
          branch: true,
          graduationYear: true,
          cgpa: true
        }
      },
      recruiterProfile: {
        select: {
          id: true,
          designation: true,
          approvalStatus: true,
          company: {
            select: { id: true, name: true, verificationStatus: true, industry: true }
          }
        }
      },
      coordinatorProfile: {
        select: {
          id: true,
          designation: true,
          approvalStatus: true,
          university: {
            select: { id: true, name: true, code: true, isVerified: true }
          }
        }
      }
    },
    orderBy: { createdAt: "desc" },
    take: 200
  });

  return NextResponse.json({ users });
}

const toggleUserSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean()
});

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = toggleUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (parsed.data.userId === user.id && !parsed.data.isActive) {
    return NextResponse.json({ error: "Administrators cannot deactivate their own account" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: parsed.data.userId },
    data: { isActive: parsed.data.isActive },
    select: { id: true, email: true, isActive: true }
  });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: parsed.data.isActive ? "USER_ACTIVATED" : "USER_SUSPENDED",
    targetType: "User",
    targetId: updated.id
  });

  return NextResponse.json({ success: true, user: updated });
}
