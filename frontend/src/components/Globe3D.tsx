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
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { DisasterCategory, DisasterEvent, RiskColor } from "@/lib/globalTypes";
import {
  CATEGORY_EMOJI,
  getCategoryNote,
  getSafetyActionsForCategory,
} from "@/lib/landfallData";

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
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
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
    cameraRef.current = camera;

    // Subtle starfield
    const starPositions = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      const r = 12 + Math.random() * 18;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.04,
      transparent: true,
      opacity: 0.55,
    });
    scene.add(new THREE.Points(starGeo, starMat));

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

    // Subtle rotating cloud layer
    const cloudsTexture = textureLoader.load("/images/textures/earth-clouds.png");
    const cloudsGeo = new THREE.SphereGeometry(1.01, 48, 48);
    const cloudsMat = new THREE.MeshPhongMaterial({
      map: cloudsTexture,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    globeGroup.add(cloudsMesh);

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
      cloudsMesh.rotation.y += 0.0003;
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

  const handleResetView = () => {
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 0.3, 2.75);
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
    setOrbiting(true);
    setSelectedEvent(null);
  };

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

          <button
            onClick={handleResetView}
            className="px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white inline-flex items-center gap-1 text-[11px]"
            title="Reset globe view"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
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
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-[400px] max-h-[380px] overflow-y-auto rounded-xl bg-[#0D1322]/95 border border-white/15 backdrop-blur-xl p-4 shadow-2xl space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${SEVERITY_BADGE[selectedEvent.severity]}`}
                >
                  <span>{CATEGORY_EMOJI[selectedEvent.category] || "⚡"}</span>
                  <span>
                    {selectedEvent.severityLabel} • {selectedEvent.categoryLabel}
                  </span>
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
            <p className="text-xs text-zinc-300 leading-relaxed">
              {selectedEvent.details}
            </p>
            {getCategoryNote(selectedEvent.category) && (
              <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200 leading-snug">
                {getCategoryNote(selectedEvent.category)}
              </div>
            )}
            <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 space-y-1">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Recommended safety actions</span>
              </div>
              <ul className="space-y-0.5 text-[11px] text-zinc-300 list-disc list-inside">
                {getSafetyActionsForCategory(selectedEvent.category)
                  .slice(0, 2)
                  .map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
              </ul>
            </div>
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
                <span className="text-zinc-500 block">Status</span>
                <span className="text-zinc-200 capitalize">{selectedEvent.status}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Last Updated</span>
                <span className="text-zinc-200">
                  {new Date(selectedEvent.updatedAt).toLocaleString()}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {selectedEvent.sourceUrl && (
                <a
                  href={selectedEvent.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-medium"
                >
                  <span>Open official source</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {selectedEvent.category === "cyclone" && (
                <Link
                  href="/landfall"
                  className="inline-flex items-center gap-1 text-xs text-orange-300 hover:text-orange-200 font-medium"
                >
                  <span>Open Landfall Intelligence →</span>
                </Link>
              )}
            </div>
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
