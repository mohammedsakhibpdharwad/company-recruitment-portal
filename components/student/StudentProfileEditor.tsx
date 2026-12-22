"use client";

import React, { useState } from "react";
import { Plus, Trash2, Save, GraduationCap, Briefcase, Award, FolderGit2 } from "lucide-react";
import { CertificationItem, ExperienceItem, ProjectItem, StudentProfileData } from "@/lib/types";
import { useToast } from "@/components/ToastProvider";

interface StudentProfileEditorProps {
  userName: string;
  profile: StudentProfileData | null;
  onUpdated: () => void;
}

const BRANCHES = [
  "Computer Engineering",
  "Information Technology",
  "Data Science",
  "Electronics & Telecommunication",
  "Mechanical Engineering",
  "Civil Engineering"
];

function safeParseArray<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function StudentProfileEditor({
  userName,
  profile,
  onUpdated
}: StudentProfileEditorProps) {
  const { showToast } = useToast();
  const [name, setName] = useState(userName);
  const [universityName, setUniversityName] = useState(profile?.universityName || "");
  const [degree, setDegree] = useState(profile?.degree || "B.Tech");
  const [branch, setBranch] = useState(profile?.branch || "Computer Engineering");
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear || 2026);
  const [cgpa, setCgpa] = useState(String(profile?.cgpa ?? 0));
  const [backlogs, setBacklogs] = useState(String(profile?.backlogs ?? 0));
  const [phone, setPhone] = useState(profile?.phone || "");
  const [headline, setHeadline] = useState(profile?.headline || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [skills, setSkills] = useState(profile?.skills || "");
  const [technicalInterests, setTechnicalInterests] = useState(profile?.technicalInterests || "");
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedinUrl || "");
  const [githubUrl, setGithubUrl] = useState(profile?.githubUrl || "");
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || "");

  const [projects, setProjects] = useState<ProjectItem[]>(() =>
    safeParseArray<ProjectItem>(profile?.projectsJson)
  );
  const [certifications, setCertifications] = useState<CertificationItem[]>(() =>
    safeParseArray<CertificationItem>(profile?.certificationsJson)
  );
  const [experiences, setExperiences] = useState<ExperienceItem[]>(() =>
    safeParseArray<ExperienceItem>(profile?.experienceJson)
  );

  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          universityName,
          degree,
          branch,
          graduationYear: Number(graduationYear),
          cgpa: parseFloat(cgpa),
          backlogs: parseInt(backlogs, 10),
          phone,
          headline,
          bio,
          skills,
          technicalInterests,
          linkedinUrl: linkedinUrl || null,
          githubUrl: githubUrl || null,
          portfolioUrl: portfolioUrl || null,
          projectsJson: JSON.stringify(projects),
          certificationsJson: JSON.stringify(certifications),
          experienceJson: JSON.stringify(experiences)
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Student profile saved successfully.", "success");
        onUpdated();
      } else {
        showToast(data.error || "Failed to save profile.", "error");
      }
    } catch {
      showToast("Network error saving profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Personal & Academic Info */}
      <div className="sx-card p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <GraduationCap className="w-5 h-5 text-blue-600" />
          <h2 className="text-base font-bold text-[#0A1628]">Personal &amp; Education Information</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">University</label>
            <input
              type="text"
              value={universityName}
              onChange={(e) => setUniversityName(e.target.value)}
              placeholder="University name"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Degree</label>
            <input
              type="text"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="B.Tech / B.E. / MCA"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Branch</label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Graduation Year
            </label>
            <input
              type="number"
              min={2020}
              max={2035}
              required
              value={graduationYear}
              onChange={(e) => setGraduationYear(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              CGPA (out of 10.0)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={10}
              required
              value={cgpa}
              onChange={(e) => setCgpa(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Active Backlogs
            </label>
            <input
              type="number"
              min={0}
              max={30}
              required
              value={backlogs}
              onChange={(e) => setBacklogs(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Headline</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Full-Stack Engineering Student"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="TypeScript, React, PostgreSQL, Docker"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Technical Interests
            </label>
            <input
              type="text"
              value={technicalInterests}
              onChange={(e) => setTechnicalInterests(e.target.value)}
              placeholder="Distributed Systems, Cloud Security, AI"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>

        <div className="text-sm">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Bio / Summary</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Summarize your technical focus and career objectives..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn URL</label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub URL</label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Portfolio URL</label>
            <input
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://yourportfolio.dev"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>
      </div>

      {/* Projects */}
      <div className="sx-card p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FolderGit2 className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-[#0A1628]">Projects</h3>
          </div>
          <button
            type="button"
            onClick={() =>
              setProjects((prev) => [...prev, { title: "", description: "", techStack: "", url: "" }])
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
          >
            <Plus className="w-3.5 h-3.5" /> Add Project
          </button>
        </div>

        {projects.length === 0 ? (
          <p className="text-xs text-slate-500">No projects added yet.</p>
        ) : (
          <div className="space-y-3">
            {projects.map((proj, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <input
                    type="text"
                    value={proj.title}
                    onChange={(e) => {
                      const next = [...projects];
                      next[idx] = { ...proj, title: e.target.value };
                      setProjects(next);
                    }}
                    placeholder="Project title"
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => setProjects((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    aria-label="Remove project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={proj.techStack}
                    onChange={(e) => {
                      const next = [...projects];
                      next[idx] = { ...proj, techStack: e.target.value };
                      setProjects(next);
                    }}
                    placeholder="Tech stack (e.g. Next.js, PostgreSQL)"
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="url"
                    value={proj.url || ""}
                    onChange={(e) => {
                      const next = [...projects];
                      next[idx] = { ...proj, url: e.target.value };
                      setProjects(next);
                    }}
                    placeholder="Repository or live URL"
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={proj.description}
                  onChange={(e) => {
                    const next = [...projects];
                    next[idx] = { ...proj, description: e.target.value };
                    setProjects(next);
                  }}
                  placeholder="Project overview and outcomes"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Experience & Certifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sx-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-600" />
              <h3 className="text-base font-bold text-[#0A1628]">Experience</h3>
            </div>
            <button
              type="button"
              onClick={() =>
                setExperiences((prev) => [
                  ...prev,
                  { role: "", organization: "", duration: "", description: "" }
                ])
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          {experiences.length === 0 ? (
            <p className="text-xs text-slate-500">No internships or work experience added yet.</p>
          ) : (
            <div className="space-y-3">
              {experiences.map((exp, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) => {
                        const next = [...experiences];
                        next[idx] = { ...exp, role: e.target.value };
                        setExperiences(next);
                      }}
                      placeholder="Role / Title"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setExperiences((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-rose-600"
                      aria-label="Remove experience"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={exp.organization}
                      onChange={(e) => {
                        const next = [...experiences];
                        next[idx] = { ...exp, organization: e.target.value };
                        setExperiences(next);
                      }}
                      placeholder="Organization"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <input
                      type="text"
                      value={exp.duration}
                      onChange={(e) => {
                        const next = [...experiences];
                        next[idx] = { ...exp, duration: e.target.value };
                        setExperiences(next);
                      }}
                      placeholder="May - Jul 2025"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={exp.description}
                    onChange={(e) => {
                      const next = [...experiences];
                      next[idx] = { ...exp, description: e.target.value };
                      setExperiences(next);
                    }}
                    placeholder="Key responsibilities and impact"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sx-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" />
              <h3 className="text-base font-bold text-[#0A1628]">Certifications</h3>
            </div>
            <button
              type="button"
              onClick={() =>
                setCertifications((prev) => [
                  ...prev,
                  { name: "", issuer: "", year: "2026", credentialUrl: "" }
                ])
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          {certifications.length === 0 ? (
            <p className="text-xs text-slate-500">No certifications added yet.</p>
          ) : (
            <div className="space-y-3">
              {certifications.map((cert, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cert.name}
                      onChange={(e) => {
                        const next = [...certifications];
                        next[idx] = { ...cert, name: e.target.value };
                        setCertifications(next);
                      }}
                      placeholder="Certification name"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setCertifications((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-rose-600"
                      aria-label="Remove certification"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={cert.issuer}
                      onChange={(e) => {
                        const next = [...certifications];
                        next[idx] = { ...cert, issuer: e.target.value };
                        setCertifications(next);
                      }}
                      placeholder="Issuing organization"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <input
                      type="text"
                      value={cert.year}
                      onChange={(e) => {
                        const next = [...certifications];
                        next[idx] = { ...cert, year: e.target.value };
                        setCertifications(next);
                      }}
                      placeholder="Year"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving Profile..." : "Save Profile Changes"}</span>
        </button>
      </div>
    </form>
  );
}
