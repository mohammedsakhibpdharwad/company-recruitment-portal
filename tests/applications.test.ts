import { describe, it, expect, vi, beforeEach } from "vitest";
import { signToken, AUTH_COOKIE_OPTIONS } from "../lib/auth";

const mockPrisma = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  platformSetting: { findUnique: vi.fn() },
  studentProfile: { findUnique: vi.fn(), count: vi.fn(), findMany: vi.fn() },
  recruiterProfile: { update: vi.fn(), count: vi.fn() },
  company: { update: vi.fn(), count: vi.fn() },
  university: { count: vi.fn() },
  jobPosting: { findUnique: vi.fn(), create: vi.fn(), count: vi.fn(), findMany: vi.fn() },
  jobApplication: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
    findMany: vi.fn()
  },
  jobReport: { count: vi.fn() },
  notification: { create: vi.fn() },
  auditLog: { create: vi.fn() }
}));

vi.mock("../lib/db", () => ({
  prisma: mockPrisma,
  checkDatabaseConnection: vi.fn(async () => true)
}));

import { POST as postApplication } from "../app/api/applications/route";
import { PATCH as patchApplication } from "../app/api/applications/[id]/route";
import { POST as postJob } from "../app/api/jobs/route";
import { GET as getAdminStats } from "../app/api/admin/stats/route";
import { PATCH as approveRecruiter } from "../app/api/admin/recruiters/[id]/route";

