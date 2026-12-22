"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  FileCheck2,
  School,
  BarChart3,
  Settings,
  AlertTriangle,
  Save,
  Calendar
} from "lucide-react";
import { DashboardShell, NavItem } from "@/components/DashboardShell";
import { PasswordSettingsCard } from "@/components/PasswordSettingsCard";
import { useToast } from "@/components/ToastProvider";
import { NotificationData, SessionUser } from "@/lib/types";

interface CoordinatorData {
  approved: boolean;
  approvalStatus: string;
  university: {
    id: string;
    name: string;
    code: string;
    city: string;
    state: string;
    website?: string | null;
    description?: string | null;
    isVerified: boolean;
  };
  students: {
    id: string;
    name: string;
    email: string;
    degree: string;
    branch: string;
    graduationYear: number;
    cgpa: number;
    backlogs: number;
    applicationsCount: number;
  }[];
  drives: {
    id: string;
    title: string;
    description: string;
    companyName: string;
    companyVerified: boolean;
    driveDate: string;
    location: string;
    status: string;
  }[];
  openJobs: {
    id: string;
    title: string;
    companyName: string;
    employmentType: string;
    location: string;
    minCgpa: number;
    eligibleBranches: string;
    eligibleBatch: number;
    deadline: string;
  }[];
  applications: {
    id: string;
    studentName: string;
    branch: string;
    jobTitle: string;
    companyName: string;
    status: string;
    appliedAt: string;
  }[];
  stats: {
    totalStudents: number;
    totalApplications: number;
    selectedCount: number;
    activeDrives: number;
  };
}

