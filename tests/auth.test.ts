import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  validatePasswordStrength
} from "../lib/auth";
import { resetRateLimitsForTests } from "../lib/rate-limit";
import { SessionUser } from "../lib/types";

const mockPrisma = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn()
  },
  auditLog: {
    create: vi.fn()
  },
  $transaction: vi.fn()
}));

vi.mock("../lib/db", () => ({
  prisma: mockPrisma,
  checkDatabaseConnection: vi.fn(async () => true)
}));

import { POST as postLogin } from "../app/api/auth/login/route";
import { POST as postRegister } from "../app/api/auth/register/route";

describe("SAKHINEX Authentication & Security Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTests();
  });

  it("hashes passwords with bcrypt and verifies correctly", async () => {
    const raw = "SecureStudent@2026";
    const hash = await hashPassword(raw);

    expect(hash).not.toBe(raw);
    expect(hash.startsWith("$2")).toBe(true);
    expect(await verifyPassword(raw, hash)).toBe(true);
    expect(await verifyPassword("WrongPass@123", hash)).toBe(false);
  });

  it("enforces password strength rules", () => {
    expect(validatePasswordStrength("short").valid).toBe(false);
    expect(validatePasswordStrength("alllowercase1").valid).toBe(false);
    expect(validatePasswordStrength("ALLUPPERCASE1").valid).toBe(false);
    expect(validatePasswordStrength("NoNumbersHere").valid).toBe(false);
    expect(validatePasswordStrength("ValidPass1").valid).toBe(true);
  });

  it("signs and verifies JWT tokens and rejects tampered tokens", () => {
    const mockUser: SessionUser = {
      id: "usr_stud_100",
      name: "Candidate Name",
      email: "candidate@university.edu",
      role: "STUDENT",
      studentProfileId: "stud_100"
    };

    const token = signToken(mockUser);
    expect(token.split(".")).toHaveLength(3);

    const decoded = verifyToken(token);
    expect(decoded?.id).toBe(mockUser.id);
    expect(decoded?.role).toBe("STUDENT");

    expect(verifyToken("eyJh.invalidPayload.invalidSignature")).toBeNull();
  });

  it("rejects hardcoded demo password bypasses on login", async () => {
    const realHash = await hashPassword("MyUniqueRealPass9");
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      name: "User",
      email: "user@example.com",
      password: realHash,
      role: "STUDENT",
      isActive: true,
      emailVerified: true,
      studentProfile: { id: "sp1", universityId: null, universityName: "" },
      recruiterProfile: null,
      coordinatorProfile: null
    });

    const req = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "user@example.com", password: "Password@123" })
    });

    const res = await postLogin(req);
    expect(res.status).toBe(401);
  });

  it("blocks suspended users on login", async () => {
    const realHash = await hashPassword("MyUniqueRealPass9");
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      name: "Suspended User",
      email: "suspended@example.com",
      password: realHash,
      role: "STUDENT",
      isActive: false,
      emailVerified: true,
      studentProfile: null,
      recruiterProfile: null,
      coordinatorProfile: null
    });

    const req = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "suspended@example.com", password: "MyUniqueRealPass9" })
    });

    const res = await postLogin(req);
    expect(res.status).toBe(403);
  });

  it("strictly forbids public ADMIN registration", async () => {
    const req = new Request("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Attacker",
        email: "attacker@example.com",
        password: "ValidPassword1",
        role: "ADMIN"
      })
    });

    const res = await postRegister(req);
    expect(res.status).toBe(400);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });
});
