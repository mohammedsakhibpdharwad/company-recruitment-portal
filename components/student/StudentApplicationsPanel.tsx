"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, Calendar, CheckCircle2, Clock, Video, XCircle } from "lucide-react";
import { JobApplicationData } from "@/lib/types";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useToast } from "@/components/ToastProvider";

const PROGRESS_STAGES = [
  { key: "APPLIED", label: "Applied" },
  { key: "UNDER_REVIEW", label: "Under Review" },
  { key: "SHORTLISTED", label: "Shortlisted" },
  { key: "INTERVIEW_SCHEDULED", label: "Interview" },
  { key: "SELECTED", label: "Selected" }
] as const;

export function StudentApplicationsPanel({
  applications,
  onRefresh
}: {
  applications: JobApplicationData[];
  onRefresh: () => void;
}) {
  const { showToast } = useToast();
  const [withdrawTarget, setWithdrawTarget] = useState<JobApplicationData | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      const res = await fetch(`/api/applications/${withdrawTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "WITHDRAWN" })
      });
      if (res.ok) {
        showToast("Application withdrawn.", "success");
        setWithdrawTarget(null);
        onRefresh();
      } else {
        const data = await res.json();
        showToast(data.error || "Unable to withdraw application.", "error");
      }
    } finally {
      setWithdrawing(false);
    }
  };

  if (applications.length === 0) {
    return (
      <div className="sx-card p-10 text-center space-y-3">
        <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
        <h3 className="text-lg font-bold text-[#0A1628]">No Applications Yet</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Browse eligible jobs and internships and submit your first application.
        </p>
        <Link
          href="/jobs"
          className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
        >
          Browse Open Roles
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {applications.map((app) => {
        const isTerminalNegative = app.status === "REJECTED" || app.status === "WITHDRAWN";
        const currentIdx = PROGRESS_STAGES.findIndex((s) => s.key === app.status);
        const canWithdraw = app.status !== "SELECTED" && app.status !== "WITHDRAWN" && app.status !== "REJECTED";

        return (
          <div key={app.id} className="sx-card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <Link
                  href={`/jobs/${app.jobId}`}
                  className="text-base font-bold text-[#0A1628] hover:text-blue-700"
                >
                  {app.jobTitle}
                </Link>
                <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                  <span className="font-semibold text-blue-700">{app.companyName}</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Applied {new Date(app.appliedAt).toLocaleDateString()}
                  </span>
                  {app.resumeTitle && <span>Resume: {app.resumeTitle}</span>}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    app.status === "SELECTED"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : app.status === "REJECTED" || app.status === "WITHDRAWN"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-blue-50 text-blue-700 border-blue-200"
                  }`}
                >
                  {app.status.replace(/_/g, " ")}
                </span>

                {canWithdraw && (
                  <button
                    type="button"
                    onClick={() => setWithdrawTarget(app)}
                    className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-slate-600 transition-colors"
                  >
                    Withdraw
                  </button>
                )}
              </div>
            </div>

            {!isTerminalNegative ? (
              <div className="grid grid-cols-5 gap-2">
                {PROGRESS_STAGES.map((stage, idx) => {
                  const passed = currentIdx >= idx;
                  const current = currentIdx === idx;
                  return (
                    <div key={stage.key} className="flex flex-col items-center text-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                          current
                            ? "bg-blue-600 text-white ring-4 ring-blue-100"
                            : passed
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-400 border border-slate-200"
                        }`}
                      >
                        {passed ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                      </div>
                      <span
                        className={`mt-1.5 text-[10px] sm:text-xs font-semibold ${
                          current ? "text-blue-700" : passed ? "text-emerald-700" : "text-slate-400"
                        }`}
                      >
                        {stage.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>
                  {app.status === "WITHDRAWN"
                    ? "You withdrew this application."
                    : "Application did not advance to the next stage."}
                </span>
              </div>
            )}

            {app.interviews && app.interviews.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Scheduled Interviews
                </div>
                {app.interviews.map((iv) => (
                  <div
                    key={iv.id}
                    className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-[#0A1628]">
                        {iv.roundName}: {iv.title}
                      </div>
                      <div className="text-slate-600 flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-blue-600" />
                        <span>
                          {new Date(iv.scheduledAt).toLocaleString()} ({iv.durationMinutes} min •{" "}
                          {iv.mode})
                        </span>
                      </div>
                    </div>
                    {iv.meetingLink && (
                      <a
                        href={iv.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold"
                      >
                        <Video className="w-3.5 h-3.5" />
                        Join Link
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {app.feedback && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                <strong className="text-[#0A1628]">Recruiter Feedback:</strong> {app.feedback}
              </div>
            )}
          </div>
        );
      })}

      <ConfirmModal
        isOpen={Boolean(withdrawTarget)}
        title="Withdraw Application"
        description={`Withdraw your application for "${withdrawTarget?.jobTitle}" at ${withdrawTarget?.companyName}?`}
        confirmLabel="Withdraw"
        isBusy={withdrawing}
        onConfirm={handleWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />
    </div>
  );
}
