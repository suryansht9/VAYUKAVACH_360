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
  MessageCircleQuestion,
  Navigation,
  HelpCircle,
  Globe2,
  AlertCircle,
  Cloud,
  CloudRain,
  EyeOff,
} from "lucide-react";
import {
  buildExternalSatelliteLink,
  fetchGdacsCycloneGeometry,
  fetchGlobalDisasters,
  fetchSatelliteImageryFrames,
  GdacsCycloneGeometryResult,
  SatelliteImageryResult,
} from "@/lib/globalDataService";
import { DisasterEvent } from "@/lib/globalTypes";
import {
  ALL_LANDFALL_STATUSES,
  buildPlainEnglishStormExplanation,
  convertLiveEventToLandfallSystem,
  FRESHNESS_STYLE,
  LANDFALL_RISK_STYLE,
  LANDFALL_STATUS_STYLE,
  LandfallSystem,
  mergeGdacsGeometryIntoSystem,
  SIMULATED_DEMO_LANDFALL,
} from "@/lib/landfallData";
import { ExplainThisFeature } from "@/components/ExplainThisFeature";
import { useLocation } from "@/context/LocationContext";

const NOT_AVAILABLE = "Not available from the current data source.";

const LandfallMap = dynamic(
  () => import("@/components/LandfallMap").then((m) => m.LandfallMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[460px] sm:h-[540px] lg:h-[580px] rounded-2xl bg-[#070A12] border border-white/10 flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
        <span className="text-xs text-zinc-400">Loading landfall tracking map...</span>
      </div>
    ),
  }
);

function formatSafeDate(dateStr?: string): string {
  if (!dateStr) return NOT_AVAILABLE;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return NOT_AVAILABLE;
  const local = d.toLocaleString();
  const utc = d.toISOString().slice(11, 16) + " UTC";
  return `${local} (${utc})`;
}

