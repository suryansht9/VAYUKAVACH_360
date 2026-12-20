import { DisasterEvent, GlobalLocation } from "./globalTypes";
import { describeWeatherCode, fetchGlobalDisasters } from "./globalDataService";
import { haversineDistanceKm } from "./locationService";

export type RiskTier = "Low" | "Moderate" | "High" | "Very High" | "Official Warning";

export interface RiskHourPoint {
  index: number;
  time: string;
  label: string;
  temperatureC: number | null;
  feelsLikeC: number | null;
  humidityPct: number | null;
  rainProbPct: number | null;
  precipitationMm: number | null;
  windSpeedKmh: number | null;
  windGustsKmh: number | null;
  windDirDeg: number | null;
  windCompass: string;
  pressureHpa: number | null;
  visibilityM: number | null;
  weatherCode: number | null;
  condition: string;
  riskTier: Exclude<RiskTier, "Official Warning">;
  warningTag: string | null;
  needsAttention: boolean;
}

export interface HazardAssessment {
  id: string;
  name: string;
  tier: Exclude<RiskTier, "Official Warning">;
  detected: boolean;
  summary: string;
  peakValue?: string;
  peakTime?: string;
}

export interface PeriodSummary {
  id: "6h" | "12h" | "24h" | "48h";
  title: string;
  hoursLabel: string;
  tier: Exclude<RiskTier, "Official Warning">;
  summary: string;
  maxRainMm: number | null;
  totalRainMm: number | null;
  maxWindKmh: number | null;
  maxGustKmh: number | null;
  minTempC: number | null;
  maxTempC: number | null;
  keyReasons: string[];
}

export interface NearbyAlertItem {
  event: DisasterEvent;
  distanceKm: number;
}

export interface SafetyRecommendation {
  category: string;
  title: string;
  actions: string[];
}

export interface ForecastExplanation {
  whatItMeans: string;
  whyWarningGenerated: string;
  whenWorse: string;
  whatToPrepare: string[];
  uncertainties: string[];
}

export interface RiskIntelligenceReport {
  location: GlobalLocation;
  source: string;
  sourceUrl: string;
  retrievedAt: string;
  timezone: string;
  current: {
    temperatureC: number | null;
    feelsLikeC: number | null;
    humidityPct: number | null;
    precipitationMm: number | null;
    windSpeedKmh: number | null;
    windGustsKmh: number | null;
    windCompass: string;
    pressureHpa: number | null;
    visibilityM: number | null;
    condition: string;
    observedAt: string;
  };
  overallForecastRisk: Exclude<RiskTier, "Official Warning">;
  overallHeadline: string;
  hasOfficialNearbyAlert: boolean;
  nearbyOfficialAlerts: NearbyAlertItem[];
  hourly48h: RiskHourPoint[];
  periods: PeriodSummary[];
  hazards: HazardAssessment[];
  recommendations: SafetyRecommendation[];
  explanation: ForecastExplanation;
  missingFields: string[];
}

const TIER_ORDER: Record<RiskTier, number> = {
  Low: 0,
  Moderate: 1,
  High: 2,
  "Very High": 3,
  "Official Warning": 4,
};

function maxTier(
  a: Exclude<RiskTier, "Official Warning">,
  b: Exclude<RiskTier, "Official Warning">
): Exclude<RiskTier, "Official Warning"> {
  return TIER_ORDER[a] >= TIER_ORDER[b] ? a : b;
}

