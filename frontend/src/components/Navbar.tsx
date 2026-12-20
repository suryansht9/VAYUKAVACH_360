"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield,
  Activity,
  Globe,
  Navigation,
  Database,
  Mic,
  Compass,
  MapPin,
  Menu,
  X,
  Wind,
  Info,
  PlayCircle,
  Wallet,
  CloudLightning,
} from "lucide-react";
import { VoiceAssistantModal } from "@/components/VoiceAssistantModal";
import { useLocation } from "@/context/LocationContext";

export function Navbar() {
  const pathname = usePathname();
  const { location } = useLocation();
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { href: "/", label: "Home", icon: Globe },
    { href: "/landfall", label: "Landfall", icon: Wind },
    { href: "/command-center", label: "Command", icon: Shield },
    { href: "/weather-report", label: "Weather", icon: Compass },
    { href: "/risk-intelligence", label: "48h Risk", icon: CloudLightning },
    { href: "/gee-twin", label: "Flood", icon: Activity },
    { href: "/evacuation", label: "Evacuation", icon: Navigation },
    { href: "/disaster-relief-fund", label: "Relief Fund", icon: Wallet },
    { href: "/public-data", label: "Open Data", icon: Database },
    { href: "/about", label: "About", icon: Info },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#080A10]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <Link href="/" className="flex items-center space-x-2.5 group flex-shrink-0">
            <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-cyan-400 group-hover:border-cyan-400/40 transition-colors">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-base tracking-tight text-white">VayuKavach</span>
                <span className="px-1.5 py-0.2 text-[9px] font-mono font-bold bg-white/10 text-cyan-400 border border-white/10 rounded">
                  360
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 tracking-tight hidden sm:block">
                Global Weather & Safety
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1 bg-[#0D111C] p-1 rounded-xl border border-white/[0.08]">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={true}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-white/10 text-white shadow-sm"
                      : "text-zinc-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-cyan-400" : "text-zinc-400"}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center space-x-2">
            {location && (
              <Link
                href="/weather-report"
                className="hidden md:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 hover:border-cyan-400/40 transition max-w-[160px]"
                title={location.displayName}
              >
                <MapPin className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                <span className="truncate">{location.name}</span>
              </Link>
            )}

            <Link
              href="/demo"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-cyan-400/15 text-cyan-300 border border-cyan-400/30 text-xs font-medium hover:bg-cyan-400/25 transition-all"
              title="Open 5-Minute Startup Demo Mode"
            >
              <PlayCircle className="w-3.5 h-3.5 text-cyan-400" />
              <span>Demo</span>
            </Link>

            <button
              onClick={() => setIsVoiceOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/20 text-xs font-medium hover:bg-amber-500/20 transition-all flex items-center space-x-1.5"
              title="Open Multilingual Safety Assistant"
            >
              <Mic className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Assistant</span>
            </button>

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-zinc-300 hover:text-white"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-white/[0.08] bg-[#080A10] px-4 py-3 space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-sm font-medium ${
                    isActive
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-cyan-400" : "text-zinc-400"}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
            {location && (
              <div className="pt-2 mt-2 border-t border-white/10 px-3 py-1.5 text-xs text-zinc-400 flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                <span className="truncate">Selected: {location.displayName}</span>
              </div>
            )}
          </div>
        )}
      </header>

      <VoiceAssistantModal isOpen={isVoiceOpen} onClose={() => setIsVoiceOpen(false)} />
    </>
  );
}
