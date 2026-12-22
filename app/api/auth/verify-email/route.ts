import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";

const verifySchema = z.object({
  token: z.string().min(16, "Invalid verification token")
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification token" }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        verificationToken: parsed.data.token
      }
    });

    if (!user) {
      return NextResponse.json({ error: "Verification token is invalid or already used" }, { status: 404 });
    }

    if (user.verificationExpiresAt && user.verificationExpiresAt < new Date()) {
      return NextResponse.json({ error: "Verification token has expired" }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null,
        verificationExpiresAt: null
      }
    });

    await recordAuditLog({
      req: request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "EMAIL_VERIFIED",
      targetType: "User",
      targetId: user.id
    });

    return NextResponse.json({ success: true, message: "Email verified successfully." });
  } catch {
    return NextResponse.json({ error: "Unable to verify email" }, { status: 500 });
  }
}
