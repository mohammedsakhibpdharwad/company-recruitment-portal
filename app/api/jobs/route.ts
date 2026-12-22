import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { evaluateEligibility } from "@/lib/eligibility";
import { verifySameOrigin } from "@/lib/security";
import { telemetry } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

const createJobSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
  role: z.string().trim().min(2, "Role must be specified").max(120),
  employmentType: z.enum(["FULL_TIME", "INTERNSHIP", "PART_TIME", "CONTRACT"]).default("FULL_TIME"),
  workMode: z.enum(["ONSITE", "HYBRID", "REMOTE"]).default("HYBRID"),
  description: z.string().trim().min(10, "Job description must be at least 10 characters").max(6000),
  responsibilities: z.string().trim().max(4000).default(""),
  requiredSkills: z.string().trim().max(1000).default(""),
  location: z.string().trim().min(2, "Location is required").max(160),
  salaryPackage: z.string().trim().min(2, "Compensation details are required").max(120),
  stipend: z.string().trim().max(120).optional().nullable(),
  minCgpa: z.number().min(0).max(10),
  maxBacklogs: z.number().int().min(0).max(50),
  eligibleBranches: z.string().trim().min(2, "Specify eligible branches"),
  eligibleDegrees: z.string().trim().default("B.Tech, B.E., MCA"),
  eligibleBatch: z.number().int().min(2020).max(2035),
  openingsCount: z.number().int().min(1).max(1000).default(1),
  deadline: z.string().min(5, "Deadline date is required"),
  hiringDriveId: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "OPEN"]).default("OPEN")
});

