import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";
import { deletePrivateResume, readPrivateResume } from "@/lib/storage";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resume = await prisma.resume.findUnique({
    where: { id },
    include: {
      student: {
        select: {
          id: true,
          universityId: true
        }
      }
    }
  });

  if (!resume) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  let isAuthorized = false;

  if (user.role === "ADMIN") {
    isAuthorized = true;
  } else if (user.role === "STUDENT" && user.studentProfileId === resume.studentId) {
    isAuthorized = true;
  } else if (
    user.role === "RECRUITER" &&
    user.approvalStatus === "APPROVED" &&
    user.companyId
  ) {
    // Recruiter may access resume ONLY if the student applied to a job belonging to the recruiter's company
    const matchingApplication = await prisma.jobApplication.findFirst({
      where: {
        studentId: resume.studentId,
        job: { companyId: user.companyId }
      },
      select: { id: true }
    });
    if (matchingApplication) {
      isAuthorized = true;
    }
  } else if (
    user.role === "COORDINATOR" &&
    user.approvalStatus === "APPROVED" &&
    user.universityId &&
    resume.student.universityId === user.universityId
  ) {
    isAuthorized = true;
  }

  if (!isAuthorized) {
    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "RESUME_ACCESS_DENIED",
      targetType: "Resume",
      targetId: resume.id
    });
    return NextResponse.json(
      { error: "Forbidden: You are not authorized to access this private resume" },
      { status: 403 }
    );
  }

  try {
    const fileBuffer = await readPrivateResume(resume.storageProvider, resume.storageKey);

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "RESUME_ACCESSED",
      targetType: "Resume",
      targetId: resume.id
    });

    return new Response(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": resume.mimeType,
        "Content-Disposition": `attachment; filename="${resume.fileName.replace(/"/g, "")}"`,
        "Content-Length": String(fileBuffer.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store, max-age=0"
      }
    });
  } catch {
    return NextResponse.json(
      { error: "Resume file is unavailable in storage" },
      { status: 404 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { id } = await params;
  const user = await getAuthenticatedUser(request);

  if (!user || user.role !== "STUDENT" || !user.studentProfileId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const resume = await prisma.resume.findUnique({ where: { id } });
  if (!resume || resume.studentId !== user.studentProfileId) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : resume.title;
  const isDefault = Boolean(body.isDefault);

  const updated = await prisma.$transaction(async (tx) => {
    if (isDefault) {
      await tx.resume.updateMany({
        where: { studentId: user.studentProfileId! },
        data: { isDefault: false }
      });
    }
    return tx.resume.update({
      where: { id },
      data: {
        title,
        isDefault: isDefault ? true : resume.isDefault
      },
      select: {
        id: true,
        studentId: true,
        title: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        storageProvider: true,
        isDefault: true,
        createdAt: true
      }
    });
  });

  return NextResponse.json({ success: true, resume: updated });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { id } = await params;
  const user = await getAuthenticatedUser(request);

  if (!user || user.role !== "STUDENT" || !user.studentProfileId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const resume = await prisma.resume.findUnique({ where: { id } });
  if (!resume || resume.studentId !== user.studentProfileId) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  await prisma.resume.delete({ where: { id } });
  await deletePrivateResume(resume.storageProvider, resume.storageKey);

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "RESUME_DELETED",
    targetType: "Resume",
    targetId: id
  });

  return NextResponse.json({ success: true, message: "Resume deleted successfully" });
}
