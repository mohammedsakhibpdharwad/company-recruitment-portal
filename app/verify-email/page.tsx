import React from "react";
import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { VerifyEmailClient } from "@/components/VerifyEmailClient";

export const metadata = {
  title: "Verify Email",
  description: "Verify your SAKHINEX email address."
};

export default async function VerifyEmailPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="sx-card max-w-md w-full p-8 text-center space-y-4">
          <VerifyEmailClient token={params.token || ""} />
          <div className="pt-3 border-t border-slate-100">
            <Link href="/dashboard" className="text-xs font-semibold text-blue-700 hover:underline">
              Continue to Dashboard
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
