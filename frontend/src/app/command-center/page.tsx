"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Shield,
  RefreshCw,
  AlertTriangle,
  PhoneCall,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  Navigation,
  Layers,
  Compass,
  Database,
} from "lucide-react";
import { GlobalLocationSearch } from "@/components/GlobalLocationSearch";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";
import { useLocation } from "@/context/LocationContext";
import {
  DisasterCategory,
  DisasterEvent,
  ProviderStatus,
  WeatherForecastReport,
} from "@/lib/globalTypes";
import { fetchGlobalDisasters, fetchGlobalWeather } from "@/lib/globalDataService";
import { getEmergencyContacts, haversineDistanceKm } from "@/lib/locationService";

const SEVERITY_STYLE: Record<string, string> = {
  RED: "bg-red-500/15 text-red-300 border-red-500/30",
  ORANGE: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  YELLOW: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  BLUE: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  GREEN: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

export default function CommandCenterPage() {
  const { location, setLocation } = useLocation();
  const [events, setEvents] = useState<DisasterEvent[]>([]);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [loadingEvents, setLoadingEvents] = useState(true);

  const [weather, setWeather] = useState<WeatherForecastReport | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<DisasterCategory | "all">("all");
  const [severityFilter, setSeverityFilter] = useState<"all" | "RED" | "ORANGE" | "YELLOW" | "BLUE">("all");
  const [searchFilter, setSearchFilter] = useState("");

  const loadDisasters = async (forceRefresh = false) => {
    setLoadingEvents(true);
    try {
      const res = await fetchGlobalDisasters(forceRefresh);
      setEvents(res.events);
      setProviders(res.providers);
      setLastUpdated(res.retrievedAt);
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    loadDisasters(false);
  }, []);

  useEffect(() => {
    if (!location) {
      setWeather(null);
      return;
    }
    setLoadingWeather(true);
    fetchGlobalWeather(location)
      .then((res) => setWeather(res))
      .catch(() => setWeather(null))
      .finally(() => setLoadingWeather(false));
  }, [location?.latitude, location?.longitude]);

  const emergency = location ? getEmergencyContacts(location.countryCode, location.country) : null;

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (categoryFilter !== "all" && ev.category !== categoryFilter) return false;
      if (severityFilter !== "all" && ev.severity !== severityFilter) return false;
      if (searchFilter.trim()) {
        const q = searchFilter.toLowerCase();
        if (
          !ev.name.toLowerCase().includes(q) &&
          !ev.location.toLowerCase().includes(q) &&
          !ev.country.toLowerCase().includes(q) &&
          !ev.source.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [events, categoryFilter, severityFilter, searchFilter]);

  const cycloneCount = events.filter((e) => e.category === "cyclone").length;
  const floodCount = events.filter((e) => e.category === "flood").length;
  const severeCount = events.filter((e) => e.severity === "RED").length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Global Disaster Command Center
            </h1>
            <p className="text-xs text-zinc-400">
              Live global alerts, local weather risk, active storm tracking, and emergency contacts.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExplainThisFeature
            title="Global Disaster Command Center"
            status="Working"
            whatItDoes="Brings together active global disaster feeds, your selected city's weather risk, provider health status, and country emergency numbers on one screen."
            howItWorks="It fetches live event lists from GDACS, NASA EONET, and USGS Earthquakes, combines them with Open-Meteo weather for your selected city, and lets you filter by disaster type or severity."
            dataUsed="GDACS, NASA EONET, USGS Earthquake Hazards, Open-Meteo Forecast API, and built-in country emergency numbers."
            limitations="Feed availability depends on external public servers. Always verify active emergencies through your local official authorities."
          />
          <button
            onClick={() => loadDisasters(true)}
            disabled={loadingEvents}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingEvents ? "animate-spin" : ""}`} />
            <span>Refresh Live Feeds</span>
          </button>
        </div>
      </div>

      {/* Location Selector */}
      <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
        <div className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
          Focus Location
        </div>
        <GlobalLocationSearch
          currentLocation={location}
          onSelect={(loc) => setLocation(loc)}
          compact
        />
      </div>

      {/* KPI Strip — ONLY real live feed counts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08]">
          <div className="text-xs text-zinc-400">Active Global Events</div>
          <div className="text-2xl font-bold text-white mt-1 font-mono">
            {loadingEvents ? "…" : events.length}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">GDACS + NASA EONET + USGS</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08]">
          <div className="text-xs text-zinc-400">Severe Warnings (Red)</div>
          <div className="text-2xl font-bold text-red-400 mt-1 font-mono">
            {loadingEvents ? "…" : severeCount}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Verified high-severity alerts</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08]">
          <div className="text-xs text-zinc-400">Cyclones / Storms</div>
          <div className="text-2xl font-bold text-orange-400 mt-1 font-mono">
            {loadingEvents ? "…" : cycloneCount}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Tracked across all basins</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/[0.08]">
          <div className="text-xs text-zinc-400">Active Floods</div>
          <div className="text-2xl font-bold text-sky-400 mt-1 font-mono">
            {loadingEvents ? "…" : floodCount}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Reported by open feeds</div>
        </div>
      </div>

      {/* Selected Location Summary & Emergency Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Local Weather &amp; Risk Summary</h2>
            <Link href="/weather-report" className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" /> Full 48h Forecast
            </Link>
          </div>
          {!location ? (
            <p className="text-sm text-zinc-400">
              Search a city or use GPS above to see weather conditions and local risk checks for your location.
            </p>
          ) : loadingWeather ? (
            <p className="text-sm text-zinc-400">Loading weather for {location.displayName}...</p>
          ) : weather ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-lg font-bold text-white">{weather.location.displayName}</div>
                  <div className="text-xs text-zinc-400">
                    {weather.current.condition} • Updated {new Date(weather.retrievedAt).toLocaleTimeString()}
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    SEVERITY_STYLE[weather.riskSummary.level] || SEVERITY_STYLE.BLUE
                  }`}
                >
                  {weather.riskSummary.label}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-zinc-400">Temp</div>
                  <div className="text-lg font-bold text-white">{weather.current.temperatureC}°C</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-zinc-400">Wind</div>
                  <div className="text-lg font-bold text-white">{weather.current.windSpeedKmh} km/h</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-zinc-400">48h Peak Rain</div>
                  <div className="text-lg font-bold text-sky-300">{weather.riskSummary.rainPeakMm} mm</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-zinc-400">48h Peak Wind</div>
                  <div className="text-lg font-bold text-white">{weather.riskSummary.windPeakKmh} km/h</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/gee-twin"
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-200 hover:bg-white/10 flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5 text-cyan-400" /> Flood &amp; Terrain Check
                </Link>
                <Link
                  href="/evacuation"
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-200 hover:bg-white/10 flex items-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5 text-emerald-400" /> Evacuation Router
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-sm text-amber-300">Unable to fetch weather for this location right now.</p>
          )}
        </div>

        {/* Emergency Contacts */}
        <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <PhoneCall className="w-4 h-4 text-emerald-400" />
            <span>Emergency Contacts</span>
          </div>
          {!emergency ? (
            <p className="text-xs text-zinc-400">
              Select a location to see relevant emergency numbers for that country.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              <div className="text-zinc-300 font-medium">{emergency.country}</div>
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
                <span className="text-emerald-200">General Emergency</span>
                <span className="text-lg font-bold font-mono text-white">{emergency.general}</span>
              </div>
              {emergency.medical && (
                <div className="flex justify-between text-zinc-300 px-1">
                  <span>Medical / Ambulance</span>
                  <span className="font-mono font-semibold">{emergency.medical}</span>
                </div>
              )}
              {emergency.police && (
                <div className="flex justify-between text-zinc-300 px-1">
                  <span>Police</span>
                  <span className="font-mono font-semibold">{emergency.police}</span>
                </div>
              )}
              {emergency.fire && (
                <div className="flex justify-between text-zinc-300 px-1">
                  <span>Fire</span>
                  <span className="font-mono font-semibold">{emergency.fire}</span>
                </div>
              )}
              <p className="text-[11px] text-zinc-400 pt-2 border-t border-white/5">{emergency.note}</p>
            </div>
          )}
        </div>
      </div>

      {/* Global Active Disasters Table with Filters */}
      <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Active Global Events</h2>
            <p className="text-xs text-zinc-400">
              Filter by disaster type, severity, or country/keyword. Showing {filteredEvents.length} of {events.length}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter by country or name..."
              className="px-3 py-1.5 rounded-lg bg-[#0D1322] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/50"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className="px-3 py-1.5 rounded-lg bg-[#0D1322] border border-white/10 text-xs text-white"
            >
              <option value="all">All types</option>
              <option value="cyclone">Cyclones / Storms</option>
              <option value="flood">Floods</option>
              <option value="earthquake">Earthquakes</option>
              <option value="wildfire">Wildfires</option>
              <option value="volcano">Volcanoes</option>
              <option value="drought">Drought</option>
            </select>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="px-3 py-1.5 rounded-lg bg-[#0D1322] border border-white/10 text-xs text-white"
            >
              <option value="all">All severities</option>
              <option value="RED">Severe (Red)</option>
              <option value="ORANGE">Significant (Orange)</option>
              <option value="YELLOW">Moderate (Yellow)</option>
              <option value="BLUE">Monitoring (Blue)</option>
            </select>
          </div>
        </div>

        {loadingEvents ? (
          <div className="py-8 text-sm text-zinc-400">Loading live disaster feeds...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="py-8 text-sm text-zinc-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-zinc-500" />
            <span>No matching active events found.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase text-zinc-400 border-b border-white/10">
                <tr>
                  <th className="py-2.5 pr-3">Event</th>
                  <th className="py-2.5 pr-3">Type</th>
                  <th className="py-2.5 pr-3">Severity</th>
                  <th className="py-2.5 pr-3">Location</th>
                  {location && <th className="py-2.5 pr-3">Distance</th>}
                  <th className="py-2.5 pr-3">Source</th>
                  <th className="py-2.5">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredEvents.slice(0, 40).map((ev) => (
                  <tr key={ev.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-3 font-medium text-white max-w-xs">
                      <div className="truncate">{ev.name}</div>
                      {ev.magnitudeOrWind && (
                        <div className="text-[10px] text-zinc-400">{ev.magnitudeOrWind}</div>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-zinc-300">{ev.categoryLabel}</td>
                    <td className="py-3 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${
                          SEVERITY_STYLE[ev.severity] || SEVERITY_STYLE.BLUE
                        }`}
                      >
                        {ev.severityLabel}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-zinc-300 max-w-[180px] truncate">{ev.location}</td>
                    {location && (
                      <td className="py-3 pr-3 font-mono text-zinc-400 whitespace-nowrap">
                        {haversineDistanceKm(location.latitude, location.longitude, ev.latitude, ev.longitude)} km
                      </td>
                    )}
                    <td className="py-3 pr-3">
                      {ev.sourceUrl ? (
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                        >
                          <span>{ev.source}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-zinc-400">{ev.source}</span>
                      )}
                    </td>
                    <td className="py-3 text-zinc-400 whitespace-nowrap">
                      {new Date(ev.updatedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Data Provider Status */}
      <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Database className="w-4 h-4 text-cyan-400" />
            <span>Live Data Provider Status</span>
          </div>
          {lastUpdated && (
            <span className="text-[11px] text-zinc-500 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Last checked: {new Date(lastUpdated).toLocaleTimeString()}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {providers.map((p) => (
            <div
              key={p.id}
              className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-start justify-between gap-2"
            >
              <div>
                <div className="text-xs font-semibold text-white">{p.name}</div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  {p.status === "online"
                    ? `${p.eventCount ?? 0} events • ${p.latencyMs ?? 0} ms`
                    : p.error || "Unavailable"}
                </div>
              </div>
              {p.status === "online" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
