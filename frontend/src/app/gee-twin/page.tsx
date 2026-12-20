"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  Droplet,
  AlertTriangle,
  Info,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { GlobalLocationSearch } from "@/components/GlobalLocationSearch";
import { useLocation } from "@/context/LocationContext";
import {
  fetchGlobalElevationAnalysis,
  fetchGlobalWeather,
  GlobalFloodTerrainAnalysis,
} from "@/lib/globalDataService";
import { WeatherForecastReport } from "@/lib/globalTypes";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";

const GEEInundationMap = dynamic(
  () => import("@/components/GEEInundationMap").then((mod) => mod.GEEInundationMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[460px] rounded-2xl bg-[#070A12] border border-white/10 flex flex-col items-center justify-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
        <span className="text-xs text-zinc-400">Loading terrain map...</span>
      </div>
    ),
  }
);

export default function GEETwinPage() {
  const { location, setLocation } = useLocation();
  const [waterScenarioM, setWaterScenarioM] = useState<number>(3.0);
  const [analysis, setAnalysis] = useState<GlobalFloodTerrainAnalysis | null>(null);
  const [weather, setWeather] = useState<WeatherForecastReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedCell, setSelectedCell] = useState<any>(null);

  const runAnalysis = async () => {
    if (!location) return;
    setLoading(true);
    try {
      const [elev, w] = await Promise.all([
        fetchGlobalElevationAnalysis(
          location.latitude,
          location.longitude,
          waterScenarioM,
          location.displayName
        ),
        fetchGlobalWeather(location).catch(() => null),
      ]);
      setAnalysis(elev);
      setWeather(w);
      setSelectedCell(elev.cells[0] || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.latitude, location?.longitude, waterScenarioM]);

  const mapInundation = analysis?.available
    ? {
        region: location?.displayName || "Selected Location",
        surge_height_m: waterScenarioM,
        total_inundated_area_sq_km: Number(((analysis.lowLyingPct / 100) * 289).toFixed(1)),
        inundation_percentage: analysis.lowLyingPct,
        total_cells_evaluated: analysis.totalCells,
        flooded_zones_count: analysis.lowLyingCellsCount,
        safe_zones_count: analysis.totalCells - analysis.lowLyingCellsCount,
        flooded_zones: analysis.cells.filter((c) => c.is_flooded),
        safe_shelter_zones: analysis.elevatedPoints,
      }
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-center space-x-3">
          <Link
            href="/"
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300 border border-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                Global Flood &amp; Terrain Analysis
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded-full">
                Simulation Tool
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Explore real ground elevation (Copernicus DEM) and low-lying areas for any location worldwide.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExplainThisFeature
            title="Global Flood & Terrain Analysis"
            status="Partially Working"
            whatItDoes="Reads real ground height around any selected location and highlights which areas are lower than a chosen water-level scenario."
            howItWorks="It creates a 10×10 grid of coordinates around your selected city, fetches real elevation values from Open-Meteo (Copernicus DEM), and compares each point against your slider level."
            dataUsed="Open-Meteo Elevation API (Copernicus DEM ~90m resolution) and live weather forecast context."
            limitations="This is a simple terrain screening simulation. It does NOT model river flow, drainage, levees, tides, or rainfall runoff. Never treat simulated depths as real flood measurements."
          />
          {location && (
            <button
              onClick={runAnalysis}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Re-run</span>
            </button>
          )}
        </div>
      </div>

      {/* Location Selector */}
      <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
        <div className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
          Select Any Location Worldwide
        </div>
        <GlobalLocationSearch
          currentLocation={location}
          onSelect={(loc) => setLocation(loc)}
          compact
        />
      </div>

      {/* Clear Scientific Limitation Notice */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-start gap-2.5">
        <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-400" />
        <p>
          <strong>Important:</strong> This tool shows a simple elevation-based <strong>simulation</strong>, not an official flood forecast. Real floods also depend on tides, river flow, storm surge physics, drainage, and flood barriers. Always follow official local flood warnings.
        </p>
      </div>

      {!location ? (
        <div className="p-10 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] text-center space-y-2">
          <MapPin className="w-8 h-8 text-cyan-400 mx-auto" />
          <h3 className="text-base font-semibold text-white">Choose a location to analyze terrain</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Search for any coastal or inland city above to inspect real elevation data and simulate water-level exposure.
          </p>
        </div>
      ) : (
        <>
          {/* Scenario Slider */}
          <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-white">
                  Simulated Water Level Rise (Scenario Only)
                </h2>
                <p className="text-xs text-zinc-400">
                  Adjust to screen which terrain cells fall below this hypothetical level.
                </p>
              </div>
              <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
                <Droplet className="w-4 h-4 text-cyan-400" />
                <span className="text-lg font-bold font-mono text-cyan-400">
                  {waterScenarioM.toFixed(1)} m
                </span>
              </div>
            </div>
            <input
              type="range"
              min="0.5"
              max="10.0"
              step="0.5"
              value={waterScenarioM}
              onChange={(e) => setWaterScenarioM(parseFloat(e.target.value))}
              className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <div className="flex justify-between text-[10px] font-mono text-zinc-500">
              <span>0.5 m</span>
              <span>3.0 m</span>
              <span>6.0 m</span>
              <span>10.0 m</span>
            </div>
          </div>

          {loading && !analysis && (
            <div className="p-8 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] text-center text-sm text-zinc-400">
              Fetching real elevation data for {location.displayName}...
            </div>
          )}

          {analysis && !analysis.available && (
            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-200 flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Elevation data unavailable: {analysis.error || "Please try again later."}</span>
            </div>
          )}

          {analysis && analysis.available && (
            <>
              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08]">
                  <div className="text-xs text-zinc-400">Lowest Elevation</div>
                  <div className="text-2xl font-bold font-mono text-white mt-1">
                    {analysis.minElevationM} m
                  </div>
                  <div className="text-[11px] text-zinc-500">Real terrain sample</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08]">
                  <div className="text-xs text-zinc-400">Highest Elevation</div>
                  <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                    {analysis.maxElevationM} m
                  </div>
                  <div className="text-[11px] text-zinc-500">Within ~17 km box</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08]">
                  <div className="text-xs text-zinc-400">Low-Lying Cells (Sim)</div>
                  <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
                    {analysis.lowLyingPct}%
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {analysis.lowLyingCellsCount} of {analysis.totalCells} points
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08]">
                  <div className="text-xs text-zinc-400">48h Peak Rain (Live)</div>
                  <div className="text-2xl font-bold font-mono text-sky-400 mt-1">
                    {weather ? `${weather.riskSummary.rainPeakMm} mm` : "N/A"}
                  </div>
                  <div className="text-[11px] text-zinc-500">Open-Meteo forecast</div>
                </div>
              </div>

              {/* Map */}
              <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
                <GEEInundationMap
                  location={{
                    name: location.displayName,
                    lat: location.latitude,
                    lon: location.longitude,
                  }}
                  surgeHeight={waterScenarioM}
                  inundation={mapInundation as any}
                  selectedCell={selectedCell}
                  onSelectCell={(c: any) => setSelectedCell(c)}
                />
                <div className="text-xs text-zinc-400 space-y-1 pt-2 border-t border-white/[0.06]">
                  <p>
                    <strong className="text-zinc-200">Source:</strong> {analysis.source} • Computed{" "}
                    {new Date(analysis.computedAt).toLocaleString()}
                  </p>
                  <p>{analysis.limitations}</p>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
