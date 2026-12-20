"use client";

import React, { useState, useRef, useEffect } from "react";
import { Search, MapPin, Crosshair, Loader2, X, Globe } from "lucide-react";
import { GlobalLocation } from "@/lib/globalTypes";
import { POPULAR_GLOBAL_LOCATIONS, requestBrowserGPS, searchLocations } from "@/lib/locationService";

interface GlobalLocationSearchProps {
  onSelect: (location: GlobalLocation) => void;
  currentLocation?: GlobalLocation | null;
  placeholder?: string;
  showQuickCities?: boolean;
  compact?: boolean;
  className?: string;
}

export function GlobalLocationSearch({
  onSelect,
  currentLocation,
  placeholder = "Search any city or location worldwide...",
  showQuickCities = true,
  compact = false,
  className = "",
}: GlobalLocationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GlobalLocation[]>([]);
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setOpen(true);
    try {
      const matches = await searchLocations(trimmed, 8);
      setResults(matches);
      if (matches.length === 0) {
        setError(`No matching locations found for "${trimmed}". Try another city, country, or lat, lon.`);
      } else if (matches.length === 1) {
        onSelect(matches[0]);
        setQuery(matches[0].displayName);
        setOpen(false);
      }
    } catch (err: any) {
      setError(err?.message || "Could not search locations right now. Please try again.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePick = (loc: GlobalLocation) => {
    onSelect(loc);
    setQuery(loc.displayName);
    setResults([]);
    setError(null);
    setOpen(false);
  };

  const handleGPS = async () => {
    setGpsLoading(true);
    setError(null);
    try {
      const loc = await requestBrowserGPS();
      handlePick(loc);
    } catch (err: any) {
      setError(err?.message || "Unable to access GPS location.");
    } finally {
      setGpsLoading(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label="Search location worldwide"
            className={`w-full pl-10 pr-9 ${
              compact ? "py-2.5 text-xs" : "py-3.5 text-sm"
            } rounded-xl bg-[#0D1322] border border-white/15 text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setError(null);
                setOpen(false);
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className={`px-5 ${
              compact ? "py-2.5 text-xs" : "py-3.5 text-sm"
            } rounded-xl bg-cyan-400 text-slate-950 font-semibold hover:bg-cyan-300 disabled:opacity-50 transition flex items-center justify-center gap-1.5 whitespace-nowrap`}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={handleGPS}
            disabled={gpsLoading}
            title="Use my current location"
            className={`px-3.5 ${
              compact ? "py-2.5 text-xs" : "py-3.5 text-sm"
            } rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/15 transition flex items-center justify-center gap-1.5 whitespace-nowrap`}
          >
            {gpsLoading ? <Loader2 className="w-4 h-4 animate-spin text-cyan-400" /> : <Crosshair className="w-4 h-4 text-cyan-400" />}
            <span className="hidden sm:inline">My Location</span>
          </button>
        </div>
      </form>

      {/* Disambiguation / Results Dropdown */}
      {open && (results.length > 0 || error) && (
        <div className="absolute left-0 right-0 mt-2 z-50 rounded-xl bg-[#0D1322] border border-white/15 shadow-2xl overflow-hidden max-h-80 overflow-y-auto">
          {error && (
            <div className="p-3.5 text-xs text-amber-300 bg-amber-500/10 border-b border-white/5">
              {error}
            </div>
          )}
          {results.length > 1 && (
            <div className="px-3.5 py-2 text-[11px] text-zinc-400 bg-white/[0.03] border-b border-white/5">
              Multiple matches found. Please select the right location:
            </div>
          )}
          {results.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => handlePick(loc)}
              className="w-full px-4 py-3 text-left hover:bg-white/10 transition flex items-center justify-between border-b border-white/5 last:border-b-0"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">{loc.name}</div>
                  <div className="text-xs text-zinc-400 truncate">{loc.displayName}</div>
                </div>
              </div>
              <div className="text-right flex-shrink-0 ml-3">
                <div className="text-[10px] font-mono text-zinc-400">
                  {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                </div>
                <div className="text-[10px] text-zinc-500 capitalize">{loc.locationType}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Standalone error outside dropdown */}
      {!open && error && (
        <p className="mt-2 text-xs text-amber-300">{error}</p>
      )}

      {/* Quick Global Cities */}
      {showQuickCities && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 mr-1">Popular cities:</span>
          {POPULAR_GLOBAL_LOCATIONS.map((city) => {
            const isSelected =
              currentLocation &&
              Math.abs(currentLocation.latitude - city.latitude) < 0.05 &&
              Math.abs(currentLocation.longitude - city.longitude) < 0.05;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => handlePick(city)}
                className={`px-2.5 py-1 rounded-full text-[11px] transition border ${
                  isSelected
                    ? "bg-cyan-400/20 border-cyan-400/50 text-cyan-300 font-medium"
                    : "bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
