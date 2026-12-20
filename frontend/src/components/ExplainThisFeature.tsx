"use client";

import React, { useState } from "react";
import { HelpCircle, X, CheckCircle2, Info, Database, AlertTriangle } from "lucide-react";
import { FeatureStatus } from "@/lib/landfallData";

export interface ExplainThisFeatureProps {
  title: string;
  status: FeatureStatus;
  whatItDoes: string;
  howItWorks: string;
  dataUsed: string;
  limitations: string;
  buttonLabel?: string;
  className?: string;
}

const STATUS_STYLE: Record<FeatureStatus, string> = {
  Working: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  "Partially Working": "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  "Demonstration Only": "bg-purple-500/15 text-purple-300 border-purple-500/30",
  Planned: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  "Requires API Access": "bg-orange-500/15 text-orange-300 border-orange-500/30",
  "Requires Official Permission": "bg-rose-500/15 text-rose-300 border-rose-500/30",
  "Temporarily Unavailable": "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
};

export function ExplainThisFeature({
  title,
  status,
  whatItDoes,
  howItWorks,
  dataUsed,
  limitations,
  buttonLabel = "Explain This Feature",
  className = "",
}: ExplainThisFeatureProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition ${className}`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
        <span>{buttonLabel}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="explain-feature-title"
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#0B101D] border border-white/15 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-white/10 flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="explain-feature-title" className="text-base font-bold text-white">
                    {title}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${STATUS_STYLE[status]}`}
                  >
                    {status}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">Simple explanation for users &amp; judges</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white"
                aria-label="Close explanation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    What it does
                  </div>
                  <p className="text-zinc-200 text-xs leading-relaxed">{whatItDoes}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Info className="w-4 h-4 text-sky-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    How it works (in simple words)
                  </div>
                  <p className="text-zinc-200 text-xs leading-relaxed">{howItWorks}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Database className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    Information used
                  </div>
                  <p className="text-zinc-200 text-xs leading-relaxed">{dataUsed}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-1">
                    Limitations
                  </div>
                  <p className="text-amber-100/90 text-xs leading-relaxed">{limitations}</p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-white/[0.02] border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs transition"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
