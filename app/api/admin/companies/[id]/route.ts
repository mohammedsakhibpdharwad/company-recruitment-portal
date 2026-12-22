import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

const verifyCompanySchema = z.object({
  verificationStatus: z.enum(["VERIFIED", "UNVERIFIED", "REJECTED"])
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
  const parsed = verifyCompanySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification status" }, { status: 400 });
  }

  const company = await prisma.company.update({
    where: { id },
    data: {
      verificationStatus: parsed.data.verificationStatus,
      verifiedAt: parsed.data.verificationStatus === "VERIFIED" ? new Date() : null
    }
  });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: `COMPANY_${parsed.data.verificationStatus}`,
    targetType: "Company",
    targetId: company.id
  });

  return NextResponse.json({ success: true, company });
}
