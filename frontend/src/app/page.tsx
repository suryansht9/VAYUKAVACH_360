"use client";

import React, { useEffect, useState } from "react";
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

export default function LandingPage() {
  const router = useRouter();
  const { location, setLocation } = useLocation();
  const [events, setEvents] = useState<DisasterEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [snapshots, setSnapshots] = useState<WeatherForecastReport[]>([]);
  const [snapshotsLoading, setSnapshotsLoading] = useState(true);

  const loadDisasters = async () => {
    setEventsLoading(true);
    try {
      const res = await fetchGlobalDisasters();
      setEvents(res.events);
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

  return (
    <div className="min-h-screen bg-[#080A10] text-zinc-100">
      {/* Hero */}
      <section className="relative border-b border-white/[0.08] bg-gradient-to-b from-[#0C1322] via-[#080A10] to-[#080A10]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-5">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span>Global Weather Intelligence &amp; Disaster Safety Platform</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12]">
              Know the Weather. <br className="hidden sm:block" />
              <span className="text-cyan-400">Understand the Risk.</span> Stay Safe.
            </h1>

            <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed">
              Explore live weather updates, monitor active natural disasters, track severe weather, and find useful safety information for locations around the world.
            </p>
          </div>

          {/* Global Location Search */}
          <div className="max-w-3xl mx-auto">
            <GlobalLocationSearch
              currentLocation={location}
              onSelect={handleSelectLocation}
              placeholder="Search any city or location worldwide..."
            />
          </div>

          {/* Live 3D Global Disaster Globe */}
          <div className="max-w-6xl mx-auto">
            <Globe3D
              events={events}
              loading={eventsLoading}
              onRefresh={loadDisasters}
              focusLat={location?.latitude}
              focusLon={location?.longitude}
            />
          </div>
        </div>
      </section>

      {/* Global Weather Snapshot */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Live Weather Around the World</h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Real-time conditions and forecast risk from Open-Meteo. Click any city for the full 48-hour forecast.
            </p>
          </div>
          <Link
            href="/weather-report"
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
          >
            <span>Open Weather &amp; Forecast</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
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

      {/* Active Global Disasters */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-white/[0.08] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Active Global Disasters</h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Verified active events from GDACS, NASA EONET, and USGS Earthquakes. No simulated alerts.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadDisasters}
              disabled={eventsLoading}
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-300 hover:text-white flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${eventsLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <Link
              href="/command-center"
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              <span>View Command Center</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {eventsLoading ? (
          <div className="text-sm text-zinc-400 py-8">Loading active events from global feeds...</div>
        ) : events.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#0D1322] border border-white/[0.08] text-sm text-zinc-300 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-zinc-500 flex-shrink-0" />
            <span>No active disaster events were returned by the connected feeds right now.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.slice(0, 6).map((ev) => (
              <div
                key={ev.id}
                className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        SEVERITY_STYLE[ev.severity] || SEVERITY_STYLE.BLUE
                      }`}
                    >
                      {ev.severityLabel}
                    </span>
                    <span className="text-[11px] text-zinc-500">{ev.source}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-white leading-snug">{ev.name}</h3>
                  <p className="text-xs text-zinc-400 line-clamp-2">{ev.details}</p>
                </div>
                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="truncate">{ev.location}</span>
                  {ev.sourceUrl && (
                    <a
                      href={ev.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 flex-shrink-0 ml-2"
                    >
                      <span>Details</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Platform Tools */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-white/[0.08] space-y-6">
        <h2 className="text-xl sm:text-2xl font-bold text-white">Explore Safety Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              href: "/command-center",
              title: "Command Center",
              desc: "See global active disasters, local weather, alerts, and emergency numbers in one view.",
              icon: Shield,
            },
            {
              href: "/weather-report",
              title: "Weather & Forecast",
              desc: "Current conditions, 48-hour hourly forecast, 7-day outlook, and rainfall alerts worldwide.",
              icon: Compass,
            },
            {
              href: "/gee-twin",
              title: "Flood & Terrain Analysis",
              desc: "Explore elevation and simulate water-level exposure for any location worldwide.",
              icon: Layers,
            },
            {
              href: "/evacuation",
              title: "Evacuation Router",
              desc: "Find nearby hospitals and shelters and view road routes with official safety notices.",
              icon: Navigation,
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] hover:border-cyan-400/40 transition flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-cyan-400">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-white group-hover:text-cyan-400 transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{tool.desc}</p>
                </div>
                <span className="text-xs font-medium text-cyan-400 flex items-center gap-1">
                  Open <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            );
          })}
        </div>

        <Link
          href="/public-data"
          className="mt-2 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] hover:border-cyan-400/30 transition flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-cyan-400" />
            <div>
              <div className="text-sm font-semibold text-white">Open Weather &amp; Disaster Data Portal</div>
              <div className="text-xs text-zinc-400">
                Inspect live data sources, API health, update frequency, and export active global events.
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-cyan-400 flex-shrink-0" />
        </Link>
      </section>
    </div>
  );
}
