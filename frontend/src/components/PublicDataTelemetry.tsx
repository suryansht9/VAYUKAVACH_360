"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Database,
  ExternalLink,
  Download,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Search,
} from "lucide-react";
import {
  fetchGlobalDisasters,
  OPEN_DATA_CATALOG,
} from "@/lib/globalDataService";
import { DisasterEvent, OpenDataProvider } from "@/lib/globalTypes";

const TYPE_STYLE: Record<OpenDataProvider["dataType"], string> = {
  LIVE: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  FORECAST: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  HISTORICAL: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  TERRAIN: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  ROUTING: "bg-blue-500/15 text-blue-300 border-blue-500/30",
};

export function PublicDataTelemetry() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [dataType, setDataType] = useState<string>("all");
  const [probeStatus, setProbeStatus] = useState<Record<string, "online" | "offline" | "checking">>({});
  const [events, setEvents] = useState<DisasterEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const runLiveChecks = async () => {
    const next: Record<string, "online" | "offline" | "checking"> = {};
    for (const item of OPEN_DATA_CATALOG) {
      if (item.probeUrl) next[item.id] = "checking";
    }
    setProbeStatus({ ...next });

    await Promise.all(
      OPEN_DATA_CATALOG.filter((p) => p.probeUrl).map(async (p) => {
        try {
          const controller = new AbortController();
          const t = setTimeout(() => controller.abort(), 7000);
          const res = await fetch(p.probeUrl!, { signal: controller.signal });
          clearTimeout(t);
          setProbeStatus((prev) => ({ ...prev, [p.id]: res.ok ? "online" : "offline" }));
        } catch {
          setProbeStatus((prev) => ({ ...prev, [p.id]: "offline" }));
        }
      })
    );
  };

  useEffect(() => {
    setLoadingEvents(true);
    fetchGlobalDisasters()
      .then((res) => setEvents(res.events))
      .finally(() => setLoadingEvents(false));
    runLiveChecks();
  }, []);

  const filtered = useMemo(() => {
    return OPEN_DATA_CATALOG.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (dataType !== "all" && p.dataType !== dataType) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !p.provider.toLowerCase().includes(q) &&
          !p.datasetName.toLowerCase().includes(q) &&
          !p.geography.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [search, category, dataType]);

  const exportJSON = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            providers: OPEN_DATA_CATALOG,
            activeEventsCount: events.length,
            activeEvents: events,
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vayukavach-global-open-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search providers, datasets, or region..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0D1322] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/50"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#0D1322] border border-white/10 text-xs text-white"
          >
            <option value="all">All categories</option>
            <option value="Weather">Weather</option>
            <option value="Disasters">Disasters</option>
            <option value="Cyclones">Cyclones</option>
            <option value="Terrain & Flood">Terrain &amp; Flood</option>
            <option value="Emergency & Maps">Emergency &amp; Maps</option>
            <option value="Satellite">Satellite</option>
          </select>
          <select
            value={dataType}
            onChange={(e) => setDataType(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#0D1322] border border-white/10 text-xs text-white"
          >
            <option value="all">All data types</option>
            <option value="LIVE">Live</option>
            <option value="FORECAST">Forecast</option>
            <option value="HISTORICAL">Historical</option>
            <option value="TERRAIN">Terrain</option>
            <option value="ROUTING">Routing</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={runLiveChecks}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Check Live APIs</span>
          </button>
          <button
            onClick={exportJSON}
            className="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Dataset Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => {
          const st = probeStatus[p.id];
          return (
            <div
              key={p.id}
              className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${TYPE_STYLE[p.dataType]}`}
                  >
                    {p.dataType}
                  </span>
                  {st === "online" && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Reachable
                    </span>
                  )}
                  {st === "offline" && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
                      <XCircle className="w-3.5 h-3.5" /> CORS / Offline
                    </span>
                  )}
                  {st === "checking" && (
                    <span className="text-[11px] text-zinc-500">Checking...</span>
                  )}
                </div>

                <div>
                  <div className="text-[11px] text-cyan-400 font-medium">{p.provider}</div>
                  <h3 className="text-sm font-semibold text-white mt-0.5">{p.datasetName}</h3>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{p.description}</p>
              </div>

              <div className="pt-3 border-t border-white/[0.06] space-y-2 text-[11px]">
                <div className="flex justify-between text-zinc-400">
                  <span>Region</span>
                  <span className="text-zinc-200">{p.geography}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Updates</span>
                  <span className="text-zinc-200">{p.updateFrequency}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>API Key</span>
                  <span className="text-zinc-200">{p.apiKeyRequired ? "Required" : "Not required"}</span>
                </div>
                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-zinc-500 truncate">{p.statusNote}</span>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 flex-shrink-0 font-medium"
                  >
                    <span>Visit</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Snapshot Summary */}
      <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-cyan-400" />
          <span>
            {loadingEvents
              ? "Loading live event snapshot..."
              : `${events.length} active global events currently loaded from GDACS, NASA EONET, and USGS.`}
          </span>
        </div>
        <span className="text-zinc-500">
          Historical datasets (e.g., ERA5, IBTrACS) are labeled separately from live feeds.
        </span>
      </div>
    </div>
  );
}
