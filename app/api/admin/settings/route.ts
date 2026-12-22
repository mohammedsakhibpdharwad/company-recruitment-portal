import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

const settingSchema = z.object({
  key: z.string().trim().min(2).max(100),
  value: z.string().trim().max(500),
  description: z.string().trim().max(300).optional()
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const settings = await prisma.platformSetting.findMany({
    orderBy: { key: "asc" }
  });
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = settingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid setting payload" }, { status: 400 });
  }

  const setting = await prisma.platformSetting.upsert({
    where: { key: parsed.data.key },
    update: {
      value: parsed.data.value,
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {})
    },
    create: {
      key: parsed.data.key,
      value: parsed.data.value,
      description: parsed.data.description ?? null
    }
  });

  await recordAuditLog({
    req: request,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "PLATFORM_SETTING_UPDATED",
    targetType: "PlatformSetting",
    targetId: setting.key,
    metadata: { value: setting.value }
  });

  return NextResponse.json({ success: true, setting });
}
