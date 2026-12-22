"use client";

import React, { useEffect, useState } from "react";
import { X, Save, PlusCircle } from "lucide-react";
import { JobPostingData } from "@/lib/types";
import { useToast } from "@/components/ToastProvider";

interface JobFormModalProps {
  isOpen: boolean;
  editingJob: JobPostingData | null;
  onClose: () => void;
  onSaved: () => void;
}

const BRANCHES = [
  "Computer Engineering",
  "Information Technology",
  "Data Science",
  "Electronics & Telecommunication",
  "Mechanical Engineering",
  "Civil Engineering"
];

export function JobFormModal({ isOpen, editingJob, onClose, onSaved }: JobFormModalProps) {
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("");
  const [employmentType, setEmploymentType] = useState<"FULL_TIME" | "INTERNSHIP" | "PART_TIME" | "CONTRACT">("FULL_TIME");
  const [workMode, setWorkMode] = useState<"ONSITE" | "HYBRID" | "REMOTE">("HYBRID");
  const [location, setLocation] = useState("");
  const [salaryPackage, setSalaryPackage] = useState("");
  const [stipend, setStipend] = useState("");
  const [minCgpa, setMinCgpa] = useState("7.0");
  const [maxBacklogs, setMaxBacklogs] = useState("0");
  const [eligibleBatch, setEligibleBatch] = useState("2026");
  const [eligibleDegrees, setEligibleDegrees] = useState("B.Tech, B.E., MCA");
  const [selectedBranches, setSelectedBranches] = useState<string[]>([
    "Computer Engineering",
    "Information Technology"
  ]);
  const [openingsCount, setOpeningsCount] = useState("1");
  const [deadline, setDeadline] = useState("2026-12-31");
  const [description, setDescription] = useState("");
  const [responsibilities, setResponsibilities] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "OPEN" | "CLOSED" | "ARCHIVED">("OPEN");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingJob) {
      setTitle(editingJob.title);
      setRole(editingJob.role);
      setEmploymentType(editingJob.employmentType);
      setWorkMode(editingJob.workMode);
      setLocation(editingJob.location);
      setSalaryPackage(editingJob.salaryPackage);
      setStipend(editingJob.stipend || "");
      setMinCgpa(String(editingJob.minCgpa));
      setMaxBacklogs(String(editingJob.maxBacklogs));
      setEligibleBatch(String(editingJob.eligibleBatch));
      setEligibleDegrees(editingJob.eligibleDegrees.join(", "));
      setSelectedBranches(editingJob.eligibleBranches);
      setOpeningsCount(String(editingJob.openingsCount || 1));
      setDeadline(new Date(editingJob.deadline).toISOString().split("T")[0]);
      setDescription(editingJob.description);
      setResponsibilities(editingJob.responsibilities || "");
      setRequiredSkills(editingJob.requiredSkills || "");
      setStatus(editingJob.status);
    } else {
      setTitle("");
      setRole("");
      setEmploymentType("FULL_TIME");
      setWorkMode("HYBRID");
      setLocation("");
      setSalaryPackage("");
      setStipend("");
      setMinCgpa("7.0");
      setMaxBacklogs("0");
      setEligibleBatch("2026");
      setEligibleDegrees("B.Tech, B.E., MCA");
      setSelectedBranches(["Computer Engineering", "Information Technology"]);
      setOpeningsCount("1");
      setDeadline("2026-12-31");
      setDescription("");
      setResponsibilities("");
      setRequiredSkills("");
      setStatus("OPEN");
    }
  }, [editingJob, isOpen]);

  if (!isOpen) return null;

  const toggleBranch = (b: string) => {
    setSelectedBranches((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBranches.length === 0) {
      showToast("Select at least one eligible branch.", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        role,
        employmentType,
        workMode,
        location,
        salaryPackage: salaryPackage || (employmentType === "INTERNSHIP" ? stipend || "Competitive" : ""),
        stipend: employmentType === "INTERNSHIP" ? stipend || null : null,
        minCgpa: parseFloat(minCgpa),
        maxBacklogs: parseInt(maxBacklogs, 10),
        eligibleBatch: parseInt(eligibleBatch, 10),
        eligibleDegrees,
        eligibleBranches: selectedBranches.join(", "),
        openingsCount: parseInt(openingsCount, 10) || 1,
        deadline,
        description,
        responsibilities,
        requiredSkills,
        status: editingJob ? status : status === "DRAFT" ? "DRAFT" : "OPEN"
      };

      const url = editingJob ? `/api/jobs/${editingJob.id}` : "/api/jobs";
      const method = editingJob ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(editingJob ? "Job posting updated." : "Job posting created.", "success");
        onSaved();
        onClose();
      } else {
        showToast(data.error || "Unable to save job posting.", "error");
      }
    } catch {
      showToast("Network error saving job.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-[#0A1628]">
              {editingJob ? "Edit Opportunity" : "Create Job or Internship Posting"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Define role details, required skills, compensation, and eligibility rules.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Job Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Associate Software Engineer"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role / Domain</label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Backend Engineering"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Employment Type
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as typeof employmentType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="FULL_TIME">Full Time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="PART_TIME">Part Time</option>
                <option value="CONTRACT">Contract</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as typeof workMode)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="HYBRID">Hybrid</option>
                <option value="REMOTE">Remote</option>
                <option value="ONSITE">On-site</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bengaluru / Remote"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {employmentType === "INTERNSHIP" ? "PPO / Salary Package" : "Salary Package (CTC)"}
              </label>
              <input
                type="text"
                required
                value={salaryPackage}
                onChange={(e) => setSalaryPackage(e.target.value)}
                placeholder="e.g. 12 LPA"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            {employmentType === "INTERNSHIP" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Monthly Stipend
                </label>
                <input
                  type="text"
                  value={stipend}
                  onChange={(e) => setStipend(e.target.value)}
                  placeholder="e.g. 35,000 / month"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Openings</label>
              <input
                type="number"
                min={1}
                value={openingsCount}
                onChange={(e) => setOpeningsCount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Application Deadline
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Eligibility Requirements
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Min CGPA</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  required
                  value={minCgpa}
                  onChange={(e) => setMinCgpa(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Max Backlogs
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  required
                  value={maxBacklogs}
                  onChange={(e) => setMaxBacklogs(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Eligible Batch
                </label>
                <input
                  type="number"
                  min={2020}
                  max={2035}
                  required
                  value={eligibleBatch}
                  onChange={(e) => setEligibleBatch(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as typeof status)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="DRAFT">DRAFT</option>
                  {editingJob && <option value="CLOSED">CLOSED</option>}
                  {editingJob && <option value="ARCHIVED">ARCHIVED</option>}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Eligible Degrees (comma-separated)
              </label>
              <input
                type="text"
                value={eligibleDegrees}
                onChange={(e) => setEligibleDegrees(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Eligible Branches
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {BRANCHES.map((b) => (
                  <label key={b} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBranches.includes(b)}
                      onChange={() => toggleBranch(b)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>{b}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Required Skills (comma-separated)
            </label>
            <input
              type="text"
              value={requiredSkills}
              onChange={(e) => setRequiredSkills(e.target.value)}
              placeholder="TypeScript, Next.js, PostgreSQL, REST APIs"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Job Description
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the team, product, and role expectations..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Responsibilities
            </label>
            <textarea
              rows={3}
              value={responsibilities}
              onChange={(e) => setResponsibilities(e.target.value)}
              placeholder="Key day-to-day responsibilities..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              {editingJob ? <Save className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
              <span>{saving ? "Saving..." : editingJob ? "Save Changes" : "Publish Job"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
