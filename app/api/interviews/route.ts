import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { sanitizeExternalUrl, verifySameOrigin } from "@/lib/security";

const scheduleInterviewSchema = z.object({
  applicationId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  roundName: z.string().trim().min(2).max(100).default("Technical Interview"),
  scheduledAt: z.string().min(5),
  durationMinutes: z.number().int().min(15).max(480).default(45),
  mode: z.enum(["ONLINE", "ONSITE", "PHONE"]).default("ONLINE"),
  meetingLink: z.string().trim().max(300).optional().nullable(),
  location: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable()
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const whereClause: Record<string, unknown> = {};
  if (user.role === "STUDENT" && user.studentProfileId) {
    whereClause.application = { studentId: user.studentProfileId };
  } else if (user.role === "RECRUITER" && user.companyId) {
    whereClause.application = { job: { companyId: user.companyId } };
  } else if (user.role !== "ADMIN") {
    return NextResponse.json({ interviews: [] });
  }

  const interviews = await prisma.interview.findMany({
    where: whereClause,
    include: {
      application: {
        include: {
          student: { include: { user: { select: { name: true, email: true } } } },
          job: { include: { company: { select: { name: true } } } }
        }
      }
    },
    orderBy: { scheduledAt: "asc" }
  });

  return NextResponse.json({
    interviews: interviews.map((i) => ({
      id: i.id,
      applicationId: i.applicationId,
      title: i.title,
      roundName: i.roundName,
      scheduledAt: i.scheduledAt.toISOString(),
      durationMinutes: i.durationMinutes,
      mode: i.mode,
      meetingLink: i.meetingLink,
      location: i.location,
      notes: i.notes,
      status: i.status,
      studentName: i.application.student.user.name,
      jobTitle: i.application.job.title,
      companyName: i.application.job.company.name
    }))
  });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user || (user.role !== "RECRUITER" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (user.role === "RECRUITER" && user.approvalStatus !== "APPROVED") {
    return NextResponse.json({ error: "Recruiter approval required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = scheduleInterviewSchema.safeParse({
      ...body,
      durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : 45
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const application = await prisma.jobApplication.findUnique({
      where: { id: parsed.data.applicationId },
      include: {
        job: { include: { company: { select: { name: true } } } },
        student: { select: { userId: true } }
      }
    });

    if (!application) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    if (user.role === "RECRUITER" && application.job.companyId !== user.companyId) {
      return NextResponse.json(
        { error: "Forbidden: Cannot schedule interview for another organization" },
        { status: 403 }
      );
    }

    const recruiterId = user.recruiterProfileId || application.job.recruiterId;

    const interview = await prisma.$transaction(async (tx) => {
      const created = await tx.interview.create({
        data: {
          applicationId: application.id,
          recruiterId,
          title: parsed.data.title,
          roundName: parsed.data.roundName,
          scheduledAt: new Date(parsed.data.scheduledAt),
          durationMinutes: parsed.data.durationMinutes,
          mode: parsed.data.mode,
          meetingLink: sanitizeExternalUrl(parsed.data.meetingLink),
          location: parsed.data.location || null,
          notes: parsed.data.notes || null,
          status: "SCHEDULED"
        }
      });

      await tx.jobApplication.update({
        where: { id: application.id },
        data: { status: "INTERVIEW_SCHEDULED" }
      });

      await tx.notification.create({
        data: {
          userId: application.student.userId,
          title: `Interview Scheduled: ${application.job.title}`,
          message: `${application.job.company.name} scheduled "${parsed.data.roundName}" on ${new Date(
            parsed.data.scheduledAt
          ).toLocaleString()}.`,
          type: "INTERVIEW",
          link: "/dashboard/student"
        }
      });

      return created;
    });

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "INTERVIEW_SCHEDULED",
      targetType: "Interview",
      targetId: interview.id,
      metadata: { applicationId: application.id }
    });

    return NextResponse.json({ success: true, interview }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to schedule interview" }, { status: 500 });
  }
}
