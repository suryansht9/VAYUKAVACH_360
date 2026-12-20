"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Shield,
  ArrowRight,
  Layers,
  Compass,
  Navigation,
  Database,
  AlertTriangle,
  Wind,
  Droplets,
  Thermometer,
  ExternalLink,
  RefreshCw,
  PlayCircle,
  CheckCircle2,
  Info,
  HelpCircle,
} from "lucide-react";
import { GlobalLocationSearch } from "@/components/GlobalLocationSearch";
import { useLocation } from "@/context/LocationContext";
import {
  DisasterEvent,
  GlobalLocation,
  WeatherForecastReport,
} from "@/lib/globalTypes";
import { fetchGlobalDisasters, fetchGlobalWeather } from "@/lib/globalDataService";
import { POPULAR_GLOBAL_LOCATIONS } from "@/lib/locationService";
import {
  CATEGORY_EMOJI,
  PLATFORM_FEATURE_STATUS,
} from "@/lib/landfallData";

const Globe3D = dynamic(() => import("@/components/Globe3D").then((m) => m.Globe3D), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[460px] rounded-2xl bg-[#0A0E18] border border-white/10 flex flex-col items-center justify-center space-y-3">
      <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
      <span className="text-xs text-zinc-400">Loading 3D Earth view...</span>
    </div>
  ),
});

const SNAPSHOT_CITIES = [
  POPULAR_GLOBAL_LOCATIONS.find((c) => c.name === "Tokyo")!,
  POPULAR_GLOBAL_LOCATIONS.find((c) => c.name === "London")!,
  POPULAR_GLOBAL_LOCATIONS.find((c) => c.name === "New York")!,
  POPULAR_GLOBAL_LOCATIONS.find((c) => c.name === "Mumbai")!,
  POPULAR_GLOBAL_LOCATIONS.find((c) => c.name === "Sydney")!,
  POPULAR_GLOBAL_LOCATIONS.find((c) => c.name === "Singapore")!,
].filter(Boolean);

