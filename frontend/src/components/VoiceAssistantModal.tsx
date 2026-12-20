"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Mic,
  Send,
  Volume2,
  X,
  VolumeX,
  MapPin,
} from "lucide-react";
import { useLocation } from "@/context/LocationContext";
import { fetchGlobalDisasters, fetchGlobalWeather } from "@/lib/globalDataService";
import { getEmergencyContacts, haversineDistanceKm } from "@/lib/locationService";

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  lang: string;
  timestamp: string;
}

const LANGUAGES = [
  { code: "en-US", label: "English" },
  { code: "hi-IN", label: "Hindi (हिन्दी)" },
  { code: "or-IN", label: "Odia (ଓଡ଼ିଆ)" },
  { code: "bn-IN", label: "Bengali (বাংলা)" },
  { code: "te-IN", label: "Telugu (తెలుగు)" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
];

export function VoiceAssistantModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { location } = useLocation();
  const [queryText, setQueryText] = useState("");
  const [selectedLang, setSelectedLang] = useState("en-US");
  const [loading, setLoading] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      lang: "en-US",
      text: "Hi! I am your VayuKavach 360 safety assistant. Ask me about current weather, rain forecast, nearby alerts, or emergency numbers for your selected location. Note: I share informational updates, never official emergency orders.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen, loading]);

  useEffect(() => {
    if (!isOpen && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const speak = (msg: ChatMessage) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(msg.text);
    u.lang = msg.lang;
    u.onend = () => setSpeakingId(null);
    u.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(u);
  };

  const handleAsk = async (raw: string) => {
    const q = raw.trim();
    if (!q || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      lang: selectedLang,
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setQueryText("");
    setLoading(true);

    try {
      const lower = q.toLowerCase();
      let reply = "";

      if (lower.includes("emergency") || lower.includes("helpline") || lower.includes("phone") || lower.includes("number")) {
        const em = getEmergencyContacts(location?.countryCode, location?.country);
        reply = location
          ? `For ${em.country}, the general emergency number is ${em.general}. ${em.note}`
          : "Please select a location first so I can show the emergency numbers for your country. In many countries, 112 reaches emergency services.";
      } else if (!location) {
        reply = "No location is selected yet. Please search for any city on the Home or Weather page (or use My Location), then ask me again for live weather and alerts.";
      } else if (lower.includes("alert") || lower.includes("disaster") || lower.includes("storm") || lower.includes("cyclone") || lower.includes("flood")) {
        const res = await fetchGlobalDisasters();
        const close = res.events
          .map((ev) => ({
            ...ev,
            distanceKm: haversineDistanceKm(location.latitude, location.longitude, ev.latitude, ev.longitude),
          }))
          .filter((ev) => ev.distanceKm <= 500)
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 3);
        if (close.length === 0) {
          reply = `I found no active disaster events within 500 km of ${location.name} in GDACS, NASA EONET, or USGS right now. Still check your local official weather service.`;
        } else {
          reply = `Near ${location.name}, I found ${close.length} active event(s): ` +
            close.map((e) => `${e.name} (${e.distanceKm} km away, source: ${e.source})`).join("; ") +
            ". Please follow official local instructions.";
        }
      } else {
        const w = await fetchGlobalWeather(location);
        reply = `Right now in ${w.location.name}, it is ${w.current.temperatureC}°C with ${w.current.condition.toLowerCase()}. Wind is ${w.current.windSpeedKmh} km/h and humidity is ${w.current.humidityPct}%. Over the next 48 hours, peak forecast rainfall is ${w.riskSummary.rainPeakMm} mm/hr and peak wind is ${w.riskSummary.windPeakKmh} km/h. ${w.riskSummary.headline} (Source: Open-Meteo)`;
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        sender: "assistant",
        lang: selectedLang,
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: "assistant",
          lang: selectedLang,
          text: "I could not load live data right now. Please try again in a moment.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-2xl h-[600px] max-h-[90vh] bg-[#0B0F1A] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Mic className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">
                Global Weather &amp; Safety Assistant
              </h2>
              <p className="text-[11px] text-zinc-400 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-cyan-400" />
                {location ? location.displayName : "No location selected"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[#0D1322] border border-white/10 text-xs text-white"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick prompts */}
        <div className="px-5 py-2.5 border-b border-white/5 flex flex-wrap gap-1.5 bg-white/[0.02]">
          {[
            "Current weather",
            "Rain forecast",
            "Nearby alerts",
            "Emergency numbers",
          ].map((p) => (
            <button
              key={p}
              onClick={() => handleAsk(p)}
              className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-zinc-200"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-1.5 ${
                  m.sender === "user"
                    ? "bg-cyan-400 text-slate-950 font-medium"
                    : "bg-white/5 border border-white/10 text-zinc-200"
                }`}
              >
                <p>{m.text}</p>
                <div className="flex items-center justify-between gap-3 pt-0.5 opacity-75 text-[10px]">
                  <span>{m.timestamp}</span>
                  {m.sender === "assistant" && (
                    <button
                      onClick={() => speak(m)}
                      className="inline-flex items-center gap-1 hover:text-cyan-300"
                    >
                      {speakingId === m.id ? (
                        <>
                          <VolumeX className="w-3 h-3" /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3" /> Read aloud
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {loading && <div className="text-xs text-zinc-400">Checking live data...</div>}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(queryText);
          }}
          className="p-4 border-t border-white/10 flex gap-2"
        >
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Ask about weather, rain, alerts, or emergency numbers..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0D1322] border border-white/15 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/50"
          />
          <button
            type="submit"
            disabled={loading || !queryText.trim()}
            className="px-4 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs hover:bg-cyan-300 disabled:opacity-50 flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
