"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  Globe,
  ExternalLink,
  RefreshCw,
  Pause,
  Play,
  AlertTriangle,
  X,
} from "lucide-react";
import { DisasterCategory, DisasterEvent, RiskColor } from "@/lib/globalTypes";

interface Globe3DProps {
  events?: DisasterEvent[];
  loading?: boolean;
  onRefresh?: () => void;
  focusLat?: number;
  focusLon?: number;
}

const SEVERITY_HEX: Record<RiskColor, number> = {
  RED: 0xef4444,
  ORANGE: 0xf97316,
  YELLOW: 0xeab308,
  BLUE: 0x38bdf8,
  GREEN: 0x22c55e,
  UNKNOWN: 0x94a3b8,
};

const SEVERITY_BADGE: Record<RiskColor, string> = {
  RED: "bg-red-500/20 text-red-300 border-red-500/40",
  ORANGE: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  YELLOW: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
  BLUE: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  GREEN: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  UNKNOWN: "bg-zinc-500/20 text-zinc-300 border-zinc-500/40",
};

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

export function Globe3D({
  events = [],
  loading = false,
  onRefresh,
  focusLat,
  focusLon,
}: Globe3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const markersGroupRef = useRef<THREE.Group | null>(null);
  const globeGroupRef = useRef<THREE.Group | null>(null);
  const markerMeshesRef = useRef<Array<{ mesh: THREE.Mesh; event: DisasterEvent }>>([]);

  const [orbiting, setOrbiting] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<DisasterEvent | null>(null);
  const [filterCategory, setFilterCategory] = useState<DisasterCategory | "all">("all");

  const filteredEvents = useMemo(() => {
    if (filterCategory === "all") return events;
    return events.filter((e) => e.category === filterCategory);
  }, [events, filterCategory]);

  // Sync auto-rotate
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = orbiting;
    }
  }, [orbiting]);

  // Build scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0.3, 2.75);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.minDistance = 1.65;
    controls.maxDistance = 4.6;
    controls.autoRotate = orbiting;
    controls.autoRotateSpeed = 0.65;
    controlsRef.current = controls;

    // Lights
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.9);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffffff, 1.25);
    sun.position.set(5, 3, 5);
    scene.add(sun);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);
    globeGroupRef.current = globeGroup;

    // Neutral global start orientation
    globeGroup.rotation.y = -0.3;
    globeGroup.rotation.x = 0.22;

    const textureLoader = new THREE.TextureLoader();
    const earthTexture = textureLoader.load("/images/textures/earth-blue-marble.webp");
    const earthGeo = new THREE.SphereGeometry(1, 64, 64);
    const earthMat = new THREE.MeshPhongMaterial({
      map: earthTexture,
      shininess: 14,
      specular: new THREE.Color(0x1e3a5f),
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // Subtle atmosphere halo
    const atmoGeo = new THREE.SphereGeometry(1.035, 48, 48);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.1,
      side: THREE.BackSide,
    });
    globeGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    // Markers container
    const markersGroup = new THREE.Group();
    globeGroup.add(markersGroup);
    markersGroupRef.current = markersGroup;

    // Raycaster for clicking markers
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Dragged, not clicked
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const targets = markerMeshesRef.current.map((m) => m.mesh);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitMesh = hits[0].object as THREE.Mesh;
        const found = markerMeshesRef.current.find((m) => m.mesh === hitMesh);
        if (found) {
          setSelectedEvent(found.event);
          setOrbiting(false);
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update real event markers on globe whenever filteredEvents or focus point changes
  useEffect(() => {
    const group = markersGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
    markerMeshesRef.current = [];

    const dotGeo = new THREE.SphereGeometry(0.022, 16, 16);
    const ringGeo = new THREE.RingGeometry(0.026, 0.04, 24);

    for (const ev of filteredEvents) {
      const pos = latLonToVec3(ev.latitude, ev.longitude, 1.015);
      const color = SEVERITY_HEX[ev.severity] ?? SEVERITY_HEX.BLUE;

      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(dotGeo, mat);
      mesh.position.copy(pos);
      group.add(mesh);

      const ringMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pos);
      ring.lookAt(pos.clone().multiplyScalar(2));
      group.add(ring);

      markerMeshesRef.current.push({ mesh, event: ev });
    }

    // Optional cyan pin for user's selected location
    if (typeof focusLat === "number" && typeof focusLon === "number") {
      const pinPos = latLonToVec3(focusLat, focusLon, 1.022);
      const pinMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
      );
      pinMesh.position.copy(pinPos);
      group.add(pinMesh);
    }
  }, [filteredEvents, focusLat, focusLon]);

  const counts = useMemo(() => {
    return {
      red: events.filter((e) => e.severity === "RED").length,
      orange: events.filter((e) => e.severity === "ORANGE").length,
      yellow: events.filter((e) => e.severity === "YELLOW").length,
      blue: events.filter((e) => e.severity === "BLUE").length,
    };
  }, [events]);

  return (
    <div className="relative w-full rounded-2xl bg-[#0A0E18] border border-white/10 overflow-hidden shadow-2xl">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/[0.08] bg-[#0D1322]/90">
        <div className="flex items-center gap-2 text-xs">
          <Globe className="w-4 h-4 text-cyan-400" />
          <span className="font-semibold text-white">Live Global Event Globe</span>
          <span className="text-zinc-500">•</span>
          <span className="text-zinc-400">
            {loading ? "Loading verified feeds..." : `${filteredEvents.length} active events`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "cyclone", "flood", "earthquake", "wildfire", "volcano"] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] capitalize transition border ${
                filterCategory === cat
                  ? "bg-cyan-400/20 border-cyan-400/40 text-cyan-300 font-medium"
                  : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
              }`}
            >
              {cat === "all" ? "All" : cat}
            </button>
          ))}

          <button
            onClick={() => setOrbiting((o) => !o)}
            className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white"
            title={orbiting ? "Pause rotation" : "Resume rotation"}
          >
            {orbiting ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={loading}
              className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white disabled:opacity-50"
              title="Refresh live events"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          )}
        </div>
      </div>

      {/* WebGL Canvas */}
      <div className="relative w-full h-[420px] sm:h-[500px]">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Empty State Banner */}
        {!loading && filteredEvents.length === 0 && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-black/75 border border-white/10 text-xs text-zinc-300 backdrop-blur">
            No active events reported for this filter right now.
          </div>
        )}

        {/* Selected Event Inspector Drawer */}
        {selectedEvent && (
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-96 rounded-xl bg-[#0D1322]/95 border border-white/15 backdrop-blur-xl p-4 shadow-2xl space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${SEVERITY_BADGE[selectedEvent.severity]}`}
                >
                  {selectedEvent.severityLabel} • {selectedEvent.categoryLabel}
                </span>
                <h4 className="text-sm font-semibold text-white leading-snug">
                  {selectedEvent.name}
                </h4>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="text-zinc-400 hover:text-white p-1"
                aria-label="Close event details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
              {selectedEvent.details}
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-400 pt-1 border-t border-white/10">
              <div>
                <span className="text-zinc-500 block">Location</span>
                <span className="text-zinc-200">{selectedEvent.location}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Source</span>
                <span className="text-zinc-200">{selectedEvent.source}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Coordinates</span>
                <span className="text-zinc-200 font-mono">
                  {selectedEvent.latitude.toFixed(2)}°, {selectedEvent.longitude.toFixed(2)}°
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block">Updated</span>
                <span className="text-zinc-200">
                  {new Date(selectedEvent.updatedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
            {selectedEvent.sourceUrl && (
              <a
                href={selectedEvent.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-medium pt-1"
              >
                <span>Open official source</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-white/[0.08] bg-[#0D1322]/90 text-[11px] text-zinc-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Severe ({counts.red})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Significant ({counts.orange})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" /> Moderate ({counts.yellow})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Monitoring ({counts.blue})
          </span>
        </div>
        <span className="flex items-center gap-1 text-zinc-500">
          <AlertTriangle className="w-3 h-3" />
          Click any marker to inspect. Drag to rotate.
        </span>
      </div>
    </div>
  );
}
