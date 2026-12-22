"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  Building2,
  CheckCircle2,
  Lock,
  Layers,
  Briefcase,
  Sparkles,
  FileCheck2,
  LineChart
} from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { JobCard } from "@/components/JobCard";
import { SkeletonCard } from "@/components/SkeletonCard";
import { JobPostingData } from "@/lib/types";

interface PublicStats {
  openJobs: number;
  openInternships: number;
  verifiedCompanies: number;
  universities: number;
  registeredStudents: number;
}

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [featuredJobs, setFeaturedJobs] = useState<JobPostingData[]>([]);
  const [latestJobs, setLatestJobs] = useState<JobPostingData[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loadingJobs, setLoadingJobs] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetch("/api/jobs").then((r) => (r.ok ? r.json() : { jobs: [] })),
      fetch("/api/stats/public").then((r) => (r.ok ? r.json() : null))
    ])
      .then(([jobsData, statsData]) => {
        if (!mounted) return;
        const allJobs: JobPostingData[] = jobsData.jobs || [];
        const featured = allJobs.filter((j) => j.isFeatured).slice(0, 4);
        setFeaturedJobs(featured.length > 0 ? featured : allJobs.slice(0, 2));
        setLatestJobs(allJobs.slice(0, 4));
        if (statsData?.stats) {
          setStats(statsData.stats);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (mounted) setLoadingJobs(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(trimmed ? `/jobs?search=${encodeURIComponent(trimmed)}` : "/jobs");
  };

  const hasRealStats =
    stats &&
    (stats.openJobs > 0 ||
      stats.openInternships > 0 ||
      stats.verifiedCompanies > 0 ||
      stats.universities > 0 ||
      stats.registeredStudents > 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-[#0A1628] text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-950/80 border border-blue-800/80 text-sky-300 text-xs font-semibold tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                <span>SAKHINEX Recruitment &amp; Career Platform</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
                Your Career. <span className="text-sky-400">Your Next.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                A unified career and campus hiring ecosystem built for students, verified hiring
                teams, and university placement coordinators—powered by transparent eligibility
                verification and privacy-first candidate data handling.
              </p>

              {/* Search Jobs Form */}
              <form
                onSubmit={handleSearchSubmit}
                className="pt-2 flex flex-col sm:flex-row gap-3 max-w-2xl"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search roles, skills, companies, or locations..."
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-600/25"
                >
                  <span>Search Jobs</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0A1628] hover:bg-slate-100 text-sm font-bold transition-colors"
                >
                  <span>Create Free Account</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 hover:text-white text-sm font-semibold transition-colors"
                >
                  <span>Sign In to Portal</span>
                </Link>
                <Link
                  href="/internships"
                  className="text-sm font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-4"
                >
                  Explore Internships
                </Link>
              </div>
            </div>

            {/* Real Database-Backed Statistics (shown only when real records exist) */}
            {hasRealStats && stats && (
              <div className="mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-6">
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-white">
                    {stats.openJobs + stats.openInternships}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Active Roles &amp; Internships</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-sky-400">
                    {stats.verifiedCompanies}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Verified Hiring Organizations</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-white">
                    {stats.registeredStudents}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Registered Candidates</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-white">
                    {stats.universities}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Partner Universities</div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Featured & Latest Opportunities */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Live Openings
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A1628] mt-1">
                  Featured &amp; Latest Opportunities
                </h2>
              </div>
              <Link
                href="/jobs"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                <span>Browse All Opportunities</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loadingJobs ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : latestJobs.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <Briefcase className="w-10 h-10 text-blue-600 mx-auto" />
                <h3 className="text-lg font-bold text-[#0A1628]">
                  No Live Job Postings Published Yet
                </h3>
                <p className="text-sm text-slate-600 max-w-lg mx-auto">
                  SAKHINEX only displays verified opportunities published by approved organizations.
                  Employers can register and submit roles for immediate candidate discovery.
                </p>
                <div className="pt-2 flex justify-center gap-3">
                  <Link
                    href="/register?role=RECRUITER"
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                  >
                    Post as a Recruiter
                  </Link>
                  <Link
                    href="/register?role=STUDENT"
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold"
                  >
                    Join as a Student
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {featuredJobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>

                {latestJobs.length > featuredJobs.length && (
                  <div>
                    <h3 className="text-lg font-bold text-[#0A1628] mb-4">Latest Roles</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {latestJobs.map((job) => (
                        <JobCard key={`latest-${job.id}`} job={job} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Why SAKHINEX */}
        <section className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Why SAKHINEX
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A1628] mt-1">
                Built for Clarity, Fairness, and Security
              </h2>
              <p className="text-slate-600 mt-2">
                Every workflow on SAKHINEX enforces server-side verification so candidates,
                recruiters, and placement cells operate with confidence.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0A1628]">
                  Transparent Eligibility Engine
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Students immediately see every academic and batch requirement before applying,
                  with server-enforced qualification checks on every submission.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#0A1628] text-sky-400 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0A1628]">
                  Private Resume Protection
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Candidate resumes are never placed in public folders. Access is strictly authorized
                  per application to the owning organization and university cell.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0A1628]">
                  Verified Organizations &amp; Auditability
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Recruiters and companies pass administrative review before publishing roles, while
                  sensitive actions are captured in tamper-evident audit logs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              How SAKHINEX Works
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A1628] mt-1">
              Structured Hiring from Profile to Offer
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Build a Verified Profile",
                desc: "Students add academic history, skills, projects, and upload private resumes. Employers verify company details.",
                icon: FileCheck2
              },
              {
                step: "02",
                title: "Match & Apply Seamlessly",
                desc: "Discover full-time roles and internships with instant eligibility clarity and duplicate-submission protection.",
                icon: Layers
              },
              {
                step: "03",
                title: "Track Interviews & Decisions",
                desc: "Recruiters schedule interviews and update stages in real time while candidates and coordinators monitor progress.",
                icon: LineChart
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="sx-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                      STEP {item.step}
                    </span>
                    <Icon className="w-5 h-5 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0A1628]">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Student & Recruiter Sections */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#0A1628] text-white p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-sky-400">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-extrabold">For Students &amp; Job Seekers</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Showcase projects, certifications, and skills; manage multiple private resumes;
                  save roles; and track every application from Applied through Selected.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/register?role=STUDENT"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
                >
                  Register as Student
                </Link>
                <Link
                  href="/jobs"
                  className="px-5 py-2.5 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-semibold transition-colors"
                >
                  Explore Jobs
                </Link>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-8 flex flex-col justify-between space-y-6 shadow-sm">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-extrabold text-[#0A1628]">
                  For Recruiters &amp; Placement Teams
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Publish structured full-time and internship openings, filter qualified applicants,
                  schedule interview rounds, record internal notes, and coordinate university drives.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/register?role=RECRUITER"
                  className="px-5 py-2.5 rounded-xl bg-[#0A1628] hover:bg-[#0F213E] text-white text-sm font-semibold transition-colors"
                >
                  Register as Recruiter
                </Link>
                <Link
                  href="/register?role=COORDINATOR"
                  className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
                >
                  University Coordinator
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
