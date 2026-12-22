import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/security";
import { storePrivateResume, validateResumeFile } from "@/lib/storage";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "STUDENT" || !user.studentProfileId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const resumes = await prisma.resume.findMany({
    where: { studentId: user.studentProfileId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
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

  return NextResponse.json({ resumes });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "STUDENT" || !user.studentProfileId) {
    return NextResponse.json(
      { error: "Forbidden: Only authenticated students can upload resumes" },
      { status: 403 }
    );
  }

  const rate = checkRateLimit(`resume:${user.id}:${getClientIp(request)}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait before uploading another resume." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawTitle = String(formData.get("title") || "").trim();
    const isDefaultRaw = formData.get("isDefault");
    const setDefault = isDefaultRaw === "true" || isDefaultRaw === "1";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Resume file is required" }, { status: 400 });
    }

    const existingCount = await prisma.resume.count({
      where: { studentId: user.studentProfileId }
    });
    if (existingCount >= 5) {
      return NextResponse.json(
        { error: "Maximum 5 resumes allowed per student profile. Delete an old resume first." },
        { status: 400 }
      );
    }

    const validated = await validateResumeFile(file);
    const stored = await storePrivateResume(user.studentProfileId, validated);

    const makeDefault = setDefault || existingCount === 0;

    const resume = await prisma.$transaction(async (tx) => {
      if (makeDefault) {
        await tx.resume.updateMany({
          where: { studentId: user.studentProfileId! },
          data: { isDefault: false }
        });
      }

      return tx.resume.create({
        data: {
          studentId: user.studentProfileId!,
          title: rawTitle || validated.safeFileName.replace(/\.[^.]+$/, ""),
          fileName: validated.safeFileName,
          mimeType: validated.mimeType,
          fileSize: validated.size,
          storageProvider: stored.storageProvider,
          storageKey: stored.storageKey,
          checksum: validated.checksum,
          isDefault: makeDefault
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

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "RESUME_UPLOADED",
      targetType: "Resume",
      targetId: resume.id,
      metadata: { fileName: resume.fileName, fileSize: resume.fileSize, storageProvider: resume.storageProvider }
    });

    return NextResponse.json({ success: true, resume }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to upload resume";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
