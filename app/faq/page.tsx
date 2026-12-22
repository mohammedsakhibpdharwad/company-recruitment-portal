"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

const FAQS = [
  {
    q: "Who can register on SAKHINEX?",
    a: "Students and job seekers, company recruiters/HR teams, and university placement coordinators can register directly. Administrator accounts cannot be created publicly."
  },
  {
    q: "How are student resumes protected?",
    a: "Uploaded resumes are stored in private storage outside public web folders and validated by file type and signature. Only the owning student, recruiters whose jobs the student applied to, the student's approved university coordinator, and platform admins can download them."
  },
  {
    q: "Why does a recruiter account show Pending Approval?",
    a: "To protect candidates from unauthorized or spam postings, new recruiter accounts require administrator approval before publishing jobs."
  },
  {
    q: "How does the eligibility check work?",
    a: "When you view or apply to a role, SAKHINEX evaluates your branch, degree, CGPA, active backlogs, graduation batch, deadline, and opening status both in the UI and on the server."
  },
  {
    q: "Can I withdraw an application after applying?",
    a: "Yes. Students can withdraw applications from the Student Dashboard under My Applications."
  }
];

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Help Center
          </span>
          <h1 className="text-3xl font-extrabold text-[#0A1628] mt-1">
            Frequently Asked Questions
          </h1>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="sx-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4"
                >
                  <span className="font-bold text-[#0A1628] text-sm sm:text-base">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
