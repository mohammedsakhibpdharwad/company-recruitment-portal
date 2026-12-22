"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  FileCheck2,
  Bookmark,
  User,
  FileText,
  Settings,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import { DashboardShell, NavItem } from "@/components/DashboardShell";
import { PasswordSettingsCard } from "@/components/PasswordSettingsCard";
import { JobExplorer } from "@/components/JobExplorer";
import { StudentProfileEditor } from "@/components/student/StudentProfileEditor";
import { StudentResumesPanel } from "@/components/student/StudentResumesPanel";
import { StudentApplicationsPanel } from "@/components/student/StudentApplicationsPanel";
import {
  JobApplicationData,
  NotificationData,
  ResumeData,
  SessionUser,
  StudentProfileData
} from "@/lib/types";

interface SavedJobRow {
  id: string;
  jobId: string;
  savedAt: string;
  job: {
    id: string;
    title: string;
    role: string;
    companyName: string;
    location: string;
    employmentType: string;
    salaryPackage: string;
    deadline: string;
    status: string;
  };
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [applications, setApplications] = useState<JobApplicationData[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJobRow[]>([]);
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
      if (meData.user.role !== "STUDENT") {
        router.push("/dashboard");
        return;
      }

      setUser(meData.user);
      setProfile(meData.user.profile || null);
      setResumes(meData.user.profile?.resumes || []);

      const [appsRes, savedRes, notifRes] = await Promise.all([
        fetch("/api/applications"),
        fetch("/api/saved-jobs"),
        fetch("/api/notifications")
      ]);

      if (appsRes.ok) {
        const d = await appsRes.json();
        setApplications(d.applications || []);
      }
      if (savedRes.ok) {
        const d = await savedRes.json();
        setSavedJobs(d.savedJobs || []);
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

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading student dashboard...
      </div>
    );
  }

  const navItems: NavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "jobs", label: "Browse Jobs", icon: Briefcase },
    { id: "applications", label: "My Applications", icon: FileCheck2, badge: applications.length },
    { id: "saved", label: "Saved Jobs", icon: Bookmark, badge: savedJobs.length },
    { id: "resumes", label: "Private Resumes", icon: FileText, badge: resumes.length },
    { id: "profile", label: "Profile & Portfolio", icon: User },
    { id: "settings", label: "Account Settings", icon: Settings }
  ];

  const interviewCount = applications.filter((a) => a.status === "INTERVIEW_SCHEDULED").length;
  const offerCount = applications.filter((a) => a.status === "SELECTED").length;

  return (
    <DashboardShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={notifications}
      onRefreshNotifications={loadAll}
    >
      {activeTab === "overview" && (
        <div className="space-y-6">
          {!user.emailVerified && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                Your email address is currently marked as unverified. Check your registration
                verification link or verify via{" "}
                <Link href="/verify-email" className="underline font-bold">
                  Email Verification
                </Link>
                .
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Submitted Applications</div>
              <div className="text-2xl font-extrabold text-[#0A1628] mt-1">
                {applications.length}
              </div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Scheduled Interviews</div>
              <div className="text-2xl font-extrabold text-blue-600 mt-1">{interviewCount}</div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Offers Received</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">{offerCount}</div>
            </div>
            <div className="sx-card p-5">
              <div className="text-xs font-semibold text-slate-500">Private Resumes</div>
              <div className="text-2xl font-extrabold text-[#0A1628] mt-1">{resumes.length}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="sx-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#0A1628]">Academic Readiness Summary</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">Degree &amp; Branch</div>
                  <div className="font-bold text-[#0A1628] mt-0.5">
                    {profile?.degree || "B.Tech"} • {profile?.branch || "Not set"}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">CGPA / Backlogs</div>
                  <div className="font-bold text-[#0A1628] mt-0.5">
                    {profile?.cgpa?.toFixed(2) || "0.00"} CGPA • {profile?.backlogs ?? 0} backlogs
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  className="px-4 py-2 rounded-xl bg-[#0A1628] text-white text-xs font-semibold"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("resumes")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Manage Resumes
                </button>
              </div>
            </div>

            <div className="sx-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#0A1628]">Next Recommended Steps</h2>
              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`w-4 h-4 ${resumes.length > 0 ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  <span>Upload at least one private PDF/DOCX resume</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`w-4 h-4 ${profile?.skills ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  <span>Add skills, projects, and academic scores for eligibility matching</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`w-4 h-4 ${applications.length > 0 ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  <span>Apply to matching full-time roles and internships</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {activeTab === "jobs" && (
        <JobExplorer
          title="Eligible Jobs & Internships"
          subtitle="Live openings evaluated against your academic profile."
        />
      )}

      {activeTab === "applications" && (
        <StudentApplicationsPanel applications={applications} onRefresh={loadAll} />
      )}

      {activeTab === "saved" && (
        <div className="space-y-4">
          {savedJobs.length === 0 ? (
            <div className="sx-card p-10 text-center text-sm text-slate-500">
              No saved jobs yet. Bookmark opportunities while browsing to revisit them here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedJobs.map((item) => (
                <div key={item.id} className="sx-card p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-blue-700">{item.job.companyName}</div>
                    <h3 className="text-base font-bold text-[#0A1628] mt-1">{item.job.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {item.job.location} • {item.job.salaryPackage}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="text-xs text-slate-500">
                      Deadline: {new Date(item.job.deadline).toLocaleDateString()}
                    </span>
                    <Link
                      href={`/jobs/${item.job.id}`}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                    >
                      View &amp; Apply
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "resumes" && (
        <StudentResumesPanel resumes={resumes} onRefresh={loadAll} />
      )}

      {activeTab === "profile" && (
        <StudentProfileEditor userName={user.name} profile={profile} onUpdated={loadAll} />
      )}

      {activeTab === "settings" && <PasswordSettingsCard />}
    </DashboardShell>
  );
}
