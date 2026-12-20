"use client";

import React, { useEffect, useState } from "react";
import {
  Thermometer,
  Wind,
  Droplets,
  Gauge,
  Eye,
  CloudRain,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  MapPin,
  ShieldAlert,
  Info,
} from "lucide-react";
import { GlobalLocationSearch } from "@/components/GlobalLocationSearch";
import { useLocation } from "@/context/LocationContext";
import { DisasterEvent, WeatherForecastReport } from "@/lib/globalTypes";
import { fetchGlobalDisasters, fetchGlobalWeather } from "@/lib/globalDataService";
import { haversineDistanceKm } from "@/lib/locationService";

const RISK_BADGE: Record<string, string> = {
  RED: "bg-red-500/15 text-red-300 border-red-500/30",
  ORANGE: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  YELLOW: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  BLUE: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  GREEN: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

export function LiveWeatherLocator() {
  const { location, setLocation } = useLocation();
  const [report, setReport] = useState<WeatherForecastReport | null>(null);
  const [nearbyEvents, setNearbyEvents] = useState<Array<DisasterEvent & { distanceKm: number }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedHourIdx, setSelectedHourIdx] = useState(0);

  const loadWeather = async () => {
    if (!location) return;
    setLoading(true);
    setError(null);
    try {
      const [w, d] = await Promise.all([
        fetchGlobalWeather(location),
        fetchGlobalDisasters().catch(() => ({ events: [] as DisasterEvent[], providers: [], retrievedAt: "" })),
      ]);
      setReport(w);
      setSelectedHourIdx(0);

      const close = d.events
        .map((ev) => ({
          ...ev,
          distanceKm: haversineDistanceKm(location.latitude, location.longitude, ev.latitude, ev.longitude),
        }))
        .filter((ev) => ev.distanceKm <= 600)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 6);
      setNearbyEvents(close);
    } catch (err: any) {
      setError(err?.message || "Could not load weather forecast right now.");
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWeather();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.latitude, location?.longitude]);

  const current = report?.current;
  const hourly = report?.hourly48h || [];
  const daily = report?.daily7d || [];
  const selectedHour = hourly[selectedHourIdx] || hourly[0];

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <MapPin className="w-4 h-4 text-cyan-400" />
            <span>Choose any city, town, village, or GPS location</span>
          </div>
          {location && (
            <button
              onClick={loadWeather}
              disabled={loading}
              className="self-start sm:self-auto px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-300 hover:text-white flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          )}
        </div>
        <GlobalLocationSearch
          currentLocation={location}
          onSelect={(loc) => setLocation(loc)}
          compact
        />
      </div>

      {/* Empty state if user has not picked a location */}
      {!location && (
        <div className="p-10 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] text-center space-y-2">
          <MapPin className="w-8 h-8 text-cyan-400 mx-auto" />
          <h3 className="text-base font-semibold text-white">Search a location to view weather</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Enter any city or country above, click &ldquo;My Location&rdquo; to use GPS, or pick one of the popular cities. No fixed default city is assumed.
          </p>
        </div>
      )}

      {location && loading && !report && (
        <div className="p-10 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] text-center text-sm text-zinc-400">
          Loading live weather for {location.displayName}...
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && current && (
        <>
          {/* Current Weather Card */}
          <div className="p-6 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] uppercase tracking-wider text-cyan-400 font-medium">
                  Current Weather Conditions
                </div>
                <h2 className="text-2xl font-bold text-white">{report.location.displayName}</h2>
                <p className="text-xs text-zinc-400 font-mono">
                  {report.location.latitude.toFixed(4)}°, {report.location.longitude.toFixed(4)}° • Timezone:{" "}
                  {report.location.timezone}
                </p>
              </div>

              <span
                className={`self-start px-3 py-1 rounded-full text-xs font-semibold border ${
                  RISK_BADGE[report.riskSummary.level] || RISK_BADGE.BLUE
                }`}
              >
                {report.riskSummary.label}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-4 flex items-center gap-4 p-4 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <Thermometer className="w-10 h-10 text-cyan-400 flex-shrink-0" />
                <div>
                  <div className="text-4xl font-bold text-white">{current.temperatureC}°C</div>
                  <div className="text-sm text-zinc-300">{current.condition}</div>
                  <div className="text-xs text-zinc-400">Feels like {current.feelsLikeC}°C</div>
                </div>
              </div>

              <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-sky-400" /> Humidity
                  </div>
                  <div className="text-lg font-semibold text-white mt-1">{current.humidityPct}%</div>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5 text-cyan-400" /> Wind
                  </div>
                  <div className="text-lg font-semibold text-white mt-1">
                    {current.windSpeedKmh} km/h
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {current.windDirectionLabel} • Gusts {current.windGustsKmh} km/h
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-amber-400" /> Pressure
                  </div>
                  <div className="text-lg font-semibold text-white mt-1">
                    {current.pressureHpa} hPa
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                    <CloudRain className="w-3.5 h-3.5 text-blue-400" /> Current Rain
                  </div>
                  <div className="text-lg font-semibold text-white mt-1">
                    {current.precipitationMm} mm
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-emerald-400" /> Visibility
                  </div>
                  <div className="text-lg font-semibold text-white mt-1">
                    {typeof current.visibilityM === "number"
                      ? `${(current.visibilityM / 1000).toFixed(1)} km`
                      : "N/A"}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-zinc-400" /> Updated
                  </div>
                  <div className="text-xs font-medium text-white mt-1">
                    {new Date(report.retrievedAt).toLocaleTimeString()}
                  </div>
                  <div className="text-[10px] text-zinc-500">{report.source}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 48-Hour Weather Risk Summary (NOT Official Warnings) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                {report.riskSummary.level === "GREEN" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                )}
                <span>48-Hour Forecast Risk Check</span>
              </div>
              <p className="text-sm text-zinc-200">{report.riskSummary.headline}</p>
              {report.riskSummary.reasons.length > 0 && (
                <ul className="space-y-1.5 text-xs text-zinc-300 list-disc pl-4">
                  {report.riskSummary.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
              <div className="pt-2 border-t border-white/5 space-y-1">
                <div className="text-[11px] font-medium text-zinc-400">Simple safety tips:</div>
                {report.riskSummary.safetyTips.map((tip, i) => (
                  <p key={i} className="text-xs text-zinc-300">
                    • {tip}
                  </p>
                ))}
              </div>
              <p className="text-[11px] text-zinc-500 flex items-start gap-1.5 pt-1">
                <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                <span>
                  This summary is calculated from the Open-Meteo forecast. It is not an official government warning.
                </span>
              </p>
            </div>

            {/* Nearby Verified Disaster Events (within 600 km) */}
            <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <AlertTriangle className="w-4 h-4 text-orange-400" />
                  <span>Nearby Active Disasters (within 600 km)</span>
                </div>
                <span className="text-[11px] text-zinc-500">GDACS / NASA / USGS</span>
              </div>
              {nearbyEvents.length === 0 ? (
                <p className="text-xs text-zinc-400 py-4">
                  No active disaster events were found within 600 km of {report.location.name} in the connected global feeds. Always check local official alerts as well.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {nearbyEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{ev.name}</div>
                        <div className="text-[11px] text-zinc-400">
                          {ev.categoryLabel} • {ev.distanceKm} km away • {ev.source}
                        </div>
                      </div>
                      {ev.sourceUrl && (
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-cyan-400 hover:text-cyan-300 flex-shrink-0"
                          title="Open source"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 48-Hour Hourly Forecast */}
          <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-white">Next 48 Hours Forecast</h3>
                <p className="text-xs text-zinc-400">
                  Temperature, chance of rain, expected rainfall, and wind speed.
                </p>
              </div>
              {selectedHour && (
                <div className="text-xs text-cyan-300 font-mono">
                  {selectedHour.hourLabel}: {selectedHour.temperatureC}°C • Rain {selectedHour.precipitationProbPct}% ({selectedHour.precipitationMm} mm) • Wind {selectedHour.windSpeedKmh} km/h
                </div>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-2">
              {hourly.map((h, idx) => (
                <button
                  key={h.time}
                  onClick={() => setSelectedHourIdx(idx)}
                  className={`flex-shrink-0 w-24 p-3 rounded-xl border text-center transition space-y-1 ${
                    idx === selectedHourIdx
                      ? "bg-cyan-400/15 border-cyan-400/50 text-white"
                      : "bg-white/[0.03] border-white/[0.06] text-zinc-300 hover:bg-white/[0.07]"
                  }`}
                >
                  <div className="text-[10px] text-zinc-400 font-mono truncate">{h.hourLabel}</div>
                  <div className="text-base font-bold text-white">{h.temperatureC}°C</div>
                  <div className="text-[11px] text-sky-300">{h.precipitationProbPct}% rain</div>
                  <div className="text-[10px] text-zinc-400">{h.precipitationMm} mm</div>
                  <div className="text-[10px] text-zinc-500">{h.windSpeedKmh} km/h</div>
                </button>
              ))}
            </div>
          </div>

          {/* 7-Day Daily Forecast */}
          <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-4">
            <h3 className="text-base font-semibold text-white">7-Day Forecast</h3>
            <div className="divide-y divide-white/[0.06]">
              {daily.map((d) => (
                <div
                  key={d.date}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div className="w-36 font-medium text-white">{d.dayLabel}</div>
                  <div className="flex-1 min-w-[140px] text-xs text-zinc-300">{d.condition}</div>
                  <div className="text-xs text-sky-300 w-28">
                    {d.precipitationProbMaxPct}% • {d.precipitationSumMm} mm
                  </div>
                  <div className="text-xs text-zinc-400 w-24">Wind {d.windSpeedMaxKmh} km/h</div>
                  <div className="font-mono text-xs text-white w-24 text-right">
                    {d.tempMinC}° / <strong>{d.tempMaxC}°C</strong>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
              <span>
                Data category: Forecast &amp; current observations (separate from historical ERA5 reanalysis).
              </span>
              <a
                href={report.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              >
                <span>Source: {report.source}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
