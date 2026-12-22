"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, SlidersHorizontal, Briefcase } from "lucide-react";
import { JobPostingData, SessionUser } from "@/lib/types";
import { JobCard } from "./JobCard";
import { SkeletonCard } from "./SkeletonCard";
import { useToast } from "./ToastProvider";

interface JobExplorerProps {
  defaultEmploymentType?: string;
  initialSearch?: string;
  title: string;
  subtitle: string;
}

const BRANCH_OPTIONS = [
  "ALL",
  "Computer Engineering",
  "Information Technology",
  "Data Science",
  "Electronics & Telecommunication",
  "Mechanical Engineering",
  "Civil Engineering"
];

export function JobExplorer({
  defaultEmploymentType = "ALL",
  initialSearch = "",
  title,
  subtitle
}: JobExplorerProps) {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<JobPostingData[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [employmentType, setEmploymentType] = useState(defaultEmploymentType);
  const [workMode, setWorkMode] = useState("ALL");
  const [branch, setBranch] = useState("ALL");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (employmentType !== "ALL") params.set("employmentType", employmentType);
      if (workMode !== "ALL") params.set("workMode", workMode);
      if (branch !== "ALL") params.set("branch", branch);

      const [jobsRes, meRes] = await Promise.all([
        fetch(`/api/jobs?${params.toString()}`),
        fetch("/api/auth/me")
      ]);

      if (jobsRes.ok) {
        const data = await jobsRes.json();
        setJobs(data.jobs || []);
      }
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.authenticated ? me.user : null);
      }
    } catch {
      showToast("Could not load opportunities right now.", "error");
    } finally {
      setLoading(false);
    }
  }, [search, employmentType, workMode, branch, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleSave = async (jobId: string) => {
    try {
      const res = await fetch("/api/saved-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId })
      });
      const data = await res.json();
      if (res.ok) {
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, isSaved: data.saved } : j))
        );
        showToast(data.saved ? "Saved to your bookmarks" : "Removed from saved jobs", "success");
      } else {
        showToast(data.error || "Sign in as a student to save jobs", "error");
      }
    } catch {
      showToast("Network error while saving job", "error");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-[#0A1628] tracking-tight">{title}</h1>
        <p className="text-slate-600 max-w-2xl">{subtitle}</p>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search role, company, location, or skill..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
              aria-label="Filter by employment type"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="ALL">All Types</option>
              <option value="FULL_TIME">Full Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="PART_TIME">Part Time</option>
              <option value="CONTRACT">Contract</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              aria-label="Filter by work mode"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="ALL">All Modes</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">On-site</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              aria-label="Filter by branch"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:border-blue-600"
            >
              {BRANCH_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b === "ALL" ? "All Academic Branches" : b}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
          <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">No Matching Opportunities Found</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Try clearing your search filters or check back as verified employers publish new roles.
          </p>
          {(search || workMode !== "ALL" || branch !== "ALL" || employmentType !== defaultEmploymentType) && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setEmploymentType(defaultEmploymentType);
                setWorkMode("ALL");
                setBranch("ALL");
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-sm font-semibold hover:bg-blue-100"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              isStudent={user?.role === "STUDENT"}
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
