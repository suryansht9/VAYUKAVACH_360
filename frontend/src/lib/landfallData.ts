import { DisasterCategory, DisasterEvent } from "./globalTypes";
import type { GdacsCycloneGeometryResult, GdacsParsedPolygon } from "./globalDataService";

export type FeatureStatus =
  | "Working"
  | "Partially Working"
  | "Demonstration Only"
  | "Planned"
  | "Requires API Access"
  | "Requires Official Permission"
  | "Temporarily Unavailable";

export type LandfallRiskLevel =
  | "Low"
  | "Moderate"
  | "High"
  | "Very High"
  | "Official Emergency Warning";

export type LandfallStatus =
  | "FORECAST"
  | "WATCH"
  | "WARNING"
  | "POSSIBLE LANDFALL"
  | "DETECTION CANDIDATE"
  | "OFFICIALLY CONFIRMED";

export type EventFreshnessStatus =
  | "LIVE"
  | "RECENT"
  | "EXPIRED"
  | "HISTORICAL"
  | "UNVERIFIED"
  | "DEMO";

export interface StormTrackPoint {
  timestamp: string;
  label: string;
  lat: number;
  lon: number;
  windKmh?: number;
  pressureHpa?: number;
  uncertaintyRadiusKm?: number;
  stage: string;
  kind: "observed" | "current" | "forecast" | "landfall_estimate";
}

export interface StormTrackLine {
  coords: Array<[number, number]>;
  isForecast: boolean;
  label: string;
}

export interface CoastalCityImpact {
  name: string;
  country: string;
  lat: number;
  lon: number;
  riskLevel: LandfallRiskLevel;
  note: string;
}

export interface LandfallSystem {
  id: string;
  name: string;
  basin: string;
  dataMode: "LIVE_FEED" | "SIMULATED_DEMO" | "HISTORICAL_REPLAY";
  freshness: EventFreshnessStatus;
  freshnessReason: string;
  hoursSinceUpdate?: number;
  sourceLabel: string;
  sourceUrl?: string;
  issuedAt?: string;
  updatedAt: string;
  expiresAt?: string;
  currentLat: number;
  currentLon: number;
  categoryLabel: string;
  maxWindKmh?: number;
  centralPressureHpa?: number;
  movementDirection?: string;
  movementBearingDeg?: number;
  movementSpeedKmh?: number;
  magnitudeOrWindRaw?: string;
  status: LandfallStatus;
  riskLevel: LandfallRiskLevel;
  // GDACS metadata for real geometry lookup
  gdacsEventId?: string;
  gdacsEpisodeId?: string;
  gdacsGeometryUrl?: string;
  hasRealForecastTrack: boolean;
  hasRealUncertaintyCone: boolean;
  trackLines?: StormTrackLine[];
  uncertaintyPolygons?: GdacsParsedPolygon[];
  geometryStatusNote?: string;
  // Stage 1: Prediction / Forecast
  predictionSummary: string;
  estimatedLandfallRegion?: string;
  estimatedLandfallWindow?: string;
  affectedRegions: string[];
  confidenceLevel: "High" | "Moderate" | "Low" | "Unavailable";
  confidenceNote: string;
  forecastUncertaintyNote: string;
  // Stage 2: Automatic Landfall Detection
  detectionAvailable: boolean;
  detectionStatus: string;
  detectionReason: string;
  // Stage 3: Official Confirmation
  officialConfirmationStatus: "Not Confirmed" | "Confirmed" | "Pending Official Report";
  officialConfirmationNote: string;
  // Map & impacts
  track: StormTrackPoint[];
  nearbyCities: CoastalCityImpact[];
  safetyActions: string[];
  limitations: string;
}

export const FRESHNESS_STYLE: Record<EventFreshnessStatus, string> = {
  LIVE: "bg-emerald-500/20 text-emerald-300 border-emerald-500/35",
  RECENT: "bg-sky-500/20 text-sky-300 border-sky-500/35",
  EXPIRED: "bg-zinc-600/25 text-zinc-300 border-zinc-500/35",
  HISTORICAL: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  UNVERIFIED: "bg-zinc-700/30 text-zinc-300 border-zinc-500/40",
  DEMO: "bg-purple-500/25 text-purple-200 border-purple-400/40",
};

