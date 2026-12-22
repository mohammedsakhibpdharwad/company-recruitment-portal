import { describe, it, expect } from "vitest";
import { evaluateEligibility } from "../lib/eligibility";

describe("SAKHINEX Eligibility Engine Tests", () => {
  const futureDeadline = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();
  const pastDeadline = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();

  const standardJob = {
    minCgpa: 7.5,
    maxBacklogs: 0,
    eligibleBranches: "Computer Engineering, Information Technology, Data Science",
    eligibleDegrees: "B.Tech, B.E., MCA",
    eligibleBatch: 2026,
    deadline: futureDeadline,
    status: "OPEN"
  };

  it("marks fully qualified student as eligible with all criteria passed", () => {
    const student = {
      branch: "Computer Engineering",
      degree: "B.Tech",
      cgpa: 8.5,
      backlogs: 0,
      graduationYear: 2026
    };

    const result = evaluateEligibility(student, standardJob);
    expect(result.isEligible).toBe(true);
    expect(result.criteria.every((c) => c.passed)).toBe(true);
    expect(result.summary).toContain("fully eligible");
  });

  it("marks student ineligible if CGPA is below threshold", () => {
    const result = evaluateEligibility(
      { branch: "Computer Engineering", degree: "B.Tech", cgpa: 7.2, backlogs: 0, graduationYear: 2026 },
      standardJob
    );
    expect(result.isEligible).toBe(false);
    expect(result.criteria.find((c) => c.criterion === "CGPA")?.passed).toBe(false);
  });

  it("marks student ineligible if active backlogs exceed maximum allowed", () => {
    const result = evaluateEligibility(
      { branch: "Computer Engineering", degree: "B.Tech", cgpa: 8.2, backlogs: 1, graduationYear: 2026 },
      standardJob
    );
    expect(result.isEligible).toBe(false);
    expect(result.criteria.find((c) => c.criterion === "BACKLOGS")?.passed).toBe(false);
  });

  it("marks student ineligible if branch does not match", () => {
    const result = evaluateEligibility(
      { branch: "Civil Engineering", degree: "B.Tech", cgpa: 9.0, backlogs: 0, graduationYear: 2026 },
      standardJob
    );
    expect(result.isEligible).toBe(false);
    expect(result.criteria.find((c) => c.criterion === "BRANCH")?.passed).toBe(false);
  });

  it("marks student ineligible if degree does not match", () => {
    const result = evaluateEligibility(
      { branch: "Computer Engineering", degree: "B.Sc", cgpa: 9.0, backlogs: 0, graduationYear: 2026 },
      standardJob
    );
    expect(result.isEligible).toBe(false);
    expect(result.criteria.find((c) => c.criterion === "DEGREE")?.passed).toBe(false);
  });

  it("marks student ineligible if graduation batch year differs", () => {
    const result = evaluateEligibility(
      { branch: "Computer Engineering", degree: "B.Tech", cgpa: 8.5, backlogs: 0, graduationYear: 2025 },
      standardJob
    );
    expect(result.isEligible).toBe(false);
    expect(result.criteria.find((c) => c.criterion === "GRADUATION_YEAR")?.passed).toBe(false);
  });

  it("marks opening ineligible if deadline has passed or status is CLOSED", () => {
    const expired = evaluateEligibility(
      { branch: "Computer Engineering", degree: "B.Tech", cgpa: 8.5, backlogs: 0, graduationYear: 2026 },
      { ...standardJob, deadline: pastDeadline }
    );
    expect(expired.isEligible).toBe(false);
    expect(expired.criteria.find((c) => c.criterion === "DEADLINE")?.passed).toBe(false);

    const closed = evaluateEligibility(
      { branch: "Computer Engineering", degree: "B.Tech", cgpa: 8.5, backlogs: 0, graduationYear: 2026 },
      { ...standardJob, status: "CLOSED" }
    );
    expect(closed.isEligible).toBe(false);
    expect(closed.criteria.find((c) => c.criterion === "STATUS")?.passed).toBe(false);
  });
});
