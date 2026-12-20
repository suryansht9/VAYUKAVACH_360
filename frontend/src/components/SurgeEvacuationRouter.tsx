"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Navigation,
  PhoneCall,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Hospital,
  ShieldAlert,
  Clock,
  RefreshCw,
  Info,
} from "lucide-react";
import { GlobalLocationSearch } from "@/components/GlobalLocationSearch";
import { useLocation } from "@/context/LocationContext";
import {
  fetchGlobalDisasters,
  fetchNearbyEmergencyPlaces,
  fetchRoadRoutes,
} from "@/lib/globalDataService";
import {
  DisasterEvent,
  NearbyPlace,
  RiskColor,
  RoadRoute,
} from "@/lib/globalTypes";
import { getEmergencyContacts, haversineDistanceKm } from "@/lib/locationService";

const STATUS_BADGE: Record<RiskColor, { cls: string; label: string }> = {
  RED: {
    cls: "bg-red-500/15 text-red-300 border-red-500/30",
    label: "Severe Active Alert Nearby",
  },
  ORANGE: {
    cls: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    label: "Significant Alert Nearby",
  },
  YELLOW: {
    cls: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
    label: "Caution — Active Watch Nearby",
  },
  BLUE: {
    cls: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    label: "Monitoring Nearby",
  },
  GREEN: {
    cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    label: "No Active Alert Found in Checked Feeds",
  },
  UNKNOWN: {
    cls: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
    label: "Status Unknown — Insufficient Data",
  },
};

function RouteMap({
  start,
  destination,
  routes,
}: {
  start: { lat: number; lon: number; name: string };
  destination: NearbyPlace | null;
  routes: RoadRoute[];
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !containerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const map = L.map(containerRef.current).setView([start.lat, start.lon], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(map);

      L.circleMarker([start.lat, start.lon], {
        radius: 8,
        color: "#06b6d4",
        fillColor: "#06b6d4",
        fillOpacity: 0.9,
      })
        .bindPopup(`<strong>Start:</strong> ${start.name}`)
        .addTo(map);

      const bounds: Array<[number, number]> = [[start.lat, start.lon]];

      routes.forEach((route, idx) => {
        if (route.coordinates.length > 1) {
          L.polyline(route.coordinates, {
            color: idx === 0 ? "#22c55e" : "#eab308",
            weight: idx === 0 ? 5 : 3,
            opacity: idx === 0 ? 0.9 : 0.75,
            dashArray: idx === 0 ? undefined : "6,6",
          }).addTo(map);
          route.coordinates.forEach((pt) => bounds.push(pt));
        }
      });

      if (destination) {
        L.circleMarker([destination.latitude, destination.longitude], {
          radius: 8,
          color: "#22c55e",
          fillColor: "#22c55e",
          fillOpacity: 0.9,
        })
          .bindPopup(`<strong>${destination.name}</strong><br/>${destination.type.replace("_", " ")}`)
          .addTo(map);
        bounds.push([destination.latitude, destination.longitude]);
      }

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [40, 40] });
      }
      mapRef.current = map;
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [start.lat, start.lon, start.name, destination, routes]);

  return <div ref={containerRef} className="w-full h-[380px] rounded-xl overflow-hidden border border-white/10" />;
}

