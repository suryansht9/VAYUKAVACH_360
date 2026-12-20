# VayuKavach 360

**Global Weather Intelligence & Disaster Safety Platform**

> Know the Weather. Understand the Risk. Stay Safe.

VayuKavach 360 is an independent, global platform for checking live weather, 48-hour and 7-day forecasts, active natural disasters, terrain elevation exposure simulations, nearby emergency facilities, and road routes worldwide.

## Key Features

- **Global Location Search**: Search any city, town, village, region, country, or `latitude, longitude` worldwide, or use your browser GPS location. Multiple matches are shown for selection.
- **Shared Location Context**: Selecting a location updates Weather & Forecast, Command Center, Flood & Terrain Analysis, Evacuation Router, and the Safety Assistant consistently.
- **Live 3D Global Disaster Globe**: Displays verified active events from **GDACS**, **NASA EONET**, and **USGS Earthquakes** with clickable event details and category filters. No fake markers are generated.
- **Global Weather & Forecast (`/weather-report`)**:
  - Current weather (temperature, feels like, condition, humidity, wind speed & direction, gusts, pressure, rainfall, visibility).
  - Next 48 hours hourly forecast.
  - 7-day daily forecast.
  - Weather-based risk check (clearly separated from official government warnings).
  - Nearby active disaster events within 600 km.
- **Global Disaster Command Center (`/command-center`)**:
  - Active global event overview with type, severity, and country/keyword filters.
  - Local weather and risk summary for the selected location.
  - Country-appropriate emergency numbers where verified.
  - Live data provider status and latency.
- **Global Flood & Terrain Analysis (`/gee-twin`)**:
  - Fetches real elevation data from **Open-Meteo Elevation API (Copernicus DEM)** for any location worldwide.
  - Interactive hypothetical water-level simulation, clearly labeled as a simulation (not an official flood forecast) with explicit model limitations.
- **Global Emergency & Evacuation Router (`/evacuation`)**:
  - Queries **OpenStreetMap Overpass API** for nearby hospitals, shelters, fire stations, and police stations (never invents beds or phone numbers).
  - Computes real road routes using **OSRM** with distance, estimated time, and alternatives on a Leaflet map.
  - Always displays safety notices stating routes never override official evacuation orders.
- **Global Open Weather & Disaster Data (`/public-data`)**:
  - Searchable, filterable directory of verified global data providers (Open-Meteo, Copernicus, GDACS, NASA EONET, USGS, OSRM, OpenStreetMap, NOAA/NHC, ECMWF, IMD, ISRO Bhuvan, IBTrACS).
  - Distinguishes `LIVE`, `FORECAST`, `HISTORICAL`, `TERRAIN`, and `ROUTING` datasets.
  - Live reachability checks and JSON export.
- **Multilingual Safety Assistant**:
  - Location-aware text & read-aloud assistant supporting English, Hindi, Odia, Bengali, Telugu, Spanish, and French.

## Architecture

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Three.js, Leaflet.
- **Backend (Optional)**: FastAPI (`backend/app/main.py`) with CORS enabled and Docker support.
- **Live Browser APIs (no API keys required)**:
  - Open-Meteo Geocoding API
  - Open-Meteo Forecast API
  - Open-Meteo Elevation API (Copernicus DEM)
  - GDACS Event List API
  - NASA EONET v3 API
  - USGS Earthquake GeoJSON Feed
  - OpenStreetMap Nominatim (reverse geocoding) & Overpass API (nearby facilities)
  - Project OSRM (road routing)

## Local Development

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### Backend (Optional)

```bash
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --reload --port 8000
```

## Safety & Accuracy Notice

- Weather forecasts, elevation simulations, and road routes are informational and **never** replace official government warnings or evacuation orders.
- Historical reanalysis datasets (such as ERA5 or IBTrACS) are labeled separately from live observations and forecasts.
- No trained PyTorch/TensorFlow model is bundled in this repository.
