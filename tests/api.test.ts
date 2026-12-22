import { describe, it, expect, vi, beforeEach } from "vitest";

const mockPrisma = vi.hoisted(() => ({
  $queryRaw: vi.fn(async () => [{ "?column?": 1 }]),
  studentProfile: { count: vi.fn(async () => 0) },
  jobPosting: { count: vi.fn(async () => 0), findMany: vi.fn(async () => []) },
  jobApplication: { count: vi.fn(async () => 0) },
  contactInquiry: { create: vi.fn(async (args) => ({ id: "inq_1", ...args.data })) }
}));

vi.mock("../lib/db", () => ({
  prisma: mockPrisma,
  checkDatabaseConnection: vi.fn(async () => true)
}));

import { GET as getHealth } from "../app/api/health/route";
import { GET as getMetrics } from "../app/api/metrics/route";
import { GET as getJobs } from "../app/api/jobs/route";
import { POST as postContact } from "../app/api/contact/route";

describe("SAKHINEX Public API Integration Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/health returns SAKHINEX status and database info", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.service).toContain("SAKHINEX");
    expect(data.tagline).toBe("Your Career. Your Next.");
    expect(data.database.engine).toContain("PostgreSQL");
  });

  it("GET /api/metrics returns SAKHINEX Prometheus text exposition", async () => {
    const res = await getMetrics();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/plain");

    const text = await res.text();
    expect(text).toContain("# HELP sakhinex_http_requests_total");
    expect(text).toContain("# HELP sakhinex_applications_total");
  });

  it("GET /api/jobs returns structured array cleanly", async () => {
    const res = await getJobs(new Request("http://localhost:3000/api/jobs"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.jobs)).toBe(true);
  });

  it("POST /api/contact validates input and records inquiry", async () => {
    const badRes = await postContact(
      new Request("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "A", email: "bad", subject: "Hi", message: "short" })
      })
    );
    expect(badRes.status).toBe(400);

    const okRes = await postContact(
      new Request("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "University TPO",
          email: "tpo@university.edu",
          subject: "Campus Onboarding Inquiry",
          message: "We would like to onboard our engineering placement cell onto SAKHINEX."
        })
      })
    );
    expect(okRes.status).toBe(201);
  });
});
