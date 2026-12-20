"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  HelpCircle,
  Info,
  Loader2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Wind,
} from "lucide-react";
import { GlobalLocationSearch } from "@/components/GlobalLocationSearch";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";
import { RiskIntelligenceMap } from "@/components/RiskIntelligenceMap";
import { useLocation } from "@/context/LocationContext";
import { GlobalLocation } from "@/lib/globalTypes";
import {
  RiskIntelligenceReport,
  RiskTier,
  fetch48HourRiskReport,
} from "@/lib/riskIntelligenceService";

const ALERTS_STORAGE_KEY = "vayukavach360_48h_alert_prefs_v1";

interface AlertPreferences {
  heavyRain: boolean;
  severeWind: boolean;
  thunderstorm: boolean;
  extremeHeat: boolean;
  floodRisk: boolean;
  officialWarnings: boolean;
}

const DEFAULT_PREFS: AlertPreferences = {
  heavyRain: true,
  severeWind: true,
  thunderstorm: true,
  extremeHeat: true,
  floodRisk: true,
  officialWarnings: true,
};

function riskBadgeClasses(tier: RiskTier): string {
  switch (tier) {
    case "Official Warning":
      return "bg-rose-600/20 text-rose-200 border-rose-500/40";
    case "Very High":
      return "bg-red-500/20 text-red-200 border-red-500/40";
    case "High":
      return "bg-orange-500/20 text-orange-200 border-orange-500/40";
    case "Moderate":
      return "bg-amber-500/20 text-amber-200 border-amber-500/40";
    default:
      return "bg-emerald-500/15 text-emerald-200 border-emerald-500/30";
  }
}