export function SurgeEvacuationRouter() {
  const { location, setLocation } = useLocation();
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [selectedDest, setSelectedDest] = useState<NearbyPlace | null>(null);
  const [routes, setRoutes] = useState<RoadRoute[]>([]);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [nearbyAlertStatus, setNearbyAlertStatus] = useState<RiskColor>("UNKNOWN");
  const [nearbyAlerts, setNearbyAlerts] = useState<Array<DisasterEvent & { distanceKm: number }>>([]);
  const [loading, setLoading] = useState(false);
  const [routing, setRouting] = useState(false);

  const loadSafetyData = async () => {
    if (!location) return;
    setLoading(true);
    setPlacesError(null);
    setSelectedDest(null);
    setRoutes([]);
    setRouteError(null);

    try {
      const [placesRes, disastersRes] = await Promise.all([
        fetchNearbyEmergencyPlaces(location.latitude, location.longitude, 10000),
        fetchGlobalDisasters().catch(() => null),
      ]);

      setPlaces(placesRes.places);
      setPlacesError(placesRes.error || null);

      if (!disastersRes) {
        setNearbyAlertStatus("UNKNOWN");
        setNearbyAlerts([]);
      } else {
        const close = disastersRes.events
          .map((ev) => ({
            ...ev,
            distanceKm: haversineDistanceKm(location.latitude, location.longitude, ev.latitude, ev.longitude),
          }))
          .filter((ev) => ev.distanceKm <= 250)
          .sort((a, b) => a.distanceKm - b.distanceKm);

        setNearbyAlerts(close);
        if (close.some((e) => e.severity === "RED")) setNearbyAlertStatus("RED");
        else if (close.some((e) => e.severity === "ORANGE")) setNearbyAlertStatus("ORANGE");
        else if (close.some((e) => e.severity === "YELLOW")) setNearbyAlertStatus("YELLOW");
        else setNearbyAlertStatus("GREEN");
      }

      if (placesRes.places.length > 0) {
        setSelectedDest(placesRes.places[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSafetyData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.latitude, location?.longitude]);

  useEffect(() => {
    if (!location || !selectedDest) {
      setRoutes([]);
      return;
    }
    setRouting(true);
    setRouteError(null);
    fetchRoadRoutes(
      location.latitude,
      location.longitude,
      selectedDest.latitude,
      selectedDest.longitude,
      selectedDest.name
    )
      .then((res) => {
        setRoutes(res.routes);
        setRouteError(res.error || null);
      })
      .finally(() => setRouting(false));
  }, [location, selectedDest]);

  const emergency = location ? getEmergencyContacts(location.countryCode, location.country) : null;
  const badge = STATUS_BADGE[nearbyAlertStatus];

  return (
    <div className="space-y-6">
      {/* Safety Rule Notice */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-start gap-2.5">
        <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-400" />
        <p>
          <strong>Safety notice:</strong> Suggested road routes are generated from OpenStreetMap (OSRM). They do <strong>not</strong> know live road closures or flood water on every street and never override official evacuation orders.
        </p>
      </div>

      {/* Location Input */}
      <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            Starting Location
          </span>
          {location && (
            <button
              onClick={loadSafetyData}
              disabled={loading}
              className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-300 hover:text-white flex items-center gap-1.5"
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

      {!location ? (
        <div className="p-10 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] text-center space-y-2">
          <MapPin className="w-8 h-8 text-cyan-400 mx-auto" />
          <h3 className="text-base font-semibold text-white">Choose a starting location</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Search any city or use &ldquo;My Location&rdquo; to find real nearby hospitals, shelters, emergency numbers, and road routes.
          </p>
        </div>
      ) : (
        <>
          {/* Status + Emergency Contacts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-white">{location.displayName}</h2>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>
              {nearbyAlerts.length > 0 ? (
                <div className="space-y-2">
                  {nearbyAlerts.slice(0, 3).map((ev) => (
                    <div key={ev.id} className="text-xs text-zinc-200 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-orange-400 flex-shrink-0" />
                      <span>
                        <strong>{ev.name}</strong> — {ev.distanceKm} km away ({ev.source})
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400">
                  {nearbyAlertStatus === "UNKNOWN"
                    ? "Could not verify global disaster feeds right now. Check official local sources."
                    : "No active events were found within 250 km in GDACS, NASA EONET, or USGS. This does not guarantee all local areas are hazard-free."}
                </p>
              )}
            </div>

            {emergency && (
              <div className="p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <PhoneCall className="w-4 h-4 text-emerald-400" />
                  <span>Emergency ({emergency.country})</span>
                </div>
                <div className="text-2xl font-bold font-mono text-emerald-400">{emergency.general}</div>
                <p className="text-[11px] text-zinc-400">{emergency.note}</p>
              </div>
            )}
          </div>

          {/* Map & Nearby Facilities */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Hospital className="w-4 h-4 text-cyan-400" />
                  <span>Nearby Facilities (OpenStreetMap)</span>
                </h3>
                <span className="text-[11px] text-zinc-500">10 km radius</span>
              </div>

              {loading && (
                <p className="text-xs text-zinc-400 py-4">Searching OpenStreetMap...</p>
              )}

              {placesError && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
                  {placesError}
                </div>
              )}

              {!loading && !placesError && places.length === 0 && (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-zinc-400">
                  No verified hospitals or shelters were found in OpenStreetMap within 10 km. Follow official local emergency instructions.
                </div>
              )}

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {places.map((p) => {
                  const active = selectedDest?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelectedDest(p)}
                      className={`w-full text-left p-3 rounded-xl border transition ${
                        active
                          ? "bg-cyan-400/15 border-cyan-400/50 text-white"
                          : "bg-white/[0.03] border-white/[0.06] text-zinc-300 hover:bg-white/[0.06]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{p.name}</span>
                        <span className="text-[11px] font-mono text-cyan-300 flex-shrink-0">
                          {p.distanceKm} km
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400 capitalize mt-0.5">
                        {p.type.replace("_", " ")}
                        {p.address ? ` • ${p.address}` : ""}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 p-5 rounded-2xl bg-[#0B0F1A] border border-white/[0.08] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-emerald-400" />
                  <span>Road Route Preview (OSRM)</span>
                </h3>
                {routing && <span className="text-xs text-zinc-400">Calculating route...</span>}
              </div>

              <RouteMap
                start={{ lat: location.latitude, lon: location.longitude, name: location.name }}
                destination={selectedDest}
                routes={routes}
              />

              {routeError && (
                <div className="text-xs text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{routeError}</span>
                </div>
              )}

              {routes.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {routes.map((r, i) => (
                    <div
                      key={r.id}
                      className={`p-3.5 rounded-xl border ${
                        i === 0
                          ? "bg-emerald-500/10 border-emerald-500/30"
                          : "bg-white/[0.03] border-white/[0.08]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-white">
                        <span>{r.label}</span>
                        <span className="text-[10px] text-zinc-400">Unverified road route</span>
                      </div>
                      <div className="flex items-center gap-4 mt-1.5 text-sm font-mono text-white">
                        <span>{r.distanceKm} km</span>
                        <span className="flex items-center gap-1 text-zinc-300">
                          <Clock className="w-3.5 h-3.5" /> ~{r.durationMin} min
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-1 truncate">
                        To: {r.destinationName}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
