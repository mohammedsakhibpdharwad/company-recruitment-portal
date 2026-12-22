"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Briefcase,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Send,
  Flag,
  Globe,
  Bookmark,
  FileText
} from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { useToast } from "@/components/ToastProvider";
import { JobPostingData, ResumeData, SessionUser } from "@/lib/types";

interface JobDetailExtended extends JobPostingData {
  companyDescription?: string | null;
}

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const jobId = params?.id;
  const { showToast } = useToast();

  const [job, setJob] = useState<JobDetailExtended | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [coverNote, setCoverNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const loadJob = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    try {
      const [jobRes, meRes] = await Promise.all([
        fetch(`/api/jobs/${jobId}`),
        fetch("/api/auth/me")
      ]);

      if (jobRes.ok) {
        const jData = await jobRes.json();
        setJob(jData.job);
      }

      if (meRes.ok) {
        const mData = await meRes.json();
        if (mData.authenticated && mData.user) {
          setUser(mData.user);
          if (mData.user.role === "STUDENT") {
            const rRes = await fetch("/api/resumes");
            if (rRes.ok) {
              const rData = await rRes.json();
              const list: ResumeData[] = rData.resumes || [];
              setResumes(list);
              const def = list.find((r) => r.isDefault) || list[0];
              if (def) setSelectedResumeId(def.id);
            }
          }
        }
      }
    } catch {
      showToast("Unable to load job details.", "error");
    } finally {
      setLoading(false);
    }
  }, [jobId, showToast]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setApplying(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          resumeId: selectedResumeId || null,
          coverNote
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Application submitted successfully!", "success");
        loadJob();
      } else {
        showToast(data.error || data.summary || "Unable to submit application", "error");
      }
    } catch {
      showToast("Network error submitting application", "error");
    } finally {
      setApplying(false);
    }
  };

  const handleSave = async () => {
    if (!job) return;
    const res = await fetch("/api/saved-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: job.id })
    });
    const data = await res.json();
    if (res.ok) {
      setJob({ ...job, isSaved: data.saved });
      showToast(data.saved ? "Job saved" : "Removed from saved jobs", "success");
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setSubmittingReport(true);
    try {
      const res = await fetch(`/api/jobs/${job.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason, details: reportDetails })
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Report submitted to moderators.", "success");
        setReportOpen(false);
        setReportReason("");
        setReportDetails("");
      } else {
        showToast(data.error || "Unable to submit report", "error");
      }
    } catch {
      showToast("Network error submitting report", "error");
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0A1628] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Opportunities
        </Link>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse space-y-4">
            <div className="h-6 w-48 bg-slate-200 rounded" />
            <div className="h-8 w-2/3 bg-slate-200 rounded" />
            <div className="h-32 w-full bg-slate-100 rounded" />
          </div>
        ) : !job ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
            <h1 className="text-2xl font-bold text-[#0A1628]">Opportunity Not Found</h1>
            <p className="text-sm text-slate-600">
              This job posting may have been closed or removed.
            </p>
            <Link
              href="/jobs"
              className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Browse Open Roles
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Main Content */}
            <div className="lg:col-span-2 space-y-6">
              <section className="sx-card p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                      <Building2 className="w-4 h-4" />
                      <span>{job.companyName}</span>
                      {job.companyVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      )}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A1628] mt-2">
                      {job.title}
                    </h1>
                    <p className="text-sm text-slate-500 font-medium mt-1">{job.role}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      {job.employmentType.replace(/_/g, " ")}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        job.status === "OPEN"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-sm text-slate-600 pt-2 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                    <Briefcase className="w-4 h-4" />
                    {job.employmentType === "INTERNSHIP" && job.stipend
                      ? job.stipend
                      : job.salaryPackage}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {job.location} ({job.workMode})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    Deadline: {new Date(job.deadline).toLocaleDateString()}
                  </span>
                </div>
              </section>

              <section className="sx-card p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-[#0A1628] mb-2">Role Overview</h2>
                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {job.description}
                  </p>
                </div>

                {job.responsibilities && (
                  <div>
                    <h2 className="text-lg font-bold text-[#0A1628] mb-2">Responsibilities</h2>
                    <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {job.responsibilities}
                    </p>
                  </div>
                )}

                {job.requiredSkills && (
                  <div>
                    <h2 className="text-lg font-bold text-[#0A1628] mb-2">Required Skills</h2>
                    <div className="flex flex-wrap gap-2">
                      {job.requiredSkills
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .map((skill) => (
                          <span
                            key={skill}
                            className="px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                    </div>
                  </div>
                )}

                <div>
                  <h2 className="text-lg font-bold text-[#0A1628] mb-3">
                    Eligibility Requirements
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-xs text-slate-500">Minimum CGPA</div>
                      <div className="font-bold text-[#0A1628]">{job.minCgpa.toFixed(1)} / 10.0</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-xs text-slate-500">Maximum Active Backlogs</div>
                      <div className="font-bold text-[#0A1628]">{job.maxBacklogs}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-xs text-slate-500">Eligible Batch</div>
                      <div className="font-bold text-[#0A1628]">Class of {job.eligibleBatch}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-xs text-slate-500">Openings</div>
                      <div className="font-bold text-[#0A1628]">{job.openingsCount}</div>
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-slate-600">
                    <strong>Eligible Branches:</strong> {job.eligibleBranches.join(", ")}
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    <strong>Eligible Degrees:</strong> {job.eligibleDegrees.join(", ")}
                  </div>
                </div>
              </section>
            </div>

            {/* Right Sidebar: Eligibility & Apply */}
            <aside className="space-y-6">
              <div className="sx-card p-6 space-y-5">
                <h2 className="text-lg font-bold text-[#0A1628]">Application Action</h2>

                {!user ? (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                      Sign in with your student account to verify your eligibility and apply.
                    </p>
                    <Link
                      href="/login"
                      className="block w-full text-center px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                    >
                      Sign In to Apply
                    </Link>
                    <Link
                      href="/register?role=STUDENT"
                      className="block w-full text-center px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold"
                    >
                      Create Student Account
                    </Link>
                  </div>
                ) : user.role !== "STUDENT" ? (
                  <p className="text-sm text-slate-600">
                    Signed in as <strong>{user.role}</strong>. Applications are restricted to
                    student candidate accounts.
                  </p>
                ) : job.hasApplied ? (
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-sm flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold">Already Applied</div>
                        <div className="text-xs mt-0.5">
                          Current status:{" "}
                          <strong>{job.applicationStatus?.replace(/_/g, " ")}</strong>
                        </div>
                      </div>
                    </div>
                    <Link
                      href="/dashboard/student"
                      className="block w-full text-center px-4 py-2.5 rounded-xl bg-[#0A1628] text-white text-sm font-semibold"
                    >
                      Track in Student Dashboard
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {job.userEligibility && (
                      <div className="space-y-2.5">
                        <div
                          className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                            job.userEligibility.isEligible
                              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                              : "bg-rose-50 border-rose-200 text-rose-900"
                          }`}
                        >
                          {job.userEligibility.isEligible ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                          <span className="font-medium">{job.userEligibility.summary}</span>
                        </div>

                        <div className="space-y-1.5">
                          {job.userEligibility.criteria.map((c) => (
                            <div
                              key={c.criterion}
                              className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100"
                            >
                              <span className="text-slate-700 font-medium">{c.name}</span>
                              <span
                                className={
                                  c.passed
                                    ? "text-emerald-700 font-semibold"
                                    : "text-rose-600 font-semibold"
                                }
                              >
                                {c.passed ? "Passed" : "Failed"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleApply} className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Attach Private Resume
                        </label>
                        {resumes.length === 0 ? (
                          <div className="text-xs text-slate-500 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                            No resume uploaded yet.{" "}
                            <Link
                              href="/dashboard/student"
                              className="text-blue-600 font-semibold underline"
                            >
                              Upload in dashboard
                            </Link>
                          </div>
                        ) : (
                          <select
                            value={selectedResumeId}
                            onChange={(e) => setSelectedResumeId(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                          >
                            {resumes.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.title} ({r.fileName})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Cover Note (Optional)
                        </label>
                        <textarea
                          rows={3}
                          value={coverNote}
                          onChange={(e) => setCoverNote(e.target.value)}
                          placeholder="Briefly share why you are a great fit..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={!job.userEligibility?.isEligible || applying}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Send className="w-4 h-4" />
                          <span>{applying ? "Submitting..." : "Submit Application"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSave}
                          aria-label="Save job"
                          className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700"
                        >
                          <Bookmark className={`w-4 h-4 ${job.isSaved ? "fill-blue-600 text-blue-600" : ""}`} />
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {user && (
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 pt-2 border-t border-slate-100"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report this job posting</span>
                  </button>
                )}
              </div>

              {/* Company Info Card */}
              <div className="sx-card p-6 space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  About the Company
                </h3>
                <div className="text-base font-bold text-[#0A1628]">{job.companyName}</div>
                {job.companyIndustry && (
                  <div className="text-xs text-slate-500">{job.companyIndustry}</div>
                )}
                {job.companyDescription && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {job.companyDescription}
                  </p>
                )}
                {job.companyWebsite && (
                  <a
                    href={job.companyWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Visit Company Website</span>
                  </a>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-[#0A1628]">
              <FileText className="w-5 h-5 text-rose-600" />
              <h3 className="text-lg font-bold">Report Job Posting</h3>
            </div>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
                <input
                  type="text"
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="e.g. Misleading salary, suspicious link, duplicate post"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional Details
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
                >
                  {submittingReport ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
}