const SEVERITY_STYLE: Record<string, string> = {
  RED: "bg-red-500/15 text-red-300 border-red-500/30",
  ORANGE: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  YELLOW: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  BLUE: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  GREEN: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

const TICKER_FILTERS = [
  { id: "all", label: "All warnings" },
  { id: "landfall", label: "Landfall" },
  { id: "cyclone", label: "Cyclone" },
  { id: "flood", label: "Flood" },
  { id: "storm", label: "Severe weather" },
  { id: "earthquake", label: "Earthquake" },
  { id: "wildfire", label: "Wildfire" },
  { id: "landslide", label: "Landslide" },
  { id: "other", label: "Other" },
] as const;

type TickerFilterId = (typeof TICKER_FILTERS)[number]["id"];

export default function LandingPage() {
  const router = useRouter();
  const { location, setLocation } = useLocation();
  const [events, setEvents] = useState<DisasterEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsUpdatedAt, setEventsUpdatedAt] = useState<string>("");
  const [snapshots, setSnapshots] = useState<WeatherForecastReport[]>([]);
  const [snapshotsLoading, setSnapshotsLoading] = useState(true);
  const [tickerFilter, setTickerFilter] = useState<TickerFilterId>("all");

  const loadDisasters = async () => {
    setEventsLoading(true);
    try {
      const res = await fetchGlobalDisasters();
      setEvents(res.events);
      setEventsUpdatedAt(res.retrievedAt);
    } finally {
      setEventsLoading(false);
    }
  };

  useEffect(() => {
    loadDisasters();
    (async () => {
      setSnapshotsLoading(true);
      const settled = await Promise.allSettled(
        SNAPSHOT_CITIES.map((city) => fetchGlobalWeather(city))
      );
      const ok = settled
        .filter((r): r is PromiseFulfilledResult<WeatherForecastReport> => r.status === "fulfilled")
        .map((r) => r.value);
      setSnapshots(ok);
      setSnapshotsLoading(false);
    })();
  }, []);

  const handleSelectLocation = (loc: GlobalLocation) => {
    setLocation(loc);
    router.push("/weather-report");
  };

  const filteredTickerEvents = useMemo(() => {
    if (tickerFilter === "all") return events;
    if (tickerFilter === "landfall" || tickerFilter === "cyclone") {
      return events.filter((e) => e.category === "cyclone");
    }
    if (tickerFilter === "storm") {
      return events.filter((e) => e.category === "storm" || e.category === "rainfall" || e.category === "cyclone");
    }
    if (tickerFilter === "flood") {
      return events.filter((e) => e.category === "flood");
    }
    if (tickerFilter === "landslide") {
      return events.filter((e) => e.name.toLowerCase().includes("landslide"));
    }
    if (tickerFilter === "other") {
      return events.filter(
        (e) =>
          !["cyclone", "flood", "earthquake", "wildfire", "storm", "rainfall"].includes(e.category)
      );
    }
    return events.filter((e) => e.category === tickerFilter);
  }, [events, tickerFilter]);

  const liveCyclones = useMemo(
    () => events.filter((e) => e.category === "cyclone"),
    [events]
  );

  const summaryCounts = useMemo(() => {
    return {
      total: events.length,
      cyclones: events.filter((e) => e.category === "cyclone").length,
      floods: events.filter((e) => e.category === "flood").length,
      earthquakes: events.filter((e) => e.category === "earthquake").length,
      wildfires: events.filter((e) => e.category === "wildfire").length,
      severe: events.filter((e) => e.severity === "RED").length,
    };
  }, [events]);

  return (
    <div className="min-h-screen bg-[#080A10] text-zinc-100">
      {/* 2 & 3. Hero Headline + 5 Key Questions */}
      <section className="relative border-b border-white/[0.08] bg-gradient-to-b from-[#0C1428] via-[#080A10] to-[#080A10]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span>Global Weather Intelligence, Landfall Prediction &amp; Disaster Safety</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12]">
              Know the Risk. <span className="text-cyan-400">Predict the Impact.</span> Protect Lives.
            </h1>

            <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed">
              VayuKavach 360 helps people everywhere understand{" "}
              <span className="text-white font-medium">what</span> hazard may happen,{" "}
              <span className="text-white font-medium">where</span> and{" "}
              <span className="text-white font-medium">when</span> it could occur,{" "}
              <span className="text-white font-medium">how serious</span> the risk is, and{" "}
              <span className="text-white font-medium">what to do</span> to stay safe.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/landfall"
                className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition"
              >
                <span>Open Landfall Intelligence</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/demo"
                className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-medium text-sm inline-flex items-center gap-2 transition"
              >
                <PlayCircle className="w-4 h-4 text-cyan-400" />
                <span>5-Min Demo Mode</span>
              </Link>
            </div>
          </div>

          {/* Global Location Search */}
          <div className="max-w-3xl mx-auto">
            <GlobalLocationSearch
              currentLocation={location}
              onSelect={handleSelectLocation}
              placeholder="Search any city, country, or location worldwide..."
            />
          </div>

          {/* 4 & 5. Interactive Rotating 3D Earth + Live Warning Ticker */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8">
              <Globe3D
                events={events}
                loading={eventsLoading}
                onRefresh={loadDisasters}
                focusLat={location?.latitude}
                focusLon={location?.longitude}
              />
            </div>

            {/* Global Live Warning Feed */}
            <aside className="xl:col-span-4 rounded-2xl bg-[#0B101D] border border-white/10 overflow-hidden flex flex-col max-h-[590px]">
              <div className="p-4 border-b border-white/[0.08] space-y-3 bg-[#0D1322]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-white">Live Warning Feed</h2>
                    <p className="text-[11px] text-zinc-400">
                      Real public alerts only •{" "}
                      {eventsUpdatedAt
                        ? `Updated ${new Date(eventsUpdatedAt).toLocaleTimeString()}`
                        : "Syncing..."}
                    </p>
                  </div>
                  <button
                    onClick={loadDisasters}
                    disabled={eventsLoading}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white disabled:opacity-50"
                    title="Refresh warnings"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${eventsLoading ? "animate-spin" : ""}`} />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {TICKER_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setTickerFilter(f.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-medium border transition ${
                        tickerFilter === f.id
                          ? "bg-cyan-400/20 border-cyan-400/40 text-cyan-200"
                          : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
                {eventsLoading ? (
                  <div className="py-12 text-center text-xs text-zinc-400">
                    Fetching live alerts from GDACS, NASA EONET &amp; USGS...
                  </div>
                ) : filteredTickerEvents.length === 0 ? (
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs text-zinc-400 space-y-2">
                    <div className="flex items-center gap-2 text-zinc-300 font-medium">
                      <AlertTriangle className="w-4 h-4 text-zinc-500" />
                      <span>No active alerts for this filter</span>
                    </div>
                    <p className="leading-relaxed">
                      We only show verified events from connected public feeds. No simulated alerts are mixed into the live feed.
                    </p>
                  </div>
                ) : (
                  filteredTickerEvents.slice(0, 15).map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded-xl bg-[#0D1322] border border-white/[0.07] hover:border-cyan-400/35 transition space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            SEVERITY_STYLE[ev.severity] || SEVERITY_STYLE.BLUE
                          }`}
                        >
                          <span>{CATEGORY_EMOJI[ev.category] || "⚡"}</span>
                          <span>{ev.categoryLabel}</span>
                        </span>
                        <span className="text-[10px] text-zinc-500">{ev.source}</span>
                      </div>
                      <div className="text-xs font-semibold text-white leading-snug">{ev.name}</div>
                      <div className="text-[11px] text-zinc-400 flex items-center justify-between gap-2 pt-1">
                        <span className="truncate">{ev.location}</span>
                        <span className="text-[10px] text-zinc-500 flex-shrink-0">
                          {new Date(ev.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-zinc-400">
                          Status: <span className="text-zinc-200">{ev.severityLabel}</span>
                        </span>
                        {ev.sourceUrl && (
                          <a
                            href={ev.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                          >
                            <span>Source</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* 6. Featured Landfall Intelligence Panel */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-3xl bg-gradient-to-br from-[#0F1B33] via-[#0C1322] to-[#0B101D] border border-cyan-400/25 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-400/15 border border-cyan-400/30 text-xs font-semibold text-cyan-300">
              <span>🌀 Signature Feature</span>
              <span>•</span>
              <span>Landfall Intelligence</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Where &amp; When Could a Cyclone Reach the Coast?
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Our dedicated Landfall Intelligence module tracks active tropical storms, visualizes possible coastal crossing zones with forecast uncertainty, and strictly separates{" "}
              <strong className="text-white">Forecast</strong>,{" "}
              <strong className="text-white">Automated Detection</strong>, and{" "}
              <strong className="text-white">Official Confirmation</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
              <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-200">
                Active cyclones in feed:{" "}
                <strong className="text-cyan-300">
                  {eventsLoading ? "..." : liveCyclones.length}
                </strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-200">
                Includes clearly labeled Simulated Demo Replay
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto flex-shrink-0">
            <Link
              href="/landfall"
              className="px-5 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <span>Explore Landfall Map</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/landfall#history"
              className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-zinc-200 font-medium text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <span>View Alert History</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Global Disaster Situation Summary (Real Counts Only) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-white/[0.08] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Global Disaster Situation Summary
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Live counts directly from GDACS, NASA EONET, and USGS. No invented statistics.
            </p>
          </div>
          <Link
            href="/command-center"
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
          >
            <span>Open Command Center</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Active Events", value: summaryCounts.total, accent: "text-white" },
            { label: "Severe (Red)", value: summaryCounts.severe, accent: "text-red-400" },
            { label: "Cyclones / Storms", value: summaryCounts.cyclones, accent: "text-cyan-300" },
            { label: "Floods", value: summaryCounts.floods, accent: "text-sky-300" },
            { label: "Earthquakes (M4.5+)", value: summaryCounts.earthquakes, accent: "text-amber-300" },
            { label: "Wildfires", value: summaryCounts.wildfires, accent: "text-orange-300" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-4 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-1"
            >
              <div className="text-[11px] text-zinc-400">{stat.label}</div>
              <div className={`text-2xl font-bold ${stat.accent}`}>
                {eventsLoading ? "—" : stat.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Weather & Flood Risk Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-white/[0.08] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Weather &amp; Flood Risk Highlights
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Live conditions from Open-Meteo. Click any city for its 48-hour forecast and rainfall risk.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link
              href="/weather-report"
              className="font-medium text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
            >
              <span>Weather Intelligence</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/gee-twin"
              className="font-medium text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
            >
              <span>Flood Analysis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {snapshotsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-[#0D1322] border border-white/[0.08] animate-pulse" />
            ))}
          </div>
        ) : snapshots.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#0D1322] border border-white/[0.08] text-sm text-zinc-400">
            Weather data is temporarily unavailable. Please search for a city above or try again shortly.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {snapshots.map((snap) => (
              <button
                key={snap.location.id}
                onClick={() => handleSelectLocation(snap.location)}
                className="text-left p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] hover:border-cyan-400/40 transition space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-semibold text-white">{snap.location.name}</div>
                    <div className="text-xs text-zinc-400">{snap.location.country}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                      SEVERITY_STYLE[snap.riskSummary.level] || SEVERITY_STYLE.BLUE
                    }`}
                  >
                    {snap.riskSummary.label}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Thermometer className="w-4 h-4 text-cyan-400" />
                    <span className="text-2xl font-bold text-white">{snap.current.temperatureC}°C</span>
                  </div>
                  <span className="text-xs text-zinc-300">{snap.current.condition}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/5">
                  <span className="flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5" /> {snap.current.windSpeedKmh} km/h
                  </span>
                  <span className="flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5" /> {snap.current.precipitationMm} mm
                  </span>
                  <span>Humidity {snap.current.humidityPct}%</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 9. Evacuation Assistance Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-white/[0.08]">
        <div className="rounded-2xl bg-[#0D1322] border border-white/[0.08] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
              <Navigation className="w-4 h-4" />
              <span>Global Evacuation Assistance</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Plan Possible Routes to Nearby Hospitals &amp; Shelters
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Search any starting point worldwide to view real road routes and nearby mapped emergency facilities. Because live road closures aren&apos;t always available, we use honest labels like <em>Possible route</em> and <em>Road status unknown</em> — never claiming a route is guaranteed safe.
            </p>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-100/90">
              During an active emergency, follow instructions from local emergency authorities. This route information is an assistance tool, not a replacement for official evacuation orders.
            </div>
          </div>
          <Link
            href="/evacuation"
            className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm inline-flex items-center gap-2 flex-shrink-0 transition"
          >
            <span>Open Evacuation Router</span>
            <ArrowRight className="w-4 h-4 text-cyan-400" />
          </Link>
        </div>
      </section>

      {/* 10. How the Platform Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-white/[0.08] space-y-6">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-white">How VayuKavach 360 Works</h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            Four simple steps from open global data to clear safety guidance.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: "1",
              title: "Collect Open Data",
              desc: "Reads live weather, cyclone, flood, wildfire, and earthquake reports from trusted public services.",
              icon: Database,
            },
            {
              step: "2",
              title: "Map & Monitor",
              desc: "Places every event at its real latitude and longitude on our 3D Earth and interactive maps.",
              icon: Compass,
            },
            {
              step: "3",
              title: "Explain the Risk",
              desc: "Translates forecasts into plain English with clear uncertainty notes and severity levels.",
              icon: HelpCircle,
            },
            {
              step: "4",
              title: "Support Safety Actions",
              desc: "Shares practical safety steps, elevation screening, and possible road routes to nearby facilities.",
              icon: Shield,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center text-cyan-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono text-zinc-500">STEP 0{item.step}</span>
                </div>
                <h3 className="text-sm font-bold text-white">{item.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 11. Trust, Data Sources & Limitations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-white/[0.08] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Trust, Data Sources &amp; Honest Status
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Every capability is labeled truthfully so users and judges know exactly what is live, simulated, or planned.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/public-data" className="text-cyan-400 hover:text-cyan-300 font-medium">
              Open Data Portal →
            </Link>
            <Link href="/about" className="text-zinc-300 hover:text-white font-medium">
              About Platform →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {PLATFORM_FEATURE_STATUS.slice(0, 4).map((item) => (
            <div
              key={item.module}
              className="p-4 rounded-xl bg-[#0D1322] border border-white/[0.08] space-y-2"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                {item.status === "Working" ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Info className="w-3.5 h-3.5 text-yellow-400" />
                )}
                <span className="text-zinc-300">{item.status}</span>
              </div>
              <div className="text-xs font-semibold text-white">{item.module}</div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">{item.notes}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
