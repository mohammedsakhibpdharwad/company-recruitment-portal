import React from "react";
import Link from "next/link";
import { Briefcase, Mail, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "Careers at SAKHINEX",
  description: "Explore internal engineering, product, and operations opportunities at SAKHINEX."
};

export default function CareersPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Careers at SAKHINEX
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0A1628]">
            Build the Future of Recruitment Infrastructure
          </h1>
          <p className="text-slate-600 max-w-2xl">
            We care deeply about reliable software engineering, cybersecurity, and accessible
            career tooling for universities and employers.
          </p>
        </div>

        <div className="sx-card p-8 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0A1628]">Open Internal Positions</h2>
              <p className="text-xs text-slate-500">
                Real-time status of SAKHINEX internal team openings
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            There are currently no public internal openings listed directly on this page. Looking
            for partner employer roles and internships? Browse live postings across verified
            organizations on our jobs board, or reach out to express general interest.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <span>Browse Employer Jobs</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              <Mail className="w-4 h-4" />
              <span>Send General Inquiry</span>
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
