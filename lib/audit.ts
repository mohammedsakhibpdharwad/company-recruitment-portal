import { prisma } from "./db";
import { getClientIp } from "./rate-limit";

interface AuditInput {
  req?: Request;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorEmail: input.actorEmail ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        ipAddress: input.req ? getClientIp(input.req) : null,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null
      }
    });
  } catch {
    // Audit logging must not crash business transactions when DB is unavailable in isolated tests
  }
}
