"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LiveWeatherLocator } from "@/components/LiveWeatherLocator";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";

export default function WeatherReportPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-center space-x-3">
          <Link
            href="/"
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300 transition-colors border border-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Global Weather &amp; Forecast
            </h1>
            <p className="text-xs text-zinc-400">
              Live conditions, next 48 hours, 7-day forecast, rainfall alerts, and nearby disasters for any location worldwide.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExplainThisFeature
            title="Global Weather & Forecast"
            status="Working"
            whatItDoes="Shows current weather conditions, next 48 hours hourly forecast, 7-day outlook, and a plain-English weather risk summary for any city or country worldwide."
            howItWorks="When you search a location, VayuKavach 360 sends its latitude and longitude to the Open-Meteo Forecast API and checks wind and rainfall thresholds to highlight unsettled weather."
            dataUsed="Open-Meteo Forecast API (combines global open meteorological models like NOAA, ECMWF, DWD, and JMA)."
            limitations="Forecasts are estimates, not guarantees. Always check official national weather warnings before making critical safety decisions."
          />
          <Link
            href="/command-center"
            className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300 transition"
          >
            Open Command Center
          </Link>
        </div>
      </div>

      <LiveWeatherLocator />
    </div>
  );
}