export async function GET(request: Request) {
  const reqStart = Date.now();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ jobs: [], count: 0 });
  }

  try {
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim();
    const branchFilter = url.searchParams.get("branch")?.trim();
    const employmentType = url.searchParams.get("employmentType")?.trim();
    const workMode = url.searchParams.get("workMode")?.trim();
    const locationFilter = url.searchParams.get("location")?.trim();
    const featured = url.searchParams.get("featured") === "true";
    const mine = url.searchParams.get("mine") === "true";

    const user = await getAuthenticatedUser(request);

    let studentProfile = null;
    const studentApplications: Record<string, string> = {};
    const savedJobIds = new Set<string>();

    if (user?.role === "STUDENT") {
      studentProfile = await prisma.studentProfile.findUnique({
        where: { userId: user.id }
      });

      if (studentProfile) {
        const [apps, saved] = await Promise.all([
          prisma.jobApplication.findMany({
            where: { studentId: studentProfile.id },
            select: { jobId: true, status: true }
          }),
          prisma.savedJob.findMany({
            where: { studentId: studentProfile.id },
            select: { jobId: true }
          })
        ]);
        for (const a of apps) studentApplications[a.jobId] = a.status;
        for (const s of saved) savedJobIds.add(s.jobId);
      }
    }

    const whereClause: Record<string, unknown> = {};

    if (mine && user?.role === "RECRUITER" && user.companyId) {
      whereClause.companyId = user.companyId;
    } else if (user?.role === "ADMIN" && url.searchParams.get("includeAll") === "true") {
      // Admin moderation can inspect all statuses
    } else {
      whereClause.status = "OPEN";
    }

    if (employmentType && employmentType !== "ALL") {
      whereClause.employmentType = employmentType;
    }
    if (workMode && workMode !== "ALL") {
      whereClause.workMode = workMode;
    }
    if (featured) {
      whereClause.isFeatured = true;
    }
    if (locationFilter) {
      whereClause.location = { contains: locationFilter, mode: "insensitive" };
    }
    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { role: { contains: search, mode: "insensitive" } },
        { location: { contains: search, mode: "insensitive" } },
        { requiredSkills: { contains: search, mode: "insensitive" } },
        { company: { name: { contains: search, mode: "insensitive" } } }
      ];
    }

    const dbJobs = await prisma.jobPosting.findMany({
      where: whereClause,
      include: {
        company: {
          select: {
            id: true,
            name: true,
            industry: true,
            website: true,
            verificationStatus: true
          }
        },
        _count: {
          select: { applications: true }
        }
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 100
    });

    let mapped = dbJobs.map((job) => {
      const eligibleBranches = job.eligibleBranches
        .split(",")
        .map((b) => b.trim())
        .filter(Boolean);
      const eligibleDegrees = job.eligibleDegrees
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean);

      let userEligibility = undefined;
      let hasApplied = false;
      let applicationStatus = undefined;

      if (studentProfile) {
        userEligibility = evaluateEligibility(
          {
            branch: studentProfile.branch,
            degree: studentProfile.degree,
            cgpa: studentProfile.cgpa,
            backlogs: studentProfile.backlogs,
            graduationYear: studentProfile.graduationYear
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

        if (studentApplications[job.id]) {
          hasApplied = true;
          applicationStatus = studentApplications[job.id];
        }
      }

      return {
        id: job.id,
        recruiterId: job.recruiterId,
        companyId: job.companyId,
        companyName: job.company.name,
        companyIndustry: job.company.industry,
        companyWebsite: job.company.website,
        companyVerified: job.company.verificationStatus === "VERIFIED",
        hiringDriveId: job.hiringDriveId,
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
        eligibleBranches,
        eligibleDegrees,
        eligibleBatch: job.eligibleBatch,
        openingsCount: job.openingsCount,
        deadline: job.deadline.toISOString(),
        isFeatured: job.isFeatured,
        status: job.status,
        createdAt: job.createdAt.toISOString(),
        applicationCount: job._count.applications,
        userEligibility,
        hasApplied,
        applicationStatus,
        isSaved: savedJobIds.has(job.id)
      };
    });

    if (branchFilter && branchFilter !== "ALL") {
      mapped = mapped.filter(
        (j) =>
          j.eligibleBranches.some((b) => b.toLowerCase() === "all") ||
          j.eligibleBranches.some((b) => b.toLowerCase() === branchFilter.toLowerCase())
      );
    }

    telemetry.recordRequest("GET", "/api/jobs", 200, Date.now() - reqStart);
    return NextResponse.json({ jobs: mapped, count: mapped.length });
  } catch {
    telemetry.recordRequest("GET", "/api/jobs", 500, Date.now() - reqStart);
    return NextResponse.json({ error: "Unable to load opportunities" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const reqStart = Date.now();
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user || (user.role !== "RECRUITER" && user.role !== "ADMIN")) {
    telemetry.recordRequest("POST", "/api/jobs", 403, Date.now() - reqStart);
    return NextResponse.json(
      { error: "Forbidden: Only authorized recruiters or administrators can create job openings" },
      { status: 403 }
    );
  }

  if (user.role === "RECRUITER" && user.approvalStatus !== "APPROVED") {
    telemetry.recordRequest("POST", "/api/jobs", 403, Date.now() - reqStart);
    return NextResponse.json(
      {
        error:
          "Your recruiter account is pending administrator approval. You can post jobs once approved."
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const validated = createJobSchema.safeParse({
      ...body,
      minCgpa: Number(body.minCgpa),
      maxBacklogs: Number(body.maxBacklogs),
      eligibleBatch: Number(body.eligibleBatch),
      openingsCount: body.openingsCount ? Number(body.openingsCount) : 1
    });

    if (!validated.success) {
      telemetry.recordRequest("POST", "/api/jobs", 400, Date.now() - reqStart);
      return NextResponse.json(
        { error: "Validation failed", details: validated.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    let recruiterId = user.recruiterProfileId;
    let companyId = user.companyId;

    if (!recruiterId || !companyId) {
      if (user.role === "ADMIN" && body.recruiterId && body.companyId) {
        recruiterId = String(body.recruiterId);
        companyId = String(body.companyId);
      } else {
        return NextResponse.json(
          { error: "Recruiter and company profile required to publish a job" },
          { status: 400 }
        );
      }
    }

    const newJob = await prisma.jobPosting.create({
      data: {
        recruiterId,
        companyId,
        hiringDriveId: validated.data.hiringDriveId || null,
        title: validated.data.title,
        role: validated.data.role,
        employmentType: validated.data.employmentType,
        workMode: validated.data.workMode,
        description: validated.data.description,
        responsibilities: validated.data.responsibilities,
        requiredSkills: validated.data.requiredSkills,
        location: validated.data.location,
        salaryPackage: validated.data.salaryPackage,
        stipend: validated.data.stipend || null,
        minCgpa: validated.data.minCgpa,
        maxBacklogs: validated.data.maxBacklogs,
        eligibleBranches: validated.data.eligibleBranches,
        eligibleDegrees: validated.data.eligibleDegrees,
        eligibleBatch: validated.data.eligibleBatch,
        openingsCount: validated.data.openingsCount,
        deadline: new Date(validated.data.deadline),
        status: validated.data.status
      },
      include: {
        company: { select: { name: true } }
      }
    });

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "JOB_CREATED",
      targetType: "JobPosting",
      targetId: newJob.id,
      metadata: { title: newJob.title, companyId }
    });

    telemetry.recordRequest("POST", "/api/jobs", 201, Date.now() - reqStart);
    return NextResponse.json({ success: true, job: newJob }, { status: 201 });
  } catch {
    telemetry.recordRequest("POST", "/api/jobs", 500, Date.now() - reqStart);
    return NextResponse.json({ error: "Error creating job opening" }, { status: 500 });
  }
}
