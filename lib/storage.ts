import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { getStorageConfig } from "./env";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
]);

export interface ValidatedFile {
  safeFileName: string;
  extension: string;
  mimeType: string;
  size: number;
  checksum: string;
  buffer: Buffer;
}

function getPrivateStorageRoot(): string {
  // Never store private files inside public/
  if (process.env.PRIVATE_STORAGE_DIR) {
    return path.resolve(process.env.PRIVATE_STORAGE_DIR);
  }
  if (process.env.VERCEL) {
    return path.resolve("/tmp/.sakhinex_private_storage");
  }
  return path.resolve(process.cwd(), ".private_storage");
}

function hasValidMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;
  if (ext === ".pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (ext === ".docx") {
    // ZIP container header PK\x03\x04
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  if (ext === ".doc") {
    // Legacy OLE2 Compound Document header D0 CF 11 E0
    return buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0;
  }
  return false;
}

export async function validateResumeFile(file: File): Promise<ValidatedFile> {
  const config = getStorageConfig();
  const rawName = path.basename(file.name || "resume.pdf");
  const extension = path.extname(rawName).toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error("Only PDF, DOC, and DOCX resume files are permitted.");
  }

  if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Unsupported file MIME type. Upload a valid PDF or Word document.");
  }

  if (file.size <= 0) {
    throw new Error("Uploaded file is empty.");
  }

  if (file.size > config.maxResumeBytes) {
    throw new Error("Resume exceeds maximum allowed size of 5 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!hasValidMagicBytes(buffer, extension)) {
    throw new Error("File signature does not match a valid PDF, DOC, or DOCX document.");
  }

  const safeBase = rawName
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, ".")
    .slice(0, 80);

  const checksum = crypto.createHash("sha256").update(buffer).digest("hex");

  return {
    safeFileName: safeBase || `resume${extension}`,
    extension,
    mimeType:
      file.type ||
      (extension === ".pdf"
        ? "application/pdf"
        : extension === ".docx"
        ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        : "application/msword"),
    size: buffer.length,
    checksum,
    buffer
  };
}

function buildS3SignedHeaders(params: {
  method: "PUT" | "GET" | "DELETE";
  objectKey: string;
  payloadHash: string;
  contentType?: string;
}) {
  const config = getStorageConfig();
  const endpointUrl = config.s3Endpoint
    ? new URL(config.s3Endpoint)
    : new URL(`https://${config.s3Bucket}.s3.${config.s3Region}.amazonaws.com`);

  const usePathStyle = Boolean(config.s3Endpoint);
  const canonicalPath = usePathStyle
    ? `/${config.s3Bucket}/${params.objectKey}`
    : `/${params.objectKey}`;

  const targetUrl = `${endpointUrl.origin}${canonicalPath}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const host = endpointUrl.host;

  const headersMap: Record<string, string> = {
    host,
    "x-amz-content-sha256": params.payloadHash,
    "x-amz-date": amzDate
  };
  if (params.contentType) {
    headersMap["content-type"] = params.contentType;
  }

  const sortedKeys = Object.keys(headersMap).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headersMap[k]}\n`).join("");
  const signedHeaders = sortedKeys.join(";");

  const canonicalRequest = [
    params.method,
    canonicalPath,
    "",
    canonicalHeaders,
    signedHeaders,
    params.payloadHash
  ].join("\n");

  const scope = `${dateStamp}/${config.s3Region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    crypto.createHash("sha256").update(canonicalRequest).digest("hex")
  ].join("\n");

  const kDate = crypto
    .createHmac("sha256", `AWS4${config.s3SecretAccessKey}`)
    .update(dateStamp)
    .digest();
  const kRegion = crypto.createHmac("sha256", kDate).update(config.s3Region).digest();
  const kService = crypto.createHmac("sha256", kRegion).update("s3").digest();
  const kSigning = crypto.createHmac("sha256", kService).update("aws4_request").digest();
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${config.s3AccessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    url: targetUrl,
    headers: {
      ...headersMap,
      Authorization: authorization
    }
  };
}

export async function storePrivateResume(
  studentId: string,
  validated: ValidatedFile
): Promise<{ storageProvider: "LOCAL_PRIVATE" | "S3"; storageKey: string }> {
  const config = getStorageConfig();
  const uniqueId = crypto.randomUUID();
  const storageKey = `resumes/${studentId}/${uniqueId}${validated.extension}`;

  if (config.provider === "S3" && config.s3Bucket && config.s3AccessKeyId && config.s3SecretAccessKey) {
    const payloadHash = crypto.createHash("sha256").update(validated.buffer).digest("hex");
    const signed = buildS3SignedHeaders({
      method: "PUT",
      objectKey: storageKey,
      payloadHash,
      contentType: validated.mimeType
    });

    const res = await fetch(signed.url, {
      method: "PUT",
      headers: signed.headers,
      body: new Uint8Array(validated.buffer)
    });

    if (!res.ok) {
      throw new Error(`Private object storage upload failed (${res.status})`);
    }
    return { storageProvider: "S3", storageKey };
  }

  const root = getPrivateStorageRoot();
  const targetPath = path.resolve(root, storageKey);
  if (!targetPath.startsWith(root + path.sep)) {
    throw new Error("Invalid storage path");
  }

  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, validated.buffer);

  return { storageProvider: "LOCAL_PRIVATE", storageKey };
}

export async function readPrivateResume(
  storageProvider: string,
  storageKey: string
): Promise<Buffer> {
  if (storageProvider === "S3") {
    const emptyHash = crypto.createHash("sha256").update("").digest("hex");
    const signed = buildS3SignedHeaders({
      method: "GET",
      objectKey: storageKey,
      payloadHash: emptyHash
    });

    const res = await fetch(signed.url, { method: "GET", headers: signed.headers });
    if (!res.ok) {
      throw new Error("Resume file could not be retrieved from private storage.");
    }
    return Buffer.from(await res.arrayBuffer());
  }

  const root = getPrivateStorageRoot();
  const targetPath = path.resolve(root, storageKey);
  if (!targetPath.startsWith(root + path.sep)) {
    throw new Error("Access denied: invalid storage key.");
  }

  return fs.readFile(targetPath);
}

export async function deletePrivateResume(
  storageProvider: string,
  storageKey: string
): Promise<void> {
  if (storageProvider === "S3") {
    const emptyHash = crypto.createHash("sha256").update("").digest("hex");
    const signed = buildS3SignedHeaders({
      method: "DELETE",
      objectKey: storageKey,
      payloadHash: emptyHash
    });
    await fetch(signed.url, { method: "DELETE", headers: signed.headers }).catch(() => undefined);
    return;
  }

  const root = getPrivateStorageRoot();
  const targetPath = path.resolve(root, storageKey);
  if (targetPath.startsWith(root + path.sep)) {
    await fs.unlink(targetPath).catch(() => undefined);
  }
}
