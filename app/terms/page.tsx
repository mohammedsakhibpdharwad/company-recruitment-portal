import React from "react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "Terms & Conditions",
  description: "SAKHINEX Terms & Conditions for students, recruiters, and coordinators."
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <article className="sx-card p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
          <h1 className="text-3xl font-extrabold text-[#0A1628]">Terms &amp; Conditions</h1>
          <p className="text-xs text-slate-500">SAKHINEX Recruitment &amp; Career Platform</p>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0A1628]">1. Accurate Representation</h2>
            <p>
              Students must maintain truthful academic and resume records. Recruiters and
              coordinators must accurately represent their employing organization or university.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0A1628]">2. Permitted Use</h2>
            <p>
              Users may not attempt unauthorized access, scrape candidate profiles, bypass role
              boundaries, or upload malicious files. Violations may result in account suspension.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0A1628]">3. Moderation &amp; Approvals</h2>
            <p>
              SAKHINEX administrators reserve the right to review, approve, reject, or close
              recruiter accounts, company verifications, and reported job postings to maintain
              platform integrity.
            </p>
          </section>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
