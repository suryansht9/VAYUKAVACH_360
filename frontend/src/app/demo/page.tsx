"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  PlayCircle,
  ExternalLink,
  MessageSquare,
  CheckCircle2,
  Clock,
} from "lucide-react";

interface DemoStep {
  number: number;
  title: string;
  duration: string;
  route: string;
  routeLabel: string;
  whatToShow: string;
  judgeScript: string;
  honestNote?: string;
}

const DEMO_STEPS: DemoStep[] = [
  {
    number: 1,
    title: "Open the Global Earth Homepage",
    duration: "0:00 – 0:25",
    route: "/",
    routeLabel: "Open Homepage",
    whatToShow: "Show the rotating 3D Earth with active disaster markers and the simple 4-question intro.",
    judgeScript:
      "“Welcome to VayuKavach 360. We help people understand upcoming disasters, get early warnings, and prepare better. Our homepage shows the rotating Earth with real global disaster markers.”",
  },
  {
    number: 2,
    title: "Show a Real Available Disaster Warning",
    duration: "0:25 – 0:50",
    route: "/",
    routeLabel: "Click a Live Warning",
    whatToShow: "Select a real event in the Live Warning Feed beside the globe.",
    judgeScript:
      "“Every warning comes from trusted public feeds like GDACS, NASA EONET, and USGS. We never show fake live disasters.”",
  },
  {
    number: 3,
    title: "Open Landfall Intelligence",
    duration: "0:50 – 1:15",
    route: "/landfall",
    routeLabel: "Open Landfall Page",
    whatToShow: "Navigate to the Landfall section.",
    judgeScript:
      "“Next is Landfall Intelligence, our main feature for tracking cyclones and possible coastal crossings.”",
  },
  {
    number: 4,
    title: "Show Latest Cyclone Information",
    duration: "1:15 – 1:45",
    route: "/landfall",
    routeLabel: "Inspect Cyclone Card",
    whatToShow: "Show the cyclone name, position, actual provider update time, wind speed, and official advisory link. If no live storm is active, select the clearly marked Demo Replay.",
    judgeScript:
      "“Here we show the actual source timestamp, position, wind speed, and official link. We clearly label LIVE versus DEMO data so nothing is ever misleading.”",
    honestNote: "Always point out the actual provider timestamp and LIVE vs DEMO badge.",
  },
  {
    number: 5,
    title: "Show Satellite Cloud Imagery",
    duration: "1:45 – 2:10",
    route: "/landfall",
    routeLabel: "Toggle Satellite Clouds",
    whatToShow: "Click 'Satellite Clouds' below the map to overlay recent infrared cloud frames, or open NASA Worldview centered on the storm.",
    judgeScript:
      "“Satellite images help us observe the storm’s cloud structure and movement. We combine them with storm position and forecast data instead of guessing from images alone.”",
  },
  {
    number: 6,
    title: "Explain Possible Landfall & Uncertainty",
    duration: "2:10 – 2:40",
    route: "/landfall",
    routeLabel: "Show 3-Stage Summary",
    whatToShow: "Point to the uncertainty area and the three separate boxes: Forecast, Detection, and Official Confirmation.",
    judgeScript:
      "“We clearly separate what may happen (Forecast), what observations suggest (Detection), and what an authority has confirmed (Official Confirmation).”",
  },
  {
    number: 7,
    title: "Open 48-Hour Forecast",
    duration: "2:40 – 3:00",
    route: "/risk-intelligence",
    routeLabel: "Open 48-Hour Forecast",
    whatToShow: "Navigate to the 48-Hour Forecast page.",
    judgeScript:
      "“Now let’s check upcoming weather and disaster risks for any place over the next 48 hours.”",
  },
  {
    number: 8,
    title: "Search for a Location",
    duration: "3:00 – 3:25",
    route: "/risk-intelligence",
    routeLabel: "Search Any City",
    whatToShow: "Search a city (for example Mumbai, Puri, Tokyo, or London).",
    judgeScript:
      "“Users just enter their location. Our app fetches live 48-hour forecast data from Open-Meteo for anywhere in the world.”",
  },
  {
    number: 9,
    title: "Show the Weather Risk Report",
    duration: "3:25 – 3:55",
    route: "/risk-intelligence",
    routeLabel: "Walk Through Timeline",
    whatToShow: "Point out the simple summary: now, next 12 hours, next 24 hours, next 48 hours, and what to do.",
    judgeScript:
      "“It explains temperature, rain, wind, thunderstorms, and flood-related risks in plain English with clear risk levels.”",
  },
  {
    number: 10,
    title: "Show Evacuation Assistance",
    duration: "3:55 – 4:25",
    route: "/evacuation",
    routeLabel: "Open Evacuation Page",
    whatToShow: "Show the Evacuation Assistance card (when risk is detected) and the Evacuation map with nearby shelters and possible routes.",
    judgeScript:
      "“When relevant risk is detected, we connect directly to Evacuation Assistance with honest labels like Possible Route and Road Condition Unknown, reminding people to follow official local orders.”",
  },
  {
    number: 11,
    title: "Briefly Explain the Disaster Relief Fund",
    duration: "4:25 – 5:00",
    route: "/disaster-relief-fund",
    routeLabel: "Open Relief Fund",
    whatToShow: "Show funding commitments, approval status, and transparency ledger.",
    judgeScript:
      "“Finally, our Disaster Relief Fund module demonstrates transparent tracking of commitments, release approvals, and audit history. Thank you for watching!”",
  },
];

