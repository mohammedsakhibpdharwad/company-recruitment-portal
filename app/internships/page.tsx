import React from "react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { JobExplorer } from "@/components/JobExplorer";

export const metadata = {
  title: "Internship Opportunities",
  description: "Discover summer, winter, and pre-placement internship openings on SAKHINEX."
};

export default function InternshipsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1">
        <JobExplorer
          defaultEmploymentType="INTERNSHIP"
          title="Internship Opportunities"
          subtitle="Gain hands-on industry experience through structured student internships published by approved organizations."
        />
      </main>
      <PublicFooter />
    </div>
  );
}
