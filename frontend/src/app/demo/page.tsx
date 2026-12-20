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
    title: "Open the Rotating Global Earth",
    duration: "0:00 – 0:30",
    route: "/",
    routeLabel: "Open Homepage",
    whatToShow: "Show the headline, the rotating 3D Earth with cloud layer, and live warning markers placed at real coordinates.",
    judgeScript:
      "“Welcome to VayuKavach 360. Our goal is to answer five simple questions: what disaster is happening, where, when, how serious it is, and what people should do. Here you see our live rotating 3D Earth with real disaster markers from GDACS, NASA EONET, and USGS.”",
  },
  {
    number: 2,
    title: "Select an Active Warning",
    duration: "0:30 – 1:00",
    route: "/",
    routeLabel: "Click a Globe Marker",
    whatToShow: "Click any active marker on the globe or filter the Live Warning Feed right beside it.",
    judgeScript:
      "“Every marker opens a clear warning card showing the location, severity, source link, last updated time, and recommended safety actions. We never show randomly generated live emergencies.”",
  },
  {
    number: 3,
    title: "Open Landfall Intelligence",
    duration: "1:00 – 1:30",
    route: "/landfall",
    routeLabel: "Open Landfall Module",
    whatToShow: "Navigate to Landfall Intelligence — the signature feature of VayuKavach 360.",
    judgeScript:
      "“Landfall Intelligence is our main highlight. It helps coastal communities understand where and when a tropical cyclone may cross the coast.”",
  },
  {
    number: 4,
    title: "Show Storm Track & Possible Landfall",
    duration: "1:30 – 2:10",
    route: "/landfall",
    routeLabel: "Inspect Track Map",
    whatToShow: "Show a live cyclone if active, or select the clearly labeled Simulated Demo Replay track.",
    judgeScript:
      "“Here we plot the storm’s movement, coastal cities, and the possible landfall window. If no live cyclone with a full track is active right now, we clearly label this as a simulated demonstration replay — never a live emergency.”",
    honestNote: "Always point out the LIVE vs DEMO badge so judges appreciate the transparency.",
  },
  {
    number: 5,
    title: "Explain Forecast Uncertainty & 3 Stages",
    duration: "2:10 – 2:45",
    route: "/landfall",
    routeLabel: "Show 3-Stage Cards",
    whatToShow: "Point to the dashed uncertainty circles and the three separate cards: Forecast, Automated Detection, and Official Confirmation.",
    judgeScript:
      "“Forecasts always have uncertainty — the circles widen further into the future. We also keep prediction, automated detection, and official confirmation strictly separate so a forecast is never mistaken for a confirmed landfall.”",
  },
  {
    number: 6,
    title: "Open Weather Intelligence",
    duration: "2:45 – 3:10",
    route: "/weather-report",
    routeLabel: "Open Weather Module",
    whatToShow: "Switch to the Weather & Forecast page and show the Explain This Feature button.",
    judgeScript:
      "“Next is global Weather Intelligence, powered by Open-Meteo. Every major module also has an ‘Explain This Feature’ button written in simple English.”",
  },
  {
    number: 7,
    title: "Search a City Worldwide",
    duration: "3:10 – 3:35",
    route: "/weather-report",
    routeLabel: "Search Any Location",
    whatToShow: "Search a city outside India (like Tokyo, London, or Miami) to prove the platform works globally.",
    judgeScript:
      "“Our platform uses a shared global location system. Searching Tokyo or London updates the current conditions, 48-hour forecast, 7-day outlook, and rainfall risk summary.”",
  },
  {
    number: 8,
    title: "Open Flood Intelligence",
    duration: "3:35 – 4:05",
    route: "/gee-twin",
    routeLabel: "Open Flood Analysis",
    whatToShow: "Show the real Copernicus DEM elevation grid and adjust the water-level scenario slider.",
    judgeScript:
      "“Our Flood Intelligence page uses real ground elevation data to highlight low-lying areas under a chosen water-level scenario. We clearly label this as a terrain screening simulation, not a real-world water depth measurement.”",
  },
  {
    number: 9,
    title: "Demonstrate Evacuation Assistance",
    duration: "4:05 – 4:35",
    route: "/evacuation",
    routeLabel: "Open Evacuation Router",
    whatToShow: "Show nearby OpenStreetMap hospitals/shelters, driving routes via OSRM, and the prominent emergency disclaimer.",
    judgeScript:
      "“The Evacuation Router finds nearby mapped hospitals and shelters and computes real driving routes. Because live road closures aren't always public, we use honest labels and remind users to follow official evacuation orders.”",
  },
  {
    number: 10,
    title: "Close with Social Impact & Vision",
    duration: "4:35 – 5:00",
    route: "/about",
    routeLabel: "Open About Platform",
    whatToShow: "Show the truthful capabilities table, future roadmap, and open data portal.",
    judgeScript:
      "“VayuKavach 360 is built for clarity, honesty, and real impact. Our next steps are integrating official agency forecast cones, live road closures, and community alert partnerships. Thank you!”",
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
