import { EmergencyContactInfo, GlobalLocation } from "./globalTypes";

export const POPULAR_GLOBAL_LOCATIONS: GlobalLocation[] = [
  {
    id: "preset-prayagraj",
    name: "Prayagraj",
    displayName: "Prayagraj, Uttar Pradesh, India",
    country: "India",
    countryCode: "IN",
    region: "Uttar Pradesh",
    latitude: 25.4358,
    longitude: 81.8463,
    timezone: "Asia/Kolkata",
    locationType: "city",
    source: "preset",
  },
  {
    id: "preset-mumbai",
    name: "Mumbai",
    displayName: "Mumbai, Maharashtra, India",
    country: "India",
    countryCode: "IN",
    region: "Maharashtra",
    latitude: 19.076,
    longitude: 72.8777,
    timezone: "Asia/Kolkata",
    locationType: "city",
    source: "preset",
  },
  {
    id: "preset-delhi",
    name: "New Delhi",
    displayName: "New Delhi, Delhi, India",
    country: "India",
    countryCode: "IN",
    region: "Delhi",
    latitude: 28.6139,
    longitude: 77.209,
    timezone: "Asia/Kolkata",
    locationType: "city",
    source: "preset",
  },
  {
    id: "preset-tokyo",
    name: "Tokyo",
    displayName: "Tokyo, Japan",
    country: "Japan",
    countryCode: "JP",
    region: "Tokyo",
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: "Asia/Tokyo",
    locationType: "city",
    source: "preset",
  },
  {
    id: "preset-london",
    name: "London",
    displayName: "London, England, United Kingdom",
    country: "United Kingdom",
    countryCode: "GB",
    region: "England",
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: "Europe/London",
    locationType: "city",
    source: "preset",
  },
  {
    id: "preset-new-york",
    name: "New York",
    displayName: "New York, New York, United States",
    country: "United States",
    countryCode: "US",
    region: "New York",
    latitude: 40.7128,
    longitude: -74.006,
    timezone: "America/New_York",
    locationType: "city",
    source: "preset",
  },
  {
    id: "preset-sydney",
    name: "Sydney",
    displayName: "Sydney, New South Wales, Australia",
    country: "Australia",
    countryCode: "AU",
    region: "New South Wales",
    latitude: -33.8688,
    longitude: 151.2093,
    timezone: "Australia/Sydney",
    locationType: "city",
    source: "preset",
  },
  {
    id: "preset-singapore",
    name: "Singapore",
    displayName: "Singapore",
    country: "Singapore",
    countryCode: "SG",
    region: "Singapore",
    latitude: 1.3521,
    longitude: 103.8198,
    timezone: "Asia/Singapore",
    locationType: "city",
    source: "preset",
  },
  {
    id: "preset-paradip",
    name: "Paradip",
    displayName: "Paradip, Odisha, India",
    country: "India",
    countryCode: "IN",
    region: "Odisha",
    latitude: 20.2684,
    longitude: 86.6715,
    timezone: "Asia/Kolkata",
    locationType: "port city",
    source: "preset",
  },
];

const EMERGENCY_DIRECTORY: Record<string, EmergencyContactInfo> = {
  IN: {
    country: "India",
    general: "112",
    police: "100",
    medical: "108",
    fire: "101",
    note: "National Disaster Helpline (NDMA): 1078 or 011-26701728",
    verified: true,
  },
  US: {
    country: "United States",
    general: "911",
    police: "911",
    medical: "911",
    fire: "911",
    note: "Non-emergency disaster info: 211. Follow local NWS & FEMA alerts.",
    verified: true,
  },
  CA: {
    country: "Canada",
    general: "911",
    police: "911",
    medical: "911",
    fire: "911",
    note: "Follow Alert Ready and Environment Canada warnings.",
    verified: true,
  },
  GB: {
    country: "United Kingdom",
    general: "999",
    police: "999",
    medical: "999",
    fire: "999",
    note: "European standard 112 also works. Floodline (UK): 0345 988 1188.",
    verified: true,
  },
  JP: {
    country: "Japan",
    general: "119",
    police: "110",
    medical: "119",
    fire: "119",
    note: "Follow Japan Meteorological Agency (JMA) emergency alerts.",
    verified: true,
  },
  AU: {
    country: "Australia",
    general: "000",
    police: "000",
    medical: "000",
    fire: "000",
    note: "SES flood/storm assistance: 132 500.",
    verified: true,
  },
  SG: {
    country: "Singapore",
    general: "995",
    police: "999",
    medical: "995",
    fire: "995",
    note: "Check NEA and SCDF advisories.",
    verified: true,
  },
  DE: {
    country: "Germany",
    general: "112",
    police: "110",
    medical: "112",
    fire: "112",
    note: "Follow DWD & NINA/Katwarn official alerts.",
    verified: true,
  },
  FR: {
    country: "France",
    general: "112",
    police: "17",
    medical: "15",
    fire: "18",
    note: "Follow Météo-France vigilance bulletins.",
    verified: true,
  },
  BR: {
    country: "Brazil",
    general: "193",
    police: "190",
    medical: "192",
    fire: "193",
    note: "Civil Defense (Defesa Civil): 199.",
    verified: true,
  },
  BD: {
    country: "Bangladesh",
    general: "999",
    police: "999",
    medical: "999",
    fire: "999",
    note: "Follow Bangladesh Meteorological Department (BMD) bulletins.",
    verified: true,
  },
  PH: {
    country: "Philippines",
    general: "911",
    police: "911",
    medical: "911",
    fire: "911",
    note: "Follow PAGASA and NDRRMC advisories.",
    verified: true,
  },
  ID: {
    country: "Indonesia",
    general: "112",
    police: "110",
    medical: "118",
    fire: "113",
    note: "Follow BMKG and BNPB alerts.",
    verified: true,
  },
  AE: {
    country: "United Arab Emirates",
    general: "999",
    police: "999",
    medical: "998",
    fire: "997",
    note: "Follow NCM weather alerts.",
    verified: true,
  },
};