export default function LandfallIntelligencePage() {
  const { location: userLocation } = useLocation();
  const [liveCyclones, setLiveCyclones] = useState<DisasterEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const [lastChecked, setLastChecked] = useState<string>("");
  const [geometryMap, setGeometryMap] = useState<Record<string, GdacsCycloneGeometryResult>>({});
  const [loadingGeomId, setLoadingGeomId] = useState<string | null>(null);
  const [showPlainExplain, setShowPlainExplain] = useState(false);

  // Live satellite & radar imagery state (free, no API key)
  const [satData, setSatData] = useState<SatelliteImageryResult | null>(null);
  const [satLoading, setSatLoading] = useState(true);
  const [satLayerMode, setSatLayerMode] = useState<"off" | "infrared" | "radar">("off");
  const [satFrameIdx, setSatFrameIdx] = useState<number>(-1); // -1 means latest frame

  const loadSatellite = async (forceRefresh = false) => {
    setSatLoading(true);
    try {
      const res = await fetchSatelliteImageryFrames(forceRefresh);
      setSatData(res);
      setSatFrameIdx(-1);
    } catch {
      setSatData(null);
    } finally {
      setSatLoading(false);
    }
  };

  const loadCyclones = async (forceRefresh = false) => {
    setLoading(true);
    setFeedError(null);
    try {
      const res = await fetchGlobalDisasters(forceRefresh);
      const offlineProviders = res.providers.filter((p) => p.status === "offline");
      if (offlineProviders.length === res.providers.length && res.providers.length > 0) {
        setFeedError(
          "Could not reach live disaster feeds (GDACS / NASA EONET). Showing the clearly labeled simulated demo scenario instead."
        );
      } else if (offlineProviders.length > 0) {
        setFeedError(
          `Partial feed availability: ${offlineProviders.map((p) => p.name).join(", ")} could not be reached right now.`
        );
      }
      const cyclones = res.events.filter(
        (ev) => ev.category === "cyclone" || ev.category === "storm"
      );
      setLiveCyclones(cyclones);
      setLastChecked(res.retrievedAt);
      setSelectedId((prev) => {
        if (
          prev &&
          (prev === SIMULATED_DEMO_LANDFALL.id || cyclones.some((c) => c.id === prev))
        ) {
          return prev;
        }
        return cyclones.length > 0 ? cyclones[0].id : SIMULATED_DEMO_LANDFALL.id;
      });
    } catch (err: any) {
      setFeedError(
        err?.message || "Failed to load live cyclone feed. Please try refreshing."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCyclones(false);
    loadSatellite(false);
  }, []);

  const baseSystems: LandfallSystem[] = useMemo(() => {
    const liveSystems = liveCyclones.map(convertLiveEventToLandfallSystem);
    return [...liveSystems, SIMULATED_DEMO_LANDFALL];
  }, [liveCyclones]);

  const activeSystems: LandfallSystem[] = useMemo(() => {
    return baseSystems.map((sys) => {
      const geom = geometryMap[sys.id];
      return geom ? mergeGdacsGeometryIntoSystem(sys, geom) : sys;
    });
  }, [baseSystems, geometryMap]);

  const currentSystem = useMemo(() => {
    return (
      activeSystems.find((s) => s.id === selectedId) ||
      activeSystems[0] ||
      SIMULATED_DEMO_LANDFALL
    );
  }, [activeSystems, selectedId]);

  // Fetch real GDACS track/cone geometry when a GDACS cyclone is selected
  useEffect(() => {
    if (
      !currentSystem ||
      currentSystem.dataMode === "SIMULATED_DEMO" ||
      currentSystem.sourceLabel !== "GDACS" ||
      !currentSystem.gdacsEventId ||
      geometryMap[currentSystem.id]
    ) {
      return;
    }

    let cancelled = false;
    setLoadingGeomId(currentSystem.id);

    fetchGdacsCycloneGeometry(
      currentSystem.gdacsEventId,
      currentSystem.gdacsEpisodeId,
      currentSystem.gdacsGeometryUrl,
      true
    )
      .then((res) => {
        if (cancelled) return;
        setGeometryMap((prev) => ({ ...prev, [currentSystem.id]: res }));
      })
      .finally(() => {
        if (!cancelled) setLoadingGeomId(null);
      });

    return () => {
      cancelled = true;
    };
  }, [currentSystem, geometryMap]);

  const isDemo = currentSystem.dataMode === "SIMULATED_DEMO";
  const isStaleOrExpired =
    currentSystem.freshness === "EXPIRED" ||
    currentSystem.freshness === "HISTORICAL" ||
    currentSystem.freshness === "UNVERIFIED";

  const verifiedLiveCount = useMemo(
    () => activeSystems.filter((s) => s.freshness === "LIVE").length,
    [activeSystems]
  );
  const nonLiveFeedCount = useMemo(
    () =>
      activeSystems.filter(
        (s) => s.dataMode !== "SIMULATED_DEMO" && s.freshness !== "LIVE"
      ).length,
    [activeSystems]
  );

  const plainExplanation = useMemo(
    () => buildPlainEnglishStormExplanation(currentSystem),
    [currentSystem]
  );

  // Active satellite / radar overlay frame
  const activeFrames = useMemo(() => {
    if (!satData) return [];
    if (satLayerMode === "infrared") return satData.satelliteFrames;
    if (satLayerMode === "radar") return satData.radarFrames;
    return [];
  }, [satData, satLayerMode]);

  const resolvedFrameIdx =
    activeFrames.length === 0
      ? -1
      : satFrameIdx >= 0 && satFrameIdx < activeFrames.length
      ? satFrameIdx
      : activeFrames.length - 1;

  const activeSatFrame =
    resolvedFrameIdx >= 0 ? activeFrames[resolvedFrameIdx] : null;

  const satelliteOverlayUrl = activeSatFrame ? activeSatFrame.tileUrl : null;
  const satelliteOverlayLabel = activeSatFrame
    ? `${activeSatFrame.kind === "infrared" ? "Satellite IR Clouds" : "Rain Radar"} (${new Date(
        activeSatFrame.timeIso
      ).toISOString().slice(11, 16)} UTC)`
    : null;

  const externalSatelliteUrl = buildExternalSatelliteLink(
    currentSystem.currentLat,
    currentSystem.currentLon
  );

  const latestSatFrame =
    satData && satData.satelliteFrames.length > 0
      ? satData.satelliteFrames[satData.satelliteFrames.length - 1]
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-[#0B0F1A] p-5 rounded-2xl border border-white/[0.08]">
        <div className="flex items-start sm:items-center gap-3">
          <Link
            href="/"
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-300 border border-white/10 flex-shrink-0"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                🌀 Landfall Intelligence
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-semibold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30 rounded-full">
                Verified Tracking
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Track real cyclone positions, view provider forecast tracks when available, and separate forecasts from automated detection and official confirmation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPlainExplain((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition ${
              showPlainExplain
                ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200"
                : "bg-white/5 hover:bg-white/10 border-white/10 text-zinc-200"
            }`}
          >
            <MessageCircleQuestion className="w-3.5 h-3.5" />
            <span>Explain this storm</span>
          </button>
          <ExplainThisFeature
            title="Landfall Intelligence"
            status="Partially Working"
            whatItDoes="Shows cyclone records from GDACS and NASA EONET, fetches real GDACS track/cone geometry when published, verifies event freshness, and strictly separates forecasts from detection and official confirmation."
            howItWorks="Maps use Esri World Dark Gray Canvas (with automatic OpenStreetMap fallback). Track paths and uncertainty cones are drawn only when supplied by the source provider — never invented."
            dataUsed="Live positions and optional track geometry from GDACS and NASA EONET; clearly labeled sample replay from local demo dataset."
            limitations="Free summary feeds do not guarantee continuous forecast cones, wind radii, or official radar-verified landfall flags. Always consult national weather agencies."
          />
          <button
            type="button"
            onClick={() => {
              setGeometryMap({});
              loadCyclones(true);
              loadSatellite(true);
            }}
            disabled={loading || satLoading}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading || satLoading ? "animate-spin" : ""}`} />
            <span>Refresh Live Data</span>
          </button>
        </div>
      </div>

      {/* Location Clarity Bar: User Location vs Selected Storm Location */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="px-4 py-3 rounded-xl bg-[#0D1322] border border-emerald-500/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-emerald-300/90 font-semibold">
                Selected User Location
              </div>
              <div className="text-xs sm:text-sm text-white font-medium truncate">
                {userLocation
                  ? `${userLocation.name}${userLocation.country ? `, ${userLocation.country}` : ""}`
                  : "Not selected"}
              </div>
            </div>
          </div>
          <div className="text-right text-[11px] font-mono text-zinc-400 flex-shrink-0">
            {userLocation
              ? `${userLocation.latitude.toFixed(2)}°, ${userLocation.longitude.toFixed(2)}°`
              : "—"}
          </div>
        </div>

        <div className="px-4 py-3 rounded-xl bg-[#0D1322] border border-cyan-500/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-cyan-300/90 font-semibold">
                Selected Storm Location ({currentSystem.freshness})
              </div>
              <div className="text-xs sm:text-sm text-white font-medium truncate">
                {currentSystem.name}
              </div>
            </div>
          </div>
          <div className="text-right text-[11px] font-mono text-zinc-300 flex-shrink-0">
            {currentSystem.currentLat.toFixed(2)}°, {currentSystem.currentLon.toFixed(2)}°
          </div>
        </div>
      </div>

      {/* Feed Error Notice */}
      {feedError && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-100">
          <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <span>{feedError}</span>
        </div>
      )}

      {/* Demo or Stale Event Warning Banner */}
      {isDemo && (
        <div className="p-4 rounded-2xl bg-purple-500/15 border border-purple-500/35 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-purple-300 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-purple-200">
              Viewing Simulated Demonstration Replay — NOT a Live Emergency
            </div>
            <p className="text-xs text-purple-100/85 leading-relaxed">
              {liveCyclones.length === 0
                ? "No active cyclones were returned by the live feeds right now. This clearly labeled simulated replay demonstrates how Landfall Intelligence displays a track and uncertainty area."
                : "You selected the sample demonstration track. Choose any feed record below to inspect real provider data."}
            </p>
          </div>
        </div>
      )}

      {!isDemo && isStaleOrExpired && (
        <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/35 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-300 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-amber-200">
              Status Verified as {currentSystem.freshness} — Not Marked LIVE
            </div>
            <p className="text-xs text-amber-100/85 leading-relaxed">
              {currentSystem.freshnessReason} Events are only labeled LIVE when confirmed active and recently updated by the provider.
            </p>
          </div>
        </div>
      )}

      {/* Plain-English "Explain this storm" panel */}
      {showPlainExplain && (
        <div className="p-5 rounded-2xl bg-cyan-950/35 border border-cyan-400/30 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-cyan-200">
              <HelpCircle className="w-4 h-4" />
              <span>Simple Explanation: {currentSystem.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowPlainExplain(false)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-200 list-disc list-inside leading-relaxed">
            {plainExplanation.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Storm Selector */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
          <span className="font-medium text-zinc-300">
            Select a Storm — {verifiedLiveCount} verified LIVE
            {nonLiveFeedCount > 0 ? `, ${nonLiveFeedCount} recent/expired/unverified` : ""}, 1 DEMO replay
          </span>
          {lastChecked && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Last checked {new Date(lastChecked).toLocaleTimeString()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {loading && activeSystems.length === 1 ? (
            <div className="px-4 py-2 rounded-xl bg-[#0D1322] border border-white/10 text-xs text-zinc-400">
              Checking GDACS &amp; NASA EONET for active cyclones...
            </div>
          ) : null}
          {activeSystems.map((sys) => {
            const active = sys.id === currentSystem.id;
            const demo = sys.dataMode === "SIMULATED_DEMO";
            return (
              <button
                key={sys.id}
                type="button"
                onClick={() => setSelectedId(sys.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition flex items-center gap-2 ${
                  active
                    ? demo
                      ? "bg-purple-500/20 border-purple-400/55 text-white shadow-lg"
                      : "bg-cyan-400/20 border-cyan-400/55 text-white shadow-lg"
                    : "bg-[#0D1322] border-white/10 text-zinc-300 hover:border-white/25"
                }`}
              >
                <span>{demo ? "🧪" : "🌀"}</span>
                <span className="truncate max-w-[200px] sm:max-w-none">{sys.name}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${
                    FRESHNESS_STYLE[sys.freshness]
                  }`}
                >
                  {sys.freshness}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Map as main visual focus + Detailed Storm Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Map Column (8/12) */}
        <div className="lg:col-span-8 space-y-3">
          <LandfallMap
            system={currentSystem}
            userLocation={userLocation}
            loadingGeometry={loadingGeomId === currentSystem.id}
            satelliteOverlayUrl={satelliteOverlayUrl}
            satelliteOverlayLabel={satelliteOverlayLabel}
          />

          {/* Live Satellite Cloud Imagery Panel */}
          <div className="p-4 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
                  <Cloud className="w-4 h-4 text-sky-400" />
                  <span>Latest Satellite Cloud View</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Satellite images help us observe the storm&apos;s cloud structure and movement.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSatLayerMode("off");
                    setSatFrameIdx(-1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border inline-flex items-center gap-1 transition ${
                    satLayerMode === "off"
                      ? "bg-white/15 border-white/30 text-white"
                      : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  <EyeOff className="w-3 h-3" /> Off
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSatLayerMode("infrared");
                    setSatFrameIdx(-1);
                  }}
                  disabled={!satData?.satelliteFrames.length}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border inline-flex items-center gap-1 transition disabled:opacity-40 ${
                    satLayerMode === "infrared"
                      ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                      : "bg-white/5 border-white/10 text-zinc-300 hover:text-white"
                  }`}
                >
                  <Cloud className="w-3 h-3" /> Satellite Clouds
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSatLayerMode("radar");
                    setSatFrameIdx(-1);
                  }}
                  disabled={!satData?.radarFrames.length}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border inline-flex items-center gap-1 transition disabled:opacity-40 ${
                    satLayerMode === "radar"
                      ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200"
                      : "bg-white/5 border-white/10 text-zinc-300 hover:text-white"
                  }`}
                >
                  <CloudRain className="w-3 h-3" /> Rain Radar
                </button>
                <a
                  href={externalSatelliteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium border bg-white/5 border-white/10 text-cyan-300 hover:bg-white/10 inline-flex items-center gap-1"
                >
                  <span>Open NASA Worldview</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {satLoading ? (
              <div className="text-[11px] text-zinc-400">
                Checking latest free satellite cloud imagery...
              </div>
            ) : !satData || !satData.available ? (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-100">
                Satellite imagery is currently unavailable. Storm position and forecast details remain active.
              </div>
            ) : (
              <div className="space-y-2 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-300">
                  <span>
                    Source: <strong>{satData.provider}</strong>
                  </span>
                  <span>
                    Latest image:{" "}
                    <strong>
                      {latestSatFrame ? formatSafeDate(latestSatFrame.timeIso) : "Not available"}
                    </strong>
                  </span>
                </div>

                {satLayerMode !== "off" && activeFrames.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-zinc-400 mr-1">Compare recent images:</span>
                    {activeFrames.map((frame, idx) => {
                      const isSelected = idx === resolvedFrameIdx;
                      const label =
                        idx === activeFrames.length - 1
                          ? "Latest"
                          : idx === 0
                          ? "Oldest"
                          : `-${(activeFrames.length - 1 - idx) * 10}m`;
                      return (
                        <button
                          key={frame.timeUnix}
                          type="button"
                          onClick={() => setSatFrameIdx(idx)}
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-medium transition ${
                            isSelected
                              ? "bg-cyan-400/20 border-cyan-400/50 text-cyan-200"
                              : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                          }`}
                          title={formatSafeDate(frame.timeIso)}
                        >
                          {label} ({new Date(frame.timeIso).toISOString().slice(11, 16)}Z)
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="text-zinc-500 leading-relaxed">
                  Satellite cloud images alone cannot predict landfall. Use them together with storm position, movement, weather forecasts, and official advisories.
                </p>
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-[#0D1322] border border-white/[0.08] flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs text-zinc-300">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="leading-relaxed">{currentSystem.forecastUncertaintyNote}</p>
                <p className="text-[11px] text-zinc-400">
                  Update note: Official cyclone providers typically publish advisories every 3–6 hours. We always show the actual source timestamp.
                </p>
                {currentSystem.geometryStatusNote && (
                  <p className="text-[11px] text-zinc-400">{currentSystem.geometryStatusNote}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Info Card Column (4/12) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                    FRESHNESS_STYLE[currentSystem.freshness]
                  }`}
                >
                  {currentSystem.freshness}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    LANDFALL_STATUS_STYLE[currentSystem.status]
                  }`}
                >
                  {currentSystem.status}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    LANDFALL_RISK_STYLE[currentSystem.riskLevel]
                  }`}
                >
                  Risk: {currentSystem.riskLevel}
                </span>
              </div>
              <h2 className="text-lg font-bold text-white leading-snug">{currentSystem.name}</h2>
              <p className="text-xs text-zinc-400">
                {currentSystem.categoryLabel} • {currentSystem.basin}
              </p>
            </div>

            <dl className="space-y-2.5 text-xs pt-3 border-t border-white/10">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-zinc-500">Data Provider</dt>
                <dd className="text-zinc-100 text-right font-medium">{currentSystem.sourceLabel}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-zinc-500">Current Coordinates</dt>
                <dd className="text-zinc-100 font-mono text-right">
                  {currentSystem.currentLat.toFixed(2)}°, {currentSystem.currentLon.toFixed(2)}°
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-zinc-500">Last updated</dt>
                <dd className="text-zinc-100 text-right">
                  {formatSafeDate(currentSystem.updatedAt)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-zinc-500">Current Intensity</dt>
                <dd className="text-zinc-100 text-right">
                  {currentSystem.maxWindKmh ? (
                    <span className="font-semibold">
                      {currentSystem.maxWindKmh} km/h
                      {currentSystem.centralPressureHpa
                        ? ` / ${currentSystem.centralPressureHpa} hPa`
                        : ""}
                    </span>
                  ) : currentSystem.magnitudeOrWindRaw ? (
                    <span>{currentSystem.magnitudeOrWindRaw}</span>
                  ) : (
                    <span className="text-zinc-500">{NOT_AVAILABLE}</span>
                  )}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-zinc-500 flex items-center gap-1">
                  <Navigation className="w-3 h-3" /> Movement
                </dt>
                <dd className="text-zinc-100 text-right">
                  {currentSystem.movementDirection ? (
                    <span>
                      Toward {currentSystem.movementDirection}
                      {currentSystem.movementSpeedKmh
                        ? ` at ~${currentSystem.movementSpeedKmh} km/h`
                        : ""}
                    </span>
                  ) : (
                    <span className="text-zinc-500">{NOT_AVAILABLE}</span>
                  )}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-zinc-500">Forecast Status</dt>
                <dd className="text-zinc-100 text-right font-medium">{currentSystem.status}</dd>
              </div>
            </dl>

            <div className="space-y-2.5 pt-3 border-t border-white/10 text-xs">
              <div>
                <div className="text-zinc-500">Possible Landfall Area</div>
                <div className="text-zinc-100 mt-0.5">
                  {currentSystem.estimatedLandfallRegion || (
                    <span className="text-zinc-500">{NOT_AVAILABLE}</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-zinc-500">Estimated Time Window</div>
                <div className="text-zinc-100 mt-0.5">
                  {currentSystem.estimatedLandfallWindow || (
                    <span className="text-zinc-500">{NOT_AVAILABLE}</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-zinc-500">Forecast Uncertainty</div>
                <div className="text-zinc-200 mt-0.5 leading-relaxed">
                  {currentSystem.confidenceNote}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-zinc-500 text-[11px]">{currentSystem.freshnessReason}</span>
              {currentSystem.sourceUrl ? (
                <a
                  href={currentSystem.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 font-medium"
                >
                  <span>Official Advisory</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-zinc-500 text-[11px]">No external advisory link</span>
              )}
            </div>
          </div>

          {/* Safety Guidance Card */}
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Safety Guidance</span>
            </div>
            <ul className="space-y-2 text-xs text-zinc-300 list-disc list-inside leading-relaxed">
              {currentSystem.safetyActions.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Landfall Prediction Panel (Answers 5 Key Questions + 6 Separated Statuses) */}
      <section className="p-5 sm:p-6 rounded-2xl bg-[#0D1322] border border-white/[0.08] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-cyan-400" />
              <span>Landfall Prediction &amp; Confidence Summary</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Honest answers based strictly on available provider data. Missing values are never guessed.
            </p>
          </div>
          <span
            className={`self-start sm:self-auto px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              LANDFALL_STATUS_STYLE[currentSystem.status]
            }`}
          >
            Current Status: {currentSystem.status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
            <div className="text-zinc-400 font-medium">Where could it make landfall?</div>
            <div className="text-zinc-100 leading-relaxed">
              {currentSystem.estimatedLandfallRegion || NOT_AVAILABLE}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
            <div className="text-zinc-400 font-medium">When could it happen?</div>
            <div className="text-zinc-100 leading-relaxed">
              {currentSystem.estimatedLandfallWindow || NOT_AVAILABLE}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
            <div className="text-zinc-400 font-medium">Coastal regions affected?</div>
            <div className="text-zinc-100 leading-relaxed">
              {currentSystem.affectedRegions.length > 0
                ? currentSystem.affectedRegions.join(", ")
                : NOT_AVAILABLE}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
            <div className="text-zinc-400 font-medium">How confident is the forecast?</div>
            <div className="text-zinc-100 font-semibold">{currentSystem.confidenceLevel}</div>
            <div className="text-[11px] text-zinc-400 leading-snug">
              {currentSystem.confidenceNote}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
            <div className="text-zinc-400 font-medium">Source of information?</div>
            <div className="text-zinc-100 leading-relaxed">{currentSystem.sourceLabel}</div>
            {currentSystem.sourceUrl && (
              <a
                href={currentSystem.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 text-[11px] font-medium pt-0.5"
              >
                <span>Open source</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Separated Status Scale */}
        <div className="space-y-2 pt-3 border-t border-white/[0.08]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Separated Status Definitions (Never Merged)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ALL_LANDFALL_STATUSES.map((item) => {
              const isCurrent = item.status === currentSystem.status;
              return (
                <div
                  key={item.status}
                  className={`p-3 rounded-xl border text-xs transition ${
                    isCurrent
                      ? `${LANDFALL_STATUS_STYLE[item.status]} ring-1 ring-white/20`
                      : "bg-white/[0.02] border-white/[0.06] text-zinc-400"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold tracking-wide text-[11px]">{item.status}</span>
                    {isCurrent && (
                      <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-white/15">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] mt-1 opacity-90 leading-snug">{item.meaning}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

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
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-sky-500/25 space-y-2.5">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>1. Forecast / Prediction</span>
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed">{currentSystem.predictionSummary}</p>
          </div>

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
            <span>Potentially Affected Coastal Areas ({isDemo ? "Simulated Demo" : "Monitored"})</span>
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

      {/* Alert History & Feed Table */}
      <section id="history" className="pt-4 border-t border-white/[0.08] space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-cyan-400" />
          <h2 className="text-base sm:text-lg font-bold text-white">
            Provider Cyclone Feed &amp; Freshness Audit
          </h2>
        </div>
        {activeSystems.filter((s) => s.dataMode !== "SIMULATED_DEMO").length === 0 ? (
          <div className="p-5 rounded-2xl bg-[#0D1322] border border-white/[0.08] text-xs text-zinc-400">
            No tropical cyclone alerts were returned by GDACS or NASA EONET right now. When events appear in those feeds, they will be listed here with their verified freshness status, source link, and timestamps.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0D1322]">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.03] text-zinc-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Verified Status</th>
                  <th className="px-4 py-3">Coordinates</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Last Updated</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-zinc-200">
                {activeSystems
                  .filter((s) => s.dataMode !== "SIMULATED_DEMO")
                  .map((sys) => (
                    <tr key={sys.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-medium">{sys.name}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            FRESHNESS_STYLE[sys.freshness]
                          }`}
                        >
                          {sys.freshness}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-300">
                        {sys.currentLat.toFixed(2)}°, {sys.currentLon.toFixed(2)}°
                      </td>
                      <td className="px-4 py-3 text-zinc-400">{sys.sourceLabel}</td>
                      <td className="px-4 py-3 text-zinc-400">
                        {formatSafeDate(sys.updatedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedId(sys.id)}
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
