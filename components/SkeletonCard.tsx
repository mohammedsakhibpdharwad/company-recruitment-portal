import React from "react";

export function SkeletonCard() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 animate-pulse space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-2 flex-1">
          <div className="h-3 w-28 bg-slate-200 rounded" />
          <div className="h-5 w-3/4 bg-slate-200 rounded" />
        </div>
        <div className="h-6 w-16 bg-slate-200 rounded-full" />
      </div>
      <div className="flex gap-3">
        <div className="h-4 w-24 bg-slate-100 rounded" />
        <div className="h-4 w-24 bg-slate-100 rounded" />
        <div className="h-4 w-24 bg-slate-100 rounded" />
      </div>
      <div className="h-10 w-full bg-slate-100 rounded" />
      <div className="pt-3 border-t border-slate-100 flex justify-between">
        <div className="h-4 w-24 bg-slate-200 rounded" />
        <div className="h-8 w-28 bg-slate-200 rounded-xl" />
      </div>
    </div>
  );
}
