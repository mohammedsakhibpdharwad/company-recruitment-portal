import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";

export const metadata: Metadata = {
  title: {
    default: "SAKHINEX — Your Career. Your Next.",
    template: "%s | SAKHINEX"
  },
  description:
    "SAKHINEX is a modern full-stack recruitment and career platform connecting students, university placement cells, and verified hiring organizations."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50 text-slate-900">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
