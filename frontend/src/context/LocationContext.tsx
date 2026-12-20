"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { GlobalLocation } from "@/lib/globalTypes";

const STORAGE_KEY = "vayukavach360_selected_location_v2";

interface LocationContextValue {
  location: GlobalLocation | null;
  setLocation: (loc: GlobalLocation | null) => void;
  clearLocation: () => void;
  hasHydrated: boolean;
}

const LocationContext = createContext<LocationContextValue>({
  location: null,
  setLocation: () => {},
  clearLocation: () => {},
  hasHydrated: false,
});

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocationState] = useState<GlobalLocation | null>(null);
  const [hasHydrated, setHasHydrated] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          typeof parsed.latitude === "number" &&
          typeof parsed.longitude === "number" &&
          typeof parsed.name === "string"
        ) {
          setLocationState(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHasHydrated(true);
    }
  }, []);

  const setLocation = (loc: GlobalLocation | null) => {
    setLocationState(loc);
    try {
      if (loc) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const clearLocation = () => setLocation(null);

  return (
    <LocationContext.Provider value={{ location, setLocation, clearLocation, hasHydrated }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  return useContext(LocationContext);
}
