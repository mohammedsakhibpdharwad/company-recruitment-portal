import React from "react";
import Link from "next/link";
import { ShieldCheck, Target, Compass, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "About SAKHINEX",
  description: "Learn about SAKHINEX — Your Career. Your Next."
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1">
        <section className="bg-[#0A1628] text-white py-16 border-b border-slate-800">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
              About SAKHINEX
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
              Your Career. Your Next.
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-3xl leading-relaxed">
              SAKHINEX is built to bring structure, trust, and clarity to early-career recruitment
              and campus hiring—bridging students, employers, and university placement coordinators
              on a single security-first platform.
            </p>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="sx-card p-6 space-y-3">
              <Target className="w-6 h-6 text-blue-600" />
              <h2 className="text-lg font-bold text-[#0A1628]">Our Mission</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Eliminate opaque application workflows by pairing verified opportunities with clear
                eligibility feedback and real-time interview status tracking.
              </p>
            </div>
            <div className="sx-card p-6 space-y-3">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
              <h2 className="text-lg font-bold text-[#0A1628]">Security by Design</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Candidate resumes are stored privately outside public directories and served only to
                explicitly authorized recruiters, coordinators, and administrators.
              </p>
            </div>
            <div className="sx-card p-6 space-y-3">
              <Compass className="w-6 h-6 text-blue-600" />
              <h2 className="text-lg font-bold text-[#0A1628]">Built for Collaboration</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Students, corporate HR teams, and university placement cells share synchronized
                hiring drives without sacrificing role-based boundaries.
              </p>
            </div>
          </div>

          <div className="sx-card p-8 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl font-extrabold text-[#0A1628]">
                Ready to get started with SAKHINEX?
              </h2>
              <p className="text-sm text-slate-600">
                Create a student, recruiter, or university coordinator account or browse live roles.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <span>Register Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/contact"
                className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold"
              >
                Contact Team
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
