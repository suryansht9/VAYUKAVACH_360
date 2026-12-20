import {
  CurrentWeather,
  DailyForecastItem,
  DisasterCategory,
  DisasterEvent,
  GlobalLocation,
  HourlyForecastItem,
  NearbyPlace,
  OpenDataProvider,
  ProviderStatus,
  RiskColor,
  RoadRoute,
  WeatherForecastReport,
} from "./globalTypes";
import { haversineDistanceKm } from "./locationService";

const memoryCache = new Map<string, { data: any; expiresAt: number }>();

function getCached<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: any, ttlMs: number) {
  memoryCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000, init?: RequestInit): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function describeWeatherCode(code: number): string {
  const map: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Freezing drizzle",
    57: "Heavy freezing drizzle",
    61: "Light rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Light snow",
    73: "Moderate snow",
    75: "Heavy snow",
    77: "Snow grains",
    80: "Light rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Light snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm with hail",
  };
  return map[code] || "Variable conditions";
}

function degreesToCompass(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

export async function fetchGlobalWeather(location: GlobalLocation): Promise<WeatherForecastReport> {
  const cacheKey = `weather:${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
  const cached = getCached<WeatherForecastReport>(cacheKey);
  if (cached) return { ...cached, location };

  const params = new URLSearchParams({
    latitude: location.latitude.toFixed(4),
    longitude: location.longitude.toFixed(4),
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "precipitation",
      "weather_code",
      "cloud_cover",
      "surface_pressure",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
    ].join(","),
    hourly: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "precipitation_probability",
      "precipitation",
      "weather_code",
      "surface_pressure",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
      "visibility",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_sum",
      "precipitation_probability_max",
      "wind_speed_10m_max",
      "sunrise",
      "sunset",
    ].join(","),
    timezone: "auto",
    forecast_days: "7",
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const data = await fetchJsonWithTimeout(url, 9000);
  const cur = data.current || {};
  const hourly = data.hourly || {};
  const daily = data.daily || {};

  const currentVisibility =
    Array.isArray(hourly.visibility) && typeof hourly.visibility[0] === "number"
      ? hourly.visibility[0]
      : undefined;

  const current: CurrentWeather = {
    temperatureC: Math.round((cur.temperature_2m ?? 0) * 10) / 10,
    feelsLikeC: Math.round((cur.apparent_temperature ?? cur.temperature_2m ?? 0) * 10) / 10,
    humidityPct: Math.round(cur.relative_humidity_2m ?? 0),
    windSpeedKmh: Math.round((cur.wind_speed_10m ?? 0) * 10) / 10,
    windGustsKmh: Math.round((cur.wind_gusts_10m ?? cur.wind_speed_10m ?? 0) * 10) / 10,
    windDirectionDeg: Math.round(cur.wind_direction_10m ?? 0),
    windDirectionLabel: degreesToCompass(cur.wind_direction_10m ?? 0),
    pressureHpa: Math.round((cur.surface_pressure ?? 0) * 10) / 10,
    precipitationMm: Math.round((cur.precipitation ?? 0) * 10) / 10,
    cloudCoverPct: Math.round(cur.cloud_cover ?? 0),
    visibilityM: currentVisibility,
    weatherCode: cur.weather_code ?? 0,
    condition: describeWeatherCode(cur.weather_code ?? 0),
    isDay: cur.is_day === 1,
    observedAt: cur.time || new Date().toISOString(),
  };

  // Start hourly slice near current hour
  const times: string[] = hourly.time || [];
  let startIdx = 0;
  if (cur.time && times.length > 0) {
    const curPrefix = String(cur.time).slice(0, 13);
    const found = times.findIndex((t) => String(t).startsWith(curPrefix));
    if (found >= 0) startIdx = found;
  }

  const hourly48h: HourlyForecastItem[] = times.slice(startIdx, startIdx + 48).map((t, i) => {
    const idx = startIdx + i;
    const code = hourly.weather_code?.[idx] ?? 0;
    const datePart = String(t).slice(5, 10);
    const timePart = String(t).slice(11, 16);
    return {
      time: t,
      hourLabel: i === 0 ? "Now" : `${datePart} ${timePart}`,
      temperatureC: Math.round((hourly.temperature_2m?.[idx] ?? 0) * 10) / 10,
      feelsLikeC: Math.round((hourly.apparent_temperature?.[idx] ?? 0) * 10) / 10,
      precipitationProbPct: Math.round(hourly.precipitation_probability?.[idx] ?? 0),
      precipitationMm: Math.round((hourly.precipitation?.[idx] ?? 0) * 10) / 10,
      windSpeedKmh: Math.round((hourly.wind_speed_10m?.[idx] ?? 0) * 10) / 10,
      windGustsKmh: Math.round((hourly.wind_gusts_10m?.[idx] ?? 0) * 10) / 10,
      windDirectionDeg: Math.round(hourly.wind_direction_10m?.[idx] ?? 0),
      humidityPct: Math.round(hourly.relative_humidity_2m?.[idx] ?? 0),
      pressureHpa: Math.round((hourly.surface_pressure?.[idx] ?? 0) * 10) / 10,
      weatherCode: code,
      condition: describeWeatherCode(code),
    };
  });

  const dayTimes: string[] = daily.time || [];
  const daily7d: DailyForecastItem[] = dayTimes.slice(0, 7).map((d, i) => {
    const code = daily.weather_code?.[i] ?? 0;
    const parsed = new Date(`${d}T12:00:00Z`);
    const dayLabel =
      i === 0
        ? "Today"
        : parsed.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    return {
      date: d,
      dayLabel,
      tempMaxC: Math.round((daily.temperature_2m_max?.[i] ?? 0) * 10) / 10,
      tempMinC: Math.round((daily.temperature_2m_min?.[i] ?? 0) * 10) / 10,
      precipitationSumMm: Math.round((daily.precipitation_sum?.[i] ?? 0) * 10) / 10,
      precipitationProbMaxPct: Math.round(daily.precipitation_probability_max?.[i] ?? 0),
      windSpeedMaxKmh: Math.round((daily.wind_speed_10m_max?.[i] ?? 0) * 10) / 10,
      weatherCode: code,
      condition: describeWeatherCode(code),
      sunrise: daily.sunrise?.[i],
      sunset: daily.sunset?.[i],
    };
  });

  // Compute transparent weather-based risk summary (NOT an official warning!)
  const rainPeakMm = hourly48h.reduce((m, h) => Math.max(m, h.precipitationMm), 0);
  const windPeakKmh = hourly48h.reduce((m, h) => Math.max(m, h.windGustsKmh, h.windSpeedKmh), 0);
  const hasThunder = hourly48h.some((h) => h.weatherCode >= 95);
  const heavyRainExpected = rainPeakMm >= 10;
  const highWindExpected = windPeakKmh >= 60;
  const reasons: string[] = [];
  const safetyTips: string[] = [];

  if (windPeakKmh >= 90) {
    reasons.push(`Strong wind gusts up to ${windPeakKmh} km/h forecast in the next 48 hours.`);
    safetyTips.push("Secure loose outdoor objects and stay indoors during peak gusts.");
  } else if (windPeakKmh >= 60) {
    reasons.push(`Gusty winds up to ${windPeakKmh} km/h forecast in the next 48 hours.`);
    safetyTips.push("Use caution when driving high-profile vehicles or traveling outdoors.");
  }

  if (rainPeakMm >= 20) {
    reasons.push(`Very heavy rainfall up to ${rainPeakMm} mm/hr expected.`);
    safetyTips.push("Avoid flooded roads and low-lying underpasses.");
  } else if (rainPeakMm >= 10) {
    reasons.push(`Heavy rainfall up to ${rainPeakMm} mm/hr expected.`);
    safetyTips.push("Carry rain protection and allow extra travel time.");
  }

  if (hasThunder) {
    reasons.push("Thunderstorm activity appears in the 48-hour forecast.");
    safetyTips.push("Stay away from tall trees, open fields, and metal structures during lightning.");
  }

  let level: RiskColor = "GREEN";
  let label = "Low Weather Risk";
  let headline = "No severe weather thresholds detected in the 48-hour forecast.";

  if (windPeakKmh >= 90 || rainPeakMm >= 25) {
    level = "RED";
    label = "High Weather Alert";
    headline = "Significant wind or heavy rainfall is forecast. Monitor official local alerts.";
  } else if (windPeakKmh >= 60 || rainPeakMm >= 10 || hasThunder) {
    level = "YELLOW";
    label = "Moderate Weather Watch";
    headline = "Unsettled weather is possible in the next 48 hours.";
  } else {
    safetyTips.push("Check local weather updates regularly before travel.");
  }

  const report: WeatherForecastReport = {
    location: {
      ...location,
      timezone: data.timezone || location.timezone || "auto",
    },
    current,
    hourly48h,
    daily7d,
    riskSummary: {
      level,
      label,
      headline,
      reasons,
      heavyRainExpected,
      highWindExpected,
      rainPeakMm,
      windPeakKmh,
      safetyTips,
    },
    source: "Open-Meteo Forecast API",
    sourceUrl: "https://open-meteo.com/",
    retrievedAt: new Date().toISOString(),
    dataType: "live_observation_and_forecast",
  };

  setCached(cacheKey, report, 5 * 60 * 1000);
  return report;
}

function mapEonetCategory(catId?: string, title = ""): { category: DisasterCategory; label: string } {
  const id = (catId || "").toLowerCase();
  const t = title.toLowerCase();
  if (id === "severestorms" || t.includes("cyclone") || t.includes("hurricane") || t.includes("typhoon")) {
    return { category: "cyclone", label: "Storm / Cyclone" };
  }
  if (id === "floods" || t.includes("flood")) return { category: "flood", label: "Flood" };
  if (id === "earthquakes" || t.includes("earthquake")) return { category: "earthquake", label: "Earthquake" };
  if (id === "wildfires" || t.includes("wildfire") || t.includes("fire")) return { category: "wildfire", label: "Wildfire" };
  if (id === "volcanoes" || t.includes("volcan")) return { category: "volcano", label: "Volcano" };
  if (id === "drought") return { category: "drought", label: "Drought" };
  if (id === "tempextremes") return { category: "extreme_temp", label: "Extreme Temp" };
  return { category: "other", label: "Natural Event" };
}

function mapGdacsType(typeCode?: string): { category: DisasterCategory; label: string } {
  switch ((typeCode || "").toUpperCase()) {
    case "TC":
      return { category: "cyclone", label: "Tropical Cyclone" };
    case "FL":
      return { category: "flood", label: "Flood" };
    case "EQ":
      return { category: "earthquake", label: "Earthquake" };
    case "WF":
      return { category: "wildfire", label: "Wildfire" };
    case "VO":
      return { category: "volcano", label: "Volcano" };
    case "DR":
      return { category: "drought", label: "Drought" };
    default:
      return { category: "other", label: "Disaster Alert" };
  }
}

function mapGdacsSeverity(alertLevel?: string): { severity: RiskColor; label: string } {
  switch ((alertLevel || "").toLowerCase()) {
    case "red":
      return { severity: "RED", label: "Severe Warning" };
    case "orange":
      return { severity: "ORANGE", label: "Significant Warning" };
    case "green":
      return { severity: "BLUE", label: "Active Monitoring" };
    default:
      return { severity: "YELLOW", label: "Moderate Alert" };
  }
}

export async function fetchGlobalDisasters(forceRefresh = false): Promise<{
  events: DisasterEvent[];
  providers: ProviderStatus[];
  retrievedAt: string;
}> {
  const cacheKey = "global-disasters-v1";
  if (!forceRefresh) {
    const cached = getCached<{ events: DisasterEvent[]; providers: ProviderStatus[]; retrievedAt: string }>(cacheKey);
    if (cached) return cached;
  }

  const fetchOpts: RequestInit | undefined = forceRefresh ? { cache: "no-store" } : undefined;
  const events: DisasterEvent[] = [];
  const providers: ProviderStatus[] = [];
  const seenKeys = new Set<string>();
  const nowIso = new Date().toISOString();

  // 1. GDACS (Global Disaster Alert and Coordination System)
  // Fetch BOTH the general MAP feed and dedicated TC (Tropical Cyclone) feed
  // so active cyclones are never truncated past the first 60 events.
  const gdacsStart = Date.now();
  try {
    const [gdacsAllRes, gdacsTcRes] = await Promise.allSettled([
      fetchJsonWithTimeout("https://www.gdacs.org/gdacsapi/api/events/geteventlist/MAP", 8000, fetchOpts),
      fetchJsonWithTimeout("https://www.gdacs.org/gdacsapi/api/events/geteventlist/MAP?eventlist=TC", 8000, fetchOpts),
    ]);

    const combinedFeatures: any[] = [];
    if (gdacsTcRes.status === "fulfilled" && Array.isArray(gdacsTcRes.value?.features)) {
      combinedFeatures.push(...gdacsTcRes.value.features);
    }
    if (gdacsAllRes.status === "fulfilled" && Array.isArray(gdacsAllRes.value?.features)) {
      combinedFeatures.push(...gdacsAllRes.value.features.slice(0, 60));
    }

    if (gdacsAllRes.status === "rejected" && gdacsTcRes.status === "rejected") {
      throw gdacsAllRes.reason || gdacsTcRes.reason || new Error("GDACS unavailable");
    }

    const features: any[] = combinedFeatures;
    let count = 0;
    for (const f of features) {
      const props = f.properties || {};
      const coords = f.geometry?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const lon = Number(coords[0]);
      const lat = Number(coords[1]);
      if (isNaN(lat) || isNaN(lon)) continue;
      const isCurrentFlag =
        props.iscurrent === true || props.iscurrent === "true"
          ? true
          : props.iscurrent === false || props.iscurrent === "false"
          ? false
          : undefined;
      if (isCurrentFlag === false) continue;

      const { category, label: categoryLabel } = mapGdacsType(props.eventtype);
      const { severity, label: severityLabel } = mapGdacsSeverity(props.alertlevel);
      const id = `gdacs-${props.eventtype || "ev"}-${props.eventid || `${lat.toFixed(1)}-${lon.toFixed(1)}`}`;
      if (seenKeys.has(id)) continue;
      seenKeys.add(id);

      const severityText: string = props.severitydata?.severitytext || "";
      let windSpeedKmh: number | undefined;
      const windMatch = severityText.match(/(\d+(?:\.\d+)?)\s*km\/?h/i);
      if (windMatch) {
        windSpeedKmh = Math.round(Number(windMatch[1]));
      } else if (
        props.eventtype === "TC" &&
        typeof props.severitydata?.severity === "number" &&
        props.severitydata.severity > 0
      ) {
        windSpeedKmh = Math.round(props.severitydata.severity);
      }

      const geometryUrl: string | undefined =
        props.url?.geometry ||
        (props.eventtype === "TC" && props.eventid
          ? `https://www.gdacs.org/gdacsapi/api/polygons/getgeometry?eventtype=TC&eventid=${encodeURIComponent(
              String(props.eventid)
            )}${props.episodeid != null ? `&episodeid=${encodeURIComponent(String(props.episodeid))}` : ""}`
          : undefined);

      events.push({
        id,
        name: props.name || props.eventname || `${categoryLabel} Event`,
        category,
        categoryLabel,
        severity,
        severityLabel,
        latitude: lat,
        longitude: lon,
        location: props.country || "Global",
        country: props.country || "International",
        source: "GDACS",
        sourceUrl: props.url?.report || "https://www.gdacs.org/",
        issuedAt: props.fromdate || "",
        // Never fabricate "now" if the provider omitted the update timestamp
        updatedAt: props.datemodified || props.todate || props.fromdate || "",
        expiresAt: props.todate || undefined,
        details: props.description || severityText || `${categoryLabel} reported by GDACS.`,
        magnitudeOrWind: severityText || undefined,
        status: isCurrentFlag === true ? "active" : "monitoring",
        isCurrentFlag,
        gdacsEventType: props.eventtype ? String(props.eventtype) : undefined,
        gdacsEventId: props.eventid != null ? String(props.eventid) : undefined,
        gdacsEpisodeId: props.episodeid != null ? String(props.episodeid) : undefined,
        gdacsAlertLevel: props.alertlevel ? String(props.alertlevel).toLowerCase() : undefined,
        gdacsGeometryUrl: geometryUrl,
        windSpeedKmh,
      });
      count++;
    }
    providers.push({
      id: "gdacs",
      name: "GDACS (UN/EU Global Alerts)",
      status: "online",
      lastChecked: nowIso,
      eventCount: count,
      latencyMs: Date.now() - gdacsStart,
    });
  } catch (err: any) {
    providers.push({
      id: "gdacs",
      name: "GDACS (UN/EU Global Alerts)",
      status: "offline",
      lastChecked: nowIso,
      eventCount: 0,
      error: err?.message || "Unavailable (CORS or network timeout)",
    });
  }

  // 2. NASA EONET (Earth Observatory Natural Event Tracker)
  const eonetStart = Date.now();
  try {
    const eonet = await fetchJsonWithTimeout("https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=50", 8000, fetchOpts);
    const items: any[] = eonet?.events || [];
    let count = 0;
    for (const item of items) {
      const geoms: any[] = item.geometry || [];
      const latest = geoms[geoms.length - 1];
      if (!latest || !Array.isArray(latest.coordinates) || latest.coordinates.length < 2) continue;
      // Handle Polygon vs Point geometry
      let lon: number;
      let lat: number;
      if (latest.type === "Polygon" && Array.isArray(latest.coordinates[0]?.[0])) {
        lon = Number(latest.coordinates[0][0][0]);
        lat = Number(latest.coordinates[0][0][1]);
      } else {
        lon = Number(latest.coordinates[0]);
        lat = Number(latest.coordinates[1]);
      }
      if (isNaN(lat) || isNaN(lon)) continue;

      const catObj = item.categories?.[0];
      const { category, label: categoryLabel } = mapEonetCategory(catObj?.id, item.title);
      const id = `eonet-${item.id}`;
      const dedupeKey = `${category}-${lat.toFixed(1)}-${lon.toFixed(1)}`;
      if (seenKeys.has(id) || seenKeys.has(dedupeKey)) continue;
      seenKeys.add(id);
      seenKeys.add(dedupeKey);

      const severity: RiskColor =
        category === "cyclone" || category === "volcano"
          ? "ORANGE"
          : category === "wildfire" || category === "flood"
          ? "YELLOW"
          : "BLUE";

      events.push({
        id,
        name: item.title || `${categoryLabel} Event`,
        category,
        categoryLabel,
        severity,
        severityLabel:
          severity === "ORANGE" ? "Significant Active Event" : severity === "YELLOW" ? "Active Watch" : "Weather / Earth Event",
        latitude: lat,
        longitude: lon,
        location: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
        country: "Global Observation",
        source: "NASA EONET",
        sourceUrl: item.sources?.[0]?.url || item.link || "https://eonet.gsfc.nasa.gov/",
        issuedAt: geoms[0]?.date || "",
        updatedAt: latest.date || "",
        details: item.description || `${categoryLabel} tracked via NASA EONET satellite & agency feeds.`,
        magnitudeOrWind:
          latest.magnitudeValue != null
            ? `${latest.magnitudeValue} ${latest.magnitudeUnit || ""}`.trim()
            : undefined,
        status: "active",
      });
      count++;
    }
    providers.push({
      id: "eonet",
      name: "NASA EONET (Active Natural Events)",
      status: "online",
      lastChecked: nowIso,
      eventCount: count,
      latencyMs: Date.now() - eonetStart,
    });
  } catch (err: any) {
    providers.push({
      id: "eonet",
      name: "NASA EONET (Active Natural Events)",
      status: "offline",
      lastChecked: nowIso,
      eventCount: 0,
      error: err?.message || "Unavailable",
    });
  }

  // 3. USGS Earthquakes (M4.5+ in last 24h)
  const usgsStart = Date.now();
  try {
    const usgs = await fetchJsonWithTimeout(
      "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson",
      7000,
      fetchOpts
    );
    const features: any[] = usgs?.features || [];
    let count = 0;
    for (const f of features.slice(0, 30)) {
      const props = f.properties || {};
      const coords = f.geometry?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const lon = Number(coords[0]);
      const lat = Number(coords[1]);
      const mag = Number(props.mag ?? 0);
      if (isNaN(lat) || isNaN(lon)) continue;
      const id = `usgs-${f.id}`;
      if (seenKeys.has(id)) continue;
      seenKeys.add(id);

      const severity: RiskColor = mag >= 6.5 ? "RED" : mag >= 5.5 ? "ORANGE" : "YELLOW";
      events.push({
        id,
        name: props.title || `M${mag.toFixed(1)} Earthquake`,
        category: "earthquake",
        categoryLabel: "Earthquake",
        severity,
        severityLabel: mag >= 6.5 ? "Severe Quake" : mag >= 5.5 ? "Significant Quake" : "Moderate Quake",
        latitude: lat,
        longitude: lon,
        location: props.place || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
        country: "Global Seismic Feed",
        source: "USGS Earthquakes",
        sourceUrl: props.url || "https://earthquake.usgs.gov/",
        issuedAt: props.time ? new Date(props.time).toISOString() : "",
        updatedAt: props.updated ? new Date(props.updated).toISOString() : "",
        details: `Magnitude ${mag.toFixed(1)} earthquake at depth ${coords[2] != null ? `${Number(coords[2]).toFixed(1)} km` : "unknown"}.`,
        magnitudeOrWind: `M${mag.toFixed(1)}`,
        status: "active",
      });
      count++;
    }
    providers.push({
      id: "usgs",
      name: "USGS Earthquake Hazards",
      status: "online",
      lastChecked: nowIso,
      eventCount: count,
      latencyMs: Date.now() - usgsStart,
    });
  } catch (err: any) {
    providers.push({
      id: "usgs",
      name: "USGS Earthquake Hazards",
      status: "offline",
      lastChecked: nowIso,
      eventCount: 0,
      error: err?.message || "Unavailable",
    });
  }

  // Sort by severity then recency
  const rank: Record<RiskColor, number> = { RED: 0, ORANGE: 1, YELLOW: 2, BLUE: 3, GREEN: 4, UNKNOWN: 5 };
  events.sort((a, b) => {
    const r = rank[a.severity] - rank[b.severity];
    if (r !== 0) return r;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const result = { events, providers, retrievedAt: nowIso };
  setCached(cacheKey, result, 3 * 60 * 1000);
  return result;
}

export interface GdacsParsedPoint {
  lat: number;
  lon: number;
  timestamp?: string;
  label?: string;
  windKmh?: number;
  pressureHpa?: number;
  stage?: string;
  kind: "observed" | "current" | "forecast" | "landfall_estimate";
}

export interface GdacsParsedPolygon {
  id: string;
  label: string;
  ring: Array<[number, number]>; // [lat, lon]
  kind: "cone" | "buffer" | "impact";
  color?: string;
}

export interface GdacsCycloneGeometryResult {
  available: boolean;
  sourceUrl?: string;
  points: GdacsParsedPoint[];
  trackLines: Array<{
    coords: Array<[number, number]>;
    isForecast: boolean;
    label: string;
  }>;
  polygons: GdacsParsedPolygon[];
  hasForecastTrack: boolean;
  hasUncertaintyCone: boolean;
  error?: string;
  retrievedAt: string;
}

export async function fetchGdacsCycloneGeometry(
  eventId?: string,
  episodeId?: string,
  geometryUrl?: string,
  forceRefresh = false
): Promise<GdacsCycloneGeometryResult> {
  const retrievedAt = new Date().toISOString();
  const url =
    geometryUrl ||
    (eventId
      ? `https://www.gdacs.org/gdacsapi/api/polygons/getgeometry?eventtype=TC&eventid=${encodeURIComponent(
          eventId
        )}${episodeId ? `&episodeid=${encodeURIComponent(episodeId)}` : ""}`
      : undefined);

  if (!url) {
    return {
      available: false,
      points: [],
      trackLines: [],
      polygons: [],
      hasForecastTrack: false,
      hasUncertaintyCone: false,
      error: "No GDACS geometry endpoint available for this storm record.",
      retrievedAt,
    };
  }

  const cacheKey = `gdacs-geom:${url}`;
  if (!forceRefresh) {
    const cached = getCached<GdacsCycloneGeometryResult>(cacheKey);
    if (cached) return cached;
  }

  try {
    const geo = await fetchJsonWithTimeout(url, 9000, forceRefresh ? { cache: "no-store" } : undefined);
    const features: any[] = Array.isArray(geo?.features) ? geo.features : [];
    const points: GdacsParsedPoint[] = [];
    const trackLines: GdacsCycloneGeometryResult["trackLines"] = [];
    const polygons: GdacsParsedPolygon[] = [];
    let hasForecastTrack = false;
    let hasUncertaintyCone = false;

    const classifyIsForecast = (props: any): boolean => {
      const text = `${props?.Class || ""} ${props?.polygontype || ""} ${props?.polygonlabel || ""} ${
        props?.description || ""
      } ${props?.advisory || ""}`.toLowerCase();
      if (text.includes("forecast") || text.includes("cone") || text.includes("predicted")) {
        return true;
      }
      if (props?.isforecast === true || props?.isforecast === "true") return true;
      return false;
    };

    const parseWind = (props: any): number | undefined => {
      const raw =
        props?.maxwind ?? props?.wind_speed ?? props?.windspeed ?? props?.severitydata?.severity;
      if (typeof raw === "number" && raw > 0 && raw < 450) return Math.round(raw);
      const text = `${props?.description || ""} ${props?.polygonlabel || ""}`;
      const match = text.match(/(\d+(?:\.\d+)?)\s*km\/?h/i);
      if (match) return Math.round(Number(match[1]));
      return undefined;
    };

    const parsePressure = (props: any): number | undefined => {
      const raw = props?.pressure ?? props?.central_pressure;
      if (typeof raw === "number" && raw > 800 && raw < 1050) return Math.round(raw);
      const text = `${props?.description || ""}`;
      const match = text.match(/(\d{3,4})\s*hpa/i);
      if (match) return Math.round(Number(match[1]));
      return undefined;
    };

    const pushRing = (ring: any[], id: string, label: string, props: any) => {
      if (!Array.isArray(ring) || ring.length < 3) return;
      const latLonRing: Array<[number, number]> = ring
        .filter((c) => Array.isArray(c) && c.length >= 2)
        .map((c) => [Number(c[1]), Number(c[0])] as [number, number])
        .filter(([la, lo]) => !isNaN(la) && !isNaN(lo));
      if (latLonRing.length < 3) return;
      const rawText = `${label} ${props?.Class || ""} ${props?.polygontype || ""}`.toLowerCase();
      const isCone =
        rawText.includes("cone") || rawText.includes("uncertainty") || rawText.includes("forecast");
      const isBuffer = rawText.includes("buffer") || rawText.includes("60") || rawText.includes("90") || rawText.includes("120") || rawText.includes("wind");
      if (isCone) hasUncertaintyCone = true;
      polygons.push({
        id,
        label: label || props?.Class || "Reported storm area",
        ring: latLonRing,
        kind: isCone ? "cone" : isBuffer ? "buffer" : "impact",
      });
    };

    features.forEach((f, idx) => {
      const geom = f?.geometry;
      const props = f?.properties || {};
      if (!geom || !geom.type || !geom.coordinates) return;

      const label = String(
        props.polygonlabel || props.description || props.Class || props.name || `Geometry ${idx + 1}`
      );
      const isForecast = classifyIsForecast(props);

      if (geom.type === "Point" && Array.isArray(geom.coordinates) && geom.coordinates.length >= 2) {
        const lon = Number(geom.coordinates[0]);
        const lat = Number(geom.coordinates[1]);
        if (isNaN(lat) || isNaN(lon)) return;
        const ts = props.forecastdate || props.date || props.fromdate || props.todate;
        const isCurrent =
          props.iscurrent === true ||
          props.iscurrent === "true" ||
          label.toLowerCase().includes("current");
        const kind: GdacsParsedPoint["kind"] = isCurrent
          ? "current"
          : isForecast
          ? "forecast"
          : "observed";
        if (isForecast) hasForecastTrack = true;
        points.push({
          lat,
          lon,
          timestamp: ts ? String(ts) : undefined,
          label,
          windKmh: parseWind(props),
          pressureHpa: parsePressure(props),
          stage: props.Class || props.severity || (isForecast ? "Forecast Point" : "Observed Position"),
          kind,
        });
      } else if (geom.type === "LineString" && Array.isArray(geom.coordinates)) {
        const coords: Array<[number, number]> = geom.coordinates
          .filter((c: any) => Array.isArray(c) && c.length >= 2)
          .map((c: any) => [Number(c[1]), Number(c[0])] as [number, number])
          .filter(([la, lo]) => !isNaN(la) && !isNaN(lo));
        if (coords.length > 1) {
          if (isForecast) hasForecastTrack = true;
          trackLines.push({ coords, isForecast, label });
        }
      } else if (geom.type === "MultiLineString" && Array.isArray(geom.coordinates)) {
        geom.coordinates.forEach((line: any[]) => {
          if (!Array.isArray(line)) return;
          const coords: Array<[number, number]> = line
            .filter((c) => Array.isArray(c) && c.length >= 2)
            .map((c) => [Number(c[1]), Number(c[0])] as [number, number])
            .filter(([la, lo]) => !isNaN(la) && !isNaN(lo));
          if (coords.length > 1) {
            if (isForecast) hasForecastTrack = true;
            trackLines.push({ coords, isForecast, label });
          }
        });
      } else if (geom.type === "Polygon" && Array.isArray(geom.coordinates?.[0])) {
        pushRing(geom.coordinates[0], `poly-${idx}`, label, props);
      } else if (geom.type === "MultiPolygon" && Array.isArray(geom.coordinates)) {
        geom.coordinates.forEach((poly: any[], pIdx: number) => {
          if (Array.isArray(poly?.[0])) {
            pushRing(poly[0], `mpoly-${idx}-${pIdx}`, label, props);
          }
        });
      }
    });

    const result: GdacsCycloneGeometryResult = {
      available: points.length > 0 || trackLines.length > 0 || polygons.length > 0,
      sourceUrl: url,
      points,
      trackLines,
      polygons,
      hasForecastTrack,
      hasUncertaintyCone,
      retrievedAt,
    };
    setCached(cacheKey, result, 5 * 60 * 1000);
    return result;
  } catch (err: any) {
    return {
      available: false,
      sourceUrl: url,
      points: [],
      trackLines: [],
      polygons: [],
      hasForecastTrack: false,
      hasUncertaintyCone: false,
      error: err?.message || "Could not load storm track geometry from GDACS.",
      retrievedAt,
    };
  }
}

export interface GlobalElevationCell {
  cell_id: string;
  lat: number;
  lon: number;
  elevation_m: number;
  surge_depth_m: number;
  is_flooded: boolean;
  risk_level: string;
}

export interface GlobalFloodTerrainAnalysis {
  available: boolean;
  location: { latitude: number; longitude: number; name?: string };
  waterLevelScenarioM: number;
  minElevationM: number | null;
  maxElevationM: number | null;
  avgElevationM: number | null;
  lowLyingCellsCount: number;
  totalCells: number;
  lowLyingPct: number;
  cells: GlobalElevationCell[];
  elevatedPoints: GlobalElevationCell[];
  source: string;
  isSimulation: true;
  limitations: string;
  computedAt: string;
  error?: string;
}

export async function fetchGlobalElevationAnalysis(
  lat: number,
  lon: number,
  waterLevelScenarioM: number,
  locationName?: string
): Promise<GlobalFloodTerrainAnalysis> {
  const gridSize = 10; // 100 real elevation points (matches Open-Meteo Elevation API batch limit cleanly)
  const span = 0.08; // ~17km x 17km local terrain window
  const lats: number[] = [];
  const lons: number[] = [];
  for (let i = 0; i < gridSize; i++) {
    const la = lat - span + (i / (gridSize - 1)) * (span * 2);
    for (let j = 0; j < gridSize; j++) {
      const lo = lon - span + (j / (gridSize - 1)) * (span * 2);
      lats.push(Number(la.toFixed(4)));
      lons.push(Number(lo.toFixed(4)));
    }
  }

  const cacheKey = `elev:${lat.toFixed(3)},${lon.toFixed(3)}`;
  let elevations = getCached<number[]>(cacheKey);

  if (!elevations) {
    try {
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats.join(",")}&longitude=${lons.join(",")}`;
      const data = await fetchJsonWithTimeout(url, 9000);
      if (!Array.isArray(data?.elevation) || data.elevation.length !== lats.length) {
        throw new Error("Unexpected elevation API response");
      }
      elevations = data.elevation.map((e: any) => (typeof e === "number" ? Number(e.toFixed(1)) : 0));
      setCached(cacheKey, elevations, 30 * 60 * 1000);
    } catch (err: any) {
      return {
        available: false,
        location: { latitude: lat, longitude: lon, name: locationName },
        waterLevelScenarioM,
        minElevationM: null,
        maxElevationM: null,
        avgElevationM: null,
        lowLyingCellsCount: 0,
        totalCells: 0,
        lowLyingPct: 0,
        cells: [],
        elevatedPoints: [],
        source: "Open-Meteo Elevation API (Copernicus DEM GLO-90)",
        isSimulation: true,
        limitations: "Elevation data could not be retrieved right now.",
        computedAt: new Date().toISOString(),
        error: err?.message || "Elevation API unavailable",
      };
    }
  }

  const minElev = Math.min(...elevations);
  const maxElev = Math.max(...elevations);
  const avgElev = elevations.reduce((a, b) => a + b, 0) / elevations.length;

  // Threshold relative to mean sea level (if coastal/low) or user-selected scenario rise above local minimum
  const isInlandHigh = minElev > 15;
  const effectiveWaterLevel = isInlandHigh ? minElev + waterLevelScenarioM : waterLevelScenarioM;

  const cells: GlobalElevationCell[] = elevations.map((elev, idx) => {
    const depth = Math.max(0, Number((effectiveWaterLevel - elev).toFixed(1)));
    const flooded = depth > 0;
    const risk_level =
      depth > 2.5
        ? "HIGH EXPOSURE (SIMULATED)"
        : depth > 0.8
        ? "MODERATE EXPOSURE (SIMULATED)"
        : flooded
        ? "LOW EXPOSURE (SIMULATED)"
        : "ABOVE SCENARIO LEVEL";
    return {
      cell_id: `DEM-${String(idx + 1).padStart(3, "0")}`,
      lat: lats[idx],
      lon: lons[idx],
      elevation_m: elev,
      surge_depth_m: depth,
      is_flooded: flooded,
      risk_level,
    };
  });

  const lowLyingCells = cells.filter((c) => c.is_flooded);
  const elevatedPoints = [...cells]
    .filter((c) => !c.is_flooded)
    .sort((a, b) => b.elevation_m - a.elevation_m)
    .slice(0, 10);

  return {
    available: true,
    location: { latitude: lat, longitude: lon, name: locationName },
    waterLevelScenarioM,
    minElevationM: Number(minElev.toFixed(1)),
    maxElevationM: Number(maxElev.toFixed(1)),
    avgElevationM: Number(avgElev.toFixed(1)),
    lowLyingCellsCount: lowLyingCells.length,
    totalCells: cells.length,
    lowLyingPct: Number(((lowLyingCells.length / cells.length) * 100).toFixed(1)),
    cells,
    elevatedPoints,
    source: "Open-Meteo Elevation API (Copernicus DEM ~90m)",
    isSimulation: true,
    limitations: isInlandHigh
      ? `This is a simple terrain screening simulation comparing ground height to +${waterLevelScenarioM.toFixed(1)}m above the local low point (${minElev.toFixed(1)}m). It does NOT model river flow, drainage, levees, or rainfall runoff.`
      : `This is a simple coastal elevation screening comparing ground height to ${waterLevelScenarioM.toFixed(1)}m above sea level. It does NOT model tides, waves, barriers, or hydrodynamics.`,
    computedAt: new Date().toISOString(),
  };
}

