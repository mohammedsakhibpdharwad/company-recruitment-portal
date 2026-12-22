import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      stats: {
        openJobs: 0,
        openInternships: 0,
        verifiedCompanies: 0,
        universities: 0,
        registeredStudents: 0
      }
    });
  }

  try {
    const [openJobs, openInternships, verifiedCompanies, universities, registeredStudents] =
      await Promise.all([
        prisma.jobPosting.count({ where: { status: "OPEN", employmentType: { not: "INTERNSHIP" } } }),
        prisma.jobPosting.count({ where: { status: "OPEN", employmentType: "INTERNSHIP" } }),
        prisma.company.count({ where: { verificationStatus: "VERIFIED" } }),
        prisma.university.count(),
        prisma.studentProfile.count()
      ]);

    return NextResponse.json({
      configured: true,
      stats: {
        openJobs,
        openInternships,
        verifiedCompanies,
        universities,
        registeredStudents
      }
    });
  } catch {
    return NextResponse.json({
      configured: false,
      stats: {
        openJobs: 0,
        openInternships: 0,
        verifiedCompanies: 0,
        universities: 0,
        registeredStudents: 0
      }
    });
  }
}
