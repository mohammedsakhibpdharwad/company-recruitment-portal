"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  Flag,
  Calendar,
  Settings,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  ShieldCheck
} from "lucide-react";
import { DashboardShell, NavItem } from "@/components/DashboardShell";
import { PasswordSettingsCard } from "@/components/PasswordSettingsCard";
import { useToast } from "@/components/ToastProvider";
import { JobPostingData, NotificationData, PlatformAnalytics, SessionUser } from "@/lib/types";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  studentProfile?: { id: string; branch: string; graduationYear: number; cgpa: number } | null;
  recruiterProfile?: {
    id: string;
    designation: string;
    approvalStatus: string;
    company: { id: string; name: string; verificationStatus: string };
  } | null;
  coordinatorProfile?: {
    id: string;
    designation: string;
    approvalStatus: string;
    university: { id: string; name: string; code: string; isVerified: boolean };
  } | null;
}

interface AdminCompanyRow {
  id: string;
  name: string;
  industry: string;
  verificationStatus: string;
  _count: { recruiters: number; jobs: number };
}

interface AdminReportRow {
  id: string;
  reason: string;
  details?: string | null;
  status: string;
  createdAt: string;
  job: { id: string; title: string; status: string; company: { name: string } };
  reporter: { name: string; email: string };
}

interface AdminDriveRow {
  id: string;
  title: string;
  location: string;
  driveDate: string;
  isApproved: boolean;
  status: string;
  company: { name: string };
  university?: { name: string } | null;
}

interface SettingRow {
  id: string;
  key: string;
  value: string;
  description?: string | null;
}