export async function fetchNearbyEmergencyPlaces(lat: number, lon: number, radiusM = 8000): Promise<{
  places: NearbyPlace[];
  error?: string;
}> {
  const query = `[out:json][timeout:8];
(
  node["amenity"="hospital"](around:${radiusM},${lat},${lon});
  node["emergency"="shelter"](around:${radiusM},${lat},${lon});
  node["amenity"="shelter"](around:${radiusM},${lat},${lon});
  node["amenity"="fire_station"](around:${radiusM},${lat},${lon});
  node["amenity"="police"](around:${radiusM},${lat},${lon});
);
out body 20;`;

  try {
    const res = await fetchJsonWithTimeout("https://overpass-api.de/api/interpreter", 10000, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
      body: `data=${encodeURIComponent(query)}`,
    });
    const elements: any[] = res?.elements || [];
    const places: NearbyPlace[] = elements
      .filter((el) => typeof el.lat === "number" && typeof el.lon === "number")
      .map((el) => {
        const tags = el.tags || {};
        let type: NearbyPlace["type"] = "shelter";
        if (tags.amenity === "hospital") type = "hospital";
        else if (tags.amenity === "fire_station") type = "fire_station";
        else if (tags.amenity === "police") type = "police";
        else if (tags.amenity === "clinic") type = "clinic";

        return {
          id: `osm-${el.id}`,
          name: tags.name || tags["name:en"] || `Unnamed ${type.replace("_", " ")}`,
          type,
          latitude: el.lat,
          longitude: el.lon,
          distanceKm: haversineDistanceKm(lat, lon, el.lat, el.lon),
          address: [tags["addr:street"], tags["addr:city"]].filter(Boolean).join(", ") || undefined,
          phone: tags.phone || tags["contact:phone"] || undefined,
          source: "OpenStreetMap Overpass" as const,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return { places };
  } catch (err: any) {
    return {
      places: [],
      error: "Could not load nearby facilities from OpenStreetMap right now.",
    };
  }
}

export async function fetchRoadRoutes(
  startLat: number,
  startLon: number,
  endLat: number,
  endLon: number,
  destinationName: string
): Promise<{ routes: RoadRoute[]; error?: string }> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${startLon},${startLat};${endLon},${endLat}?overview=full&geometries=geojson&alternatives=true`;
    const data = await fetchJsonWithTimeout(url, 9000);
    if (data?.code !== "Ok" || !Array.isArray(data.routes) || data.routes.length === 0) {
      return { routes: [], error: "No road route found between these points." };
    }
    const routes: RoadRoute[] = data.routes.slice(0, 2).map((r: any, idx: number) => ({
      id: `osrm-${idx}`,
      label: idx === 0 ? "Primary road route" : "Alternative road route",
      routeType: idx === 0 ? "verified_road_route" : "alternative_road_route",
      distanceKm: Math.round((r.distance / 1000) * 10) / 10,
      durationMin: Math.max(1, Math.round(r.duration / 60)),
      coordinates: (r.geometry?.coordinates || []).map((c: [number, number]) => [c[1], c[0]] as [number, number]),
      destinationName,
      source: "OSRM (OpenStreetMap)" as const,
    }));
    return { routes };
  } catch (err: any) {
    return { routes: [], error: err?.message || "Routing service unavailable." };
  }
}

export const OPEN_DATA_CATALOG: OpenDataProvider[] = [
  {
    id: "open-meteo",
    provider: "Open-Meteo",
    datasetName: "Global Weather Forecast & Current Conditions",
    description: "Hourly and 7-day weather forecasts combining NOAA, ECMWF, DWD, and JMA open weather models.",
    geography: "Global",
    updateFrequency: "Hourly",
    dataType: "FORECAST",
    category: "Weather",
    apiKeyRequired: false,
    statusNote: "Connected directly in browser",
    url: "https://open-meteo.com/",
    probeUrl: "https://api.open-meteo.com/v1/forecast?latitude=0&longitude=0&current=temperature_2m",
  },
  {
    id: "open-meteo-elevation",
    provider: "Open-Meteo / Copernicus",
    datasetName: "Copernicus DEM Elevation API",
    description: "Global ground elevation data (~90m resolution) for terrain and low-lying area screening.",
    geography: "Global",
    updateFrequency: "Static DEM",
    dataType: "TERRAIN",
    category: "Terrain & Flood",
    apiKeyRequired: false,
    statusNote: "Connected directly in browser",
    url: "https://open-meteo.com/en/docs/elevation-api",
    probeUrl: "https://api.open-meteo.com/v1/elevation?latitude=0&longitude=0",
  },
  {
    id: "gdacs",
    provider: "GDACS (UN / European Commission)",
    datasetName: "Global Disaster Alert and Coordination System",
    description: "Real-time alerts for tropical cyclones, floods, earthquakes, droughts, wildfires, and volcanoes.",
    geography: "Global",
    updateFrequency: "Near real-time",
    dataType: "LIVE",
    category: "Disasters",
    apiKeyRequired: false,
    statusNote: "Live feed queried on load",
    url: "https://www.gdacs.org/",
    probeUrl: "https://www.gdacs.org/gdacsapi/api/events/geteventlist/MAP",
  },
  {
    id: "nasa-eonet",
    provider: "NASA Earth Observatory",
    datasetName: "EONET Active Natural Events v3",
    description: "Open active natural event tracking including severe storms, wildfires, volcanoes, and floods.",
    geography: "Global",
    updateFrequency: "Continuous",
    dataType: "LIVE",
    category: "Satellite",
    apiKeyRequired: false,
    statusNote: "Live feed queried on load",
    url: "https://eonet.gsfc.nasa.gov/",
    probeUrl: "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=1",
  },
  {
    id: "usgs-eq",
    provider: "USGS",
    datasetName: "Earthquake Hazards GeoJSON Feed (M4.5+)",
    description: "Verified global seismic events of magnitude 4.5+ over the past 24 hours.",
    geography: "Global",
    updateFrequency: "Every minute",
    dataType: "LIVE",
    category: "Disasters",
    apiKeyRequired: false,
    statusNote: "Live feed queried on load",
    url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php",
    probeUrl: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson",
  },
  {
    id: "osrm",
    provider: "Project OSRM / OpenStreetMap",
    datasetName: "Global Road Routing Service",
    description: "Real road-network driving routes, distances, travel times, and alternative paths.",
    geography: "Global",
    updateFrequency: "Map-synced",
    dataType: "ROUTING",
    category: "Emergency & Maps",
    apiKeyRequired: false,
    statusNote: "Used by Evacuation Router",
    url: "https://project-osrm.org/",
  },
  {
    id: "overpass",
    provider: "OpenStreetMap Overpass API",
    datasetName: "Nearby Hospitals, Shelters & Emergency Facilities",
    description: "Community-mapped real locations of hospitals, police, fire stations, and tagged shelters.",
    geography: "Global",
    updateFrequency: "Continuous",
    dataType: "LIVE",
    category: "Emergency & Maps",
    apiKeyRequired: false,
    statusNote: "Used by Evacuation Router",
    url: "https://overpass-api.de/",
  },
  {
    id: "noaa-nhc",
    provider: "NOAA / NHC",
    datasetName: "National Hurricane Center Advisories",
    description: "Official Atlantic & Eastern Pacific hurricane and tropical storm forecasts and warnings.",
    geography: "Americas / Atlantic / East Pacific",
    updateFrequency: "Every 3–6 hours",
    dataType: "FORECAST",
    category: "Cyclones",
    apiKeyRequired: false,
    statusNote: "External reference portal",
    url: "https://www.nhc.noaa.gov/",
  },
  {
    id: "ecmwf",
    provider: "ECMWF",
    datasetName: "ERA5 Reanalysis & Open Forecast Data",
    description: "Historical global climate reanalysis (ERA5) and operational numerical weather prediction.",
    geography: "Global",
    updateFrequency: "Historical / 6–12h forecast",
    dataType: "HISTORICAL",
    category: "Weather",
    apiKeyRequired: true,
    statusNote: "Open subset available via Open-Meteo; full CDS requires API key",
    url: "https://www.ecmwf.int/en/forecasts/datasets/open-data",
  },
  {
    id: "imd",
    provider: "IMD (India Meteorological Department)",
    datasetName: "India Weather Warnings & Cyclone Bulletins",
    description: "Official meteorological warnings, rainfall forecasts, and North Indian Ocean cyclone tracking.",
    geography: "India & North Indian Ocean",
    updateFrequency: "Every 3–6 hours",
    dataType: "LIVE",
    category: "Cyclones",
    apiKeyRequired: false,
    statusNote: "External official portal (no public CORS JSON API)",
    url: "https://mausam.imd.gov.in/",
  },
  {
    id: "isro-bhuvan",
    provider: "ISRO Bhuvan",
    datasetName: "Indian Geo-Platform & Satellite Elevation",
    description: "Satellite imagery, land use, and elevation datasets for the Indian region.",
    geography: "India",
    updateFrequency: "Periodic",
    dataType: "TERRAIN",
    category: "Satellite",
    apiKeyRequired: true,
    statusNote: "External portal; API requires registration",
    url: "https://bhuvan.nrsc.gov.in/",
  },
  {
    id: "ibtracs",
    provider: "NOAA NCEI",
    datasetName: "IBTrACS Tropical Cyclone Archive",
    description: "Historical global best-track tropical cyclone dataset across all ocean basins.",
    geography: "Global",
    updateFrequency: "Periodic archive",
    dataType: "HISTORICAL",
    category: "Cyclones",
    apiKeyRequired: false,
    statusNote: "External downloadable archive",
    url: "https://www.ncei.noaa.gov/products/international-best-track-archive",
  },
];

export interface SatelliteImageryFrame {
  timeUnix: number;
  timeIso: string;
  tileUrl: string;
  kind: "infrared" | "radar";
}

export interface SatelliteImageryResult {
  available: boolean;
  provider: string;
  sourceUrl: string;
  satelliteFrames: SatelliteImageryFrame[];
  radarFrames: SatelliteImageryFrame[];
  retrievedAt: string;
  note: string;
  error?: string;
}

/**
 * Fetches free, no-API-key global infrared satellite cloud imagery and
 * precipitation radar tiles from the RainViewer Public Weather Maps API.
 * Used as an honest live cloud-structure overlay on Landfall Intelligence.
 */
export async function fetchSatelliteImageryFrames(
  forceRefresh = false
): Promise<SatelliteImageryResult> {
  const retrievedAt = new Date().toISOString();
  const cacheKey = "rainviewer-sat-frames-v1";
  if (!forceRefresh) {
    const cached = getCached<SatelliteImageryResult>(cacheKey);
    if (cached) return cached;
  }

  try {
    const data = await fetchJsonWithTimeout(
      "https://api.rainviewer.com/public/weather-maps.json",
      8000,
      forceRefresh ? { cache: "no-store" } : undefined
    );
    const host: string = typeof data?.host === "string" ? data.host : "https://tilecache.rainviewer.com";
    const satRaw: any[] = Array.isArray(data?.satellite?.infrared) ? data.satellite.infrared : [];
    const radarRaw: any[] = Array.isArray(data?.radar?.past) ? data.radar.past : [];

    // Keep the most recent 6 frames for clean previous-vs-latest comparison
    const satelliteFrames: SatelliteImageryFrame[] = satRaw
      .slice(-6)
      .filter((f) => f && typeof f.time === "number" && typeof f.path === "string")
      .map((f) => ({
        timeUnix: f.time,
        timeIso: new Date(f.time * 1000).toISOString(),
        tileUrl: `${host}${f.path}/256/{z}/{x}/{y}/0/0_0.png`,
        kind: "infrared",
      }));

    const radarFrames: SatelliteImageryFrame[] = radarRaw
      .slice(-6)
      .filter((f) => f && typeof f.time === "number" && typeof f.path === "string")
      .map((f) => ({
        timeUnix: f.time,
        timeIso: new Date(f.time * 1000).toISOString(),
        tileUrl: `${host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`,
        kind: "radar",
      }));

    const available = satelliteFrames.length > 0 || radarFrames.length > 0;
    const result: SatelliteImageryResult = {
      available,
      provider: "RainViewer (Free Public Satellite IR & Radar)",
      sourceUrl: "https://www.rainviewer.com/api.html",
      satelliteFrames,
      radarFrames,
      retrievedAt,
      note: available
        ? "Frames typically update every 10–15 minutes. Satellite images help us observe the storm's cloud structure and movement."
        : "No recent satellite cloud frames were returned by the provider.",
    };
    setCached(cacheKey, result, 2 * 60 * 1000);
    return result;
  } catch (err: any) {
    return {
      available: false,
      provider: "RainViewer (Free Public Satellite IR & Radar)",
      sourceUrl: "https://www.rainviewer.com/api.html",
      satelliteFrames: [],
      radarFrames: [],
      retrievedAt,
      note: "Satellite imagery is currently unavailable.",
      error: err?.message || "Could not reach satellite imagery provider.",
    };
  }
}

export function buildExternalSatelliteLink(lat: number, lon: number): string {
  // Free public NASA Worldview link centered on the storm coordinates
  const d = 12;
  const west = Math.max(-180, lon - d).toFixed(2);
  const south = Math.max(-90, lat - d).toFixed(2);
  const east = Math.min(180, lon + d).toFixed(2);
  const north = Math.min(90, lat + d).toFixed(2);
  return `https://worldview.earthdata.nasa.gov/?v=${west},${south},${east},${north}`;
}
