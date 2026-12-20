"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Crosshair, Layers, LocateFixed, MapPinOff } from "lucide-react";
import { LandfallSystem } from "@/lib/landfallData";
import { GlobalLocation } from "@/lib/globalTypes";

interface LandfallMapProps {
  system: LandfallSystem;
  userLocation?: GlobalLocation | null;
  loadingGeometry?: boolean;
  satelliteOverlayUrl?: string | null;
  satelliteOverlayLabel?: string | null;
}

type BaseLayerMode = "dark" | "satellite" | "streets";

const CITY_COLORS: Record<string, string> = {
  Low: "#22c55e",
  Moderate: "#eab308",
  High: "#f97316",
  "Very High": "#ef4444",
  "Official Emergency Warning": "#e11d48",
};

const CUSTOM_TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "";
const CUSTOM_TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION ||
  "&copy; OpenStreetMap contributors &copy; Map Provider";

const TILE_CONFIGS: Record<
  BaseLayerMode,
  { url: string; refUrl?: string; attribution: string; maxZoom: number; label: string }
> = {
  dark: {
    url:
      CUSTOM_TILE_URL ||
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    refUrl: CUSTOM_TILE_URL
      ? undefined
      : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    attribution: CUSTOM_TILE_URL
      ? CUSTOM_TILE_ATTRIBUTION
      : "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, NOAA, USGS",
    maxZoom: 16,
    label: "Dark",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    refUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    attribution: "Imagery &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
    label: "Satellite",
  },
  streets: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 18,
    label: "Streets",
  },
};

