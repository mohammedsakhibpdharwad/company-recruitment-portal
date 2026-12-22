import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";
import { telemetry } from "@/lib/telemetry";

const updateStatusSchema = z.object({
  status: z.enum([
    "APPLIED",
    "UNDER_REVIEW",
    "SHORTLISTED",
    "INTERVIEW_SCHEDULED",
    "SELECTED",
    "REJECTED",
    "WITHDRAWN"
  ]),
  feedback: z.string().trim().max(2000).optional(),
  internalNotes: z.string().trim().max(2000).optional()
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const reqStart = Date.now();
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { id } = await params;
  const user = await getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const app = await prisma.jobApplication.findUnique({
    where: { id },
    include: {
      job: {
        include: { company: { select: { name: true } } }
      },
      student: {
        select: { userId: true }
      }
    }
  });

  if (!app) {
    telemetry.recordRequest("PATCH", `/api/applications/${id}`, 404, Date.now() - reqStart);
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const validated = updateStatusSchema.safeParse(body);

    if (!validated.success) {
      telemetry.recordRequest("PATCH", `/api/applications/${id}`, 400, Date.now() - reqStart);
      return NextResponse.json(
        { error: "Invalid status value", details: validated.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    // Student can ONLY withdraw their own non-selected application
    if (user.role === "STUDENT") {
      if (app.studentId !== user.studentProfileId || validated.data.status !== "WITHDRAWN") {
        telemetry.recordRequest("PATCH", `/api/applications/${id}`, 403, Date.now() - reqStart);
        return NextResponse.json(
          { error: "Forbidden: Students can only withdraw their own applications" },
          { status: 403 }
        );
      }

      const withdrawn = await prisma.jobApplication.update({
        where: { id },
        data: { status: "WITHDRAWN" }
      });

      await recordAuditLog({
        req: request,
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "APPLICATION_WITHDRAWN",
        targetType: "JobApplication",
        targetId: id
      });

      return NextResponse.json({
        success: true,
        message: "Application withdrawn",
        application: withdrawn
      });
    }

    if (user.role !== "RECRUITER" && user.role !== "ADMIN") {
      telemetry.recordRequest("PATCH", `/api/applications/${id}`, 403, Date.now() - reqStart);
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (user.role === "RECRUITER") {
      if (user.approvalStatus !== "APPROVED") {
        return NextResponse.json(
          { error: "Forbidden: Recruiter account must be approved first" },
          { status: 403 }
        );
      }
      if (app.job.companyId !== user.companyId) {
        telemetry.recordRequest("PATCH", `/api/applications/${id}`, 403, Date.now() - reqStart);
        return NextResponse.json(
          { error: "Forbidden: You can only update applications for your organization's postings" },
          { status: 403 }
        );
      }
    }

    const updated = await prisma.jobApplication.update({
      where: { id },
      data: {
        status: validated.data.status,
        ...(validated.data.feedback !== undefined ? { feedback: validated.data.feedback } : {}),
        ...(validated.data.internalNotes !== undefined
          ? { internalNotes: validated.data.internalNotes }
          : {})
      }
    });

    await prisma.notification.create({
      data: {
        userId: app.student.userId,
        title: `Application Status Updated: ${app.job.title}`,
        message: `Your application at ${app.job.company.name} is now ${validated.data.status.replace(/_/g, " ")}.`,
        type: "APPLICATION",
        link: "/dashboard/student"
      }
    });

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "APPLICATION_STATUS_UPDATED",
      targetType: "JobApplication",
      targetId: id,
      metadata: { status: validated.data.status }
    });

    telemetry.recordRequest("PATCH", `/api/applications/${id}`, 200, Date.now() - reqStart);
    return NextResponse.json({
      success: true,
      message: `Candidate status updated to ${updated.status}`,
      application: updated
    });
  } catch {
    telemetry.recordRequest("PATCH", `/api/applications/${id}`, 500, Date.now() - reqStart);
    return NextResponse.json({ error: "Error updating application status" }, { status: 500 });
  }
}
