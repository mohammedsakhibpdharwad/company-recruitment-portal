import React from "react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { RegisterForm } from "@/components/RegisterForm";

export const metadata = {
  title: "Register",
  description: "Create a SAKHINEX student, recruiter, or university coordinator account."
};

export default async function RegisterPage({
  searchParams
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;
  const rawRole = (params.role || "").toUpperCase();
  const initialRole =
    rawRole === "RECRUITER" || rawRole === "COORDINATOR" ? rawRole : "STUDENT";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <RegisterForm initialRole={initialRole} />
      </main>
      <PublicFooter />
    </div>
  );
}
