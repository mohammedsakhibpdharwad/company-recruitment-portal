"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, MailCheck } from "lucide-react";

export function VerifyEmailClient({ token }: { token: string }) {
  const [status, setStatus] = useState<"idle" | "verifying" | "success" | "error">(
    token ? "verifying" : "idle"
  );
  const [message, setMessage] = useState(
    token ? "Verifying your email address..." : "Paste a verification token to verify your email."
  );
  const [manualToken, setManualToken] = useState(token);

  const verify = async (t: string) => {
    setStatus("verifying");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: t })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatus("success");
        setMessage(data.message || "Email verified successfully.");
      } else {
        setStatus("error");
        setMessage(data.error || "Verification failed.");
      }
    } catch {
      setStatus("error");
      setMessage("Network error during verification.");
    }
  };

  useEffect(() => {
    if (token) {
      verify(token);
    }
  }, [token]);

  return (
    <div className="space-y-4">
      {status === "success" ? (
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
      ) : status === "error" ? (
        <AlertCircle className="w-12 h-12 text-rose-600 mx-auto" />
      ) : (
        <MailCheck className="w-12 h-12 text-blue-600 mx-auto" />
      )}
      <h1 className="text-xl font-extrabold text-[#0A1628]">Email Verification</h1>
      <p className="text-sm text-slate-600">{message}</p>

      {!token && status !== "success" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify(manualToken);
          }}
          className="space-y-3 text-left"
        >
          <input
            type="text"
            required
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="Verification token"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            Verify Email
          </button>
        </form>
      )}
    </div>
  );
}