export function LandfallMap({
  system,
  userLocation = null,
  loadingGeometry = false,
  satelliteOverlayUrl = null,
  satelliteOverlayLabel = null,
}: LandfallMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const baseLayerGroupRef = useRef<any>(null);
  const overlayLayerRef = useRef<any>(null);
  const stormBoundsRef = useRef<Array<[number, number]>>([]);
  const [baseMode, setBaseMode] = useState<BaseLayerMode>("dark");
  const [tileStatus, setTileStatus] = useState<"ok" | "fallback" | "unavailable">("ok");
  const [fitMode, setFitMode] = useState<"storm" | "both">("storm");

  const attachBaseTiles = (L: any, map: any, mode: BaseLayerMode, allowFallback: boolean) => {
    if (baseLayerGroupRef.current) {
      map.removeLayer(baseLayerGroupRef.current);
      baseLayerGroupRef.current = null;
    }

    const group = L.layerGroup().addTo(map);
    baseLayerGroupRef.current = group;

    const cfg = TILE_CONFIGS[mode];
    let errorCount = 0;
    let switchedToFallback = false;

    const baseLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    });

    baseLayer.on("tileerror", () => {
      errorCount += 1;
      if (errorCount >= 4 && !switchedToFallback) {
        switchedToFallback = true;
        if (allowFallback && mode !== "streets") {
          setTileStatus("fallback");
          setBaseMode("streets");
        } else {
          setTileStatus("unavailable");
        }
      }
    });

    baseLayer.on("tileload", () => {
      if (!switchedToFallback && mode !== "streets") {
        setTileStatus("ok");
      }
    });

    baseLayer.addTo(group);

    if (cfg.refUrl) {
      L.tileLayer(cfg.refUrl, {
        maxZoom: cfg.maxZoom,
        opacity: mode === "dark" ? 0.9 : 0.75,
      }).addTo(group);
    }
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !containerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        overlayLayerRef.current = null;
      }

      const map = L.map(containerRef.current, {
        center: [system.currentLat, system.currentLon],
        zoom: system.track.length > 1 || (system.trackLines && system.trackLines.length > 0) ? 6 : 5,
        scrollWheelZoom: true,
        zoomControl: true,
      });
      mapRef.current = map;

      // Attribution prefix cleanup so provider attribution is crystal clear
      map.attributionControl.setPrefix(
        '<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a>'
      );

      attachBaseTiles(L, map, baseMode, true);

      const boundsPoints: Array<[number, number]> = [];

      // 1. Real uncertainty polygons / forecast cones / wind buffers from GDACS
      if (system.uncertaintyPolygons && system.uncertaintyPolygons.length > 0) {
        system.uncertaintyPolygons.forEach((poly) => {
          poly.ring.forEach(([la, lo]) => boundsPoints.push([la, lo]));
          const isCone = poly.kind === "cone";
          const isBuffer = poly.kind === "buffer";
          L.polygon(poly.ring, {
            color: isCone ? "#f97316" : isBuffer ? "#38bdf8" : "#eab308",
            weight: isCone ? 2 : 1.5,
            dashArray: isCone ? "6 4" : undefined,
            fillColor: isCone ? "#f97316" : isBuffer ? "#0ea5e9" : "#eab308",
            fillOpacity: isCone ? 0.16 : isBuffer ? 0.1 : 0.12,
          })
            .bindPopup(
              `<div style="font-size:12px;line-height:1.45">
                <strong>${poly.label}</strong><br/>
                <span style="color:#64748b">Source: ${system.sourceLabel} (real geometry)</span>
              </div>`
            )
            .addTo(map);
        });
      }

      // 2. Track uncertainty circles (ONLY when explicitly provided on the track point — never invented for live feeds)
      system.track.forEach((pt) => {
        if (pt.uncertaintyRadiusKm && pt.uncertaintyRadiusKm > 0) {
          L.circle([pt.lat, pt.lon], {
            radius: pt.uncertaintyRadiusKm * 1000,
            color: pt.kind === "landfall_estimate" ? "#ef4444" : "#38bdf8",
            weight: 1.5,
            dashArray: "4 4",
            fillColor: pt.kind === "landfall_estimate" ? "#ef4444" : "#0ea5e9",
            fillOpacity: pt.kind === "landfall_estimate" ? 0.14 : 0.08,
          })
            .bindPopup(
              `<div style="font-size:12px;line-height:1.45">
                <strong>${pt.label}</strong><br/>
                Uncertainty radius: ~${pt.uncertaintyRadiusKm} km<br/>
                <em>${system.dataMode === "SIMULATED_DEMO" ? "Illustrative DEMO uncertainty area" : "Provider uncertainty area"}</em>
              </div>`
            )
            .addTo(map);
        }
      });

      // 3. Real GeoJSON track lines (from GDACS getgeometry when available)
      if (system.trackLines && system.trackLines.length > 0) {
        system.trackLines.forEach((line) => {
          line.coords.forEach(([la, lo]) => boundsPoints.push([la, lo]));
          L.polyline(line.coords, {
            color: line.isForecast ? "#f97316" : "#22d3ee",
            weight: line.isForecast ? 3 : 3.5,
            dashArray: line.isForecast ? "8 6" : undefined,
            opacity: 0.95,
          })
            .bindPopup(
              `<div style="font-size:12px;line-height:1.45">
                <strong>${line.label}</strong><br/>
                ${line.isForecast ? "Forecast track" : "Observed track"} • ${system.sourceLabel}
              </div>`
            )
            .addTo(map);
        });
      } else {
        // Connect track points only when multiple real points exist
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
            opacity: 0.92,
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
      }

      // 4. Track point markers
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

        const timeLabel = isNaN(new Date(pt.timestamp).getTime())
          ? "Not provided"
          : new Date(pt.timestamp).toLocaleString();

        const popupHtml = `<div style="font-size:12px;line-height:1.5;min-width:190px">
          <strong>${pt.label}</strong><br/>
          Coords: <code>${pt.lat.toFixed(2)}°, ${pt.lon.toFixed(2)}°</code><br/>
          Stage: ${pt.stage}<br/>
          ${pt.windKmh ? `Wind: <strong>${pt.windKmh} km/h</strong><br/>` : ""}
          ${pt.pressureHpa ? `Pressure: <strong>${pt.pressureHpa} hPa</strong><br/>` : ""}
          Time: ${timeLabel}
        </div>`;

        if (isCurrent) {
          const arrowRotation =
            typeof system.movementBearingDeg === "number" ? system.movementBearingDeg : null;
          const icon = L.divIcon({
            className: "vk-storm-marker",
            html: `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
              <div style="position:absolute;inset:2px;border-radius:9999px;background:rgba(34,211,238,0.22);border:1.5px solid #22d3ee;"></div>
              ${
                arrowRotation !== null
                  ? `<div style="position:absolute;inset:-4px;transform:rotate(${arrowRotation}deg);display:flex;justify-content:center;">
                      <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:10px solid #f97316;"></div>
                    </div>`
                  : ""
              }
              <div style="width:14px;height:14px;border-radius:9999px;background:#22d3ee;border:2px solid #0b0f1a;box-shadow:0 0 12px rgba(34,211,238,0.85);"></div>
            </div>`,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
          });
          L.marker([pt.lat, pt.lon], { icon }).bindPopup(popupHtml).addTo(map);
        } else {
          L.circleMarker([pt.lat, pt.lon], {
            radius: isLandfall ? 10 : 5,
            color: "#0b0f1a",
            weight: 2,
            fillColor: color,
            fillOpacity: 1,
          })
            .bindPopup(popupHtml)
            .addTo(map);
        }
      });

      // 5. Nearby coastal cities (with readable tooltips on desktop)
      system.nearbyCities.forEach((city) => {
        boundsPoints.push([city.lat, city.lon]);
        L.circleMarker([city.lat, city.lon], {
          radius: 6,
          color: "#ffffff",
          weight: 1.5,
          fillColor: CITY_COLORS[city.riskLevel] || "#94a3b8",
          fillOpacity: 0.95,
        })
          .bindTooltip(city.name, {
            direction: "top",
            offset: [0, -6],
            opacity: 0.9,
          })
          .bindPopup(
            `<div style="font-size:12px;line-height:1.45">
              <strong>${city.name}, ${city.country}</strong><br/>
              Risk level: <strong>${city.riskLevel}</strong><br/>
              ${city.note}
            </div>`
          )
          .addTo(map);
      });

      // Save storm bounds separately from user location
      stormBoundsRef.current = boundsPoints;

      // 6. Selected user location pin (clearly separated from cyclone position)
      if (userLocation) {
        const userIcon = L.divIcon({
          className: "vk-user-loc-marker",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:rgba(16,185,129,0.22);border:2px solid #10b981;">
            <div style="width:8px;height:8px;border-radius:9999px;background:#10b981;"></div>
          </div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        L.marker([userLocation.latitude, userLocation.longitude], { icon: userIcon })
          .bindPopup(
            `<div style="font-size:12px;line-height:1.45">
              <strong>Your Selected Location</strong><br/>
              ${userLocation.displayName || userLocation.name}<br/>
              Coords: <code>${userLocation.latitude.toFixed(2)}°, ${userLocation.longitude.toFixed(2)}°</code><br/>
              <em>Kept separate from the selected cyclone position.</em>
            </div>`
          )
          .addTo(map);
      }

      // Fit view
      if (fitMode === "both" && userLocation) {
        const combined: Array<[number, number]> = [
          ...boundsPoints,
          [userLocation.latitude, userLocation.longitude],
        ];
        if (combined.length > 1) {
          map.fitBounds(combined, { padding: [48, 48], maxZoom: 6 });
        }
      } else if (boundsPoints.length > 1) {
        map.fitBounds(boundsPoints, { padding: [52, 52], maxZoom: 7 });
      } else {
        map.setView([system.currentLat, system.currentLon], 5);
      }
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        overlayLayerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [system, userLocation, fitMode]);

  // Live switch base layer without rebuilding whole storm map
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !mapRef.current) return;
      attachBaseTiles(L, mapRef.current, baseMode, false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseMode]);

  // Attach/update live satellite infrared cloud or radar overlay without rebuilding the map
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !mapRef.current) return;

      if (overlayLayerRef.current) {
        mapRef.current.removeLayer(overlayLayerRef.current);
        overlayLayerRef.current = null;
      }

      if (satelliteOverlayUrl) {
        const layer = L.tileLayer(satelliteOverlayUrl, {
          opacity: 0.62,
          maxNativeZoom: 7,
          maxZoom: 18,
          zIndex: 250,
          attribution: "Cloud/Radar &copy; RainViewer",
        });
        layer.addTo(mapRef.current);
        overlayLayerRef.current = layer;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [satelliteOverlayUrl, system]);

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] lg:h-[580px] rounded-2xl overflow-hidden border border-white/15 bg-[#070A12] shadow-2xl">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Top Left Legend */}
      <div className="absolute top-3 left-3 z-[400] max-w-[70%] px-3 py-1.5 rounded-xl bg-[#0B101D]/90 border border-white/15 backdrop-blur-md text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1 text-zinc-200 shadow-lg">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Current
        </span>
        {system.hasRealForecastTrack && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> Forecast Track
          </span>
        )}
        {system.dataMode === "SIMULATED_DEMO" && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Possible Landfall
          </span>
        )}
        {system.hasRealUncertaintyCone && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border border-dashed border-orange-400" /> Uncertainty
          </span>
        )}
        {typeof system.movementBearingDeg === "number" && (
          <span className="flex items-center gap-1.5">
            <span className="text-orange-400 font-bold">▲</span> Movement ({system.movementDirection})
          </span>
        )}
        {userLocation && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Your Location
          </span>
        )}
        {satelliteOverlayUrl && satelliteOverlayLabel && (
          <span className="flex items-center gap-1.5 text-cyan-200 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-300" /> {satelliteOverlayLabel}
          </span>
        )}
      </div>

      {/* Top Right Layer Switcher + Fit Toggle */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col items-end gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B101D]/90 border border-white/15 backdrop-blur-md shadow-lg">
          <Layers className="w-3.5 h-3.5 text-zinc-400 ml-1.5 mr-0.5 hidden sm:block" />
          {(["dark", "satellite", "streets"] as BaseLayerMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setTileStatus("ok");
                setBaseMode(mode);
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition ${
                baseMode === mode
                  ? "bg-cyan-400/20 text-cyan-200 border border-cyan-400/40"
                  : "text-zinc-300 hover:bg-white/10"
              }`}
            >
              {TILE_CONFIGS[mode].label}
            </button>
          ))}
        </div>

        {userLocation && (
          <button
            type="button"
            onClick={() => setFitMode((m) => (m === "storm" ? "both" : "storm"))}
            className="px-2.5 py-1.5 rounded-xl bg-[#0B101D]/90 hover:bg-[#131b30] border border-white/15 backdrop-blur-md text-[10px] font-medium text-zinc-200 flex items-center gap-1.5 shadow-lg transition"
          >
            {fitMode === "storm" ? (
              <>
                <LocateFixed className="w-3.5 h-3.5 text-emerald-400" />
                <span>View Storm + My Location</span>
              </>
            ) : (
              <>
                <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                <span>Focus on Storm</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Loading Geometry Pill */}
      {loadingGeometry && (
        <div className="absolute bottom-12 left-3 z-[400] px-3 py-1.5 rounded-xl bg-[#0B101D]/90 border border-cyan-400/30 text-[11px] text-cyan-200 flex items-center gap-2 backdrop-blur-md">
          <div className="w-3 h-3 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
          <span>Fetching official track geometry...</span>
        </div>
      )}

      {/* Forecast Track Unavailable Overlay Notice (honest state) */}
      {!loadingGeometry && !system.hasRealForecastTrack && (
        <div className="absolute bottom-10 left-3 z-[400] max-w-sm px-3 py-2 rounded-xl bg-[#0B101D]/92 border border-amber-400/35 text-[11px] text-amber-100 flex items-start gap-2 backdrop-blur-md shadow-lg">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <span>
            Forecast track unavailable from the current data source. Showing the latest reported storm position only — no path is invented.
          </span>
        </div>
      )}

      {/* Fallback or Unavailable Tile Status */}
      {tileStatus === "fallback" && (
        <div className="absolute bottom-3 left-3 z-[400] px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/35 text-[10px] text-sky-200 backdrop-blur-md">
          Switched to fallback map provider (OpenStreetMap).
        </div>
      )}
      {tileStatus === "unavailable" && (
        <div className="absolute inset-0 z-[390] pointer-events-none flex items-center justify-center bg-[#070A12]/70">
          <div className="px-4 py-3 rounded-xl bg-[#0D1322] border border-red-400/35 text-xs text-zinc-200 flex items-center gap-2 shadow-xl">
            <MapPinOff className="w-4 h-4 text-red-400" />
            <span>Map tiles are temporarily unavailable. Coordinates and storm data remain active.</span>
          </div>
        </div>
      )}

      {/* Demo Replay Badge */}
      {system.dataMode === "SIMULATED_DEMO" && (
        <div className="absolute bottom-3 right-3 z-[400] px-3 py-1 rounded-lg bg-purple-600/95 text-white text-[11px] font-bold shadow-lg border border-purple-300/30">
          SIMULATED DEMO — NOT LIVE
        </div>
      )}
      {system.dataMode === "HISTORICAL_REPLAY" && (
        <div className="absolute bottom-3 right-3 z-[400] px-3 py-1 rounded-lg bg-amber-600/95 text-white text-[11px] font-bold shadow-lg border border-amber-300/30">
          {system.freshness} RECORD
        </div>
      )}
    </div>
  );
}
