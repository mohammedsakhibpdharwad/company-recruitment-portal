"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Globe, ShieldCheck, Search, MapPin, Briefcase } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { CompanyData } from "@/lib/types";

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanyData[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const params = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
    fetch(`/api/companies${params}`)
      .then((res) => (res.ok ? res.json() : { companies: [] }))
      .then((data) => {
        if (mounted) setCompanies(data.companies || []);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [search]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#0A1628] tracking-tight">
              Hiring Organizations
            </h1>
            <p className="text-slate-600 mt-1">
              Organizations registered on SAKHINEX with verification badges reviewed by platform administrators.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or industry..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 h-48 animate-pulse" />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center space-y-3">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-lg font-bold text-[#0A1628]">No Registered Companies Yet</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Organizations appear here once recruiters register and complete onboarding.
            </p>
            <Link
              href="/register?role=RECRUITER"
              className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Register Organization
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {companies.map((company) => (
              <div key={company.id} className="sx-card sx-card-hover p-6 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-[#0A1628]">{company.name}</h2>
                      <p className="text-xs font-medium text-blue-700">{company.industry}</p>
                    </div>
                    {company.verificationStatus === "VERIFIED" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                  </div>

                  {company.headquarters && (
                    <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{company.headquarters}</span>
                    </div>
                  )}

                  <p className="text-sm text-slate-600 line-clamp-3">
                    {company.description || "Organization hiring through SAKHINEX."}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                    {company.openJobsCount || 0} Open Roles
                  </span>

                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Website
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
