export type RiskColor = "RED" | "ORANGE" | "YELLOW" | "BLUE" | "GREEN" | "UNKNOWN";

export type DisasterCategory =
  | "cyclone"
  | "flood"
  | "rainfall"
  | "earthquake"
  | "wildfire"
  | "volcano"
  | "storm"
  | "drought"
  | "extreme_temp"
  | "other";

export interface GlobalLocation {
  id: string;
  name: string;
  displayName: string;
  country: string;
  countryCode: string;
  region?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  locationType: string;
  population?: number;
  source: "open-meteo-geocoding" | "nominatim" | "gps" | "coordinates" | "preset";
}

export interface DisasterEvent {
  id: string;
  name: string;
  category: DisasterCategory;
  categoryLabel: string;
  severity: RiskColor;
  severityLabel: string;
  latitude: number;
  longitude: number;
  location: string;
  country: string;
  source: string;
  sourceUrl?: string;
  issuedAt: string;
  updatedAt: string;
  expiresAt?: string;
  details: string;
  magnitudeOrWind?: string;
  status: "active" | "monitoring";
  // Optional provider metadata (never fabricated)
  isCurrentFlag?: boolean;
  gdacsEventType?: string;
  gdacsEventId?: string;
  gdacsEpisodeId?: string;
  gdacsAlertLevel?: string;
  gdacsGeometryUrl?: string;
  windSpeedKmh?: number;
  centralPressureHpa?: number;
}

export interface ProviderStatus {
  id: string;
  name: string;
  status: "online" | "degraded" | "offline" | "idle";
  lastChecked: string;
  eventCount?: number;
  latencyMs?: number;
  error?: string;
}

export interface CurrentWeather {
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windGustsKmh: number;
  windDirectionDeg: number;
  windDirectionLabel: string;
  pressureHpa: number;
  precipitationMm: number;
  cloudCoverPct: number;
  visibilityM?: number;
  weatherCode: number;
  condition: string;
  isDay: boolean;
  observedAt: string;
}

export interface HourlyForecastItem {
  time: string;
  hourLabel: string;
  temperatureC: number;
  feelsLikeC: number;
  precipitationProbPct: number;
  precipitationMm: number;
  windSpeedKmh: number;
  windGustsKmh: number;
  windDirectionDeg: number;
  humidityPct: number;
  pressureHpa: number;
  weatherCode: number;
  condition: string;
}

export interface DailyForecastItem {
  date: string;
  dayLabel: string;
  tempMaxC: number;
  tempMinC: number;
  precipitationSumMm: number;
  precipitationProbMaxPct: number;
  windSpeedMaxKmh: number;
  weatherCode: number;
  condition: string;
  sunrise?: string;
  sunset?: string;
}

export interface WeatherForecastReport {
  location: GlobalLocation;
  current: CurrentWeather;
  hourly48h: HourlyForecastItem[];
  daily7d: DailyForecastItem[];
  riskSummary: {
    level: RiskColor;
    label: string;
    headline: string;
    reasons: string[];
    heavyRainExpected: boolean;
    highWindExpected: boolean;
    rainPeakMm: number;
    windPeakKmh: number;
    safetyTips: string[];
  };
  source: string;
  sourceUrl: string;
  retrievedAt: string;
  dataType: "live_observation_and_forecast";
}

export interface EmergencyContactInfo {
  country: string;
  general: string;
  police?: string;
  medical?: string;
  fire?: string;
  note: string;
  verified: boolean;
}

export interface NearbyPlace {
  id: string;
  name: string;
  type: "hospital" | "shelter" | "fire_station" | "police" | "clinic";
  latitude: number;
  longitude: number;
  distanceKm: number;
  address?: string;
  phone?: string;
  source: "OpenStreetMap Overpass";
}

export interface RoadRoute {
  id: string;
  label: string;
  routeType: "verified_road_route" | "alternative_road_route";
  distanceKm: number;
  durationMin: number;
  coordinates: Array<[number, number]>; // [lat, lon]
  destinationName: string;
  source: "OSRM (OpenStreetMap)";
}

export interface OpenDataProvider {
  id: string;
  provider: string;
  datasetName: string;
  description: string;
  geography: string;
  updateFrequency: string;
  dataType: "LIVE" | "FORECAST" | "HISTORICAL" | "TERRAIN" | "ROUTING";
  category: "Weather" | "Disasters" | "Cyclones" | "Terrain & Flood" | "Emergency & Maps" | "Satellite";
  apiKeyRequired: boolean;
  statusNote: string;
  url: string;
  probeUrl?: string;
}
