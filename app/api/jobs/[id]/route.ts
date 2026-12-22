import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { evaluateEligibility } from "@/lib/eligibility";
import { verifySameOrigin } from "@/lib/security";
import { telemetry } from "@/lib/telemetry";

const updateJobSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  role: z.string().trim().min(2).max(120).optional(),
  employmentType: z.enum(["FULL_TIME", "INTERNSHIP", "PART_TIME", "CONTRACT"]).optional(),
  workMode: z.enum(["ONSITE", "HYBRID", "REMOTE"]).optional(),
  description: z.string().trim().min(10).max(6000).optional(),
  responsibilities: z.string().trim().max(4000).optional(),
  requiredSkills: z.string().trim().max(1000).optional(),
  location: z.string().trim().min(2).max(160).optional(),
  salaryPackage: z.string().trim().min(2).max(120).optional(),
  stipend: z.string().trim().max(120).nullable().optional(),
  minCgpa: z.number().min(0).max(10).optional(),
  maxBacklogs: z.number().int().min(0).max(50).optional(),
  eligibleBranches: z.string().trim().min(2).optional(),
  eligibleDegrees: z.string().trim().min(2).optional(),
  eligibleBatch: z.number().int().min(2020).max(2035).optional(),
  openingsCount: z.number().int().min(1).max(1000).optional(),
  deadline: z.string().min(5).optional(),
  status: z.enum(["DRAFT", "OPEN", "CLOSED", "ARCHIVED"]).optional(),
  isFeatured: z.boolean().optional()
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const reqStart = Date.now();
  const { id } = await params;

  try {
    const job = await prisma.jobPosting.findUnique({
      where: { id },
      include: {
        company: true,
        _count: { select: { applications: true } }
      }
    });

    if (!job) {
      telemetry.recordRequest("GET", `/api/jobs/${id}`, 404, Date.now() - reqStart);
      return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
    }

    const user = await getAuthenticatedUser(request);

    if (
      job.status === "DRAFT" &&
      user?.role !== "ADMIN" &&
      !(user?.role === "RECRUITER" && user.companyId === job.companyId)
    ) {
      return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
    }

    let userEligibility = undefined;
    let hasApplied = false;
    let applicationStatus = undefined;

    if (user?.role === "STUDENT") {
      const student = await prisma.studentProfile.findUnique({ where: { userId: user.id } });
      if (student) {
        userEligibility = evaluateEligibility(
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

        const existingApp = await prisma.jobApplication.findUnique({
          where: {
            studentId_jobId: { studentId: student.id, jobId: job.id }
          },
          select: { status: true }
        });
        if (existingApp) {
          hasApplied = true;
          applicationStatus = existingApp.status;
        }
      }
    }

    telemetry.recordRequest("GET", `/api/jobs/${id}`, 200, Date.now() - reqStart);
    return NextResponse.json({
      job: {
        id: job.id,
        recruiterId: job.recruiterId,
        companyId: job.companyId,
        companyName: job.company.name,
        companyIndustry: job.company.industry,
        companyWebsite: job.company.website,
        companyDescription: job.company.description,
        companyVerified: job.company.verificationStatus === "VERIFIED",
        title: job.title,
        role: job.role,
        employmentType: job.employmentType,
        workMode: job.workMode,
        description: job.description,
        responsibilities: job.responsibilities,
        requiredSkills: job.requiredSkills,
        location: job.location,
        salaryPackage: job.salaryPackage,
        stipend: job.stipend,
        minCgpa: job.minCgpa,
        maxBacklogs: job.maxBacklogs,
        eligibleBranches: job.eligibleBranches.split(",").map((b) => b.trim()).filter(Boolean),
        eligibleDegrees: job.eligibleDegrees.split(",").map((d) => d.trim()).filter(Boolean),
        eligibleBatch: job.eligibleBatch,
        openingsCount: job.openingsCount,
        deadline: job.deadline.toISOString(),
        isFeatured: job.isFeatured,
        status: job.status,
        createdAt: job.createdAt.toISOString(),
        applicationCount: job._count.applications,
        userEligibility,
        hasApplied,
        applicationStatus
      }
    });
  } catch {
    return NextResponse.json({ error: "Unable to load job posting" }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const reqStart = Date.now();
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { id } = await params;
  const user = await getAuthenticatedUser(request);

  if (!user || (user.role !== "RECRUITER" && user.role !== "ADMIN")) {
    telemetry.recordRequest("PUT", `/api/jobs/${id}`, 403, Date.now() - reqStart);
    return NextResponse.json({ error: "Forbidden: Recruiter access required" }, { status: 403 });
  }

  const job = await prisma.jobPosting.findUnique({ where: { id } });
  if (!job) {
    telemetry.recordRequest("PUT", `/api/jobs/${id}`, 404, Date.now() - reqStart);
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  if (user.role === "RECRUITER" && job.companyId !== user.companyId) {
    telemetry.recordRequest("PUT", `/api/jobs/${id}`, 403, Date.now() - reqStart);
    return NextResponse.json(
      { error: "Forbidden: You are not authorized to modify another organization's job posting" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateJobSchema.safeParse({
      ...body,
      minCgpa: body.minCgpa !== undefined ? Number(body.minCgpa) : undefined,
      maxBacklogs: body.maxBacklogs !== undefined ? Number(body.maxBacklogs) : undefined,
      eligibleBatch: body.eligibleBatch !== undefined ? Number(body.eligibleBatch) : undefined,
      openingsCount: body.openingsCount !== undefined ? Number(body.openingsCount) : undefined
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.jobPosting.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.role !== undefined ? { role: d.role } : {}),
        ...(d.employmentType !== undefined ? { employmentType: d.employmentType } : {}),
        ...(d.workMode !== undefined ? { workMode: d.workMode } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.responsibilities !== undefined ? { responsibilities: d.responsibilities } : {}),
        ...(d.requiredSkills !== undefined ? { requiredSkills: d.requiredSkills } : {}),
        ...(d.location !== undefined ? { location: d.location } : {}),
        ...(d.salaryPackage !== undefined ? { salaryPackage: d.salaryPackage } : {}),
        ...(d.stipend !== undefined ? { stipend: d.stipend } : {}),
        ...(d.minCgpa !== undefined ? { minCgpa: d.minCgpa } : {}),
        ...(d.maxBacklogs !== undefined ? { maxBacklogs: d.maxBacklogs } : {}),
        ...(d.eligibleBranches !== undefined ? { eligibleBranches: d.eligibleBranches } : {}),
        ...(d.eligibleDegrees !== undefined ? { eligibleDegrees: d.eligibleDegrees } : {}),
        ...(d.eligibleBatch !== undefined ? { eligibleBatch: d.eligibleBatch } : {}),
        ...(d.openingsCount !== undefined ? { openingsCount: d.openingsCount } : {}),
        ...(d.deadline !== undefined ? { deadline: new Date(d.deadline) } : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
        ...(user.role === "ADMIN" && d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {})
      }
    });

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "JOB_UPDATED",
      targetType: "JobPosting",
      targetId: id,
      metadata: { status: updated.status }
    });

    telemetry.recordRequest("PUT", `/api/jobs/${id}`, 200, Date.now() - reqStart);
    return NextResponse.json({ success: true, job: updated });
  } catch {
    telemetry.recordRequest("PUT", `/api/jobs/${id}`, 500, Date.now() - reqStart);
    return NextResponse.json({ error: "Error updating job" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const reqStart = Date.now();
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { id } = await params;
  const user = await getAuthenticatedUser(request);

  if (!user || (user.role !== "RECRUITER" && user.role !== "ADMIN")) {
    telemetry.recordRequest("DELETE", `/api/jobs/${id}`, 403, Date.now() - reqStart);
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const job = await prisma.jobPosting.findUnique({ where: { id } });
  if (!job) {
    telemetry.recordRequest("DELETE", `/api/jobs/${id}`, 404, Date.now() - reqStart);
    return NextResponse.json({ error: "Job posting not found" }, { status: 404 });
  }

  if (user.role === "RECRUITER" && job.companyId !== user.companyId) {
    telemetry.recordRequest("DELETE", `/api/jobs/${id}`, 403, Date.now() - reqStart);
    return NextResponse.json({ error: "Forbidden: Unauthorized to delete this job" }, { status: 403 });
  }

  await prisma.jobPosting.delete({ where: { id } });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "JOB_DELETED",
    targetType: "JobPosting",
    targetId: id
  });

  telemetry.recordRequest("DELETE", `/api/jobs/${id}`, 200, Date.now() - reqStart);
  return NextResponse.json({ success: true, message: "Job deleted successfully" });
}
