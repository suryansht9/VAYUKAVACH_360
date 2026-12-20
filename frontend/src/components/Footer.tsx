import Link from "next/link";
import { Shield, ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full border-t border-white/[0.08] bg-[#080A10] text-zinc-400 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-cyan-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-white text-sm tracking-wide">VayuKavach 360</span>
              <span className="text-xs text-zinc-500 block">
                Global Weather Intelligence &amp; Disaster Safety Platform
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link href="/landfall" className="hover:text-cyan-400 transition-colors">
              Landfall Intelligence
            </Link>
            <Link href="/weather-report" className="hover:text-cyan-400 transition-colors">
              Weather &amp; Forecast
            </Link>
            <Link href="/risk-intelligence" className="hover:text-cyan-400 transition-colors">
              48-Hour Risk Intelligence
            </Link>
            <Link href="/disaster-relief-fund" className="hover:text-cyan-400 transition-colors">
              Disaster Relief Fund
            </Link>
            <Link href="/command-center" className="hover:text-cyan-400 transition-colors">
              Command Center
            </Link>
            <Link href="/gee-twin" className="hover:text-cyan-400 transition-colors">
              Flood Analysis
            </Link>
            <Link href="/evacuation" className="hover:text-cyan-400 transition-colors">
              Evacuation Router
            </Link>
            <Link href="/public-data" className="hover:text-cyan-400 transition-colors">
              Open Data
            </Link>
            <Link href="/about" className="hover:text-cyan-400 transition-colors">
              About
            </Link>
            <Link href="/demo" className="hover:text-cyan-400 transition-colors">
              Demo Mode
            </Link>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-zinc-500">
          <p className="max-w-2xl">
            Safety notice: VayuKavach 360 provides open weather forecasts, public disaster feeds, and informational routing. Always follow official warnings and evacuation orders from local authorities.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-cyan-400 flex items-center gap-1"
            >
              <span>Open-Meteo</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://www.gdacs.org/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-cyan-400 flex items-center gap-1"
            >
              <span>GDACS</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://eonet.gsfc.nasa.gov/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-cyan-400 flex items-center gap-1"
            >
              <span>NASA EONET</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://earthquake.usgs.gov/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-cyan-400 flex items-center gap-1"
            >
              <span>USGS</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