export default function DemoModePage() {
  const [stepIdx, setStepIdx] = useState(0);
  const [showScript, setShowScript] = useState(true);

  const step = DEMO_STEPS[stepIdx];
  const progressPct = ((stepIdx + 1) / DEMO_STEPS.length) * 100;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300 border border-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <PlayCircle className="w-4 h-4 text-cyan-400" />
              <h1 className="text-lg sm:text-xl font-bold text-white">Startup Judge Demo Mode</h1>
            </div>
            <p className="text-xs text-zinc-400">
              Guided 5-minute presentation sequence with simple English pitch scripts.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowScript((s) => !s)}
          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-cyan-300 inline-flex items-center gap-1.5"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{showScript ? "Hide Pitch Script" : "Show Pitch Script"}</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>
            Step {step.number} of {DEMO_STEPS.length}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-cyan-400" /> {step.duration}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Active Step Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0D1322] border border-cyan-400/25 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="px-3 py-1 rounded-full bg-cyan-400/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
            Step {step.number}: {step.duration}
          </span>
          <Link
            href={step.route}
            className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition"
          >
            <span>{step.routeLabel}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold text-white">{step.title}</h2>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            What to show
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed">{step.whatToShow}</p>
        </div>

        {showScript && (
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              What you can say (simple English)
            </div>
            <p className="text-sm text-white leading-relaxed italic">{step.judgeScript}</p>
          </div>
        )}

        {step.honestNote && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>{step.honestNote}</span>
          </div>
        )}

        <div className="pt-3 flex items-center justify-between gap-3 border-t border-white/10">
          <button
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={stepIdx === 0}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {stepIdx < DEMO_STEPS.length - 1 ? (
            <button
              onClick={() => setStepIdx((i) => Math.min(DEMO_STEPS.length - 1, i + 1))}
              className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5"
            >
              <span>Next Step</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/about"
              className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5"
            >
              <span>Finish &amp; View About</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Step Quick Jump List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {DEMO_STEPS.map((s, idx) => (
          <button
            key={s.number}
            onClick={() => setStepIdx(idx)}
            className={`text-left p-3 rounded-xl border text-xs transition ${
              idx === stepIdx
                ? "bg-cyan-400/15 border-cyan-400/40 text-white"
                : "bg-[#0D1322] border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/20"
            }`}
          >
            <div className="font-mono text-[10px] text-cyan-400">STEP {s.number}</div>
            <div className="font-medium leading-snug mt-0.5 line-clamp-2">{s.title}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
