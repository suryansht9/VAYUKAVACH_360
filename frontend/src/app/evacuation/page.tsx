"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SurgeEvacuationRouter } from "@/components/SurgeEvacuationRouter";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";

export default function EvacuationPage() {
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
              Global Emergency &amp; Evacuation Router
            </h1>
            <p className="text-xs text-zinc-400">
              Find nearby hospitals and shelters, view road routes, and check emergency numbers worldwide.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExplainThisFeature
            title="Global Evacuation Route Assistant"
            status="Partially Working"
            whatItDoes="Finds nearby hospitals, shelters, fire stations, and police stations and calculates driving routes between your starting point and a selected destination."
            howItWorks="It uses OpenStreetMap Overpass to locate nearby mapped emergency facilities and OSRM to draw real road routes with distance and estimated travel time."
            dataUsed="OpenStreetMap Overpass API, OSRM routing engine, and global active disaster feeds for nearby alert checks."
            limitations="Does NOT have live road closures, traffic, or government-verified shelter capacity. Never treat a route as guaranteed safe during an active emergency — follow local authorities."
          />
          <Link
            href="/command-center"
            className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300 transition"
          >
            Open Command Center
          </Link>
        </div>
      </div>

      <SurgeEvacuationRouter />
    </div>
  );
}
