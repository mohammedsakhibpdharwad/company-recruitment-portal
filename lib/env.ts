import crypto from "crypto";

const globalForSecret = globalThis as unknown as { __sakhinexEphemeralSecret?: string };

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (url.includes("dummy:dummy@localhost") || url.includes("ep-example-123456")) {
    return false;
  }
  return url.startsWith("postgresql://") || url.startsWith("postgres://");
}

export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }

  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error(
      "CRITICAL SECURITY CONFIGURATION: JWT_SECRET must be set to at least 32 characters in production."
    );
  }

  // Ephemeral random secret for local dev/test only when JWT_SECRET is not set
  if (!globalForSecret.__sakhinexEphemeralSecret) {
    globalForSecret.__sakhinexEphemeralSecret = crypto.randomBytes(48).toString("hex");
  }
  return globalForSecret.__sakhinexEphemeralSecret;
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}

export function getStorageConfig() {
  const provider = (process.env.STORAGE_PROVIDER || "local").toLowerCase();
  return {
    provider: provider === "s3" ? ("S3" as const) : ("LOCAL_PRIVATE" as const),
    s3Bucket: process.env.S3_BUCKET || "",
    s3Region: process.env.S3_REGION || "us-east-1",
    s3Endpoint: process.env.S3_ENDPOINT || "",
    s3AccessKeyId: process.env.S3_ACCESS_KEY_ID || "",
    s3SecretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    maxResumeBytes: 5 * 1024 * 1024 // 5 MB
  };
}
