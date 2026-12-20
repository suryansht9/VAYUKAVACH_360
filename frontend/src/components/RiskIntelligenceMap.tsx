"use client";

import React, { useEffect, useRef, useState } from "react";
import { Layers, MapPin } from "lucide-react";
import { NearbyAlertItem, RiskIntelligenceReport, RiskTier } from "@/lib/riskIntelligenceService";

interface RiskIntelligenceMapProps {
  report: RiskIntelligenceReport;
  selectedPeriod: "now" | "6h" | "12h" | "24h" | "48h";
  onMapClickLocation: (lat: number, lon: number) => void;
}

type BaseLayerMode = "dark" | "satellite" | "streets";

const TIER_COLORS: Record<RiskTier, string> = {
  Low: "#22c55e",
  Moderate: "#eab308",
  High: "#f97316",
  "Very High": "#ef4444",
  "Official Warning": "#e11d48",
};

export function RiskIntelligenceMap({
  report,
  selectedPeriod,
  onMapClickLocation,
}: RiskIntelligenceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerGroupRef = useRef<any>(null);
  const baseLayerRef = useRef<any>(null);
  const [baseMode, setBaseMode] = useState<BaseLayerMode>("dark");

  const activeTier: RiskTier =
    selectedPeriod === "now"
      ? report.hourly48h[0]?.riskTier || "Low"
      : report.periods.find((p) => p.id === selectedPeriod)?.tier || report.overallForecastRisk;

  useEffect(() => {
    let mounted = true;

    async function initMap() {
      if (!containerRef.current) return;
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current) return;

      if (!mapRef.current) {
        mapRef.current = L.map(containerRef.current, {
          center: [report.location.latitude, report.location.longitude],
          zoom: 8,
          zoomControl: true,
        });

        mapRef.current.on("click", (e: any) => {
          onMapClickLocation(
            Number(e.latlng.lat.toFixed(4)),
            Number(e.latlng.lng.toFixed(4))
          );
        });
      }

      // Base tile layer
      if (baseLayerRef.current) {
        mapRef.current.removeLayer(baseLayerRef.current);
      }
      const url =
        baseMode === "satellite"
          ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          : baseMode === "streets"
          ? "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
      baseLayerRef.current = L.tileLayer(url, {
        maxZoom: 18,
        attribution:
          baseMode === "streets"
            ? "&copy; OpenStreetMap contributors"
            : "Tiles &copy; Esri",
      }).addTo(mapRef.current);

      // Markers group
      if (markerGroupRef.current) {
        mapRef.current.removeLayer(markerGroupRef.current);
      }
      const group = L.layerGroup().addTo(mapRef.current);
      markerGroupRef.current = group;

      const color = TIER_COLORS[activeTier];
      const periodSummary =
        selectedPeriod === "now"
          ? `${report.current.condition}, ${report.current.temperatureC ?? "—"}°C, wind ${report.current.windSpeedKmh ?? "—"} km/h`
          : report.periods.find((p) => p.id === selectedPeriod)?.summary || report.overallHeadline;

      // Selected location pin (NO invented polygon boundary!)
      L.circleMarker([report.location.latitude, report.location.longitude], {
        radius: 10,
        fillColor: color,
        color: "#ffffff",
        weight: 2.5,
        fillOpacity: 0.9,
      })
        .bindPopup(
          `<div style="min-width:200px">
            <div style="font-weight:700;font-size:13px;color:#fff">${report.location.name}</div>
            <div style="font-size:11px;color:${color};font-weight:600;margin-top:2px">Forecast Risk (${selectedPeriod.toUpperCase()}): ${activeTier}</div>
            <div style="font-size:11px;color:#cbd5e1;margin-top:4px">${periodSummary}</div>
            <div style="font-size:10px;color:#94a3b8;margin-top:6px">Click anywhere on the map to check another location.</div>
          </div>`
        )
        .addTo(group);

      // Real nearby official alerts from GDACS / NASA EONET / USGS
      report.nearbyOfficialAlerts.forEach((item: NearbyAlertItem) => {
        const ev = item.event;
        const alertColor =
          ev.severity === "RED"
            ? "#e11d48"
            : ev.severity === "ORANGE"
            ? "#f97316"
            : "#eab308";

        L.circleMarker([ev.latitude, ev.longitude], {
          radius: 8,
          fillColor: alertColor,
          color: "#fef2f2",
          weight: 2,
          fillOpacity: 0.85,
        })
          .bindPopup(
            `<div style="min-width:200px">
              <div style="font-size:10px;color:${alertColor};font-weight:700;text-transform:uppercase">Official Feed Alert · ${ev.source}</div>
              <div style="font-weight:700;font-size:12px;color:#fff;margin-top:2px">${ev.name}</div>
              <div style="font-size:11px;color:#cbd5e1;margin-top:3px">${item.distanceKm} km away · ${ev.categoryLabel}</div>
            </div>`
          )
          .addTo(group);
      });

      mapRef.current.setView([report.location.latitude, report.location.longitude], 8, {
        animate: true,
      });
    }

    initMap();

    return () => {
      mounted = false;
    };
  }, [report, selectedPeriod, baseMode, activeTier, onMapClickLocation]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-white/[0.08] bg-[#080A10]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0B0F1A] border-b border-white/[0.08]">
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <MapPin className="w-3.5 h-3.5 text-cyan-400" />
          <span>
            Interactive Risk Map — <strong className="text-white">{report.location.name}</strong> (click map to change location)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-zinc-400" />
          {(["dark", "satellite", "streets"] as BaseLayerMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setBaseMode(m)}
              className={`px-2 py-1 rounded-lg text-[10px] font-medium capitalize border transition ${
                baseMode === m
                  ? "bg-cyan-400/20 border-cyan-400/40 text-cyan-300"
                  : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div ref={containerRef} className="w-full h-[360px] sm:h-[420px]" />

      <div className="px-4 py-2.5 bg-[#0B0F1A] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
        <div className="flex flex-wrap items-center gap-3">
          {(["Low", "Moderate", "High", "Very High", "Official Warning"] as RiskTier[]).map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: TIER_COLORS[t] }}
              />
              <span>{t}</span>
            </span>
          ))}
        </div>
        <span className="text-[10px] text-zinc-500">
          Shows exact selected location &amp; real official alert pins only (no invented hazard boundaries).
        </span>
      </div>
    </div>
  );
}
