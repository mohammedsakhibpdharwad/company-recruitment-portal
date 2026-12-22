import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || (user.role !== "COORDINATOR" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (user.role === "COORDINATOR") {
    const coordinator = await prisma.coordinatorProfile.findUnique({
      where: { userId: user.id },
      include: { university: true }
    });

    if (!coordinator) {
      return NextResponse.json({ error: "Coordinator profile not found" }, { status: 404 });
    }

    if (coordinator.approvalStatus !== "APPROVED") {
      return NextResponse.json({
        approved: false,
        approvalStatus: coordinator.approvalStatus,
        university: coordinator.university,
        students: [],
        drives: [],
        openJobs: [],
        applications: [],
        stats: { totalStudents: 0, totalApplications: 0, selectedCount: 0, activeDrives: 0 }
      });
    }

    const [students, drives, openJobs, applications] = await Promise.all([
      prisma.studentProfile.findMany({
        where: { universityId: coordinator.universityId },
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { applications: true } }
        },
        orderBy: { createdAt: "desc" }
      }),
      prisma.hiringDrive.findMany({
        where: {
          isApproved: true,
          OR: [{ universityId: coordinator.universityId }, { universityId: null }]
        },
        include: {
          company: { select: { name: true, verificationStatus: true } }
        },
        orderBy: { driveDate: "asc" }
      }),
      prisma.jobPosting.findMany({
        where: { status: "OPEN" },
        include: {
          company: { select: { name: true, verificationStatus: true } }
        },
        orderBy: { createdAt: "desc" },
        take: 30
      }),
      prisma.jobApplication.findMany({
        where: {
          student: { universityId: coordinator.universityId }
        },
        include: {
          student: { include: { user: { select: { name: true } } } },
          job: { include: { company: { select: { name: true } } } }
        },
        orderBy: { appliedAt: "desc" },
        take: 100
      })
    ]);

    const selectedCount = applications.filter((a) => a.status === "SELECTED").length;

    return NextResponse.json({
      approved: true,
      approvalStatus: coordinator.approvalStatus,
      university: coordinator.university,
      students: students.map((s) => ({
        id: s.id,
        name: s.user.name,
        email: s.user.email,
        degree: s.degree,
        branch: s.branch,
        graduationYear: s.graduationYear,
        cgpa: s.cgpa,
        backlogs: s.backlogs,
        applicationsCount: s._count.applications
      })),
      drives: drives.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        companyName: d.company.name,
        companyVerified: d.company.verificationStatus === "VERIFIED",
        driveDate: d.driveDate.toISOString(),
        location: d.location,
        status: d.status
      })),
      openJobs: openJobs.map((j) => ({
        id: j.id,
        title: j.title,
        companyName: j.company.name,
        employmentType: j.employmentType,
        location: j.location,
        minCgpa: j.minCgpa,
        eligibleBranches: j.eligibleBranches,
        eligibleBatch: j.eligibleBatch,
        deadline: j.deadline.toISOString()
      })),
      applications: applications.map((a) => ({
        id: a.id,
        studentName: a.student.user.name,
        branch: a.student.branch,
        jobTitle: a.job.title,
        companyName: a.job.company.name,
        status: a.status,
        appliedAt: a.appliedAt.toISOString()
      })),
      stats: {
        totalStudents: students.length,
        totalApplications: applications.length,
        selectedCount,
        activeDrives: drives.filter((d) => d.status === "OPEN").length
      }
    });
  }

  // Admin summary of universities
  const universities = await prisma.university.findMany({
    include: {
      _count: { select: { students: true, coordinators: true, hiringDrives: true } }
    },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ universities });
}
