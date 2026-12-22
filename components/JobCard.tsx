"use client";

import React from "react";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Calendar,
  Briefcase,
  CheckCircle2,
  XCircle,
  Bookmark,
  ShieldCheck,
  ArrowUpRight
} from "lucide-react";
import { JobPostingData } from "@/lib/types";

interface JobCardProps {
  job: JobPostingData;
  isStudent?: boolean;
  onToggleSave?: (jobId: string) => void;
}

const EMPLOYMENT_LABELS: Record<string, string> = {
  FULL_TIME: "Full Time",
  INTERNSHIP: "Internship",
  PART_TIME: "Part Time",
  CONTRACT: "Contract"
};

const WORK_MODE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  HYBRID: "Hybrid",
  REMOTE: "Remote"
};

export function JobCard({ job, isStudent = false, onToggleSave }: JobCardProps) {
  const isEligible = job.userEligibility?.isEligible;

  return (
    <article className="sx-card sx-card-hover p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{job.companyName}</span>
              {job.companyVerified && (
                <span
                  title="Verified Organization"
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px]"
                >
                  <ShieldCheck className="w-3 h-3" />
                  Verified
                </span>
              )}
            </div>
            <Link
              href={`/jobs/${job.id}`}
              className="mt-1.5 block text-lg font-bold text-[#0A1628] hover:text-blue-700 transition-colors"
            >
              {job.title}
            </Link>
            <p className="text-xs text-slate-500 font-medium mt-0.5">{job.role}</p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                job.employmentType === "INTERNSHIP"
                  ? "bg-sky-50 text-sky-700 border-sky-200"
                  : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {EMPLOYMENT_LABELS[job.employmentType] || job.employmentType}
            </span>
            {isStudent && onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(job.id)}
                aria-label={job.isSaved ? "Remove from saved jobs" : "Save job"}
                className={`p-1.5 rounded-lg border transition-colors ${
                  job.isSaved
                    ? "bg-blue-50 border-blue-200 text-blue-600"
                    : "bg-white border-slate-200 text-slate-400 hover:text-slate-700"
                }`}
              >
                <Bookmark className={`w-4 h-4 ${job.isSaved ? "fill-blue-600" : ""}`} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
            <Briefcase className="w-3.5 h-3.5" />
            {job.employmentType === "INTERNSHIP" && job.stipend ? job.stipend : job.salaryPackage}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {job.location} ({WORK_MODE_LABELS[job.workMode] || job.workMode})
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            Apply by {new Date(job.deadline).toLocaleDateString()}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium">
            Min CGPA: <strong>{job.minCgpa.toFixed(1)}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium">
            Max Backlogs: <strong>{job.maxBacklogs}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium">
            Batch: <strong>{job.eligibleBatch}</strong>
          </span>
        </div>

        <p className="mt-4 text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {job.description}
        </p>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        {isStudent && job.userEligibility ? (
          job.hasApplied ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
              <CheckCircle2 className="w-4 h-4" />
              Applied ({job.applicationStatus?.replace(/_/g, " ")})
            </span>
          ) : isEligible ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              Eligible
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600">
              <XCircle className="w-4 h-4" />
              Criteria Not Met
            </span>
          )
        ) : (
          <span className="text-xs text-slate-500">
            {job.openingsCount} {job.openingsCount === 1 ? "opening" : "openings"}
          </span>
        )}

        <Link
          href={`/jobs/${job.id}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1628] hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
        >
          <span>View Details</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
