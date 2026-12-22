import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

const approvalSchema = z.object({
  approvalStatus: z.enum(["APPROVED", "REJECTED", "PENDING"])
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
    return NextResponse.json({ error: "Invalid approval status" }, { status: 400 });
  }

  const coordinator = await prisma.coordinatorProfile.update({
    where: { id },
    data: {
      approvalStatus: parsed.data.approvalStatus,
      approvedAt: parsed.data.approvalStatus === "APPROVED" ? new Date() : null
    },
    include: { university: true }
  });

  if (parsed.data.approvalStatus === "APPROVED") {
    await prisma.university.update({
      where: { id: coordinator.universityId },
      data: { isVerified: true }
    });
  }

  await prisma.notification.create({
    data: {
      userId: coordinator.userId,
      title: `Placement Coordinator ${parsed.data.approvalStatus}`,
      message: `Your coordinator access for ${coordinator.university.name} is now ${parsed.data.approvalStatus}.`,
      type: "APPROVAL",
      link: "/dashboard/coordinator"
    }
  });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: `COORDINATOR_${parsed.data.approvalStatus}`,
    targetType: "CoordinatorProfile",
    targetId: coordinator.id
  });

  return NextResponse.json({ success: true, coordinator });
}