export default function RiskIntelligencePage() {
  const { location, setLocation, hasHydrated } = useLocation();
  const [userName, setUserName] = useState("");
  const [report, setReport] = useState<RiskIntelligenceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<"now" | "6h" | "12h" | "24h" | "48h">("48h");
  const [showAllHours, setShowAllHours] = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>(DEFAULT_PREFS);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ALERTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setAlertPrefs({ ...DEFAULT_PREFS, ...parsed });
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const loadReport = useCallback(async (loc: GlobalLocation) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch48HourRiskReport(loc);
      setReport(res);
    } catch (err: any) {
      setError(
        err?.message ||
          "Could not retrieve 48-hour forecast data right now. Please check your internet connection and try again."
      );
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasHydrated && location) {
      loadReport(location);
    }
  }, [hasHydrated, location, loadReport]);

  const handleSelectLocation = (loc: GlobalLocation) => {
    setLocation(loc);
  };

  const handleMapClickLocation = useCallback(
    (lat: number, lon: number) => {
      const customLoc: GlobalLocation = {
        id: `map-${lat}-${lon}`,
        name: `Selected Point (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
        displayName: `Map Selection (${lat.toFixed(4)}°, ${lon.toFixed(4)}°)`,
        country: "Custom Map Coordinates",
        countryCode: "",
        latitude: lat,
        longitude: lon,
        timezone: "auto",
        locationType: "coordinates",
        source: "coordinates",
      };
      setLocation(customLoc);
    },
    [setLocation]
  );

  const handleSavePrefs = () => {
    try {
      window.localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alertPrefs));
      setSavedMsg(
        "In-app alert preferences saved for this browser. Note: Email/SMS/mobile push require external delivery providers and are not sent by this prototype."
      );
      setTimeout(() => setSavedMsg(null), 6000);
    } catch {
      setSavedMsg("Could not save preferences in local storage.");
    }
  };

  const displayedHours = report
    ? showAllHours
      ? report.hourly48h
      : report.hourly48h.slice(0, 24)
    : [];

  const activeInAppAlerts = report
    ? [
        alertPrefs.heavyRain && report.hazards[0]?.detected ? "Heavy rainfall risk detected" : null,
        alertPrefs.severeWind && report.hazards[1]?.detected ? "Strong wind gusts detected" : null,
        alertPrefs.thunderstorm && report.hazards[2]?.detected ? "Thunderstorm signal detected" : null,
        alertPrefs.extremeHeat && report.hazards[3]?.detected ? "Extreme temperature risk detected" : null,
        alertPrefs.officialWarnings && report.hasOfficialNearbyAlert
          ? `${report.nearbyOfficialAlerts.length} nearby official feed alert(s)`
          : null,
      ].filter(Boolean)
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-start space-x-3">
          <Link
            href="/"
            className="w-9 h-9 mt-0.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300 transition-colors border border-white/10 flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              48-Hour Forecast &amp; Upcoming Disaster Risks
            </h1>
            <p className="text-xs text-zinc-300 mt-1">
              Enter your location to see what the weather is like now, what may happen over the next 12, 24, and 48 hours, and what you should do.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExplainThisFeature
            title="48-Hour Weather Risk Intelligence"
            status="Working"
            whatItDoes="Creates a personalized, plain-English 48-hour weather risk report with hourly timeline, interactive map, safety advice, and separate nearby official alerts."
            howItWorks="Fetches live hourly forecasts from Open-Meteo and nearby official alerts from GDACS, NASA EONET, and USGS. Compares rain, wind gusts, thunderstorms, heat/cold, and visibility against transparent thresholds."
            dataUsed="Open-Meteo Forecast API (live weather models) + GDACS / NASA EONET / USGS public feeds. Zero fabricated weather numbers."
            limitations="A 48-hour forecast is an estimate, NOT a guarantee. Local severe weather can change rapidly. Official warnings always take priority."
          />
          <Link
            href="/disaster-relief-fund"
            className="px-3.5 py-2 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium text-xs hover:bg-amber-500/25 transition"
          >
            Disaster Relief Fund
          </Link>
        </div>
      </div>

      {/* Simple User Input Card */}
      <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-1">
            <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
              1. Your Name (optional)
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g. Suryansh"
              className="w-full px-3.5 py-3.5 rounded-xl bg-[#0D1322] border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60"
            />
            <p className="text-[10px] text-zinc-500 mt-1">Used only to personalize your report.</p>
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
              2. Location (required — city, town, village, district, country, or postal code)
            </label>
            <GlobalLocationSearch
              onSelect={handleSelectLocation}
              currentLocation={location}
              placeholder="Search city, town, village, district, state, country, or lat, lon..."
              showQuickCities={true}
            />
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
          <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
          <p className="text-xs">Analyzing live 48-hour forecast and checking nearby official alerts...</p>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-5 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty prompt */}
      {!location && !loading && !report && (
        <div className="rounded-2xl bg-[#0B0F1A] border border-dashed border-white/15 p-10 text-center space-y-2">
          <MapPin className="w-6 h-6 text-cyan-400 mx-auto" />
          <h2 className="text-sm font-semibold text-white">Choose a location to generate your 48-hour report</h2>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Search any city, town, village, or country above — or click &ldquo;My Location&rdquo; or one of the popular global cities.
          </p>
        </div>
      )}

      {/* REPORT */}
      {report && !loading && (
        <div className="space-y-6">
          {/* Personalized Headline Banner */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0D1528] to-[#0B0F1A] border border-white/[0.1] p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs text-cyan-400 font-medium">
                  Personal 48-Hour Weather Safety Report
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  Hello {userName.trim() || "there"}, here is your weather safety report for{" "}
                  <span className="text-cyan-300">{report.location.name}</span>.
                </h2>
                <p className="text-xs text-zinc-300 max-w-2xl leading-relaxed">
                  {report.overallHeadline}
                </p>
              </div>
              <div className="flex flex-col items-start md:items-end gap-2 flex-shrink-0">
                <span
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${riskBadgeClasses(
                    report.overallForecastRisk
                  )}`}
                >
                  Forecast Risk: {report.overallForecastRisk}
                </span>
                <button
                  onClick={() => setShowExplain((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-cyan-300"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showExplain ? "Hide Explanation" : "Explain My Weather Report"}
                </button>
              </div>
            </div>

            {/* Source & Honesty Strip */}
            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
              <span>
                Source: <strong className="text-zinc-200">{report.source}</strong> · Timezone: {report.timezone}
              </span>
              <span>
                Last updated: {new Date(report.retrievedAt).toLocaleString()}
              </span>
            </div>

            {report.missingFields.length > 0 && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[11px] text-amber-200">
                Missing provider field(s) for this location: {report.missingFields.join(", ")}. Shown as unavailable rather than estimated.
              </div>
            )}
          </div>

          {/* Explain My Weather Report Panel */}
          {showExplain && (
            <div className="rounded-2xl bg-cyan-500/[0.05] border border-cyan-400/25 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
                <Info className="w-4 h-4" /> Explain My Weather Report (Plain English)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-semibold text-white">What the forecast means</div>
                  <p className="text-zinc-300 leading-relaxed">{report.explanation.whatItMeans}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-white">Why this risk level was shown</div>
                  <p className="text-zinc-300 leading-relaxed">{report.explanation.whyWarningGenerated}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-white">When weather may need attention</div>
                  <p className="text-zinc-300 leading-relaxed">{report.explanation.whenWorse}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-white">What is uncertain</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-zinc-300">
                    {report.explanation.uncertainties.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* SEPARATE Official Warnings Section */}
          <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                Official Nearby Alerts (Separate from App Forecast Assessment)
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                  report.hasOfficialNearbyAlert
                    ? riskBadgeClasses("Official Warning")
                    : "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                }`}
              >
                {report.hasOfficialNearbyAlert
                  ? `${report.nearbyOfficialAlerts.length} Official Feed Alert(s) within 600 km`
                  : "No nearby alerts in GDACS/EONET/USGS"}
              </span>
            </div>
            {report.hasOfficialNearbyAlert ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {report.nearbyOfficialAlerts.map((item) => (
                  <div
                    key={item.event.id}
                    className="rounded-xl bg-rose-500/[0.06] border border-rose-500/25 p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{item.event.name}</span>
                      <span className="text-[10px] font-mono text-rose-300">{item.distanceKm} km</span>
                    </div>
                    <p className="text-[11px] text-zinc-300">
                      {item.event.categoryLabel} · Source: {item.event.source} · {item.event.severityLabel}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                No active GDACS, NASA EONET, or USGS alerts were detected within 600 km of {report.location.name}. Always verify with your national meteorological agency for local advisories.
              </p>
            )}
          </div>

          {/* Current Conditions */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { icon: Thermometer, label: "Temp / Feels", value: `${report.current.temperatureC ?? "—"}°C`, sub: `Feels ${report.current.feelsLikeC ?? "—"}°C` },
              { icon: Droplets, label: "Humidity", value: `${report.current.humidityPct ?? "—"}%`, sub: report.current.condition },
              { icon: CloudRain, label: "Current Rain", value: `${report.current.precipitationMm ?? "—"} mm`, sub: "Last interval" },
              { icon: Wind, label: "Wind Speed", value: `${report.current.windSpeedKmh ?? "—"} km/h`, sub: `Dir ${report.current.windCompass}` },
              { icon: Compass, label: "Wind Gusts", value: `${report.current.windGustsKmh ?? "—"} km/h`, sub: `Pressure ${report.current.pressureHpa ?? "—"} hPa` },
              { icon: Eye, label: "Visibility", value: report.current.visibilityM != null ? `${(report.current.visibilityM / 1000).toFixed(1)} km` : "—", sub: "Model estimate" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <Icon className="w-3.5 h-3.5 text-cyan-400" /> {item.label}
                  </div>
                  <div className="text-lg font-bold text-white">{item.value}</div>
                  <div className="text-[10px] text-zinc-500 truncate">{item.sub}</div>
                </div>
              );
            })}
          </div>

          {/* 6h / 12h / 24h / 48h Window Breakdown */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Forecast Windows (6h / 12h / 24h / 48h)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {report.periods.map((p) => {
                const selected = selectedPeriod === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPeriod(p.id)}
                    className={`text-left rounded-2xl p-4 border transition space-y-2 ${
                      selected
                        ? "bg-cyan-500/[0.08] border-cyan-400/50"
                        : "bg-[#0B0F1A] border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{p.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] border ${riskBadgeClasses(p.tier)}`}>
                        {p.tier}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">{p.summary}</p>
                    <div className="text-[10px] text-zinc-400 pt-1 border-t border-white/[0.06]">
                      Rain peak: {p.maxRainMm ?? "—"} mm/h · Gust peak: {p.maxGustKmh ?? "—"} km/h
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Map */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">48-Hour Weather Risk Map</h3>
              <div className="flex flex-wrap gap-1.5">
                {(["now", "6h", "12h", "24h", "48h"] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setSelectedPeriod(period)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium uppercase border transition ${
                      selectedPeriod === period
                        ? "bg-cyan-400 text-slate-950 border-cyan-300"
                        : "bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    {period === "now" ? "Now" : `Next ${period}`}
                  </button>
                ))}
              </div>
            </div>
            <RiskIntelligenceMap
              report={report}
              selectedPeriod={selectedPeriod}
              onMapClickLocation={handleMapClickLocation}
            />
          </div>

          {/* Hazard Breakdown & Safety Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">Hazard-by-Hazard Risk Explanation</h3>
              <p className="text-[11px] text-zinc-400">
                Each risk level is explained directly from forecast values — no arbitrary probability scores.
              </p>
              <div className="space-y-2.5">
                {report.hazards.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl bg-[#0D1322] border border-white/[0.06] p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{h.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] border ${riskBadgeClasses(h.tier)}`}>
                        {h.tier}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300">{h.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Recommended Safety Actions
              </h3>
              <div className="space-y-3">
                {report.recommendations.map((rec) => (
                  <div
                    key={rec.category}
                    className="rounded-xl bg-[#0D1322] border border-white/[0.06] p-3.5 space-y-1.5"
                  >
                    <div className="text-xs font-semibold text-cyan-300">{rec.title}</div>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-zinc-300">
                      {rec.actions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Hour-by-Hour 48-Hour Timeline */}
          <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] overflow-hidden">
            <div className="p-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">Hour-by-Hour 48-Hour Forecast Timeline</h3>
                <p className="text-[11px] text-zinc-400">
                  Rows highlighted in amber/orange/red indicate periods needing extra attention.
                </p>
              </div>
              <button
                onClick={() => setShowAllHours((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-cyan-300"
              >
                {showAllHours ? "Show First 24 Hours" : "Show Full 48 Hours"}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.03] text-zinc-400 text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4">Time</th>
                    <th className="py-2.5 px-3">Temp</th>
                    <th className="py-2.5 px-3">Rain Prob</th>
                    <th className="py-2.5 px-3">Rainfall</th>
                    <th className="py-2.5 px-3">Wind / Gusts</th>
                    <th className="py-2.5 px-3">Condition</th>
                    <th className="py-2.5 px-4">Risk &amp; Warning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {displayedHours.map((h) => (
                    <tr
                      key={h.time}
                      className={
                        h.riskTier === "Very High" || h.riskTier === "High"
                          ? "bg-orange-500/[0.08]"
                          : h.riskTier === "Moderate"
                          ? "bg-amber-500/[0.05]"
                          : "hover:bg-white/[0.02]"
                      }
                    >
                      <td className="py-2.5 px-4 font-mono text-zinc-200 whitespace-nowrap">{h.label}</td>
                      <td className="py-2.5 px-3 text-white whitespace-nowrap">
                        {h.temperatureC != null ? `${h.temperatureC}°C` : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-cyan-300 whitespace-nowrap">
                        {h.rainProbPct != null ? `${h.rainProbPct}%` : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-200 whitespace-nowrap">
                        {h.precipitationMm != null ? `${h.precipitationMm} mm` : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-200 whitespace-nowrap">
                        {h.windSpeedKmh != null ? `${h.windSpeedKmh}` : "—"} /{" "}
                        {h.windGustsKmh != null ? `${h.windGustsKmh}` : "—"} km/h ({h.windCompass})
                      </td>
                      <td className="py-2.5 px-3 text-zinc-300 whitespace-nowrap">{h.condition}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] border ${riskBadgeClasses(h.riskTier)}`}>
                          {h.riskTier}
                        </span>
                        {h.warningTag && (
                          <span className="ml-2 text-[10px] text-amber-300">{h.warningTag}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Alert & Notification Preferences (In-App First) */}
          <div className="rounded-2xl bg-[#0B0F1A] border border-white/[0.08] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-400" />
                  Saved Location Alert Preferences (In-App)
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Configure which in-app warnings you want highlighted for {report.location.name}. External SMS, email, and push notifications require third-party delivery services.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSavePrefs}
                className="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300"
              >
                Save Preferences
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              {(
                [
                  ["heavyRain", "Heavy Rainfall"],
                  ["severeWind", "Severe Wind"],
                  ["thunderstorm", "Thunderstorm"],
                  ["extremeHeat", "Extreme Heat/Cold"],
                  ["floodRisk", "Flood-Related Risk"],
                  ["officialWarnings", "Official Warnings"],
                ] as Array<[keyof AlertPreferences, string]>
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 rounded-xl bg-[#0D1322] border border-white/[0.06] px-3 py-2.5 cursor-pointer text-zinc-200"
                >
                  <input
                    type="checkbox"
                    checked={alertPrefs[key]}
                    onChange={(e) => setAlertPrefs((p) => ({ ...p, [key]: e.target.checked }))}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            {savedMsg && (
              <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2">
                {savedMsg}
              </div>
            )}

            {activeInAppAlerts.length > 0 && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 text-xs text-amber-200">
                <strong>Active In-App Alerts:</strong> {activeInAppAlerts.join(" · ")}
              </div>
            )}
          </div>

          {/* Connected Evacuation Assistance (Shown only when relevant risk is detected) */}
          {report.overallForecastRisk !== "Low" || report.hasOfficialNearbyAlert ? (
            <div className="rounded-2xl bg-[#0D1322] border border-orange-500/35 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-orange-300 text-xs font-semibold uppercase tracking-wider">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Evacuation Assistance Recommended to Review</span>
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Check Possible Evacuation Routes for {report.location.name}
                  </h3>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Because your 48-hour forecast shows <strong>{report.overallForecastRisk}</strong> risk
                    {report.hasOfficialNearbyAlert ? " and nearby official alerts" : ""}, review nearby shelters and possible road routes below.
                  </p>
                </div>
                <Link
                  href="/evacuation"
                  className="px-4 py-2.5 rounded-xl bg-orange-400 hover:bg-orange-300 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5 flex-shrink-0 transition"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Open Evacuation Routes</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-1">
                  <div className="text-zinc-400">Affected Area</div>
                  <div className="text-white font-medium">{report.location.displayName || report.location.name}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-1">
                  <div className="text-zinc-400">Evacuation Routes</div>
                  <div className="text-amber-200 font-medium">Possible Route — Check Open Map</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-1">
                  <div className="text-zinc-400">Road Closures</div>
                  <div className="text-zinc-200 font-medium">Road Condition Unknown</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-1">
                  <div className="text-zinc-400">Verified Shelters</div>
                  <div className="text-zinc-200 font-medium">View Nearby Mapped Shelters</div>
                </div>
              </div>

              <p className="text-[11px] text-amber-100/90 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                Always follow official local emergency instructions. VayuKavach 360 does not guarantee any road is safe or open.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#0D1322] border border-emerald-500/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>No evacuation-related weather risk is currently detected for {report.location.name}. Always check official local advisories.</span>
              </div>
              <Link href="/evacuation" className="text-cyan-400 hover:text-cyan-300 font-medium whitespace-nowrap">
                View Shelters &amp; Routes →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
