"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PublicDataTelemetry } from "@/components/PublicDataTelemetry";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";

export default function PublicDataPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-center space-x-3">
          <Link
            href="/"
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300 border border-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Global Open Weather &amp; Disaster Data
            </h1>
            <p className="text-xs text-zinc-400">
              Verified public weather, disaster, satellite, terrain, and mapping providers around the world.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExplainThisFeature
            title="Global Open Data Portal"
            status="Working"
            whatItDoes="Shows every public data provider used by VayuKavach 360, what information it supplies, coverage area, update frequency, and current connection status."
            howItWorks="Each time the page loads, it reads live health status from our connected public APIs and displays transparent links to each official source."
            dataUsed="Open-Meteo, GDACS, NASA EONET, USGS Earthquakes, Copernicus DEM, OpenStreetMap Overpass, and OSRM."
            limitations="Some public feeds may occasionally be slow, rate-limited, or unavailable in certain regions. When that happens, we show an honest error or empty state."
          />
          <Link
            href="/command-center"
            className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300 transition"
          >
            Open Command Center
          </Link>
        </div>
      </div>

      <PublicDataTelemetry />
    </div>
  );
}
