import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

const approvalSchema = z.object({
  approvalStatus: z.enum(["APPROVED", "REJECTED", "PENDING"]),
  rejectionReason: z.string().trim().max(500).optional()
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
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = approvalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval payload" }, { status: 400 });
  }

  const recruiter = await prisma.recruiterProfile.update({
    where: { id },
    data: {
      approvalStatus: parsed.data.approvalStatus,
      rejectionReason: parsed.data.rejectionReason || null,
      approvedAt: parsed.data.approvalStatus === "APPROVED" ? new Date() : null
    },
    include: { company: true }
  });

  await prisma.notification.create({
    data: {
      userId: recruiter.userId,
      title: `Recruiter Account ${parsed.data.approvalStatus}`,
      message:
        parsed.data.approvalStatus === "APPROVED"
          ? `Your recruiter profile for ${recruiter.company.name} is approved. You can now publish jobs.`
          : `Your recruiter profile status was updated to ${parsed.data.approvalStatus}.`,
      type: "APPROVAL",
      link: "/dashboard/recruiter"
    }
  });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: `RECRUITER_${parsed.data.approvalStatus}`,
    targetType: "RecruiterProfile",
    targetId: recruiter.id
  });

  return NextResponse.json({ success: true, recruiter });
}