interface AuditLogRow {
  id: string;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [companies, setCompanies] = useState<AdminCompanyRow[]>([]);
  const [jobs, setJobs] = useState<JobPostingData[]>([]);
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [drives, setDrives] = useState<AdminDriveRow[]>([]);
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.authenticated || !meData.user) {
        router.push("/login");
        return;
      }
      if (meData.user.role !== "ADMIN") {
        router.push("/dashboard");
        return;
      }
      setUser(meData.user);

      const [statsRes, usersRes, compRes, jobsRes, repRes, drvRes, setRes, logRes, notifRes] =
        await Promise.all([
          fetch("/api/admin/stats"),
          fetch("/api/admin/users"),
          fetch("/api/admin/companies"),
          fetch("/api/jobs?includeAll=true"),
          fetch("/api/admin/reports"),
          fetch("/api/admin/drives"),
          fetch("/api/admin/settings"),
          fetch("/api/admin/audit-logs"),
          fetch("/api/notifications")
        ]);

      if (statsRes.ok) setAnalytics((await statsRes.json()).analytics || null);
      if (usersRes.ok) setUsers((await usersRes.json()).users || []);
      if (compRes.ok) setCompanies((await compRes.json()).companies || []);
      if (jobsRes.ok) setJobs((await jobsRes.json()).jobs || []);
      if (repRes.ok) setReports((await repRes.json()).reports || []);
      if (drvRes.ok) setDrives((await drvRes.json()).drives || []);
      if (setRes.ok) setSettings((await setRes.json()).settings || []);
      if (logRes.ok) setAuditLogs((await logRes.json()).logs || []);
      if (notifRes.ok) setNotifications((await notifRes.json()).notifications || []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRecruiterApproval = async (recruiterId: string, approvalStatus: "APPROVED" | "REJECTED") => {
    const res = await fetch(`/api/admin/recruiters/${recruiterId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalStatus })
    });
    if (res.ok) {
      showToast(`Recruiter ${approvalStatus.toLowerCase()}.`, "success");
      loadAll();
    } else {
      showToast("Action failed.", "error");
    }
  };

  const handleCoordinatorApproval = async (
    coordinatorId: string,
    approvalStatus: "APPROVED" | "REJECTED"
  ) => {
    const res = await fetch(`/api/admin/coordinators/${coordinatorId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalStatus })
    });
    if (res.ok) {
      showToast(`Coordinator ${approvalStatus.toLowerCase()}.`, "success");
      loadAll();
    }
  };

  const handleVerifyCompany = async (
    companyId: string,
    verificationStatus: "VERIFIED" | "UNVERIFIED" | "REJECTED"
  ) => {
    const res = await fetch(`/api/admin/companies/${companyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationStatus })
    });
    if (res.ok) {
      showToast(`Company marked ${verificationStatus}.`, "success");
      loadAll();
    }
  };

  const handleToggleUserActive = async (userId: string, isActive: boolean) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isActive })
    });
    if (res.ok) {
      showToast(isActive ? "User activated." : "User suspended.", "success");
      loadAll();
    } else {
      const d = await res.json();
      showToast(d.error || "Unable to update user.", "error");
    }
  };

  const handleJobModeration = async (jobId: string, updates: Record<string, unknown>) => {
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      showToast("Job updated.", "success");
      loadAll();
    }
  };

  const handleResolveReport = async (
    reportId: string,
    status: "RESOLVED" | "DISMISSED",
    closeJob = false
  ) => {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status, closeJob })
    });
    if (res.ok) {
      showToast(`Report ${status.toLowerCase()}.`, "success");
      loadAll();
    }
  };

  const handleApproveDrive = async (driveId: string, isApproved: boolean) => {
    const res = await fetch("/api/admin/drives", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ driveId, isApproved })
    });
    if (res.ok) {
      showToast("Hiring drive updated.", "success");
      loadAll();
    }
  };

  const handleUpdateSetting = async (key: string, value: string) => {
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value })
    });
    if (res.ok) {
      showToast(`Updated setting: ${key}`, "success");
      loadAll();
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading administrator console...
      </div>
    );
  }

  const navItems: NavItem[] = [
    { id: "overview", label: "Platform Overview", icon: LayoutDashboard },
    {
      id: "approvals",
      label: "Approvals & Companies",
      icon: Building2,
      badge: analytics?.pendingRecruiters || 0
    },
    { id: "users", label: "Users Directory", icon: Users, badge: users.length },
    { id: "jobs", label: "Jobs & Moderation", icon: Briefcase, badge: jobs.length },
    {
      id: "reports",
      label: "Reported Jobs",
      icon: Flag,
      badge: reports.filter((r) => r.status === "OPEN").length
    },
    { id: "drives", label: "Hiring Drives", icon: Calendar },
    { id: "settings", label: "Platform Settings", icon: Settings },
    { id: "audit", label: "Audit Logs", icon: ShieldAlert }
  ];

  const recruiters = users.filter((u) => u.role === "RECRUITER");
  const coordinators = users.filter((u) => u.role === "COORDINATOR");

  return (
    <DashboardShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={notifications}
      onRefreshNotifications={loadAll}
    >
      {activeTab === "overview" && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Students</div>
              <div className="text-2xl font-extrabold text-[#0A1628] mt-1">
                {analytics.totalStudents}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Companies / Verified</div>
              <div className="text-2xl font-extrabold text-blue-600 mt-1">
                {analytics.totalCompanies} / {analytics.verifiedCompanies}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Open Jobs</div>
              <div className="text-2xl font-extrabold text-[#0A1628] mt-1">
                {analytics.activeJobs}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Placement Rate</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                {analytics.placementRatePercent}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="sx-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#0A1628]">Branch-wise Placements</h2>
              {analytics.branchStats.length === 0 ? (
                <p className="text-xs text-slate-500">No student data yet.</p>
              ) : (
                <div className="space-y-3">
                  {analytics.branchStats.map((b) => {
                    const pct = b.students > 0 ? Math.round((b.placed / b.students) * 100) : 0;
                    return (
                      <div key={b.branch} className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold text-slate-700">
                          <span>{b.branch}</span>
                          <span>
                            {b.placed} / {b.students} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sx-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#0A1628]">Application Pipeline Funnel</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                {analytics.applicationStatusDistribution.map((s) => (
                  <div key={s.status} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-lg font-extrabold text-[#0A1628]">{s.count}</div>
                    <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                      {s.status.replace(/_/g, " ")}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "approvals" && (
        <div className="space-y-6">
          {/* Recruiters */}
          <div className="sx-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0A1628]">Recruiter Approvals</h2>
            {recruiters.length === 0 ? (
              <p className="text-xs text-slate-500">No recruiters registered yet.</p>
            ) : (
              <div className="space-y-3">
                {recruiters.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#0A1628]">{r.name}</div>
                      <div className="text-slate-500">
                        {r.email} • {r.recruiterProfile?.company.name} (
                        {r.recruiterProfile?.designation})
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full font-bold bg-white border border-slate-200">
                        {r.recruiterProfile?.approvalStatus}
                      </span>
                      {r.recruiterProfile && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleRecruiterApproval(r.recruiterProfile!.id, "APPROVED")
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleRecruiterApproval(r.recruiterProfile!.id, "REJECTED")
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Coordinators */}
          <div className="sx-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0A1628]">
              University Placement Coordinator Approvals
            </h2>
            {coordinators.length === 0 ? (
              <p className="text-xs text-slate-500">No coordinators registered yet.</p>
            ) : (
              <div className="space-y-3">
                {coordinators.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#0A1628]">{c.name}</div>
                      <div className="text-slate-500">
                        {c.email} • {c.coordinatorProfile?.university.name}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full font-bold bg-white border border-slate-200">
                        {c.coordinatorProfile?.approvalStatus}
                      </span>
                      {c.coordinatorProfile && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleCoordinatorApproval(c.coordinatorProfile!.id, "APPROVED")
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCoordinatorApproval(c.coordinatorProfile!.id, "REJECTED")
                            }
                            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Companies */}
          <div className="sx-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0A1628]">Company Verification</h2>
            {companies.length === 0 ? (
              <p className="text-xs text-slate-500">No companies registered yet.</p>
            ) : (
              <div className="space-y-3">
                {companies.map((comp) => (
                  <div
                    key={comp.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#0A1628]">{comp.name}</div>
                      <div className="text-slate-500">
                        {comp.industry} • {comp._count.recruiters} recruiters • {comp._count.jobs}{" "}
                        jobs
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full font-bold bg-white border border-slate-200">
                        {comp.verificationStatus}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleVerifyCompany(comp.id, "VERIFIED")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVerifyCompany(comp.id, "REJECTED")}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div className="sx-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#0A1628]">{u.name}</div>
                    <div className="text-slate-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3 font-semibold">{u.role}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.isActive ? "ACTIVE" : "SUSPENDED"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() => handleToggleUserActive(u.id, !u.isActive)}
                        className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold"
                      >
                        {u.isActive ? "Suspend" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "jobs" && (
        <div className="space-y-3">
          {jobs.length === 0 ? (
            <div className="sx-card p-8 text-center text-xs text-slate-500">No jobs found.</div>
          ) : (
            jobs.map((j) => (
              <div
                key={j.id}
                className="sx-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-sm text-[#0A1628]">{j.title}</div>
                  <div className="text-slate-500">
                    {j.companyName} • {j.employmentType} • {j.status}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleJobModeration(j.id, { isFeatured: !j.isFeatured })}
                    className={`px-3 py-1.5 rounded-lg border font-semibold ${
                      j.isFeatured
                        ? "bg-blue-50 border-blue-200 text-blue-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    {j.isFeatured ? "Featured" : "Feature"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleJobModeration(j.id, {
                        status: j.status === "OPEN" ? "CLOSED" : "OPEN"
                      })
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold"
                  >
                    {j.status === "OPEN" ? "Close" : "Reopen"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "reports" && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="sx-card p-8 text-center text-xs text-slate-500">
              No job reports submitted.
            </div>
          ) : (
            reports.map((rep) => (
              <div key={rep.id} className="sx-card p-5 flex flex-wrap justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-sm text-[#0A1628]">
                    {rep.job.title} ({rep.job.company.name})
                  </div>
                  <div className="text-rose-700 font-semibold">Reason: {rep.reason}</div>
                  {rep.details && <p className="text-slate-600">{rep.details}</p>}
                  <div className="text-slate-400">
                    Reported by {rep.reporter.email} • Status: {rep.status}
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start">
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id, "RESOLVED", true)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                  >
                    Close Job &amp; Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id, "DISMISSED", false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "drives" && (
        <div className="space-y-3">
          {drives.length === 0 ? (
            <div className="sx-card p-8 text-center text-xs text-slate-500">
              No hiring drives registered yet.
            </div>
          ) : (
            drives.map((d) => (
              <div
                key={d.id}
                className="sx-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-sm text-[#0A1628]">{d.title}</div>
                  <div className="text-slate-500">
                    {d.company.name} • {d.university?.name || "Multi-campus"} •{" "}
                    {new Date(d.driveDate).toLocaleDateString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleApproveDrive(d.id, !d.isApproved)}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    d.isApproved
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-blue-600 text-white"
                  }`}
                >
                  {d.isApproved ? "Approved" : "Approve Drive"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "settings" && (
        <div className="space-y-6">
          <div className="sx-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0A1628]">Platform Configuration</h2>
            {settings.length === 0 ? (
              <p className="text-xs text-slate-500">
                Run `npm run db:seed` to initialize default platform settings.
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                {settings.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-[#0A1628]">{s.key}</div>
                      {s.description && <div className="text-slate-500">{s.description}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        defaultValue={s.value}
                        onBlur={(e) => {
                          if (e.target.value !== s.value) {
                            handleUpdateSetting(s.key, e.target.value);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white w-48"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <PasswordSettingsCard />
        </div>
      )}

      {activeTab === "audit" && (
        <div className="sx-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No audit log entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5">
                      {log.actorEmail || "System"}{" "}
                      {log.actorRole && <span className="text-slate-400">({log.actorRole})</span>}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-[#0A1628]">{log.action}</td>
                    <td className="px-4 py-2.5">
                      {log.targetType} {log.targetId ? `#${log.targetId.slice(0, 8)}` : ""}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{log.ipAddress || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