export const LANDFALL_RISK_STYLE: Record<LandfallRiskLevel, string> = {
  Low: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Moderate: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  High: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  "Very High": "bg-red-500/15 text-red-300 border-red-500/30",
  "Official Emergency Warning": "bg-rose-600/25 text-rose-200 border-rose-500/50",
};

export const LANDFALL_STATUS_STYLE: Record<LandfallStatus, string> = {
  FORECAST: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  WATCH: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  WARNING: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  "POSSIBLE LANDFALL": "bg-red-500/15 text-red-300 border-red-500/30",
  "DETECTION CANDIDATE": "bg-purple-500/15 text-purple-300 border-purple-500/30",
  "OFFICIALLY CONFIRMED": "bg-rose-600/25 text-rose-200 border-rose-500/50",
};

export const ALL_LANDFALL_STATUSES: Array<{ status: LandfallStatus; meaning: string }> = [
  { status: "FORECAST", meaning: "Model or advisory track projection; not yet a warning or landfall." },
  { status: "WATCH", meaning: "Conditions are possible in the watched area. Stay informed." },
  { status: "WARNING", meaning: "Significant storm impacts are reported or expected by the alert feed." },
  { status: "POSSIBLE LANDFALL", meaning: "Forecast indicates the storm may cross a coastline within an uncertainty window." },
  { status: "DETECTION CANDIDATE", meaning: "Automated check suggests a possible crossing — still needs official verification." },
  { status: "OFFICIALLY CONFIRMED", meaning: "Verified by a recognized national meteorological agency (e.g., IMD, NHC, JMA)." },
];

export const CATEGORY_EMOJI: Record<string, string> = {
  cyclone: "🌀",
  rainfall: "🌧️",
  flood: "🌊",
  storm: "🌪️",
  extreme_temp: "🌡️",
  earthquake: "🌍",
  wildfire: "🔥",
  landslide: "⛰️",
  tsunami: "🌊",
  volcano: "🌋",
  drought: "☀️",
  other: "⚡",
};

export function getSafetyActionsForCategory(category: DisasterCategory | string): string[] {
  switch (category) {
    case "cyclone":
    case "storm":
      return [
        "Monitor official bulletins from your national weather agency.",
        "Stay indoors away from windows and glass during strong winds.",
        "Move away from low-lying coastlines if authorities issue an evacuation order.",
        "Keep a flashlight, drinking water, medicines, and a charged phone ready.",
      ];
    case "flood":
    case "rainfall":
      return [
        "Do not walk, swim, or drive through moving or deep floodwater.",
        "Move to higher ground if water begins rising near your home.",
        "Avoid riverbanks, drains, and flooded underpasses.",
        "Turn off electricity safely if water enters the building.",
      ];
    case "earthquake":
      return [
        "Drop, Cover, and Hold On during shaking. Stay away from glass and heavy objects.",
        "After shaking stops, move carefully to an open area away from damaged buildings.",
        "Expect aftershocks and check official seismic and tsunami advisories if near the coast.",
      ];
    case "wildfire":
      return [
        "Stay indoors with windows closed if smoke is affecting air quality.",
        "Follow official evacuation orders immediately if a fire approaches your area.",
        "Prepare an emergency bag with essentials and keep vehicle fuel topped up.",
      ];
    case "volcano":
      return [
        "Follow exclusion zones set by local geological authorities.",
        "Wear a proper mask and protect eyes if volcanic ash falls.",
        "Avoid river valleys where ash and mudflows (lahars) can travel.",
      ];
    case "extreme_temp":
    case "drought":
      return [
        "Drink plenty of clean water and avoid outdoor exertion during peak afternoon heat.",
        "Check on elderly family members, children, and outdoor workers.",
        "Stay in shaded or cooled spaces and follow local health advisories.",
      ];
    default:
      return [
        "Follow instructions from local emergency management authorities.",
        "Check official news and weather updates before traveling.",
        "Keep basic emergency supplies and contact numbers accessible.",
      ];
  }
}

