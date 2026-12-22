"use client";

import React, { useState } from "react";
import { Upload, FileText, Download, Trash2, Star, Lock } from "lucide-react";
import { ResumeData } from "@/lib/types";
import { useToast } from "@/components/ToastProvider";
import { ConfirmModal } from "@/components/ConfirmModal";

interface StudentResumesPanelProps {
  resumes: ResumeData[];
  onRefresh: () => void;
}

export function StudentResumesPanel({ resumes, onRefresh }: StudentResumesPanelProps) {
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResumeData | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      showToast("Please select a PDF, DOC, or DOCX resume file.", "error");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title.trim() || file.name.replace(/\.[^.]+$/, ""));
      formData.append("isDefault", resumes.length === 0 ? "true" : "false");

      const res = await fetch("/api/resumes", {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Resume uploaded securely to private storage.", "success");
        setTitle("");
        setFile(null);
        onRefresh();
      } else {
        showToast(data.error || "Failed to upload resume.", "error");
      }
    } catch {
      showToast("Network error uploading resume.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSetDefault = async (resumeId: string) => {
    const res = await fetch(`/api/resumes/${resumeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true })
    });
    if (res.ok) {
      showToast("Default resume updated.", "success");
      onRefresh();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/resumes/${deleteTarget.id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Resume removed from private storage.", "success");
        setDeleteTarget(null);
        onRefresh();
      } else {
        showToast("Unable to delete resume.", "error");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="sx-card p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0A1628] flex items-center gap-2">
              <Lock className="w-4 h-4 text-blue-600" />
              <span>Private Resume Vault</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Resumes are stored privately outside public folders (PDF, DOC, DOCX up to 5 MB) and
              are only accessible to authorized recruiters for jobs you apply to.
            </p>
          </div>
        </div>

        <form onSubmit={handleUpload} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Resume Label</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Software Engineer Resume 2026"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Document (PDF, DOC, DOCX • Max 5 MB)
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={uploading}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              <span>{uploading ? "Uploading..." : "Upload Resume"}</span>
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-3">
        {resumes.length === 0 ? (
          <div className="sx-card p-8 text-center text-sm text-slate-500">
            No resumes uploaded yet. Upload your first resume above before applying to roles.
          </div>
        ) : (
          resumes.map((r) => (
            <div
              key={r.id}
              className="sx-card p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#0A1628]">{r.title}</span>
                    {r.isDefault && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Default
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {r.fileName} • {(r.fileSize / 1024).toFixed(1)} KB • Uploaded{" "}
                    {new Date(r.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!r.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(r.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    Set Default
                  </button>
                )}
                <a
                  href={`/api/resumes/${r.id}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0A1628] hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(r)}
                  className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                  aria-label="Delete resume"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Resume"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Resume"
        isBusy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
