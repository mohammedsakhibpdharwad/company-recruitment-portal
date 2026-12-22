import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import fs from "fs/promises";
import path from "path";
import { verifySameOrigin, sanitizeExternalUrl } from "../lib/security";
import { checkRateLimit, resetRateLimitsForTests } from "../lib/rate-limit";
import { validateResumeFile, storePrivateResume, readPrivateResume, deletePrivateResume } from "../lib/storage";
import { signToken, AUTH_COOKIE_OPTIONS } from "../lib/auth";

const mockPrisma = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  resume: { findUnique: vi.fn() },
  jobApplication: { findFirst: vi.fn() },
  auditLog: { create: vi.fn() }
}));

vi.mock("../lib/db", () => ({
  prisma: mockPrisma,
  checkDatabaseConnection: vi.fn(async () => true)
}));

import { GET as getResumeFile } from "../app/api/resumes/[id]/route";

describe("SAKHINEX Security Boundaries & Private Storage Tests", () => {
  const testStorageDir = path.resolve(process.cwd(), ".private_storage_test");

  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTests();
    process.env.PRIVATE_STORAGE_DIR = testStorageDir;
  });

  afterAll(async () => {
    delete process.env.PRIVATE_STORAGE_DIR;
    await fs.rm(testStorageDir, { recursive: true, force: true }).catch(() => undefined);
  });

  it("enforces CSRF origin checks on state-changing requests", () => {
    const evilReq = new Request("http://localhost:3000/api/jobs", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil-site.example"
      }
    });
    expect(verifySameOrigin(evilReq)).toBe(false);

    const validReq = new Request("http://localhost:3000/api/jobs", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000"
      }
    });
    expect(verifySameOrigin(validReq)).toBe(true);
  });

  it("sanitizes unsafe javascript: and data: URLs", () => {
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeExternalUrl("https://sakhinex.com/careers")).toBe("https://sakhinex.com/careers");
  });

  it("enforces sliding-window rate limits", () => {
    expect(checkRateLimit("test:ip", 2, 60000).allowed).toBe(true);
    expect(checkRateLimit("test:ip", 2, 60000).allowed).toBe(true);
    const blocked = checkRateLimit("test:ip", 2, 60000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("validates resume magic bytes and stores privately outside public/", async () => {
    const fakePdf = new File(["<html>not a pdf</html>"], "malicious.pdf", {
      type: "application/pdf"
    });
    await expect(validateResumeFile(fakePdf)).rejects.toThrow("File signature");

    const validPdfBytes = Buffer.from("%PDF-1.4\n%SAKHINEX valid resume bytes\n");
    const validFile = new File([validPdfBytes], "candidate_resume.pdf", {
      type: "application/pdf"
    });
    const validated = await validateResumeFile(validFile);
    const stored = await storePrivateResume("stud_1", validated);

    expect(stored.storageKey).not.toContain("public");
    const readBack = await readPrivateResume(stored.storageProvider, stored.storageKey);
    expect(readBack.toString("utf8")).toContain("%PDF-1.4");

    await deletePrivateResume(stored.storageProvider, stored.storageKey);
  });

  it("protects private resumes against IDOR by unauthorized recruiters or other students", async () => {
    const validPdfBytes = Buffer.from("%PDF-1.4\n%Private Resume\n");
    const validated = await validateResumeFile(
      new File([validPdfBytes], "cv.pdf", { type: "application/pdf" })
    );
    const stored = await storePrivateResume("stud_owner", validated);

    mockPrisma.resume.findUnique.mockResolvedValue({
      id: "res_1",
      studentId: "stud_owner",
      fileName: "cv.pdf",
      mimeType: "application/pdf",
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      student: { id: "stud_owner", universityId: "uni_1" }
    });

    // Unauthenticated -> 401
    const unauthRes = await getResumeFile(
      new Request("http://localhost:3000/api/resumes/res_1"),
      { params: Promise.resolve({ id: "res_1" }) }
    );
    expect(unauthRes.status).toBe(401);

    // Other student -> 403
    const otherStudentToken = signToken({
      id: "usr_other",
      name: "Other",
      email: "other@edu",
      role: "STUDENT",
      studentProfileId: "stud_other"
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "usr_other",
      name: "Other",
      email: "other@edu",
      role: "STUDENT",
      isActive: true,
      emailVerified: true,
      studentProfile: { id: "stud_other", universityId: null, universityName: "" },
      recruiterProfile: null,
      coordinatorProfile: null
    });
    const otherRes = await getResumeFile(
      new Request("http://localhost:3000/api/resumes/res_1", {
        headers: { Cookie: `${AUTH_COOKIE_OPTIONS.name}=${otherStudentToken}` }
      }),
      { params: Promise.resolve({ id: "res_1" }) }
    );
    expect(otherRes.status).toBe(403);

    // Recruiter of a company student NEVER applied to -> 403
    const recToken = signToken({
      id: "usr_rec_other",
      name: "Recruiter",
      email: "rec@other.com",
      role: "RECRUITER",
      recruiterProfileId: "rec_other",
      companyId: "comp_other",
      approvalStatus: "APPROVED"
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "usr_rec_other",
      name: "Recruiter",
      email: "rec@other.com",
      role: "RECRUITER",
      isActive: true,
      emailVerified: true,
      studentProfile: null,
      recruiterProfile: {
        id: "rec_other",
        companyId: "comp_other",
        approvalStatus: "APPROVED",
        company: { id: "comp_other", name: "OtherCo" }
      },
      coordinatorProfile: null
    });
    mockPrisma.jobApplication.findFirst.mockResolvedValue(null);

    const recBlocked = await getResumeFile(
      new Request("http://localhost:3000/api/resumes/res_1", {
        headers: { Cookie: `${AUTH_COOKIE_OPTIONS.name}=${recToken}` }
      }),
      { params: Promise.resolve({ id: "res_1" }) }
    );
    expect(recBlocked.status).toBe(403);

    // Recruiter of company student DID apply to -> 200
    mockPrisma.jobApplication.findFirst.mockResolvedValue({ id: "app_1" });
    const recAllowed = await getResumeFile(
      new Request("http://localhost:3000/api/resumes/res_1", {
        headers: { Cookie: `${AUTH_COOKIE_OPTIONS.name}=${recToken}` }
      }),
      { params: Promise.resolve({ id: "res_1" }) }
    );
    expect(recAllowed.status).toBe(200);
    expect(recAllowed.headers.get("X-Content-Type-Options")).toBe("nosniff");

    await deletePrivateResume(stored.storageProvider, stored.storageKey);
  });
});
