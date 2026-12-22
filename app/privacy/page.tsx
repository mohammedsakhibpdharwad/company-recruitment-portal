import React from "react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "Privacy Policy",
  description: "SAKHINEX Privacy Policy and candidate data protection commitments."
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <article className="sx-card p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
          <h1 className="text-3xl font-extrabold text-[#0A1628]">Privacy Policy</h1>
          <p className="text-xs text-slate-500">SAKHINEX Recruitment &amp; Career Platform</p>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0A1628]">1. Information We Collect</h2>
            <p>
              We collect account registration details, academic profile records, uploaded resumes,
              company details, job postings, and application activity solely to operate the
              recruitment platform.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0A1628]">2. Private Resume Access</h2>
            <p>
              Resumes are stored outside public directories and served only through authenticated,
              role-verified API routes. Recruiters can only access resumes belonging to candidates
              who applied to their organization&apos;s postings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0A1628]">3. Security &amp; Sessions</h2>
            <p>
              Passwords are salted and hashed with bcrypt. Authentication sessions use signed JWT
              tokens stored in HttpOnly cookies with SameSite protections. Administrative actions
              are recorded in platform audit logs.
            </p>
          </section>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