export default function CoordinatorDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<CoordinatorData | null>(null);
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);

  // University form
  const [uniName, setUniName] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [savingUni, setSavingUni] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.authenticated || !meData.user) {
        router.push("/login");
        return;
      }
      if (meData.user.role !== "COORDINATOR") {
        router.push("/dashboard");
        return;
      }
      setUser(meData.user);

      const [overviewRes, notifRes] = await Promise.all([
        fetch("/api/coordinator/overview"),
        fetch("/api/notifications")
      ]);
      if (overviewRes.ok) {
        const oData: CoordinatorData = await overviewRes.json();
        setData(oData);
        if (oData.university) {
          setUniName(oData.university.name);
          setCity(oData.university.city);
          setStateName(oData.university.state);
          setWebsite(oData.university.website || "");
          setDescription(oData.university.description || "");
        }
      }
      if (notifRes.ok) {
        const nData = await notifRes.json();
        setNotifications(nData.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveUniversity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUni(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          universityName: uniName,
          city,
          state: stateName,
          website: website || null,
          description: description || null
        })
      });
      if (res.ok) {
        showToast("University information updated.", "success");
        loadAll();
      } else {
        showToast("Unable to update university info.", "error");
      }
    } finally {
      setSavingUni(false);
    }
  };

  if (loading || !user || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading placement coordinator dashboard...
      </div>
    );
  }

  const navItems: NavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "students", label: "University Students", icon: Users, badge: data.students.length },
    { id: "drives", label: "Drives & Opportunities", icon: Briefcase },
    { id: "applications", label: "Student Applications", icon: FileCheck2 },
    { id: "reports", label: "Placement Reports", icon: BarChart3 },
    { id: "university", label: "University Info", icon: School },
    { id: "settings", label: "Account Settings", icon: Settings }
  ];

  // Aggregate branch counts from real students
  const branchSummary: Record<string, { total: number; selected: number }> = {};
  for (const s of data.students) {
    if (!branchSummary[s.branch]) branchSummary[s.branch] = { total: 0, selected: 0 };
    branchSummary[s.branch].total += 1;
  }
  const selectedStudents = new Set(
    data.applications.filter((a) => a.status === "SELECTED").map((a) => a.studentName)
  );
  for (const a of data.applications) {
    if (a.status === "SELECTED" && branchSummary[a.branch]) {
      branchSummary[a.branch].selected += 1;
    }
  }

  return (
    <DashboardShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={notifications}
      onRefreshNotifications={loadAll}
    >
      {!data.approved && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">
              Coordinator Approval Status: {data.approvalStatus}
            </div>
            <p className="mt-0.5">
              Student records and placement activity are protected until an administrator verifies
              your university coordinator role.
            </p>
          </div>
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">University Students</div>
              <div className="text-2xl font-extrabold text-[#0A1628] mt-1">
                {data.stats.totalStudents}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Approved Drives</div>
              <div className="text-2xl font-extrabold text-blue-600 mt-1">
                {data.stats.activeDrives}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Student Applications</div>
              <div className="text-2xl font-extrabold text-[#0A1628] mt-1">
                {data.stats.totalApplications}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Selections</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                {data.stats.selectedCount}
              </div>
            </div>
          </div>

          <div className="sx-card p-6 space-y-2">
            <h2 className="text-lg font-bold text-[#0A1628]">{data.university.name}</h2>
            <p className="text-xs text-slate-500">
              Code: {data.university.code} • {data.university.city}, {data.university.state}
            </p>
            <p className="text-sm text-slate-600">
              {data.university.description || "Manage your university placement ecosystem cleanly."}
            </p>
          </div>
        </div>
      )}

      {activeTab === "students" && (
        <div className="sx-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Degree &amp; Branch</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">CGPA</th>
                <th className="px-4 py-3">Backlogs</th>
                <th className="px-4 py-3">Applications</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No students linked to this university yet.
                  </td>
                </tr>
              ) : (
                data.students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#0A1628]">{s.name}</div>
                      <div className="text-slate-500">{s.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      {s.degree} • {s.branch}
                    </td>
                    <td className="px-4 py-3">{s.graduationYear}</td>
                    <td className="px-4 py-3 font-bold text-emerald-700">{s.cgpa.toFixed(2)}</td>
                    <td className="px-4 py-3">{s.backlogs}</td>
                    <td className="px-4 py-3 font-semibold">{s.applicationsCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "drives" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-base font-bold text-[#0A1628]">Approved Hiring Drives</h2>
            {data.drives.length === 0 ? (
              <div className="sx-card p-6 text-xs text-slate-500">
                No approved campus hiring drives scheduled yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.drives.map((d) => (
                  <div key={d.id} className="sx-card p-5 space-y-2">
                    <div className="text-xs font-bold text-blue-700">{d.companyName}</div>
                    <h3 className="text-base font-bold text-[#0A1628]">{d.title}</h3>
                    <p className="text-xs text-slate-600">{d.description}</p>
                    <div className="text-xs text-slate-500 flex items-center gap-2 pt-2">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {new Date(d.driveDate).toLocaleDateString()} • {d.location}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-[#0A1628]">Eligible Open Opportunities</h2>
            {data.openJobs.length === 0 ? (
              <div className="sx-card p-6 text-xs text-slate-500">No open postings available.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.openJobs.map((j) => (
                  <div key={j.id} className="sx-card p-5 space-y-1.5">
                    <div className="text-xs font-bold text-blue-700">{j.companyName}</div>
                    <div className="font-bold text-sm text-[#0A1628]">{j.title}</div>
                    <div className="text-xs text-slate-500">
                      {j.employmentType} • {j.location} • Min CGPA {j.minCgpa} • Batch {j.eligibleBatch}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "applications" && (
        <div className="sx-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.applications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No student applications recorded yet.
                  </td>
                </tr>
              ) : (
                data.applications.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-bold text-[#0A1628]">{a.studentName}</td>
                    <td className="px-4 py-3">{a.branch}</td>
                    <td className="px-4 py-3">{a.jobTitle}</td>
                    <td className="px-4 py-3">{a.companyName}</td>
                    <td className="px-4 py-3 font-semibold text-blue-700">
                      {a.status.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(a.appliedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "reports" && (
        <div className="sx-card p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0A1628]">Department Placement Summary</h2>
          <p className="text-xs text-slate-500">
            Unique students selected across campus applications: {selectedStudents.size}
          </p>
          {Object.keys(branchSummary).length === 0 ? (
            <p className="text-xs text-slate-500">No student branch data available yet.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(branchSummary).map(([branchName, counts]) => {
                const pct = counts.total > 0 ? Math.round((counts.selected / counts.total) * 100) : 0;
                return (
                  <div key={branchName} className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span>{branchName}</span>
                      <span>
                        {counts.selected} selected / {counts.total} students ({pct}%)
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
      )}

      {activeTab === "university" && (
        <form onSubmit={handleSaveUniversity} className="sx-card p-6 max-w-2xl space-y-4 text-sm">
          <h2 className="text-lg font-bold text-[#0A1628]">University Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                University Name
              </label>
              <input
                type="text"
                required
                value={uniName}
                onChange={(e) => setUniName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Website</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingUni}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Save className="w-4 h-4" />
            <span>{savingUni ? "Saving..." : "Save University Details"}</span>
          </button>
        </form>
      )}

      {activeTab === "settings" && <PasswordSettingsCard />}
    </DashboardShell>
  );
}