function degToCompass(deg: number | null): string {
  if (deg == null || Number.isNaN(deg)) return "—";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

function numOrNull(v: any): number | null {
  return typeof v === "number" && Number.isFinite(v) ? Math.round(v * 10) / 10 : null;
}

function classifyHour(pt: {
  precipitationMm: number | null;
  windSpeedKmh: number | null;
  windGustsKmh: number | null;
  temperatureC: number | null;
  feelsLikeC: number | null;
  visibilityM: number | null;
  weatherCode: number | null;
}): {
  tier: Exclude<RiskTier, "Official Warning">;
  warningTag: string | null;
} {
  let tier: Exclude<RiskTier, "Official Warning"> = "Low";
  const tags: string[] = [];

  const rain = pt.precipitationMm ?? 0;
  const gust = Math.max(pt.windGustsKmh ?? 0, pt.windSpeedKmh ?? 0);
  const heat = pt.feelsLikeC ?? pt.temperatureC;
  const code = pt.weatherCode ?? -1;

  if (rain >= 20) {
    tier = maxTier(tier, "Very High");
    tags.push("Very Heavy Rain");
  } else if (rain >= 10) {
    tier = maxTier(tier, "High");
    tags.push("Heavy Rain");
  } else if (rain >= 4) {
    tier = maxTier(tier, "Moderate");
    tags.push("Moderate Rain");
  }

  if (gust >= 90) {
    tier = maxTier(tier, "Very High");
    tags.push("Severe Wind");
  } else if (gust >= 60) {
    tier = maxTier(tier, "High");
    tags.push("Strong Wind");
  } else if (gust >= 40) {
    tier = maxTier(tier, "Moderate");
    tags.push("Gusty Wind");
  }

  if (code >= 95) {
    tier = maxTier(tier, code >= 96 ? "High" : "Moderate");
    tags.push("Thunderstorm");
  }

  if (heat != null) {
    if (heat >= 43) {
      tier = maxTier(tier, "Very High");
      tags.push("Extreme Heat");
    } else if (heat >= 39) {
      tier = maxTier(tier, "High");
      tags.push("Heat Risk");
    } else if (heat <= 0) {
      tier = maxTier(tier, "Moderate");
      tags.push("Freezing Cold");
    }
  }

  if (pt.visibilityM != null && pt.visibilityM < 1000) {
    tier = maxTier(tier, "Moderate");
    tags.push("Low Visibility / Fog");
  }

  return {
    tier,
    warningTag: tags.length > 0 ? tags.join(" · ") : null,
  };
}

function summarizePeriod(
  id: PeriodSummary["id"],
  title: string,
  hoursLabel: string,
  slice: RiskHourPoint[]
): PeriodSummary {
  const rainVals = slice.map((h) => h.precipitationMm).filter((v): v is number => v != null);
  const windVals = slice.map((h) => h.windSpeedKmh).filter((v): v is number => v != null);
  const gustVals = slice.map((h) => h.windGustsKmh).filter((v): v is number => v != null);
  const tempVals = slice.map((h) => h.temperatureC).filter((v): v is number => v != null);

  const maxRainMm = rainVals.length ? Math.max(...rainVals) : null;
  const totalRainMm = rainVals.length
    ? Math.round(rainVals.reduce((a, b) => a + b, 0) * 10) / 10
    : null;
  const maxWindKmh = windVals.length ? Math.max(...windVals) : null;
  const maxGustKmh = gustVals.length ? Math.max(...gustVals) : null;
  const minTempC = tempVals.length ? Math.min(...tempVals) : null;
  const maxTempC = tempVals.length ? Math.max(...tempVals) : null;

  let tier: Exclude<RiskTier, "Official Warning"> = "Low";
  const keyReasons: string[] = [];
  for (const h of slice) {
    tier = maxTier(tier, h.riskTier);
  }

  if (maxRainMm != null && maxRainMm >= 10) {
    keyReasons.push(`Peak rainfall around ${maxRainMm} mm/hr (total ~${totalRainMm} mm).`);
  } else if (totalRainMm != null && totalRainMm >= 15) {
    tier = maxTier(tier, "Moderate");
    keyReasons.push(`Accumulated rainfall around ${totalRainMm} mm in this period.`);
  }
  if (maxGustKmh != null && maxGustKmh >= 60) {
    keyReasons.push(`Wind gusts up to ${maxGustKmh} km/h forecast.`);
  } else if (maxGustKmh != null && maxGustKmh >= 40) {
    keyReasons.push(`Breezy gusts up to ${maxGustKmh} km/h possible.`);
  }
  if (slice.some((h) => (h.weatherCode ?? -1) >= 95)) {
    keyReasons.push("Thunderstorm activity indicated in the forecast model.");
  }
  if (maxTempC != null && maxTempC >= 39) {
    keyReasons.push(`High temperatures reaching ${maxTempC}°C.`);
  }
  if (minTempC != null && minTempC <= 0) {
    keyReasons.push(`Cold conditions dropping to ${minTempC}°C.`);
  }

  let summary =
    tier === "Low"
      ? "No major weather warning is currently indicated by the available forecast data for this period."
      : keyReasons.join(" ");

  if (tier !== "Low" && !summary) {
    summary = "Some changing weather conditions are expected; review the hourly timeline below.";
  }

  return {
    id,
    title,
    hoursLabel,
    tier,
    summary,
    maxRainMm,
    totalRainMm,
    maxWindKmh,
    maxGustKmh,
    minTempC,
    maxTempC,
    keyReasons,
  };
}

export async function fetch48HourRiskReport(
  location: GlobalLocation
): Promise<RiskIntelligenceReport> {
  const params = new URLSearchParams({
    latitude: location.latitude.toFixed(4),
    longitude: location.longitude.toFixed(4),
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "precipitation",
      "weather_code",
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
    timezone: "auto",
    forecast_days: "3",
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let data: any;
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Open-Meteo returned HTTP ${res.status}`);
    data = await res.json();
  } finally {
    clearTimeout(timer);
  }

  const cur = data.current || {};
  const hourly = data.hourly || {};
  const times: string[] = Array.isArray(hourly.time) ? hourly.time : [];

  let startIdx = 0;
  if (cur.time && times.length > 0) {
    const curPrefix = String(cur.time).slice(0, 13);
    const found = times.findIndex((t) => String(t).startsWith(curPrefix));
    if (found >= 0) startIdx = found;
  }

  const missingFields: string[] = [];
  if (!Array.isArray(hourly.precipitation_probability)) {
    missingFields.push("Rain probability");
  }
  if (!Array.isArray(hourly.visibility)) {
    missingFields.push("Visibility");
  }

  const hourly48h: RiskHourPoint[] = times.slice(startIdx, startIdx + 48).map((t, i) => {
    const idx = startIdx + i;
    const code = typeof hourly.weather_code?.[idx] === "number" ? hourly.weather_code[idx] : null;
    const temp = numOrNull(hourly.temperature_2m?.[idx]);
    const feels = numOrNull(hourly.apparent_temperature?.[idx]);
    const hum = numOrNull(hourly.relative_humidity_2m?.[idx]);
    const rainProb = numOrNull(hourly.precipitation_probability?.[idx]);
    const precip = numOrNull(hourly.precipitation?.[idx]);
    const wind = numOrNull(hourly.wind_speed_10m?.[idx]);
    const gust = numOrNull(hourly.wind_gusts_10m?.[idx]);
    const dir = numOrNull(hourly.wind_direction_10m?.[idx]);
    const press = numOrNull(hourly.surface_pressure?.[idx]);
    const vis = numOrNull(hourly.visibility?.[idx]);

    const { tier, warningTag } = classifyHour({
      precipitationMm: precip,
      windSpeedKmh: wind,
      windGustsKmh: gust,
      temperatureC: temp,
      feelsLikeC: feels,
      visibilityM: vis,
      weatherCode: code,
    });

    const datePart = String(t).slice(5, 10);
    const timePart = String(t).slice(11, 16);

    return {
      index: i,
      time: t,
      label: i === 0 ? "Now" : `${datePart} ${timePart}`,
      temperatureC: temp,
      feelsLikeC: feels,
      humidityPct: hum,
      rainProbPct: rainProb,
      precipitationMm: precip,
      windSpeedKmh: wind,
      windGustsKmh: gust,
      windDirDeg: dir,
      windCompass: degToCompass(dir),
      pressureHpa: press,
      visibilityM: vis,
      weatherCode: code,
      condition: code != null ? describeWeatherCode(code) : "Data unavailable",
      riskTier: tier,
      warningTag,
      needsAttention: tier !== "Low",
    };
  });

  const periods: PeriodSummary[] = [
    summarizePeriod("6h", "Next 6 Hours", "Hours 0–6", hourly48h.slice(0, 6)),
    summarizePeriod("12h", "Next 12 Hours", "Hours 0–12", hourly48h.slice(0, 12)),
    summarizePeriod("24h", "Next 24 Hours", "Hours 0–24", hourly48h.slice(0, 24)),
    summarizePeriod("48h", "Next 48 Hours", "Hours 0–48", hourly48h),
  ];

  // Hazard Breakdown (honest, threshold-based — never fabricated)
  const peakRainHour = hourly48h.reduce<RiskHourPoint | null>(
    (best, h) =>
      h.precipitationMm != null && (best?.precipitationMm == null || h.precipitationMm > best.precipitationMm)
        ? h
        : best,
    null
  );
  const total48Rain = periods[3].totalRainMm ?? 0;

  const peakWindHour = hourly48h.reduce<RiskHourPoint | null>(
    (best, h) => {
      const val = Math.max(h.windGustsKmh ?? 0, h.windSpeedKmh ?? 0);
      const bestVal = best ? Math.max(best.windGustsKmh ?? 0, best.windSpeedKmh ?? 0) : -1;
      return val > bestVal ? h : best;
    },
    null
  );

  const thunderHours = hourly48h.filter((h) => (h.weatherCode ?? -1) >= 95);
  const fogHours = hourly48h.filter((h) => h.visibilityM != null && h.visibilityM < 1500);
  const tempVals = hourly48h.map((h) => h.temperatureC).filter((v): v is number => v != null);
  const maxTemp = tempVals.length ? Math.max(...tempVals) : null;
  const minTemp = tempVals.length ? Math.min(...tempVals) : null;
  const peakFeels = hourly48h.reduce<number | null>(
    (m, h) => (h.feelsLikeC != null && (m == null || h.feelsLikeC > m) ? h.feelsLikeC : m),
    null
  );

  const peakRainMm = peakRainHour?.precipitationMm ?? 0;
  const peakGust = peakWindHour ? Math.max(peakWindHour.windGustsKmh ?? 0, peakWindHour.windSpeedKmh ?? 0) : 0;

  const hazards: HazardAssessment[] = [
    {
      id: "rainfall",
      name: "Heavy Rainfall & Flood-Related Rain Risk",
      tier:
        peakRainMm >= 20 || total48Rain >= 80
          ? "Very High"
          : peakRainMm >= 10 || total48Rain >= 40
          ? "High"
          : peakRainMm >= 4 || total48Rain >= 15
          ? "Moderate"
          : "Low",
      detected: peakRainMm >= 4 || total48Rain >= 15,
      summary:
        peakRainMm >= 10
          ? `High rainfall risk because the forecast indicates heavy rainfall (${peakRainMm} mm/hr peak, ~${total48Rain} mm over 48h).`
          : peakRainMm >= 4 || total48Rain >= 15
          ? `Moderate rain expected (~${total48Rain} mm total over 48h). Low-lying roads may hold water temporarily.`
          : "No heavy rainfall threshold is indicated in the next 48 hours.",
      peakValue: peakRainHour ? `${peakRainMm} mm/hr` : "—",
      peakTime: peakRainHour?.label,
    },
    {
      id: "wind",
      name: "Strong Winds & Gusts",
      tier: peakGust >= 90 ? "Very High" : peakGust >= 60 ? "High" : peakGust >= 40 ? "Moderate" : "Low",
      detected: peakGust >= 40,
      summary:
        peakGust >= 60
          ? `Strong wind gusts up to ${peakGust} km/h are forecast.`
          : peakGust >= 40
          ? `Breezy conditions with gusts up to ${peakGust} km/h.`
          : "No severe wind gusts indicated by the available forecast.",
      peakValue: peakWindHour ? `${peakGust} km/h gusts` : "—",
      peakTime: peakWindHour?.label,
    },
    {
      id: "thunderstorm",
      name: "Thunderstorms & Lightning Risk",
      tier: thunderHours.some((h) => (h.weatherCode ?? 0) >= 96)
        ? "High"
        : thunderHours.length > 0
        ? "Moderate"
        : "Low",
      detected: thunderHours.length > 0,
      summary:
        thunderHours.length > 0
          ? `Thunderstorm codes appear in ${thunderHours.length} hourly slot(s), starting around ${thunderHours[0].label}.`
          : "No thunderstorm or lightning signals appear in the forecast data.",
      peakValue: thunderHours.length > 0 ? `${thunderHours.length} hrs` : "None",
      peakTime: thunderHours[0]?.label,
    },
    {
      id: "temp",
      name: "Extreme Heat / Cold Conditions",
      tier:
        peakFeels != null && peakFeels >= 43
          ? "Very High"
          : (peakFeels != null && peakFeels >= 39) || (maxTemp != null && maxTemp >= 39)
          ? "High"
          : minTemp != null && minTemp <= 0
          ? "Moderate"
          : "Low",
      detected:
        (peakFeels != null && peakFeels >= 39) ||
        (maxTemp != null && maxTemp >= 39) ||
        (minTemp != null && minTemp <= 0),
      summary:
        peakFeels != null && peakFeels >= 39
          ? `Feels-like temperatures may reach ${peakFeels}°C, creating heat stress risk.`
          : minTemp != null && minTemp <= 0
          ? `Forecast drops to ${minTemp}°C (freezing conditions possible).`
          : `Temperatures range between ${minTemp ?? "—"}°C and ${maxTemp ?? "—"}°C.`,
      peakValue: maxTemp != null ? `${minTemp}°C to ${maxTemp}°C` : "—",
    },
    {
      id: "fog",
      name: "Fog & Low Visibility",
      tier: fogHours.length > 0 ? "Moderate" : "Low",
      detected: fogHours.length > 0,
      summary:
        fogHours.length > 0
          ? `Low visibility below 1.5 km forecast during ${fogHours.length} hour(s), around ${fogHours[0].label}.`
          : "No significant fog or low-visibility periods indicated.",
      peakValue: fogHours.length > 0 ? `${fogHours.length} hrs` : "Clear",
      peakTime: fogHours[0]?.label,
    },
  ];

  // Fetch nearby official alerts (separate from our forecast risk!)
  let nearbyOfficialAlerts: NearbyAlertItem[] = [];
  try {
    const dis = await fetchGlobalDisasters();
    nearbyOfficialAlerts = dis.events
      .map((ev) => ({
        event: ev,
        distanceKm: Math.round(
          haversineDistanceKm(location.latitude, location.longitude, ev.latitude, ev.longitude)
        ),
      }))
      .filter((item) => item.distanceKm <= 600)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6);
  } catch {
    nearbyOfficialAlerts = [];
  }

  let overallForecastRisk: Exclude<RiskTier, "Official Warning"> = "Low";
  for (const h of hazards) {
    overallForecastRisk = maxTier(overallForecastRisk, h.tier);
  }

  const overallHeadline =
    overallForecastRisk === "Low"
      ? "No major weather warning is currently indicated by the available forecast data for this period."
      : `Forecast-based risk level is ${overallForecastRisk}. Check the periods of concern and follow local official guidance.`;

  // Matching safety recommendations
  const recommendations: SafetyRecommendation[] = [];
  if (hazards[0].detected) {
    recommendations.push({
      category: "Rainfall",
      title: "Heavy Rainfall & Flood Safety",
      actions: [
        "Avoid unnecessary travel during heavy rainfall.",
        "Stay away from flooded roads and underpasses.",
        "Follow local flood advisories from municipal authorities.",
      ],
    });
  }
  if (hazards[1].detected) {
    recommendations.push({
      category: "Wind",
      title: "Strong Wind Precautions",
      actions: [
        "Stay away from unstable structures, signboards, and tall trees.",
        "Secure loose outdoor objects on balconies or roofs.",
        "Follow official weather warnings if gusts strengthen.",
      ],
    });
  }
  if (hazards[2].detected) {
    recommendations.push({
      category: "Thunderstorm",
      title: "Thunderstorm & Lightning Safety",
      actions: [
        "Seek shelter indoors away from windows.",
        "Avoid open fields and tall isolated trees during lightning.",
        "Stay away from exposed electrical equipment and corded devices.",
      ],
    });
  }
  if (hazards[3].detected) {
    const isCold = minTemp != null && minTemp <= 0;
    recommendations.push({
      category: "Temperature",
      title: isCold ? "Cold Weather Precautions" : "Heat Safety",
      actions: isCold
        ? [
            "Dress in warm layered clothing and limit prolonged outdoor exposure.",
            "Watch for icy patches on roads and walkways.",
            "Check on elderly neighbors and vulnerable family members.",
          ]
        : [
            "Drink sufficient water regularly.",
            "Avoid prolonged exposure to direct sunlight during peak afternoon hours.",
            "Follow local health guidance for heat safety.",
          ],
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      category: "General",
      title: "Routine Weather Preparedness",
      actions: [
        "No severe weather thresholds are active right now.",
        "Check back before travel or outdoor events as forecasts can update.",
        "Always follow official local meteorological alerts if issued.",
      ],
    });
  }

  // Plain-English "Explain My Weather Report"
  const activeHazards = hazards.filter((h) => h.detected);
  const firstConcern = hourly48h.find((h) => h.needsAttention);

  const explanation: ForecastExplanation = {
    whatItMeans:
      activeHazards.length === 0
        ? `Based on Open-Meteo model forecasts for ${location.name}, weather looks relatively calm over the next 48 hours without heavy rain, severe gusts, or thunderstorm signals.`
        : `The 48-hour forecast for ${location.name} highlights ${activeHazards
            .map((h) => h.name.toLowerCase())
            .join(", ")}.`,
    whyWarningGenerated:
      activeHazards.length === 0
        ? "No risk warning was triggered because rainfall, wind gusts, thunderstorm codes, and temperature extremes stay below our alert thresholds."
        : activeHazards.map((h) => `${h.name}: ${h.summary}`).join(" "),
    whenWorse: firstConcern
      ? `Conditions first need extra attention around ${firstConcern.label} (${firstConcern.warningTag || firstConcern.condition}).`
      : "No distinct high-risk window appears in the current 48-hour forecast.",
    whatToPrepare: recommendations.flatMap((r) => r.actions).slice(0, 5),
    uncertainties: [
      "A 48-hour forecast is an estimate based on global weather models — NOT a guarantee.",
      "Localized thunderstorms, flash floods, or sudden gusts can develop faster than model grids show.",
      "Official national weather warnings (shown separately above) always override app-based risk indicators.",
    ],
  };

  return {
    location,
    source: "Open-Meteo Forecast API (with GDACS/NASA EONET/USGS nearby alert check)",
    sourceUrl: "https://open-meteo.com/",
    retrievedAt: new Date().toISOString(),
    timezone: data.timezone || location.timezone || "auto",
    current: {
      temperatureC: numOrNull(cur.temperature_2m),
      feelsLikeC: numOrNull(cur.apparent_temperature),
      humidityPct: numOrNull(cur.relative_humidity_2m),
      precipitationMm: numOrNull(cur.precipitation),
      windSpeedKmh: numOrNull(cur.wind_speed_10m),
      windGustsKmh: numOrNull(cur.wind_gusts_10m),
      windCompass: degToCompass(numOrNull(cur.wind_direction_10m)),
      pressureHpa: numOrNull(cur.surface_pressure),
      visibilityM: hourly48h[0]?.visibilityM ?? null,
      condition:
        typeof cur.weather_code === "number"
          ? describeWeatherCode(cur.weather_code)
          : "Unavailable",
      observedAt: cur.time || new Date().toISOString(),
    },
    overallForecastRisk,
    overallHeadline,
    hasOfficialNearbyAlert: nearbyOfficialAlerts.length > 0,
    nearbyOfficialAlerts,
    hourly48h,
    periods,
    hazards,
    recommendations,
    explanation,
    missingFields,
  };
}