export function getEmergencyContacts(countryCode?: string, countryName?: string): EmergencyContactInfo {
  const code = (countryCode || "").toUpperCase();
  if (code && EMERGENCY_DIRECTORY[code]) {
    return EMERGENCY_DIRECTORY[code];
  }
  return {
    country: countryName || "Unknown Region",
    general: "112",
    note: "Verified country-specific numbers are not stored for this region. Use your local emergency number (112 works in many countries) and follow official local authorities.",
    verified: false,
  };
}

function parseCoordinateInput(raw: string): { lat: number; lon: number } | null {
  const match = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = parseFloat(match[1]);
  const lon = parseFloat(match[2]);
  if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return null;
  }
  return { lat, lon };
}

function formatLocationType(code?: string): string {
  if (!code) return "place";
  if (code.startsWith("PPLC")) return "capital";
  if (code.startsWith("PPLA")) return "major city";
  if (code.startsWith("PPL")) return "city / town";
  if (code.startsWith("ADM")) return "region";
  if (code.startsWith("POST")) return "postal code";
  return code.toLowerCase();
}

export async function searchLocations(rawQuery: string, limit = 8): Promise<GlobalLocation[]> {
  const query = rawQuery.trim();
  if (!query || query.length < 2) return [];

  // Support direct "lat, lon" input
  const coords = parseCoordinateInput(query);
  if (coords) {
    const rev = await reverseGeocode(coords.lat, coords.lon);
    return [rev];
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=${limit}&language=en&format=json`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Geocoding service returned HTTP ${res.status}`);
    }
    const data = await res.json();
    const results: any[] = data?.results || [];

    return results.map((r) => {
      const parts = [r.name, r.admin1, r.country].filter(Boolean);
      return {
        id: `om-${r.id || `${r.latitude}-${r.longitude}`}`,
        name: r.name,
        displayName: parts.join(", "),
        country: r.country || "Unknown",
        countryCode: (r.country_code || "").toUpperCase(),
        region: r.admin1 || r.admin2 || undefined,
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        timezone: r.timezone || "auto",
        locationType: formatLocationType(r.feature_code),
        population: typeof r.population === "number" ? r.population : undefined,
        source: "open-meteo-geocoding" as const,
      };
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function reverseGeocode(lat: number, lon: number): Promise<GlobalLocation> {
  const safeLat = Number(lat.toFixed(4));
  const safeLon = Number(lon.toFixed(4));
  const fallback: GlobalLocation = {
    id: `coord-${safeLat}-${safeLon}`,
    name: `${safeLat.toFixed(3)}°, ${safeLon.toFixed(3)}°`,
    displayName: `Coordinates ${safeLat.toFixed(4)}, ${safeLon.toFixed(4)}`,
    country: "Unknown",
    countryCode: "",
    latitude: safeLat,
    longitude: safeLon,
    timezone: "auto",
    locationType: "coordinates",
    source: "coordinates",
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${safeLat}&lon=${safeLon}&zoom=10&addressdetails=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const addr = data?.address || {};
    const name =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.county ||
      addr.state_district ||
      addr.state ||
      fallback.name;
    const region = addr.state || addr.region || addr.province || undefined;
    const country = addr.country || "Unknown";
    const countryCode = (addr.country_code || "").toUpperCase();
    const parts = [name, region, country].filter((p, i, arr) => p && arr.indexOf(p) === i);
    return {
      id: `gps-${safeLat}-${safeLon}`,
      name,
      displayName: parts.join(", ") || fallback.displayName,
      country,
      countryCode,
      region,
      latitude: safeLat,
      longitude: safeLon,
      timezone: "auto",
      locationType: "gps location",
      source: "nominatim",
    };
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeout);
  }
}

export function requestBrowserGPS(): Promise<GlobalLocation> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      reject(new Error("GPS location is not supported in this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const loc = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        resolve({ ...loc, source: "gps" });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error("Location permission was denied. Please search for your city manually."));
        } else {
          reject(new Error("Could not detect your location. Please search manually."));
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  });
}

export function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
