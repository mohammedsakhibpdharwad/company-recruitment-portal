import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { evaluateEligibility } from "@/lib/eligibility";
import { verifySameOrigin } from "@/lib/security";
import { telemetry } from "@/lib/telemetry";

const applySchema = z.object({
  jobId: z.string().min(1, "Job ID is required"),
  resumeId: z.string().optional().nullable(),
  coverNote: z.string().trim().max(1500).optional()
});

export async function GET(request: Request) {
  const reqStart = Date.now();
  const user = await getAuthenticatedUser(request);

  if (!user) {
    telemetry.recordRequest("GET", "/api/applications", 401, Date.now() - reqStart);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const statusFilter = url.searchParams.get("status");
  const jobIdFilter = url.searchParams.get("jobId");
  const search = url.searchParams.get("search")?.trim().toLowerCase();
  const minCgpaParam = url.searchParams.get("minCgpa");
  const minCgpa = minCgpaParam ? parseFloat(minCgpaParam) : null;

  const whereClause: Record<string, unknown> = {};

  if (user.role === "STUDENT") {
    if (!user.studentProfileId) {
      return NextResponse.json({ applications: [], count: 0 });
    }
    whereClause.studentId = user.studentProfileId;
  } else if (user.role === "RECRUITER") {
    if (!user.companyId) {
      return NextResponse.json({ applications: [], count: 0 });
    }
    whereClause.job = { companyId: user.companyId };
  } else if (user.role === "COORDINATOR") {
    if (!user.universityId || user.approvalStatus !== "APPROVED") {
      return NextResponse.json({ applications: [], count: 0 });
    }
    whereClause.student = { universityId: user.universityId };
  }

  if (statusFilter && statusFilter !== "ALL") {
    whereClause.status = statusFilter;
  }
  if (jobIdFilter && jobIdFilter !== "ALL") {
    whereClause.jobId = jobIdFilter;
  }

  const apps = await prisma.jobApplication.findMany({
    where: whereClause,
    include: {
      student: {
        include: {
          user: { select: { name: true, email: true } }
        }
      },
      job: {
        include: {
          company: { select: { name: true } }
        }
      },
      resume: {
        select: { id: true, title: true }
      },
      interviews: {
        orderBy: { scheduledAt: "asc" }
      }
    },
    orderBy: { appliedAt: "desc" },
    take: 200
  });

  const canSeeInternalNotes = user.role === "RECRUITER" || user.role === "ADMIN";

  let enriched = apps.map((app) => ({
    id: app.id,
    studentId: app.studentId,
    studentName: app.student.user.name,
    studentEmail: app.student.user.email,
    universityName: app.student.universityName,
    degree: app.student.degree,
    branch: app.student.branch,
    cgpa: app.student.cgpa,
    backlogs: app.student.backlogs,
    graduationYear: app.student.graduationYear,
    skills: app.student.skills,
    resumeId: app.resumeId,
    resumeTitle: app.resume?.title ?? null,
    jobId: app.jobId,
    jobTitle: app.job.title,
    employmentType: app.job.employmentType,
    companyName: app.job.company.name,
    status: app.status,
    coverNote: app.coverNote,
    feedback: app.feedback,
    internalNotes: canSeeInternalNotes ? app.internalNotes : null,
    interviews: app.interviews.map((i) => ({
      id: i.id,
      applicationId: i.applicationId,
      recruiterId: i.recruiterId,
      title: i.title,
      roundName: i.roundName,
      scheduledAt: i.scheduledAt.toISOString(),
      durationMinutes: i.durationMinutes,
      mode: i.mode,
      meetingLink: i.meetingLink,
      location: i.location,
      notes: i.notes,
      status: i.status
    })),
    appliedAt: app.appliedAt.toISOString(),
    updatedAt: app.updatedAt.toISOString()
  }));

  if (search) {
    enriched = enriched.filter(
      (a) =>
        a.studentName.toLowerCase().includes(search) ||
        a.branch.toLowerCase().includes(search) ||
        a.jobTitle.toLowerCase().includes(search) ||
        a.skills.toLowerCase().includes(search)
    );
  }

  if (minCgpa !== null && !Number.isNaN(minCgpa)) {
    enriched = enriched.filter((a) => a.cgpa >= minCgpa);
  }

  telemetry.recordRequest("GET", "/api/applications", 200, Date.now() - reqStart);
  return NextResponse.json({ applications: enriched, count: enriched.length });
}

export async function POST(request: Request) {
  const reqStart = Date.now();
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);

  if (!user || user.role !== "STUDENT") {
    telemetry.recordRequest("POST", "/api/applications", 403, Date.now() - reqStart);
    return NextResponse.json(
      { error: "Forbidden: Only authenticated student candidates can apply for opportunities" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const validated = applySchema.safeParse(body);

    if (!validated.success) {
      telemetry.recordRequest("POST", "/api/applications", 400, Date.now() - reqStart);
      return NextResponse.json({ error: "Job ID is required" }, { status: 400 });
    }

    const maintenance = await prisma.platformSetting.findUnique({
      where: { key: "maintenance_mode" }
    });
    if (maintenance?.value === "true") {
      return NextResponse.json(
        { error: "Platform is temporarily in maintenance mode. Applications are paused." },
        { status: 503 }
      );
    }

    const student = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: {
        resumes: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }
      }
    });

    if (!student) {
      telemetry.recordRequest("POST", "/api/applications", 400, Date.now() - reqStart);
      return NextResponse.json(
        { error: "Please complete your student profile before applying for jobs" },
        { status: 400 }
      );
    }

    const job = await prisma.jobPosting.findUnique({
      where: { id: validated.data.jobId },
      include: {
        recruiter: { select: { userId: true } },
        company: { select: { name: true } }
      }
    });

    if (!job) {
      telemetry.recordRequest("POST", "/api/applications", 404, Date.now() - reqStart);
      return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
    }

    const existingApp = await prisma.jobApplication.findUnique({
      where: {
        studentId_jobId: { studentId: student.id, jobId: job.id }
      }
    });

    if (existingApp) {
      telemetry.recordRequest("POST", "/api/applications", 409, Date.now() - reqStart);
      return NextResponse.json(
        { error: "You have already submitted an application for this opportunity" },
        { status: 409 }
      );
    }

    const eligibility = evaluateEligibility(
      {
        branch: student.branch,
        degree: student.degree,
        cgpa: student.cgpa,
        backlogs: student.backlogs,
        graduationYear: student.graduationYear
      },
      {
        minCgpa: job.minCgpa,
        maxBacklogs: job.maxBacklogs,
        eligibleBranches: job.eligibleBranches,
        eligibleDegrees: job.eligibleDegrees,
        eligibleBatch: job.eligibleBatch,
        deadline: job.deadline,
        status: job.status
      }
    );

    if (!eligibility.isEligible) {
      telemetry.recordRequest("POST", "/api/applications", 403, Date.now() - reqStart);
      return NextResponse.json(
        {
          error: "Ineligible for this opportunity",
          summary: eligibility.summary,
          criteria: eligibility.criteria
        },
        { status: 403 }
      );
    }

    // Verify resume belongs to student if specified
    let chosenResumeId: string | null = null;
    if (validated.data.resumeId) {
      const ownedResume = student.resumes.find((r) => r.id === validated.data.resumeId);
      if (!ownedResume) {
        return NextResponse.json({ error: "Invalid resume selected" }, { status: 400 });
      }
      chosenResumeId = ownedResume.id;
    } else if (student.resumes[0]) {
      chosenResumeId = student.resumes[0].id;
    }

    const newApp = await prisma.jobApplication.create({
      data: {
        studentId: student.id,
        jobId: job.id,
        resumeId: chosenResumeId,
        coverNote: validated.data.coverNote || null,
        status: "APPLIED"
      }
    });

    await prisma.notification.create({
      data: {
        userId: job.recruiter.userId,
        title: `New Applicant for ${job.title}`,
        message: `${user.name} applied to ${job.title} at ${job.company.name}.`,
        type: "APPLICATION",
        link: "/dashboard/recruiter"
      }
    });

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "APPLICATION_SUBMITTED",
      targetType: "JobApplication",
      targetId: newApp.id,
      metadata: { jobId: job.id }
    });

    telemetry.recordRequest("POST", "/api/applications", 201, Date.now() - reqStart);
    return NextResponse.json(
      {
        success: true,
        message: "Application submitted successfully!",
        application: newApp
      },
      { status: 201 }
    );
  } catch {
    telemetry.recordRequest("POST", "/api/applications", 500, Date.now() - reqStart);
    return NextResponse.json({ error: "Error submitting application" }, { status: 500 });
  }
}
