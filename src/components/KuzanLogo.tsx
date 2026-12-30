import React from "react";

export function KuzanLogo({
  subtitle,
  dark = false,
}: {
  subtitle?: string;
  dark?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 shadow-md ring-1 ring-amber-500/40">
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none">
          <path
            d="M9 7H14.5V16.2L22.5 7H28.5L19.6 17.3L29 29H22.6L15.6 19.8L14.5 21.1V29H9V7Z"
            fill="#F59E0B"
          />
          <circle cx="27" cy="9" r="2.2" fill="#10B981" />
        </svg>
      </div>
      <div className="leading-tight">
        <div
          className={`text-lg font-extrabold tracking-tight ${
            dark ? "text-white" : "text-slate-900"
          }`}
        >
          KUZAN{" "}
          <span className="text-amber-500 font-black">STORE</span>
        </div>
        {subtitle && (
          <div className={`text-[11px] font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
