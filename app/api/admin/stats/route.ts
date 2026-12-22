import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { telemetry } from "@/lib/telemetry";
import { PlatformAnalytics } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const reqStart = Date.now();
  const user = await getAuthenticatedUser(request);

  if (!user || user.role !== "ADMIN") {
    telemetry.recordRequest("GET", "/api/admin/stats", 403, Date.now() - reqStart);
    return NextResponse.json(
      { error: "Forbidden: Administrator privileges required" },
      { status: 403 }
    );
  }

  try {
    const [
      totalStudents,
      totalRecruiters,
      pendingRecruiters,
      totalCompanies,
      verifiedCompanies,
      totalUniversities,
      totalJobs,
      activeJobs,
      internshipJobs,
      totalApplications,
      selectedCount,
      openReportsCount,
      students,
      applications,
      recentJobsRaw
    ] = await Promise.all([
      prisma.studentProfile.count(),
      prisma.recruiterProfile.count(),
      prisma.recruiterProfile.count({ where: { approvalStatus: "PENDING" } }),
      prisma.company.count(),
      prisma.company.count({ where: { verificationStatus: "VERIFIED" } }),
      prisma.university.count(),
      prisma.jobPosting.count(),
      prisma.jobPosting.count({ where: { status: "OPEN" } }),
      prisma.jobPosting.count({ where: { status: "OPEN", employmentType: "INTERNSHIP" } }),
      prisma.jobApplication.count(),
      prisma.jobApplication.count({ where: { status: "SELECTED" } }),
      prisma.jobReport.count({ where: { status: "OPEN" } }),
      prisma.studentProfile.findMany({ select: { id: true, branch: true } }),
      prisma.jobApplication.findMany({ select: { studentId: true, status: true } }),
      prisma.jobPosting.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          company: { select: { name: true } },
          _count: { select: { applications: true } }
        }
      })
    ]);

    const selectedStudentIds = new Set(
      applications.filter((a) => a.status === "SELECTED").map((a) => a.studentId)
    );

    const branchMap: Record<string, { students: number; placed: number }> = {};
    for (const s of students) {
      if (!branchMap[s.branch]) {
        branchMap[s.branch] = { students: 0, placed: 0 };
      }
      branchMap[s.branch].students += 1;
      if (selectedStudentIds.has(s.id)) {
        branchMap[s.branch].placed += 1;
      }
    }

    const branchStats = Object.entries(branchMap).map(([branch, counts]) => ({
      branch,
      students: counts.students,
      placed: counts.placed
    }));

    const statusCounts: Record<string, number> = {
      APPLIED: 0,
      UNDER_REVIEW: 0,
      SHORTLISTED: 0,
      INTERVIEW_SCHEDULED: 0,
      SELECTED: 0,
      REJECTED: 0,
      WITHDRAWN: 0
    };

    for (const a of applications) {
      if (statusCounts[a.status] !== undefined) {
        statusCounts[a.status] += 1;
      }
    }

    const applicationStatusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count
    }));

    const placementRatePercent =
      totalStudents > 0 ? Number(((selectedStudentIds.size / totalStudents) * 100).toFixed(1)) : 0;

    const analytics: PlatformAnalytics = {
      totalStudents,
      totalRecruiters,
      pendingRecruiters,
      totalCompanies,
      verifiedCompanies,
      totalUniversities,
      totalJobs,
      activeJobs,
      internshipJobs,
      totalApplications,
      selectedCount,
      openReportsCount,
      placementRatePercent,
      branchStats,
      applicationStatusDistribution,
      recentJobs: recentJobsRaw.map((j) => ({
        id: j.id,
        title: j.title,
        company: j.company.name,
        applications: j._count.applications,
        status: j.status
      }))
    };

    telemetry.recordRequest("GET", "/api/admin/stats", 200, Date.now() - reqStart);
    return NextResponse.json({ analytics });
  } catch {
    telemetry.recordRequest("GET", "/api/admin/stats", 500, Date.now() - reqStart);
    return NextResponse.json({ error: "Unable to load admin analytics" }, { status: 500 });
  }
}
