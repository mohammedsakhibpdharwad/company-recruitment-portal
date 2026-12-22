import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

const reportSchema = z.object({
  reason: z.string().trim().min(3, "Reason is required").max(160),
  details: z.string().trim().max(1500).optional()
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { id } = await params;
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Sign in to report a job posting" }, { status: 401 });
  }

  const job = await prisma.jobPosting.findUnique({ where: { id }, select: { id: true } });
  if (!job) {
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const report = await prisma.jobReport.create({
    data: {
      jobId: id,
      reporterId: user.id,
      reason: parsed.data.reason,
      details: parsed.data.details || null
    }
  });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "JOB_REPORTED",
    targetType: "JobReport",
    targetId: report.id,
    metadata: { jobId: id, reason: parsed.data.reason }
  });

  return NextResponse.json(
    { success: true, message: "Job report submitted to platform moderators.", reportId: report.id },
    { status: 201 }
  );
}
