import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

const resolveSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["OPEN", "REVIEWED", "RESOLVED", "DISMISSED"]),
  adminNotes: z.string().trim().max(1000).optional(),
  closeJob: z.boolean().optional()
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const reports = await prisma.jobReport.findMany({
    include: {
      job: {
        include: { company: { select: { name: true } } }
      },
      reporter: { select: { name: true, email: true } }
    },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  return NextResponse.json({ reports });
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
  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report resolution payload" }, { status: 400 });
  }

  const report = await prisma.jobReport.update({
    where: { id: parsed.data.reportId },
    data: {
      status: parsed.data.status,
      adminNotes: parsed.data.adminNotes ?? null
    }
  });

  if (parsed.data.closeJob) {
    await prisma.jobPosting.update({
      where: { id: report.jobId },
      data: { status: "CLOSED" }
    });
  }

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "JOB_REPORT_MODERATED",
    targetType: "JobReport",
    targetId: report.id,
    metadata: { status: parsed.data.status, closeJob: Boolean(parsed.data.closeJob) }
  });

  return NextResponse.json({ success: true, report });
}
