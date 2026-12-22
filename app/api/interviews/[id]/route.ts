import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeExternalUrl, verifySameOrigin } from "@/lib/security";

const updateInterviewSchema = z.object({
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "RESCHEDULED"]).optional(),
  scheduledAt: z.string().optional(),
  meetingLink: z.string().max(300).optional().nullable(),
  notes: z.string().max(1000).optional().nullable()
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { id } = await params;
  const user = await getAuthenticatedUser(request);
  if (!user || (user.role !== "RECRUITER" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const interview = await prisma.interview.findUnique({
    where: { id },
    include: {
      application: { include: { job: true } }
    }
  });
  if (!interview) {
    return NextResponse.json({ error: "Interview not found" }, { status: 404 });
  }

  if (user.role === "RECRUITER" && interview.application.job.companyId !== user.companyId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = updateInterviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid interview update" }, { status: 400 });
  }

  const updated = await prisma.interview.update({
    where: { id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.scheduledAt ? { scheduledAt: new Date(parsed.data.scheduledAt) } : {}),
      ...(parsed.data.meetingLink !== undefined
        ? { meetingLink: sanitizeExternalUrl(parsed.data.meetingLink) }
        : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {})
    }
  });

  return NextResponse.json({ success: true, interview: updated });
}
