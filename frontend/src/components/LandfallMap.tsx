"use client";

import React, { useEffect, useRef } from "react";
import { LandfallSystem } from "@/lib/landfallData";

interface LandfallMapProps {
  system: LandfallSystem;
}

const CITY_COLORS: Record<string, string> = {
  Low: "#22c55e",
  Moderate: "#eab308",
  High: "#f97316",
  "Very High": "#ef4444",
  "Official Emergency Warning": "#e11d48",
};

export function LandfallMap({ system }: LandfallMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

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

      const map = L.map(containerRef.current, {
        center: [system.currentLat, system.currentLon],
        zoom: system.track.length > 1 ? 6 : 5,
        scrollWheelZoom: true,
      });
      mapRef.current = map;

      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        {
          attribution: "&copy; OpenStreetMap &copy; CARTO",
          maxZoom: 18,
        }
      ).addTo(map);

      const boundsPoints: Array<[number, number]> = [];

      // Uncertainty circles
      system.track.forEach((pt) => {
        if (pt.uncertaintyRadiusKm && pt.uncertaintyRadiusKm > 0) {
          L.circle([pt.lat, pt.lon], {
            radius: pt.uncertaintyRadiusKm * 1000,
            color: pt.kind === "landfall_estimate" ? "#ef4444" : "#38bdf8",
            weight: 1,
            dashArray: "4 4",
            fillColor: pt.kind === "landfall_estimate" ? "#ef4444" : "#0ea5e9",
            fillOpacity: pt.kind === "landfall_estimate" ? 0.14 : 0.08,
          })
            .bindPopup(
              `<strong>${pt.label}</strong><br/>Uncertainty radius: ~${pt.uncertaintyRadiusKm} km<br/><em>Illustrative uncertainty area</em>`
            )
            .addTo(map);
        }
      });

      // Observed vs Forecast polyline
      const observedPts = system.track
        .filter((p) => p.kind === "observed" || p.kind === "current")
        .map((p) => [p.lat, p.lon] as [number, number]);

      const forecastPts = system.track
        .filter(
          (p) =>
            p.kind === "current" ||
            p.kind === "forecast" ||
            p.kind === "landfall_estimate"
        )
        .map((p) => [p.lat, p.lon] as [number, number]);

      if (observedPts.length > 1) {
        L.polyline(observedPts, {
          color: "#22d3ee",
          weight: 3,
          opacity: 0.9,
        }).addTo(map);
      }

      if (forecastPts.length > 1) {
        L.polyline(forecastPts, {
          color: "#f97316",
          weight: 3,
          dashArray: "8 6",
          opacity: 0.95,
        }).addTo(map);
      }

      // Track point markers
      system.track.forEach((pt) => {
        boundsPoints.push([pt.lat, pt.lon]);
        const isCurrent = pt.kind === "current";
        const isLandfall = pt.kind === "landfall_estimate";
        const color = isLandfall
          ? "#ef4444"
          : isCurrent
          ? "#22d3ee"
          : pt.kind === "observed"
          ? "#60a5fa"
          : "#fb923c";

        L.circleMarker([pt.lat, pt.lon], {
          radius: isCurrent ? 9 : isLandfall ? 10 : 5,
          color: "#0b0f1a",
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        })
          .bindPopup(
            `<div style="font-size:12px;line-height:1.4">
              <strong>${pt.label}</strong><br/>
              Stage: ${pt.stage}<br/>
              ${pt.windKmh ? `Est. wind: ${pt.windKmh} km/h<br/>` : ""}
              ${pt.pressureHpa ? `Pressure: ${pt.pressureHpa} hPa<br/>` : ""}
              Time: ${new Date(pt.timestamp).toLocaleString()}
            </div>`
          )
          .addTo(map);
      });

      // Nearby coastal cities
      system.nearbyCities.forEach((city) => {
        boundsPoints.push([city.lat, city.lon]);
        L.circleMarker([city.lat, city.lon], {
          radius: 6,
          color: "#ffffff",
          weight: 1.5,
          fillColor: CITY_COLORS[city.riskLevel] || "#94a3b8",
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<div style="font-size:12px;line-height:1.4">
              <strong>${city.name}, ${city.country}</strong><br/>
              Risk level: <strong>${city.riskLevel}</strong><br/>
              ${city.note}
            </div>`
          )
          .addTo(map);
      });

      if (boundsPoints.length > 1) {
        map.fitBounds(boundsPoints, { padding: [48, 48], maxZoom: 7 });
      }
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [system]);

  return (
    <div className="relative w-full h-[420px] sm:h-[460px] rounded-2xl overflow-hidden border border-white/10 bg-[#070A12]">
      <div ref={containerRef} className="w-full h-full z-0" />
      <div className="absolute top-3 left-3 z-[400] px-3 py-1.5 rounded-lg bg-[#0B101D]/90 border border-white/15 backdrop-blur text-[11px] flex flex-wrap items-center gap-3 text-zinc-300">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Current
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> Forecast
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Possible Landfall
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border border-dashed border-sky-400" /> Uncertainty
        </span>
      </div>
      {system.dataMode !== "LIVE_FEED" && (
        <div className="absolute bottom-3 right-3 z-[400] px-3 py-1 rounded-lg bg-purple-600/90 text-white text-[11px] font-semibold shadow-lg">
          {system.dataMode === "SIMULATED_DEMO"
            ? "SIMULATED DEMO — NOT LIVE"
            : "HISTORICAL REPLAY"}
        </div>
      )}
    </div>
  );
}
