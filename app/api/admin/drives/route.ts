import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

const createDriveSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(3000),
  companyId: z.string().min(1),
  universityId: z.string().optional().nullable(),
  driveDate: z.string().min(5),
  location: z.string().trim().min(2).max(160)
});

const moderateDriveSchema = z.object({
  driveId: z.string().min(1),
  isApproved: z.boolean().optional(),
  status: z.enum(["DRAFT", "OPEN", "CLOSED", "ARCHIVED"]).optional()
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const whereClause: Record<string, unknown> = {};
  if (user.role === "RECRUITER" && user.companyId) {
    whereClause.companyId = user.companyId;
  } else if (user.role === "COORDINATOR" && user.universityId) {
    whereClause.OR = [{ universityId: user.universityId }, { universityId: null }];
  } else if (user.role !== "ADMIN") {
    whereClause.isApproved = true;
    whereClause.status = "OPEN";
  }

  const drives = await prisma.hiringDrive.findMany({
    where: whereClause,
    include: {
      company: { select: { id: true, name: true, verificationStatus: true } },
      university: { select: { id: true, name: true, code: true } }
    },
    orderBy: { driveDate: "asc" }
  });

  return NextResponse.json({ drives });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user || !["ADMIN", "RECRUITER", "COORDINATOR"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (
    (user.role === "RECRUITER" || user.role === "COORDINATOR") &&
    user.approvalStatus !== "APPROVED"
  ) {
    return NextResponse.json({ error: "Account approval required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createDriveSchema.safeParse({
    ...body,
    companyId: user.role === "RECRUITER" && user.companyId ? user.companyId : body.companyId,
    universityId:
      user.role === "COORDINATOR" && user.universityId ? user.universityId : body.universityId
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const drive = await prisma.hiringDrive.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      companyId: parsed.data.companyId,
      recruiterId: user.recruiterProfileId ?? null,
      universityId: parsed.data.universityId ?? null,
      driveDate: new Date(parsed.data.driveDate),
      location: parsed.data.location,
      isApproved: user.role === "ADMIN" || user.role === "COORDINATOR",
      status: "OPEN"
    }
  });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "HIRING_DRIVE_CREATED",
    targetType: "HiringDrive",
    targetId: drive.id
  });

  return NextResponse.json({ success: true, drive }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = moderateDriveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid drive update" }, { status: 400 });
  }

  const drive = await prisma.hiringDrive.update({
    where: { id: parsed.data.driveId },
    data: {
      ...(parsed.data.isApproved !== undefined ? { isApproved: parsed.data.isApproved } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {})
    }
  });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "HIRING_DRIVE_UPDATED",
    targetType: "HiringDrive",
    targetId: drive.id
  });

  return NextResponse.json({ success: true, drive });
}
