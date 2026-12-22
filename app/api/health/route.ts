import { NextResponse } from "next/server";
import { checkDatabaseConnection } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { telemetry } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function GET() {
  const reqStart = Date.now();
  const mem = process.memoryUsage();
  const dbConfigured = isDatabaseConfigured();
  const dbHealthy = dbConfigured ? await checkDatabaseConnection() : false;
  const snapshot = await telemetry.getSnapshot();

  const status = !dbConfigured
    ? "unconfigured"
    : !dbHealthy || snapshot.errorRatePercent > 20
    ? "degraded"
    : "healthy";

  const health = {
    status,
    service: "SAKHINEX Recruitment & Career Platform",
    tagline: "Your Career. Your Next.",
    version: process.env.NEXT_PUBLIC_APP_VERSION || "2.0.0",
    uptimeSeconds: snapshot.uptimeSeconds,
    timestamp: new Date().toISOString(),
    database: {
      engine: "PostgreSQL (Neon) with Prisma ORM",
      configured: dbConfigured,
      connected: dbHealthy
    },
    memory: {
      heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100,
      heapTotalMb: Math.round((mem.heapTotal / 1024 / 1024) * 100) / 100
    },
    platformStats: {
      registeredStudents: snapshot.business.totalStudents,
      activeJobs: snapshot.business.activeJobs,
      totalApplications: snapshot.business.totalApplications,
      placementRate: `${snapshot.business.placementRate}%`
    }
  };

  telemetry.recordRequest("GET", "/api/health", 200, Date.now() - reqStart);
  return NextResponse.json(health, { status: 200 });
}
