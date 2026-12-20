import { DisasterCategory, DisasterEvent } from "./globalTypes";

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
  | "Forecast"
  | "Watch"
  | "Warning"
  | "Possible landfall"
  | "Landfall detected"
  | "Officially confirmed";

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
  sourceLabel: string;
  sourceUrl?: string;
  updatedAt: string;
  currentLat: number;
  currentLon: number;
  categoryLabel: string;
  maxWindKmh?: number;
  centralPressureHpa?: number;
  status: LandfallStatus;
  riskLevel: LandfallRiskLevel;
  // Stage 1: Prediction / Forecast
  predictionSummary: string;
  estimatedLandfallRegion?: string;
  estimatedLandfallWindow?: string;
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

export const LANDFALL_RISK_STYLE: Record<LandfallRiskLevel, string> = {
  Low: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Moderate: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  High: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  "Very High": "bg-red-500/15 text-red-300 border-red-500/30",
  "Official Emergency Warning": "bg-rose-600/25 text-rose-200 border-rose-500/50",
};

export const LANDFALL_STATUS_STYLE: Record<LandfallStatus, string> = {
  Forecast: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  Watch: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  Warning: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  "Possible landfall": "bg-red-500/15 text-red-300 border-red-500/30",
  "Landfall detected": "bg-purple-500/15 text-purple-300 border-purple-500/30",
  "Officially confirmed": "bg-rose-600/25 text-rose-200 border-rose-500/50",
};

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

export function convertLiveEventToLandfallSystem(ev: DisasterEvent): LandfallSystem {
  const isRed = ev.severity === "RED";
  const isOrange = ev.severity === "ORANGE";

  const riskLevel: LandfallRiskLevel = isRed
    ? "Very High"
    : isOrange
    ? "High"
    : "Moderate";

  const status: LandfallStatus = isRed
    ? "Warning"
    : isOrange
    ? "Watch"
    : "Forecast";

  return {
    id: ev.id,
    name: ev.name,
    basin: ev.country || "Global Ocean Basin",
    dataMode: "LIVE_FEED",
    sourceLabel: ev.source,
    sourceUrl: ev.sourceUrl,
    updatedAt: ev.updatedAt,
    currentLat: ev.latitude,
    currentLon: ev.longitude,
    categoryLabel: ev.categoryLabel,
    status,
    riskLevel,
    predictionSummary:
      "This active tropical storm/cyclone is currently reported by a live public feed. Detailed multi-day forecast cone coordinates are not included in the free summary feed, so no exact coastal landfall point is invented here.",
    estimatedLandfallRegion: "See official provider advisory for cone & coastal watch zones",
    estimatedLandfallWindow: "Not supplied in public summary feed",
    forecastUncertaintyNote:
      "Storm track forecasts always include uncertainty. Visit the official agency link below for the latest forecast cone and local warnings.",
    detectionAvailable: false,
    detectionStatus: "Unavailable — Insufficient Observation Data",
    detectionReason:
      "Landfall detection is currently unavailable because sufficient observation data is not available (high-frequency coastal radar, satellite center fixes, and station wind observations are required to confirm a coastline crossing).",
    officialConfirmationStatus: "Pending Official Report",
    officialConfirmationNote:
      "VayuKavach 360 does not automatically confirm landfall without verification from a recognized national weather authority.",
    track: [
      {
        timestamp: ev.updatedAt,
        label: "Latest reported position",
        lat: ev.latitude,
        lon: ev.longitude,
        uncertaintyRadiusKm: isRed ? 120 : 180,
        stage: ev.severityLabel,
        kind: "current",
      },
    ],
    nearbyCities: [],
    safetyActions: getSafetyActionsForCategory("cyclone"),
    limitations:
      "Public global summary feeds (GDACS / NASA EONET) provide active event positions and alerts, but do not always expose complete hourly forecast tracks, wind radii, or official landfall confirmation flags.",
  };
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
  sourceLabel: "VayuKavach 360 Sample Dataset (cyclone_tracks.json)",
  updatedAt: "2026-09-29T06:00:00Z",
  currentLat: 18.5,
  currentLon: 87.75,
  categoryLabel: "Simulated Very Severe Cyclonic Storm",
  maxWindKmh: 190,
  centralPressureHpa: 950,
  status: "Possible landfall",
  riskLevel: "Very High",
  predictionSummary:
    "SIMULATION ONLY — This sample track illustrates how VayuKavach 360 displays a storm moving northwest toward the Odisha–West Bengal coastline with expanding uncertainty circles.",
  estimatedLandfallRegion: "Odisha Coast (near Paradep / Dhamra Port — SIMULATED)",
  estimatedLandfallWindow: "Approx. 2026-09-30 02:00–08:00 UTC (SIMULATED)",
  forecastUncertaintyNote:
    "In real forecasts, uncertainty widens with lead time (e.g., ±50 km at 12h, ±120 km at 24h, ±200+ km at 48h). The shaded circles on the map show illustrative uncertainty.",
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
    module: "Landfall Intelligence (Live Feed)",
    status: "Partially Working",
    whatItDoes: "Identifies active cyclones from live feeds and separates prediction, automated detection, and official confirmation.",
    dataSource: "GDACS, NASA EONET",
    notes: "Full forecast cones and automated radar landfall detection require official meteorological agency feeds.",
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
