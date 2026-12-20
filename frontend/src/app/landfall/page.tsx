"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Radio,
  Compass,
  Clock,
  CheckCircle2,
  MapPin,
  History,
  Info,
} from "lucide-react";
import { fetchGlobalDisasters } from "@/lib/globalDataService";
import { DisasterEvent } from "@/lib/globalTypes";
import {
  convertLiveEventToLandfallSystem,
  LANDFALL_RISK_STYLE,
  LANDFALL_STATUS_STYLE,
  LandfallSystem,
  SIMULATED_DEMO_LANDFALL,
} from "@/lib/landfallData";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";

const LandfallMap = dynamic(
  () => import("@/components/LandfallMap").then((m) => m.LandfallMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[440px] rounded-2xl bg-[#070A12] border border-white/10 flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
        <span className="text-xs text-zinc-400">Loading landfall tracking map...</span>
      </div>
    ),
  }
);

export default function LandfallIntelligencePage() {
  const [liveCyclones, setLiveCyclones] = useState<DisasterEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("");
  const [lastChecked, setLastChecked] = useState<string>("");

  const loadCyclones = async () => {
    setLoading(true);
    try {
      const res = await fetchGlobalDisasters();
      const cyclones = res.events.filter(
        (ev) => ev.category === "cyclone" || ev.category === "storm"
      );
      setLiveCyclones(cyclones);
      setLastChecked(res.retrievedAt);
      setSelectedId((prev) => {
        if (prev && (prev === SIMULATED_DEMO_LANDFALL.id || cyclones.some((c) => c.id === prev))) {
          return prev;
        }
        return cyclones.length > 0 ? cyclones[0].id : SIMULATED_DEMO_LANDFALL.id;
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCyclones();
  }, []);

  const activeSystems: LandfallSystem[] = useMemo(() => {
    const liveSystems = liveCyclones.map(convertLiveEventToLandfallSystem);
    return [...liveSystems, SIMULATED_DEMO_LANDFALL];
  }, [liveCyclones]);

  const currentSystem = useMemo(() => {
    return (
      activeSystems.find((s) => s.id === selectedId) ||
      activeSystems[0] ||
      SIMULATED_DEMO_LANDFALL
    );
  }, [activeSystems, selectedId]);

  const isDemo = currentSystem.dataMode !== "LIVE_FEED";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-start sm:items-center gap-3">
          <Link
            href="/"
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300 border border-white/10 flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                🌀 Landfall Intelligence
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-semibold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30 rounded-full">
                Signature Module
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Track active cyclones, explore possible coastal landfall areas, and separate forecasts from automated detection and official confirmation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExplainThisFeature
            title="Landfall Intelligence"
            status="Partially Working"
            whatItDoes="Shows active tropical cyclones from live public feeds, explains possible coastal impact zones, and clearly separates forecast predictions, automated landfall detection, and official confirmations."
            howItWorks="It checks GDACS and NASA EONET for active storms, places their reported positions on a map, and compares them with coastlines. Because free summary feeds don't include full forecast cones, a clearly labeled simulated replay is also included so judges can see the full workflow."
            dataUsed="Live positions from GDACS and NASA EONET; sample storm track from VayuKavach 360's local demo dataset (clearly marked SIMULATED DEMO)."
            limitations="Does not invent official landfall predictions or confirm landfall automatically without sufficient radar/satellite observations from recognized weather agencies."
          />
          <button
            onClick={loadCyclones}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Live Feed</span>
          </button>
        </div>
      </div>

      {/* Simulation Warning Banner when viewing demo */}
      {isDemo && (
        <div className="p-4 rounded-2xl bg-purple-500/15 border border-purple-500/35 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-purple-300 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-purple-200">
              Viewing Simulated Demonstration Replay — NOT a Live Emergency
            </div>
            <p className="text-xs text-purple-100/85 leading-relaxed">
              {liveCyclones.length === 0
                ? "No active cyclones were returned by the live feeds right now, so this clearly labeled simulated scenario is shown to demonstrate how Landfall Intelligence works."
                : "You have selected the sample demonstration track. Select any live storm below to inspect real reported positions."}
            </p>
          </div>
        </div>
      )}

      {/* Active Storm Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span className="font-medium text-zinc-300">
            Select a Storm ({liveCyclones.length} live {liveCyclones.length === 1 ? "event" : "events"} + 1 simulated demo)
          </span>
          {lastChecked && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Checked {new Date(lastChecked).toLocaleTimeString()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {activeSystems.map((sys) => {
            const active = sys.id === currentSystem.id;
            const demo = sys.dataMode !== "LIVE_FEED";
            return (
              <button
                key={sys.id}
                onClick={() => setSelectedId(sys.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition flex items-center gap-2 ${
                  active
                    ? demo
                      ? "bg-purple-500/20 border-purple-400/50 text-white"
                      : "bg-cyan-400/20 border-cyan-400/50 text-white"
                    : "bg-[#0D1322] border-white/10 text-zinc-300 hover:border-white/25"
                }`}
              >
                <span>{demo ? "🧪" : "🌀"}</span>
                <span>{sys.name}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                    demo ? "bg-purple-500/30 text-purple-200" : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {demo ? "DEMO" : "LIVE"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Map + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <LandfallMap system={currentSystem} />
          <div className="p-3.5 rounded-xl bg-[#0D1322] border border-white/[0.08] flex items-start gap-2.5 text-xs text-zinc-300">
            <Info className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">{currentSystem.forecastUncertaintyNote}</p>
          </div>
        </div>

        {/* Right Info Card */}
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    LANDFALL_RISK_STYLE[currentSystem.riskLevel]
                  }`}
                >
                  Risk: {currentSystem.riskLevel}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    LANDFALL_STATUS_STYLE[currentSystem.status]
                  }`}
                >
                  {currentSystem.status}
                </span>
              </div>
              <h2 className="text-lg font-bold text-white leading-snug">{currentSystem.name}</h2>
              <p className="text-xs text-zinc-400">{currentSystem.categoryLabel} • {currentSystem.basin}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-white/10">
              <div>
                <span className="text-zinc-500 block">Current Position</span>
                <span className="text-zinc-100 font-mono">
                  {currentSystem.currentLat.toFixed(2)}°, {currentSystem.currentLon.toFixed(2)}°
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block">Last Updated</span>
                <span className="text-zinc-100">
                  {new Date(currentSystem.updatedAt).toLocaleString()}
                </span>
              </div>
              {currentSystem.maxWindKmh && (
                <div>
                  <span className="text-zinc-500 block">Max Wind (Est.)</span>
                  <span className="text-zinc-100 font-semibold">{currentSystem.maxWindKmh} km/h</span>
                </div>
              )}
              {currentSystem.centralPressureHpa && (
                <div>
                  <span className="text-zinc-500 block">Pressure (Est.)</span>
                  <span className="text-zinc-100 font-semibold">{currentSystem.centralPressureHpa} hPa</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/10 text-xs">
              <div className="text-zinc-400">Possible Landfall Area</div>
              <div className="text-white font-medium">
                {currentSystem.estimatedLandfallRegion || "Not provided"}
              </div>
              <div className="text-zinc-400 pt-1">Estimated Time Window</div>
              <div className="text-zinc-200">
                {currentSystem.estimatedLandfallWindow || "Not available"}
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-zinc-500">Source: {currentSystem.sourceLabel}</span>
              {currentSystem.sourceUrl && (
                <a
                  href={currentSystem.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 font-medium"
                >
                  <span>Official link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Safety Actions */}
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>What should people do?</span>
            </div>
            <ul className="space-y-2 text-xs text-zinc-300 list-disc list-inside leading-relaxed">
              {currentSystem.safetyActions.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 3-Stage Honest Separation */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white">
            Prediction vs. Detection vs. Official Confirmation
          </h2>
          <p className="text-xs text-zinc-400">
            VayuKavach 360 never treats a predicted landfall as a confirmed landfall. Each stage is tracked separately.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Stage 1 */}
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-sky-500/25 space-y-2.5">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>1. Forecast / Prediction</span>
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed">{currentSystem.predictionSummary}</p>
          </div>

          {/* Stage 2 */}
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-amber-500/25 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold uppercase tracking-wider">
              <Radio className="w-4 h-4" />
              <span>2. Automated Detection</span>
            </div>
            <div className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-200 border border-amber-500/30">
              {currentSystem.detectionStatus}
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed">{currentSystem.detectionReason}</p>
          </div>

          {/* Stage 3 */}
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-rose-500/25 space-y-2.5">
            <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              <span>3. Official Confirmation</span>
            </div>
            <div className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-zinc-200 border border-white/15">
              {currentSystem.officialConfirmationStatus}
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed">
              {currentSystem.officialConfirmationNote}
            </p>
          </div>
        </div>
      </section>

      {/* Nearby Coastal Cities */}
      {currentSystem.nearbyCities.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-cyan-400" />
            <span>Potentially Affected Coastal Areas ({isDemo ? "Simulated" : "Monitored"})</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {currentSystem.nearbyCities.map((city) => (
              <div
                key={city.name}
                className="p-4 rounded-xl bg-[#0D1322] border border-white/[0.08] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{city.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      LANDFALL_RISK_STYLE[city.riskLevel]
                    }`}
                  >
                    {city.riskLevel}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">{city.note}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Alert History */}
      <section id="history" className="pt-4 border-t border-white/[0.08] space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-cyan-400" />
          <h2 className="text-base sm:text-lg font-bold text-white">Alert History &amp; Active Storm Feed</h2>
        </div>
        {liveCyclones.length === 0 ? (
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] text-xs text-zinc-400">
            No live tropical cyclone alerts are currently reported by GDACS or NASA EONET. When active cyclones appear in those feeds, they will automatically be listed here with their source link and timestamps.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0D1322]">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.03] text-zinc-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Region</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-zinc-200">
                {liveCyclones.map((ev) => (
                  <tr key={ev.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium">{ev.name}</td>
                    <td className="px-4 py-3 text-zinc-400">{ev.location}</td>
                    <td className="px-4 py-3">{ev.severityLabel}</td>
                    <td className="px-4 py-3 text-zinc-400">{ev.source}</td>
                    <td className="px-4 py-3 text-zinc-400">
                      {new Date(ev.updatedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setSelectedId(ev.id)}
                        className="text-cyan-400 hover:text-cyan-300 font-medium"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-100/90 leading-relaxed">
          <strong>Important Notice:</strong> VayuKavach 360 cannot directly send government-level emergency SMS or cell-broadcast alerts without official authorization and communication partnerships. Always follow instructions from your national and local emergency authorities.
        </div>
      </section>
    </div>
  );
}
