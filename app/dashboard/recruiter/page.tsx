"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Calendar,
  Building2,
  Settings,
  PlusCircle,
  Edit,
  Trash2,
  Power,
  Download,
  ShieldCheck,
  AlertTriangle,
  Save
} from "lucide-react";
import { DashboardShell, NavItem } from "@/components/DashboardShell";
import { PasswordSettingsCard } from "@/components/PasswordSettingsCard";
import { ConfirmModal } from "@/components/ConfirmModal";
import { JobFormModal } from "@/components/recruiter/JobFormModal";
import { InterviewModal } from "@/components/recruiter/InterviewModal";
import { useToast } from "@/components/ToastProvider";
import {
  JobApplicationData,
  JobPostingData,
  NotificationData,
  RecruiterProfileData,
  SessionUser
} from "@/lib/types";

interface InterviewRow {
  id: string;
  title: string;
  roundName: string;
  scheduledAt: string;
  durationMinutes: number;
  mode: string;
  meetingLink?: string | null;
  status: string;
  studentName: string;
  jobTitle: string;
}

export default function RecruiterDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState<RecruiterProfileData | null>(null);
  const [jobs, setJobs] = useState<JobPostingData[]>([]);
  const [applications, setApplications] = useState<JobApplicationData[]>([]);
  const [interviews, setInterviews] = useState<InterviewRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);

  // Filters
  const [appSearch, setAppSearch] = useState("");
  const [appStatusFilter, setAppStatusFilter] = useState("ALL");
  const [appJobFilter, setAppJobFilter] = useState("ALL");
  const [minCgpaFilter, setMinCgpaFilter] = useState("");

  // Modals
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobPostingData | null>(null);
  const [deleteJobTarget, setDeleteJobTarget] = useState<JobPostingData | null>(null);
  const [interviewAppTarget, setInterviewAppTarget] = useState<JobApplicationData | null>(null);

  // Application inline edits
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  // Company profile form
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");
  const [headquarters, setHeadquarters] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [description, setDescription] = useState("");
  const [designation, setDesignation] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.authenticated || !meData.user) {
        router.push("/login");
        return;
      }
      if (meData.user.role !== "RECRUITER") {
        router.push("/dashboard");
        return;
      }

      setUser(meData.user);
      const prof: RecruiterProfileData | null = meData.user.profile || null;
      setProfile(prof);
      if (prof) {
        setDesignation(prof.designation || "");
        setCompanyName(prof.company?.name || "");
        setIndustry(prof.company?.industry || "");
        setWebsite(prof.company?.website || "");
        setHeadquarters(prof.company?.headquarters || "");
        setCompanySize(prof.company?.companySize || "");
        setDescription(prof.company?.description || "");
      }

      const [jobsRes, appsRes, ivRes, notifRes] = await Promise.all([
        fetch("/api/jobs?mine=true"),
        fetch("/api/applications"),
        fetch("/api/interviews"),
        fetch("/api/notifications")
      ]);

      if (jobsRes.ok) {
        const d = await jobsRes.json();
        setJobs(d.jobs || []);
      }
      if (appsRes.ok) {
        const d = await appsRes.json();
        const list: JobApplicationData[] = d.applications || [];
        setApplications(list);
        const fb: Record<string, string> = {};
        const notes: Record<string, string> = {};
        for (const a of list) {
          fb[a.id] = a.feedback || "";
          notes[a.id] = a.internalNotes || "";
        }
        setFeedbackMap(fb);
        setNotesMap(notes);
      }
      if (ivRes.ok) {
        const d = await ivRes.json();
        setInterviews(d.interviews || []);
      }
      if (notifRes.ok) {
        const d = await notifRes.json();
        setNotifications(d.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleJobStatus = async (job: JobPostingData) => {
    const nextStatus = job.status === "OPEN" ? "CLOSED" : "OPEN";
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus })
    });
    if (res.ok) {
      showToast(`Job status changed to ${nextStatus}.`, "success");
      loadAll();
    } else {
      const data = await res.json();
      showToast(data.error || "Unable to update job status.", "error");
    }
  };

  const handleDeleteJob = async () => {
    if (!deleteJobTarget) return;
    const res = await fetch(`/api/jobs/${deleteJobTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Job posting deleted.", "success");
      setDeleteJobTarget(null);
      loadAll();
    } else {
      showToast("Failed to delete job.", "error");
    }
  };

  const handleUpdateApplicationStatus = async (appId: string, status: string) => {
    const res = await fetch(`/api/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        feedback: feedbackMap[appId] ?? "",
        internalNotes: notesMap[appId] ?? ""
      })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`Updated candidate to ${status.replace(/_/g, " ")}.`, "success");
      loadAll();
    } else {
      showToast(data.error || "Unable to update application.", "error");
    }
  };

  const handleSaveCompanyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designation,
          companyName,
          industry,
          website: website || null,
          headquarters: headquarters || null,
          companySize: companySize || null,
          description: description || null
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Company & recruiter profile updated.", "success");
        loadAll();
      } else {
        showToast(data.error || "Unable to save company profile.", "error");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading recruiter dashboard...
      </div>
    );
  }

  const isApproved = profile?.approvalStatus === "APPROVED";

  const filteredApps = applications.filter((a) => {
    const matchStatus = appStatusFilter === "ALL" || a.status === appStatusFilter;
    const matchJob = appJobFilter === "ALL" || a.jobId === appJobFilter;
    const matchCgpa = !minCgpaFilter || a.cgpa >= parseFloat(minCgpaFilter);
    const q = appSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      a.studentName.toLowerCase().includes(q) ||
      a.branch.toLowerCase().includes(q) ||
      a.skills.toLowerCase().includes(q);
    return matchStatus && matchJob && matchCgpa && matchSearch;
  });

  const navItems: NavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "jobs", label: "Job Postings", icon: Briefcase, badge: jobs.length },
    { id: "applicants", label: "Applicants", icon: Users, badge: applications.length },
    { id: "interviews", label: "Interviews", icon: Calendar, badge: interviews.length },
    { id: "company", label: "Company Profile", icon: Building2 },
    { id: "settings", label: "Account Settings", icon: Settings }
  ];

  return (
    <DashboardShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={notifications}
      onRefreshNotifications={loadAll}
    >
      {!isApproved && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">
              Recruiter Account Status: {profile?.approvalStatus || "PENDING"}
            </div>
            <p className="mt-0.5">
              An administrator must approve your recruiter account before you can publish new job
              or internship postings. You can complete your company profile in the meantime.
            </p>
          </div>
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Active Job Postings</div>
              <div className="text-2xl font-extrabold text-[#0A1628] mt-1">
                {jobs.filter((j) => j.status === "OPEN").length}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Total Applicants</div>
              <div className="text-2xl font-extrabold text-blue-600 mt-1">
                {applications.length}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Shortlisted / Interview</div>
              <div className="text-2xl font-extrabold text-[#0A1628] mt-1">
                {
                  applications.filter(
                    (a) => a.status === "SHORTLISTED" || a.status === "INTERVIEW_SCHEDULED"
                  ).length
                }
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Selected Candidates</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                {applications.filter((a) => a.status === "SELECTED").length}
              </div>
            </div>
          </div>

          <div className="sx-card p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#0A1628]">
                  {profile?.company?.name || user.companyName}
                </h2>
                {profile?.company?.verificationStatus === "VERIFIED" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Company
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Organization-scoped hiring workspace. You only manage roles and applicants for your
                company.
              </p>
            </div>

            {isApproved && (
              <button
                type="button"
                onClick={() => {
                  setEditingJob(null);
                  setJobModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <PlusCircle className="w-4 h-4" />
                Post New Role
              </button>
            )}
          </div>
        </div>
      )}

      {activeTab === "jobs" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0A1628]">Organization Job &amp; Internship Postings</h2>
            <button
              type="button"
              disabled={!isApproved}
              onClick={() => {
                setEditingJob(null);
                setJobModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              <PlusCircle className="w-4 h-4" />
              Create Posting
            </button>
          </div>

          {jobs.length === 0 ? (
            <div className="sx-card p-10 text-center text-sm text-slate-500">
              No job postings created yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {jobs.map((job) => (
                <div key={job.id} className="sx-card p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-blue-700">
                          {job.employmentType.replace(/_/g, " ")} • {job.workMode}
                        </span>
                        <h3 className="text-base font-bold text-[#0A1628] mt-0.5">{job.title}</h3>
                        <p className="text-xs text-slate-500">
                          {job.location} • {job.salaryPackage}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          job.status === "OPEN"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>
                    <div className="mt-3 text-xs text-slate-600">
                      Applicants: <strong>{job.applicationCount || 0}</strong> • Deadline:{" "}
                      {new Date(job.deadline).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingJob(job);
                        setJobModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      <Edit className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleJobStatus(job)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      <Power className="w-3.5 h-3.5" />
                      {job.status === "OPEN" ? "Close" : "Reopen"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteJobTarget(job)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "applicants" && (
        <div className="space-y-5">
          <div className="sx-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <input
              type="text"
              value={appSearch}
              onChange={(e) => setAppSearch(e.target.value)}
              placeholder="Search candidate, branch, or skill..."
              className="px-3 py-2 rounded-xl border border-slate-200"
            />
            <select
              value={appJobFilter}
              onChange={(e) => setAppJobFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option value="ALL">All Job Postings</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
            <select
              value={appStatusFilter}
              onChange={(e) => setAppStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPLIED">Applied</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
              <option value="SELECTED">Selected</option>
              <option value="REJECTED">Rejected</option>
            </select>
            <input
              type="number"
              step="0.1"
              min={0}
              max={10}
              value={minCgpaFilter}
              onChange={(e) => setMinCgpaFilter(e.target.value)}
              placeholder="Min CGPA filter"
              className="px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          {filteredApps.length === 0 ? (
            <div className="sx-card p-10 text-center text-sm text-slate-500">
              No candidate applications match your filters.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredApps.map((app) => (
                <div key={app.id} className="sx-card p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-[#0A1628]">{app.studentName}</h3>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {app.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {app.studentEmail} • Applied for <strong>{app.jobTitle}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {app.resumeId && (
                        <a
                          href={`/api/resumes/${app.resumeId}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0A1628] hover:bg-blue-700 text-white text-xs font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Resume
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setInterviewAppTarget(app)}
                        disabled={!isApproved}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 disabled:opacity-50"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Schedule Interview
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-slate-500">Branch</div>
                      <div className="font-bold text-[#0A1628]">{app.branch}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-slate-500">CGPA</div>
                      <div className="font-bold text-emerald-700">{app.cgpa.toFixed(2)}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-slate-500">Backlogs</div>
                      <div className="font-bold text-[#0A1628]">{app.backlogs}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-slate-500">Batch</div>
                      <div className="font-bold text-[#0A1628]">{app.graduationYear}</div>
                    </div>
                  </div>

                  {app.skills && (
                    <div className="text-xs text-slate-600">
                      <strong>Skills:</strong> {app.skills}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Candidate Feedback (Visible to Student)
                      </label>
                      <input
                        type="text"
                        value={feedbackMap[app.id] || ""}
                        onChange={(e) =>
                          setFeedbackMap((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        placeholder="Share constructive interview or review feedback"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Internal Recruitment Notes (Private to Org)
                      </label>
                      <input
                        type="text"
                        value={notesMap[app.id] || ""}
                        onChange={(e) =>
                          setNotesMap((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        placeholder="Internal evaluation score or panel notes"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {[
                      { s: "UNDER_REVIEW", label: "Under Review" },
                      { s: "SHORTLISTED", label: "Shortlist" },
                      { s: "SELECTED", label: "Select / Offer" },
                      { s: "REJECTED", label: "Reject" }
                    ].map((btn) => (
                      <button
                        key={btn.s}
                        type="button"
                        disabled={!isApproved}
                        onClick={() => handleUpdateApplicationStatus(app.id, btn.s)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          btn.s === "SELECTED"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                            : btn.s === "REJECTED"
                            ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "interviews" && (
        <div className="space-y-4">
          {interviews.length === 0 ? (
            <div className="sx-card p-10 text-center text-sm text-slate-500">
              No interviews scheduled yet. Schedule one from the Applicants tab.
            </div>
          ) : (
            interviews.map((iv) => (
              <div key={iv.id} className="sx-card p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-blue-700">{iv.roundName}</div>
                  <h3 className="text-base font-bold text-[#0A1628]">{iv.studentName}</h3>
                  <p className="text-xs text-slate-500">
                    {iv.jobTitle} • {new Date(iv.scheduledAt).toLocaleString()} ({iv.durationMinutes}{" "}
                    min • {iv.mode})
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {iv.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "company" && (
        <form onSubmit={handleSaveCompanyProfile} className="sx-card p-6 max-w-3xl space-y-4 text-sm">
          <h2 className="text-lg font-bold text-[#0A1628]">Company &amp; Recruiter Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Industry</label>
              <input
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Your Designation
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Website</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Headquarters
              </label>
              <input
                type="text"
                value={headquarters}
                onChange={(e) => setHeadquarters(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Size
              </label>
              <input
                type="text"
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value)}
                placeholder="e.g. 50-200 employees"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Company Overview
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Save className="w-4 h-4" />
            <span>{savingProfile ? "Saving..." : "Save Company Profile"}</span>
          </button>
        </form>
      )}

      {activeTab === "settings" && <PasswordSettingsCard />}

      <JobFormModal
        isOpen={jobModalOpen}
        editingJob={editingJob}
        onClose={() => setJobModalOpen(false)}
        onSaved={loadAll}
      />

      <InterviewModal
        application={interviewAppTarget}
        onClose={() => setInterviewAppTarget(null)}
        onScheduled={loadAll}
      />

      <ConfirmModal
        isOpen={Boolean(deleteJobTarget)}
        title="Delete Job Posting"
        description={`Delete "${deleteJobTarget?.title}"? Existing applications for this role will also be removed.`}
        confirmLabel="Delete Posting"
        onConfirm={handleDeleteJob}
        onCancel={() => setDeleteJobTarget(null)}
      />
    </DashboardShell>
  );
}
