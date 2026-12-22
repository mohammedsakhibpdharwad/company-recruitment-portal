import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

const toggleSchema = z.object({
  jobId: z.string().min(1)
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "STUDENT" || !user.studentProfileId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const saved = await prisma.savedJob.findMany({
    where: { studentId: user.studentProfileId },
    include: {
      job: {
        include: {
          company: true
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({
    savedJobs: saved.map((s) => ({
      id: s.id,
      jobId: s.jobId,
      savedAt: s.createdAt.toISOString(),
      job: {
        id: s.job.id,
        title: s.job.title,
        role: s.job.role,
        companyName: s.job.company.name,
        location: s.job.location,
        employmentType: s.job.employmentType,
        salaryPackage: s.job.salaryPackage,
        deadline: s.job.deadline.toISOString(),
        status: s.job.status
      }
    }))
  });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "STUDENT" || !user.studentProfileId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Job ID is required" }, { status: 400 });
  }

  const existing = await prisma.savedJob.findUnique({
    where: {
      studentId_jobId: {
        studentId: user.studentProfileId,
        jobId: parsed.data.jobId
      }
    }
  });

  if (existing) {
    await prisma.savedJob.delete({ where: { id: existing.id } });
    return NextResponse.json({ success: true, saved: false });
  }

  await prisma.savedJob.create({
    data: {
      studentId: user.studentProfileId,
      jobId: parsed.data.jobId
    }
  });

  return NextResponse.json({ success: true, saved: true }, { status: 201 });
}
