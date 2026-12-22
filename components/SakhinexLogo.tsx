import React from "react";

interface SakhinexLogoProps {
  variant?: "dark" | "light";
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export function SakhinexLogo({
  variant = "dark",
  showTagline = false,
  size = "md"
}: SakhinexLogoProps) {
  const iconSize = size === "lg" ? 40 : size === "sm" ? 28 : 34;
  const titleClass =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-xl";
  const textColor = variant === "light" ? "text-white" : "text-[#0A1628]";
  const taglineColor = variant === "light" ? "text-sky-300/90" : "text-slate-500";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill={variant === "light" ? "#1E3A8A" : "#0A1628"} />
        <path
          d="M12 26.5L19.5 19L12 11.5"
          stroke="#38BDF8"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20.5 11.5L28 19L20.5 26.5"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="28" cy="11.5" r="2.2" fill="#38BDF8" />
      </svg>
      <div className="leading-none">
        <span className={`${titleClass} font-extrabold tracking-tight ${textColor}`}>
          SAKHI<span className="text-blue-600">NEX</span>
        </span>
        {showTagline && (
          <div className={`text-[11px] font-medium tracking-wide mt-0.5 ${taglineColor}`}>
            Your Career. Your Next.
          </div>
        )}
      </div>
    </div>
  );
}
