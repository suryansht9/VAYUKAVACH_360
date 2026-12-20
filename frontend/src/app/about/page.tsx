"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Shield,
  CheckCircle2,
  Cpu,
  Heart,
  Map,
  Briefcase,
  AlertTriangle,
} from "lucide-react";
import { PLATFORM_FEATURE_STATUS, FeatureStatus } from "@/lib/landfallData";

const STATUS_BADGE: Record<FeatureStatus, string> = {
  Working: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  "Partially Working": "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  "Demonstration Only": "bg-purple-500/15 text-purple-300 border-purple-500/30",
  Planned: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  "Requires API Access": "bg-orange-500/15 text-orange-300 border-orange-500/30",
  "Requires Official Permission": "bg-rose-500/15 text-rose-300 border-rose-500/30",
  "Temporarily Unavailable": "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
};

export default function AboutPlatformPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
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
            <h1 className="text-lg sm:text-xl font-bold text-white">About VayuKavach 360</h1>
            <p className="text-xs text-zinc-400">
              Simple overview of our vision, capabilities, technology, impact, and roadmap.
            </p>
          </div>
        </div>
        <Link
          href="/demo"
          className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5"
        >
          <span>Launch 5-Min Demo Mode</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Problem & Solution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-6 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-3">
          <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            <span>The Problem</span>
          </div>
          <h2 className="text-lg font-bold text-white">
            Disaster information is scattered and hard to understand.
          </h2>
          <p className="text-sm text-zinc-300 leading-relaxed">
            When severe weather, cyclones, or floods happen, people often have to search across multiple technical websites to figure out what is happening, whether their area is at risk, and what steps to take. Forecasts are filled with jargon and rarely explain uncertainty clearly.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-[#0D1322] border border-cyan-400/25 space-y-3">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider">
            <Shield className="w-4 h-4" />
            <span>Our Solution</span>
          </div>
          <h2 className="text-lg font-bold text-white">
            One simple platform that answers 5 key safety questions.
          </h2>
          <ul className="space-y-1.5 text-sm text-zinc-200 list-disc list-inside">
            <li><strong>What</strong> disaster is happening or likely to happen?</li>
            <li><strong>Where</strong> could it happen?</li>
            <li><strong>When</strong> could it happen?</li>
            <li><strong>How serious</strong> could the impact be?</li>
            <li><strong>What should people do</strong> to stay safe?</li>
          </ul>
        </div>
      </div>

      {/* Truthful Capabilities Matrix */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-white">Current Working Capabilities</h2>
          <p className="text-xs text-zinc-400">
            Honest status of every module in this prototype — no hidden simulations or invented claims.
          </p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0D1322]">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.03] text-zinc-400 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Feature</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Data Source</th>
                <th className="px-4 py-3">Notes &amp; Limitations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-zinc-200">
              {PLATFORM_FEATURE_STATUS.map((row) => (
                <tr key={row.module} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-semibold text-white whitespace-nowrap">{row.module}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${STATUS_BADGE[row.status]}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{row.dataSource}</td>
                  <td className="px-4 py-3 text-zinc-400">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Technology Explained Simply */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyan-400" />
          <h2 className="text-xl font-bold text-white">Technology Explained Simply</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: "Website Interface (Next.js + React)",
              desc: "Builds fast, mobile-friendly pages with clean cards and easy navigation so anyone can use the platform.",
            },
            {
              title: "3D Earth & Maps (Three.js + Leaflet)",
              desc: "Draws the rotating 3D globe and interactive maps so disaster markers and storm tracks appear at real coordinates.",
            },
            {
              title: "Live Public Data APIs",
              desc: "Pulls real weather from Open-Meteo, disasters from GDACS & NASA EONET, earthquakes from USGS, and routes from OpenStreetMap.",
            },
            {
              title: "Terrain Screening (Copernicus DEM)",
              desc: "Checks real ground heights (~90m resolution) to show which areas are lower and might face higher flood exposure.",
            },
            {
              title: "Shared Location System",
              desc: "When you search a city once, every page (Weather, Flood, Command Center, Evacuation) remembers it automatically.",
            },
            {
              title: "Caching & Error Handling",
              desc: "Stores recent API answers for a few minutes to stay fast, avoid unnecessary requests, and show honest messages if a feed is down.",
            },
          ].map((tech) => (
            <div
              key={tech.title}
              className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-2"
            >
              <h3 className="text-sm font-semibold text-white">{tech.title}</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">{tech.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Social Impact, Roadmap, Business Model */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-6 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-3">
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <Heart className="w-4 h-4" />
            <span>Social Impact</span>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Helps students, families, coastal communities, and travelers quickly understand weather risks and prepare early — using plain language instead of confusing technical bulletins.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-3">
          <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
            <Map className="w-4 h-4" />
            <span>Future Roadmap</span>
          </div>
          <ul className="space-y-1.5 text-xs text-zinc-300 list-disc list-inside">
            <li>Connect official cyclone forecast cones (IMD / NHC / JMA).</li>
            <li>Add real-time river gauge &amp; live road closure feeds.</li>
            <li>Support multilingual voice &amp; SMS alerts with official partners.</li>
            <li>Improve offline access for low-connectivity coastal towns.</li>
          </ul>
        </div>

        <div className="p-6 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-3">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold uppercase tracking-wider">
            <Briefcase className="w-4 h-4" />
            <span>Possible Business Model</span>
          </div>
          <ul className="space-y-1.5 text-xs text-zinc-300 list-disc list-inside">
            <li><strong>Free for citizens</strong>: Core weather, alerts, and safety guides stay public.</li>
            <li><strong>B2B / Municipalities</strong>: Custom dashboards and local sensor integrations.</li>
            <li><strong>Logistics &amp; Travel</strong>: API alerts for ports, fleets, and campus safety teams.</li>
          </ul>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center gap-3 text-xs text-zinc-400">
        <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
        <span>
          Built as a BCA Data Science student startup prototype focused on clarity, honesty, and real open public data.
        </span>
      </div>
    </div>
  );
}