describe("SAKHINEX End-to-End Workflows & Role Authorization Tests", () => {
  const futureDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.platformSetting.findUnique.mockResolvedValue({ value: "false" });
  });

  function mockAuthStudent(id = "usr_stud_1", profileId = "stud_1", cgpa = 8.8, backlogs = 0) {
    mockPrisma.user.findUnique.mockResolvedValue({
      id,
      name: "Student Candidate",
      email: "student@uni.edu",
      role: "STUDENT",
      isActive: true,
      emailVerified: true,
      studentProfile: { id: profileId, universityId: "uni_1", universityName: "Uni" },
      recruiterProfile: null,
      coordinatorProfile: null
    });
    mockPrisma.studentProfile.findUnique.mockResolvedValue({
      id: profileId,
      userId: id,
      branch: "Computer Engineering",
      degree: "B.Tech",
      cgpa,
      backlogs,
      graduationYear: 2026,
      resumes: [{ id: "res_1" }]
    });
    return signToken({
      id,
      name: "Student Candidate",
      email: "student@uni.edu",
      role: "STUDENT",
      studentProfileId: profileId
    });
  }

  function mockAuthRecruiter(companyId = "comp_1", approvalStatus: "PENDING" | "APPROVED" = "APPROVED") {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "usr_rec_1",
      name: "Recruiter",
      email: "rec@company.com",
      role: "RECRUITER",
      isActive: true,
      emailVerified: true,
      studentProfile: null,
      recruiterProfile: {
        id: "rec_1",
        companyId,
        approvalStatus,
        company: { id: companyId, name: "CompanyOne" }
      },
      coordinatorProfile: null
    });
    return signToken({
      id: "usr_rec_1",
      name: "Recruiter",
      email: "rec@company.com",
      role: "RECRUITER",
      recruiterProfileId: "rec_1",
      companyId,
      companyName: "CompanyOne",
      approvalStatus
    });
  }

  it("rejects unauthenticated application submission", async () => {
    const req = new Request("http://localhost:3000/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "job_1" })
    });
    const res = await postApplication(req);
    expect(res.status).toBe(403);
  });

  it("prevents duplicate applications for the same student and job", async () => {
    const token = mockAuthStudent();
    mockPrisma.jobPosting.findUnique.mockResolvedValue({
      id: "job_1",
      minCgpa: 7.5,
      maxBacklogs: 0,
      eligibleBranches: "Computer Engineering",
      eligibleDegrees: "B.Tech",
      eligibleBatch: 2026,
      deadline: futureDate,
      status: "OPEN",
      recruiter: { userId: "usr_rec_1" },
      company: { name: "Acme" }
    });
    mockPrisma.jobApplication.findUnique.mockResolvedValue({ id: "existing_app" });

    const req = new Request("http://localhost:3000/api/applications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `${AUTH_COOKIE_OPTIONS.name}=${token}`
      },
      body: JSON.stringify({ jobId: "job_1" })
    });
    const res = await postApplication(req);
    expect(res.status).toBe(409);
  });

  it("rejects ineligible student on server side", async () => {
    const token = mockAuthStudent("usr_stud_2", "stud_2", 6.2, 1);
    mockPrisma.jobPosting.findUnique.mockResolvedValue({
      id: "job_1",
      minCgpa: 7.5,
      maxBacklogs: 0,
      eligibleBranches: "Computer Engineering",
      eligibleDegrees: "B.Tech",
      eligibleBatch: 2026,
      deadline: futureDate,
      status: "OPEN",
      recruiter: { userId: "usr_rec_1" },
      company: { name: "Acme" }
    });
    mockPrisma.jobApplication.findUnique.mockResolvedValue(null);

    const req = new Request("http://localhost:3000/api/applications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `${AUTH_COOKIE_OPTIONS.name}=${token}`
      },
      body: JSON.stringify({ jobId: "job_1" })
    });
    const res = await postApplication(req);
    expect(res.status).toBe(403);
  });

  it("allows eligible student to apply and withdraw own application, but not self-select", async () => {
    const token = mockAuthStudent();
    mockPrisma.jobPosting.findUnique.mockResolvedValue({
      id: "job_1",
      title: "SDE",
      minCgpa: 7.5,
      maxBacklogs: 0,
      eligibleBranches: "Computer Engineering",
      eligibleDegrees: "B.Tech",
      eligibleBatch: 2026,
      deadline: futureDate,
      status: "OPEN",
      recruiter: { userId: "usr_rec_1" },
      company: { name: "Acme" }
    });
    mockPrisma.jobApplication.findUnique.mockResolvedValue(null);
    mockPrisma.jobApplication.create.mockResolvedValue({
      id: "app_new",
      status: "APPLIED"
    });

    const applyRes = await postApplication(
      new Request("http://localhost:3000/api/applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `${AUTH_COOKIE_OPTIONS.name}=${token}`
        },
        body: JSON.stringify({ jobId: "job_1" })
      })
    );
    expect(applyRes.status).toBe(201);

    // Student cannot mark themselves SELECTED
    mockPrisma.jobApplication.findUnique.mockResolvedValue({
      id: "app_new",
      studentId: "stud_1",
      job: { companyId: "comp_1", title: "SDE", company: { name: "Acme" } },
      student: { userId: "usr_stud_1" }
    });
    const selfSelectRes = await patchApplication(
      new Request("http://localhost:3000/api/applications/app_new", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: `${AUTH_COOKIE_OPTIONS.name}=${token}`
        },
        body: JSON.stringify({ status: "SELECTED" })
      }),
      { params: Promise.resolve({ id: "app_new" }) }
    );
    expect(selfSelectRes.status).toBe(403);

    // Student can WITHDRAW
    mockPrisma.jobApplication.update.mockResolvedValue({ id: "app_new", status: "WITHDRAWN" });
    const withdrawRes = await patchApplication(
      new Request("http://localhost:3000/api/applications/app_new", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: `${AUTH_COOKIE_OPTIONS.name}=${token}`
        },
        body: JSON.stringify({ status: "WITHDRAWN" })
      }),
      { params: Promise.resolve({ id: "app_new" }) }
    );
    expect(withdrawRes.status).toBe(200);
  });

  it("blocks unapproved recruiters from posting jobs and prevents cross-company status updates", async () => {
    const pendingToken = mockAuthRecruiter("comp_1", "PENDING");
    const blockedPost = await postJob(
      new Request("http://localhost:3000/api/jobs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `${AUTH_COOKIE_OPTIONS.name}=${pendingToken}`
        },
        body: JSON.stringify({
          title: "Backend Engineer",
          role: "SDE",
          description: "Build scalable services with PostgreSQL",
          location: "Remote",
          salaryPackage: "15 LPA",
          minCgpa: 7.0,
          maxBacklogs: 0,
          eligibleBranches: "Computer Engineering",
          eligibleBatch: 2026,
          deadline: futureDate.toISOString()
        })
      })
    );
    expect(blockedPost.status).toBe(403);

    // Approved recruiter from comp_2 cannot update application belonging to comp_1
    const approvedComp2Token = mockAuthRecruiter("comp_2", "APPROVED");
    mockPrisma.jobApplication.findUnique.mockResolvedValue({
      id: "app_1",
      studentId: "stud_1",
      job: { companyId: "comp_1", title: "SDE", company: { name: "Comp1" } },
      student: { userId: "usr_stud_1" }
    });

    const crossCompanyPatch = await patchApplication(
      new Request("http://localhost:3000/api/applications/app_1", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: `${AUTH_COOKIE_OPTIONS.name}=${approvedComp2Token}`
        },
        body: JSON.stringify({ status: "REJECTED" })
      }),
      { params: Promise.resolve({ id: "app_1" }) }
    );
    expect(crossCompanyPatch.status).toBe(403);
  });

  it("enforces ADMIN authorization on admin stats and recruiter approvals", async () => {
    const studentToken = mockAuthStudent();
    const deniedStats = await getAdminStats(
      new Request("http://localhost:3000/api/admin/stats", {
        headers: { Cookie: `${AUTH_COOKIE_OPTIONS.name}=${studentToken}` }
      })
    );
    expect(deniedStats.status).toBe(403);

    // Now authenticate as ADMIN
    const adminToken = signToken({
      id: "usr_admin",
      name: "Admin",
      email: "admin@sakhinex.com",
      role: "ADMIN"
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "usr_admin",
      name: "Admin",
      email: "admin@sakhinex.com",
      role: "ADMIN",
      isActive: true,
      emailVerified: true,
      studentProfile: null,
      recruiterProfile: null,
      coordinatorProfile: null
    });
    mockPrisma.recruiterProfile.update.mockResolvedValue({
      id: "rec_1",
      userId: "usr_rec_1",
      approvalStatus: "APPROVED",
      company: { name: "Acme" }
    });

    const approvedRes = await approveRecruiter(
      new Request("http://localhost:3000/api/admin/recruiters/rec_1", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: `${AUTH_COOKIE_OPTIONS.name}=${adminToken}`
        },
        body: JSON.stringify({ approvalStatus: "APPROVED" })
      }),
      { params: Promise.resolve({ id: "rec_1" }) }
    );
    expect(approvedRes.status).toBe(200);
  });
});
