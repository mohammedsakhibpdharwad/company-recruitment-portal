import React from "react";
import Link from "next/link";
import { SakhinexLogo } from "./SakhinexLogo";

export function PublicFooter() {
  return (
    <footer className="bg-[#0A1628] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <SakhinexLogo variant="light" showTagline size="md" />
            <p className="text-sm text-slate-400 leading-relaxed">
              Connecting ambitious students, university placement cells, and verified employers on a
              secure recruitment platform.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Opportunities
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/jobs" className="hover:text-sky-400 transition-colors">
                  Browse Full-Time Jobs
                </Link>
              </li>
              <li>
                <Link href="/internships" className="hover:text-sky-400 transition-colors">
                  Internship Programs
                </Link>
              </li>
              <li>
                <Link href="/companies" className="hover:text-sky-400 transition-colors">
                  Hiring Companies
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-sky-400 transition-colors">
                  Create Candidate Profile
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Company &amp; Support
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="hover:text-sky-400 transition-colors">
                  About SAKHINEX
                </Link>
              </li>
              <li>
                <Link href="/careers" className="hover:text-sky-400 transition-colors">
                  Careers at SAKHINEX
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-sky-400 transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-sky-400 transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Trust &amp; Legal
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/privacy" className="hover:text-sky-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-sky-400 transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-sky-400 transition-colors">
                  Recruiter &amp; Coordinator Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div>&copy; {new Date().getFullYear()} SAKHINEX. All rights reserved.</div>
          <div>Your Career. Your Next.</div>
        </div>
      </div>
    </footer>
  );
}