export function getCategoryNote(category: DisasterCategory | string): string | null {
  if (category === "earthquake") {
    return "Note: Earthquakes cannot be predicted in advance. This marker shows detected seismic activity from an official monitoring feed.";
  }
  if (category === "volcano") {
    return "Note: Volcanic activity markers represent observed or reported events, not guaranteed eruption timelines.";
  }
  return null;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function bearingToCompass(deg: number): string {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return dirs[Math.round(deg / 22.5) % 16];
}

export function classifyEventFreshness(ev: DisasterEvent): {
  freshness: EventFreshnessStatus;
  reason: string;
  hoursSinceUpdate?: number;
} {
  const now = Date.now();
  const updatedMs = new Date(ev.updatedAt).getTime();
  if (isNaN(updatedMs)) {
    return {
      freshness: "UNVERIFIED",
      reason: "Update timestamp is missing or unreadable from the provider.",
    };
  }
  const hoursAgo = Math.max(0, (now - updatedMs) / (1000 * 60 * 60));

  if (ev.isCurrentFlag === false) {
    return {
      freshness: "HISTORICAL",
      reason: "The provider explicitly marked this event as no longer current.",
      hoursSinceUpdate: Number(hoursAgo.toFixed(1)),
    };
  }

  if (ev.expiresAt) {
    const expMs = new Date(ev.expiresAt).getTime();
    if (!isNaN(expMs) && expMs < now - 12 * 60 * 60 * 1000) {
      return {
        freshness: "EXPIRED",
        reason: `Provider end date (${new Date(expMs).toLocaleDateString()}) has passed.`,
        hoursSinceUpdate: Number(hoursAgo.toFixed(1)),
      };
    }
  }

  if (hoursAgo <= 36) {
    return {
      freshness: "LIVE",
      reason: `Active event updated ${hoursAgo < 1 ? "within the last hour" : `${Math.round(hoursAgo)} hours ago`}.`,
      hoursSinceUpdate: Number(hoursAgo.toFixed(1)),
    };
  }

  if (hoursAgo <= 72) {
    return {
      freshness: "RECENT",
      reason: `Last updated ${Math.round(hoursAgo)} hours ago. May still be active, but not freshly confirmed as live.`,
      hoursSinceUpdate: Number(hoursAgo.toFixed(1)),
    };
  }

  return {
    freshness: "HISTORICAL",
    reason: `Last updated ${Math.round(hoursAgo / 24)} days ago. Treated as historical/stale until a newer advisory arrives.`,
    hoursSinceUpdate: Number(hoursAgo.toFixed(1)),
  };
}

export function computeMovementFromTrack(track: StormTrackPoint[]): {
  movementDirection?: string;
  movementBearingDeg?: number;
  movementSpeedKmh?: number;
} {
  const valid = track
    .filter((p) => p.kind === "observed" || p.kind === "current")
    .map((p) => ({ ...p, ms: new Date(p.timestamp).getTime() }))
    .filter((p) => !isNaN(p.ms))
    .sort((a, b) => a.ms - b.ms);

  if (valid.length < 2) return {};
  const prev = valid[valid.length - 2];
  const curr = valid[valid.length - 1];
  const hours = (curr.ms - prev.ms) / (1000 * 60 * 60);
  const distKm = haversineKm(prev.lat, prev.lon, curr.lat, curr.lon);
  if (distKm < 1) return {};
  const brng = bearingDeg(prev.lat, prev.lon, curr.lat, curr.lon);
  return {
    movementBearingDeg: Math.round(brng),
    movementDirection: bearingToCompass(brng),
    movementSpeedKmh: hours > 0.25 && hours < 72 ? Math.round(distKm / hours) : undefined,
  };
}

export function convertLiveEventToLandfallSystem(ev: DisasterEvent): LandfallSystem {
  const isRed = ev.severity === "RED";
  const isOrange = ev.severity === "ORANGE";

  const riskLevel: LandfallRiskLevel = isRed
    ? "Very High"
    : isOrange
    ? "High"
    : "Moderate";

  const status: LandfallStatus = isRed
    ? "WARNING"
    : isOrange
    ? "WATCH"
    : "FORECAST";

  const { freshness, reason, hoursSinceUpdate } = classifyEventFreshness(ev);
  const affectedRegions =
    ev.country && ev.country !== "International" && ev.country !== "Global Observation"
      ? ev.country.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

  return {
    id: ev.id,
    name: ev.name,
    basin: ev.country || "Not available from the current data source.",
    dataMode: freshness === "HISTORICAL" || freshness === "EXPIRED" ? "HISTORICAL_REPLAY" : "LIVE_FEED",
    freshness,
    freshnessReason: reason,
    hoursSinceUpdate,
    sourceLabel: ev.source,
    sourceUrl: ev.sourceUrl,
    issuedAt: ev.issuedAt,
    updatedAt: ev.updatedAt,
    expiresAt: ev.expiresAt,
    currentLat: ev.latitude,
    currentLon: ev.longitude,
    categoryLabel: ev.categoryLabel,
    maxWindKmh: ev.windSpeedKmh,
    centralPressureHpa: ev.centralPressureHpa,
    magnitudeOrWindRaw: ev.magnitudeOrWind,
    status,
    riskLevel,
    gdacsEventId: ev.gdacsEventId,
    gdacsEpisodeId: ev.gdacsEpisodeId,
    gdacsGeometryUrl: ev.gdacsGeometryUrl,
    hasRealForecastTrack: false,
    hasRealUncertaintyCone: false,
    geometryStatusNote:
      ev.source === "GDACS" && ev.gdacsEventId
        ? "Checking GDACS for published track and forecast cone geometry..."
        : "Forecast track and uncertainty cone are not supplied by this summary feed.",
    predictionSummary:
      "Showing the latest position reported by the public feed. No invented landfall path or uncertainty cone is drawn when the provider does not supply forecast coordinates.",
    estimatedLandfallRegion: undefined,
    estimatedLandfallWindow: undefined,
    affectedRegions,
    confidenceLevel: "Unavailable",
    confidenceNote:
      "Confidence cannot be quantified from a single summary position without the agency's full forecast cone and ensemble spread.",
    forecastUncertaintyNote:
      "Storm forecasts always carry uncertainty. Check the official advisory link for the latest agency-issued track cone and coastal warnings.",
    detectionAvailable: false,
    detectionStatus: "Unavailable — Insufficient Observation Data",
    detectionReason:
      "Automated landfall detection requires continuous high-frequency coastal radar, satellite center fixes, and surface station observations that are not available in this public summary feed.",
    officialConfirmationStatus: "Pending Official Report",
    officialConfirmationNote:
      "VayuKavach 360 never confirms landfall automatically without verification from a recognized meteorological authority (e.g., IMD, NHC, JMA, Météo-France, BOM, FMS).",
    // NO invented uncertaintyRadiusKm on live events!
    track: [
      {
        timestamp: ev.updatedAt,
        label: "Latest reported position",
        lat: ev.latitude,
        lon: ev.longitude,
        windKmh: ev.windSpeedKmh,
        pressureHpa: ev.centralPressureHpa,
        stage: ev.severityLabel,
        kind: "current",
      },
    ],
    nearbyCities: [],
    safetyActions: getSafetyActionsForCategory("cyclone"),
    limitations:
      "Public global summary feeds (GDACS / NASA EONET) report storm positions and alert levels, but may not include complete hourly forecast tracks, wind radii, or official landfall confirmation flags.",
  };
}

export function mergeGdacsGeometryIntoSystem(
  base: LandfallSystem,
  geom: GdacsCycloneGeometryResult
): LandfallSystem {
  if (!geom.available) {
    return {
      ...base,
      hasRealForecastTrack: false,
      hasRealUncertaintyCone: false,
      geometryStatusNote:
        geom.error ||
        "Forecast track and cone geometry are unavailable from GDACS for this storm record.",
    };
  }

  const mappedPoints: StormTrackPoint[] = geom.points.map((p, idx) => ({
    timestamp: p.timestamp || base.updatedAt,
    label: p.label || `${p.kind === "forecast" ? "Forecast" : "Track"} Point ${idx + 1}`,
    lat: p.lat,
    lon: p.lon,
    windKmh: p.windKmh,
    pressureHpa: p.pressureHpa,
    stage: p.stage || (p.kind === "forecast" ? "Forecast" : "Observed"),
    kind: p.kind,
  }));

  // Always preserve the base current position if the geometry didn't include a point marked current
  const hasCurrent = mappedPoints.some((p) => p.kind === "current");
  const combinedTrack = hasCurrent
    ? mappedPoints
    : [
        ...mappedPoints,
        {
          timestamp: base.updatedAt,
          label: "Latest reported position",
          lat: base.currentLat,
          lon: base.currentLon,
          windKmh: base.maxWindKmh,
          pressureHpa: base.centralPressureHpa,
          stage: base.categoryLabel,
          kind: "current" as const,
        },
      ];

  const movement = computeMovementFromTrack(combinedTrack);
  const forecastPoints = combinedTrack.filter((p) => p.kind === "forecast");
  const hasRealForecastTrack = geom.hasForecastTrack || forecastPoints.length > 0;
  const hasRealUncertaintyCone = geom.hasUncertaintyCone;

  return {
    ...base,
    ...movement,
    hasRealForecastTrack,
    hasRealUncertaintyCone,
    track: combinedTrack,
    trackLines: geom.trackLines,
    uncertaintyPolygons: geom.polygons,
    geometryStatusNote: hasRealForecastTrack
      ? `Loaded real GDACS geometry (${geom.points.length} points, ${geom.trackLines.length} lines, ${geom.polygons.length} area polygons).`
      : `Loaded real GDACS geometry (${geom.points.length} points, ${geom.polygons.length} area polygons). No forecast track line was supplied in this advisory.`,
    predictionSummary: hasRealForecastTrack
      ? "Displaying the real advisory track/geometry returned by GDACS. Always compare with the official regional meteorological agency bulletin for local warnings."
      : base.predictionSummary,
    confidenceLevel: hasRealUncertaintyCone ? "Moderate" : hasRealForecastTrack ? "Low" : "Unavailable",
    confidenceNote: hasRealUncertaintyCone
      ? "Uncertainty polygons/buffers are displayed directly from GDACS geometry. Forecast error grows with lead time."
      : hasRealForecastTrack
      ? "A track was returned by GDACS, but no forecast uncertainty cone was included in this record."
      : base.confidenceNote,
  };
}

export function buildPlainEnglishStormExplanation(system: LandfallSystem): string[] {
  const lines: string[] = [];
  if (system.dataMode === "SIMULATED_DEMO") {
    lines.push(
      `This is a practice replay (${system.name}) — NOT a real emergency happening today. It shows how a storm track looks on the map.`
    );
  } else if (system.freshness === "LIVE") {
    lines.push(
      `${system.name} is an active storm currently reported by ${system.sourceLabel}. Its latest position is near ${system.currentLat.toFixed(
        2
      )}°, ${system.currentLon.toFixed(2)}°.`
    );
  } else {
    lines.push(
      `${system.name} is marked as ${system.freshness} because its last update is older or ended. It should not be treated as a live emergency right now.`
    );
  }

  if (system.maxWindKmh) {
    lines.push(
      `Reported maximum wind speed is around ${system.maxWindKmh} km/h. Strong winds can damage roofs, trees, and power lines if a storm moves over land.`
    );
  } else {
    lines.push(
      `Current wind speed is not provided in this summary feed, so check the official advisory link for intensity details.`
    );
  }

  if (system.movementDirection) {
    lines.push(
      `Based on reported track points, the storm has been moving toward the ${system.movementDirection}${
        system.movementSpeedKmh ? ` at roughly ${system.movementSpeedKmh} km/h` : ""
      }.`
    );
  }

  if (system.hasRealForecastTrack) {
    lines.push(
      `A forecast track from the data provider is drawn on the map. Remember that a storm's path is a best estimate and can shift.`
    );
  } else {
    lines.push(
      `The current free feed does not include future forecast track coordinates, so only the real reported position is shown — nothing is guessed.`
    );
  }

  if (system.affectedRegions.length > 0) {
    lines.push(`Regions mentioned by the provider: ${system.affectedRegions.join(", ")}.`);
  }

  lines.push(
    `Landfall status: ${system.officialConfirmationStatus}. VayuKavach 360 only marks landfall as officially confirmed when a recognized weather agency reports it.`
  );

  return lines;
}

/**
 * Clearly labeled simulated demonstration scenario sourced from backend/data/cyclone_tracks.json.
 * Used ONLY in Demo / Replay mode so judges can inspect the full Landfall Intelligence workflow
 * when no live cyclone with a full forecast track is currently active.
 */
export const SIMULATED_DEMO_LANDFALL: LandfallSystem = {
  id: "demo-bay-of-bengal-cyclone",
  name: "DEMO-CYCLONE (Simulated Replay)",
  basin: "Bay of Bengal (Simulated Scenario)",
  dataMode: "SIMULATED_DEMO",
  freshness: "DEMO",
  freshnessReason: "Simulated sample replay from local dataset — NOT a live storm.",
  sourceLabel: "VayuKavach 360 Sample Dataset (cyclone_tracks.json)",
  updatedAt: "2026-09-29T06:00:00Z",
  currentLat: 18.5,
  currentLon: 87.75,
  categoryLabel: "Simulated Very Severe Cyclonic Storm",
  maxWindKmh: 190,
  centralPressureHpa: 950,
  movementDirection: "NW",
  movementBearingDeg: 325,
  movementSpeedKmh: 11,
  status: "POSSIBLE LANDFALL",
  riskLevel: "Very High",
  hasRealForecastTrack: true,
  hasRealUncertaintyCone: true,
  geometryStatusNote: "Displaying sample replay track & illustrative uncertainty circles (SIMULATED DEMO).",
  predictionSummary:
    "SIMULATION ONLY — This sample track illustrates how VayuKavach 360 displays a storm moving northwest toward the Odisha–West Bengal coastline with expanding uncertainty circles.",
  estimatedLandfallRegion: "Odisha Coast (near Paradep / Dhamra Port — SIMULATED)",
  estimatedLandfallWindow: "Approx. 2026-09-30 02:00–08:00 UTC (SIMULATED)",
  affectedRegions: ["Paradep", "Kendrapara", "Puri", "Balasore (Simulated)"],
  confidenceLevel: "Moderate",
  confidenceNote: "Illustrative demo confidence only — uncertainty expands with forecast lead time.",
  forecastUncertaintyNote:
    "In real forecasts, uncertainty widens with lead time (e.g., ±50 km at 12h, ±120 km at 24h, ±200+ km at 48h). The shaded circles on the map show illustrative uncertainty for this DEMO scenario.",
  detectionAvailable: false,
  detectionStatus: "No Landfall Detected Yet (Still Offshore — Simulation)",
  detectionReason:
    "In this sample scenario the storm center is still over water (~160 km offshore). Real automated landfall detection requires continuous satellite center fixes and coastal station/radar observations.",
  officialConfirmationStatus: "Not Confirmed",
  officialConfirmationNote:
    "Prediction, automated detection, and official confirmation are kept separate. Official landfall confirmation can only come from a recognized agency (e.g., IMD, NHC, JMA).",
  track: [
    {
      timestamp: "2026-09-28T06:00:00Z",
      label: "T-48h (Observed)",
      lat: 16.8,
      lon: 88.5,
      windKmh: 140,
      pressureHpa: 970,
      stage: "Deep Depression",
      kind: "observed",
    },
    {
      timestamp: "2026-09-28T18:00:00Z",
      label: "T-36h (Observed)",
      lat: 17.6,
      lon: 88.2,
      windKmh: 165,
      pressureHpa: 960,
      stage: "Severe Cyclonic Storm",
      kind: "observed",
    },
    {
      timestamp: "2026-09-29T06:00:00Z",
      label: "Current Position (Demo)",
      lat: 18.5,
      lon: 87.75,
      windKmh: 190,
      pressureHpa: 950,
      uncertaintyRadiusKm: 45,
      stage: "Very Severe Storm",
      kind: "current",
    },
    {
      timestamp: "2026-09-29T18:00:00Z",
      label: "Forecast +12h",
      lat: 19.4,
      lon: 87.1,
      windKmh: 210,
      pressureHpa: 945,
      uncertaintyRadiusKm: 85,
      stage: "Peak Pre-Landfall (Simulated)",
      kind: "forecast",
    },
    {
      timestamp: "2026-09-30T06:00:00Z",
      label: "Possible Landfall Window",
      lat: 20.35,
      lon: 86.65,
      windKmh: 213,
      pressureHpa: 942,
      uncertaintyRadiusKm: 130,
      stage: "Possible Landfall (Simulated)",
      kind: "landfall_estimate",
    },
    {
      timestamp: "2026-09-30T18:00:00Z",
      label: "Forecast +36h (Inland)",
      lat: 21.5,
      lon: 86.2,
      windKmh: 110,
      pressureHpa: 985,
      uncertaintyRadiusKm: 175,
      stage: "Inland Weakening (Simulated)",
      kind: "forecast",
    },
  ],
  nearbyCities: [
    {
      name: "Paradep",
      country: "India",
      lat: 20.3167,
      lon: 86.61,
      riskLevel: "Very High",
      note: "Coastal port area near simulated landfall estimate.",
    },
    {
      name: "Kendrapara",
      country: "India",
      lat: 20.5,
      lon: 86.42,
      riskLevel: "High",
      note: "Low-lying coastal district — simulated wind & rain exposure.",
    },
    {
      name: "Puri",
      country: "India",
      lat: 19.8135,
      lon: 85.8312,
      riskLevel: "High",
      note: "Southwest of simulated track — coastal surge watch.",
    },
    {
      name: "Balasore",
      country: "India",
      lat: 21.4934,
      lon: 86.9336,
      riskLevel: "Moderate",
      note: "North coastal belt — heavy rainfall possible in simulation.",
    },
  ],
  safetyActions: getSafetyActionsForCategory("cyclone"),
  limitations:
    "THIS IS A SIMULATED DEMONSTRATION REPLAY — NOT A LIVE EMERGENCY. It uses a sample dataset to demonstrate how forecast tracks, uncertainty circles, and landfall warnings work.",
};

export const PLATFORM_FEATURE_STATUS: Array<{
  module: string;
  status: FeatureStatus;
  whatItDoes: string;
  dataSource: string;
  notes: string;
}> = [
  {
    module: "Interactive 3D Earth & Warning Markers",
    status: "Working",
    whatItDoes: "Displays a rotating 3D Earth with real active disaster markers placed at their geographic coordinates.",
    dataSource: "GDACS, NASA EONET, USGS Earthquakes",
    notes: "Only real feed events are plotted. No randomly generated live alerts.",
  },
  {
    module: "Global Weather & 48h/7d Forecast",
    status: "Working",
    whatItDoes: "Shows current conditions, next 48 hours, 7-day forecast, and simple weather risk summaries worldwide.",
    dataSource: "Open-Meteo Forecast API",
    notes: "Forecasts always carry uncertainty and are not official emergency warnings.",
  },
  {
    module: "Global Disaster Monitoring",
    status: "Working",
    whatItDoes: "Combines live cyclone, flood, wildfire, volcano, and earthquake reports with filters and source links.",
    dataSource: "GDACS, NASA EONET, USGS",
    notes: "Earthquakes are detected events only, never future predictions.",
  },
  {
    module: "Landfall Intelligence (Live Feed + Satellite Clouds)",
    status: "Partially Working",
    whatItDoes: "Identifies active cyclones from live GDACS/NASA feeds, overlays free infrared satellite cloud & radar frames, and separates forecast, detection, and official confirmation.",
    dataSource: "GDACS (dedicated TC feed), NASA EONET, RainViewer IR/Radar",
    notes: "Satellite images show cloud structure and movement. Official forecast cones and radar-confirmed landfall still depend on national weather agencies.",
  },
  {
    module: "Landfall Replay (Sample Scenario)",
    status: "Demonstration Only",
    whatItDoes: "Shows a clearly labeled simulated storm track, uncertainty circles, and coastal impact view.",
    dataSource: "Local sample file (cyclone_tracks.json)",
    notes: "Used for judge demonstrations when no live cyclone track is available.",
  },
  {
    module: "Flood & Terrain Elevation Screening",
    status: "Partially Working",
    whatItDoes: "Fetches real ground elevation (Copernicus DEM ~90m) and highlights low-lying cells under a chosen water-level scenario.",
    dataSource: "Open-Meteo Elevation API",
    notes: "Terrain screening simulation only; does not model river flow, drainage, or levees.",
  },
  {
    module: "Evacuation Route Assistant",
    status: "Partially Working",
    whatItDoes: "Finds nearby hospitals/shelters and computes real driving routes with honest status labels.",
    dataSource: "OpenStreetMap Overpass & OSRM",
    notes: "Does not have live road closures or government-verified shelter capacity.",
  },
  {
    module: "Government Emergency Broadcasts (SMS/Cell)",
    status: "Requires Official Permission",
    whatItDoes: "Direct mass emergency alerts to mobile phones during disasters.",
    dataSource: "N/A",
    notes: "Requires partnerships and authorization from national disaster agencies.",
  },
];
