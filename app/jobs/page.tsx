import React from "react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { JobExplorer } from "@/components/JobExplorer";

export const metadata = {
  title: "Browse Jobs",
  description: "Explore verified full-time roles and campus recruitment openings on SAKHINEX."
};

export default async function JobsPage({
  searchParams
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1">
        <JobExplorer
          defaultEmploymentType="ALL"
          initialSearch={params.search || ""}
          title="Explore Career Opportunities"
          subtitle="Browse verified full-time positions, graduate roles, and internships with transparent eligibility requirements."
        />
      </main>
      <PublicFooter />
    </div>
  );
}
