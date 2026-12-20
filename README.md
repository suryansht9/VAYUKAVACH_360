# VayuKavach 360

**Global Weather Intelligence, Landfall Prediction & Disaster Safety Platform**

Live Website: https://vayukavach-360-six.vercel.app/

VayuKavach 360 is a student-built global weather and disaster safety platform designed to answer five simple questions for anyone around the world:

1. **What** disaster is happening or likely to happen?
2. **Where** could it happen?
3. **When** could it happen?
4. **How serious** could the impact be?
5. **What should people do** to stay safe?

---

## Key Features & Honest Status

| Feature | Route | Status | Data Source |
| :--- | :--- | :--- | :--- |
| **Interactive 3D Earth & Live Warning Feed** | `/` | **Working** | GDACS, NASA EONET, USGS Earthquakes |
| **Landfall Intelligence (Live Feed)** | `/landfall` | **Partially Working** | GDACS, NASA EONET |
| **Landfall Replay (Sample Scenario)** | `/landfall` | **Demonstration Only** | Local `cyclone_tracks.json` (clearly labeled) |
| **Global Weather & Forecast (48h / 7d)** | `/weather-report` | **Working** | Open-Meteo Forecast API |
| **Global Disaster Command Center** | `/command-center` | **Working** | GDACS, NASA EONET, USGS, Open-Meteo |
| **Flood & Terrain Elevation Screening** | `/gee-twin` | **Partially Working** | Open-Meteo Elevation API (Copernicus DEM ~90m) |
| **Evacuation Route Assistant** | `/evacuation` | **Partially Working** | OpenStreetMap Overpass & OSRM |
| **Open Data Portal** | `/public-data` | **Working** | Live provider health & catalog |
| **About Platform** | `/about` | **Working** | Project vision, tech guide & status table |
| **5-Minute Startup Demo Mode** | `/demo` | **Working** | Step-by-step judge walkthrough & scripts |
| **Government Emergency Broadcasts (SMS)** | — | **Requires Official Permission** | Needs agency partnerships |

---

## How to Run Locally

### Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

### Build for Production
```bash
cd frontend
npm run build
npm start
```

### Optional Backend (Python / FastAPI)
```bash
pip install -r requirements.txt
python run_backend.py
```

---

## How to Explain VayuKavach 360 to Judges (Simple Script)

1. **Opening (30s):** *"VayuKavach 360 answers five simple questions: what disaster is happening, where, when, how serious it is, and what people should do. Here is our rotating 3D Earth showing real public alerts from GDACS, NASA EONET, and USGS — with zero fake live disasters."*
2. **Landfall Intelligence (1.5m):** *"Our main highlight is Landfall Intelligence. It shows active cyclones, forecast uncertainty circles, and strictly separates **Forecast**, **Automated Detection**, and **Official Confirmation**. When no live storm track is active, we show a clearly labeled Simulated Demo Replay."*
3. **Weather & Flood (1m):** *"Using our shared global location search, anyone can check live weather and 48-hour forecasts in any country via Open-Meteo, or screen low-lying terrain using real Copernicus DEM ground heights."*
4. **Evacuation Assistance (45s):** *"We map nearby hospitals and shelters and compute real driving routes with OpenStreetMap and OSRM. Because live road closures aren't always public, we use honest labels and remind people to follow official orders."*
5. **Close (45s):** *"Every module includes an 'Explain This Feature' button in simple English, and our Open Data Portal shows exact sources and timestamps. Our next roadmap steps are official agency forecast cones and real-time road closure feeds."*

---

## Limitations & Safety Notice

- **Earthquakes** cannot be predicted in advance. All earthquake markers show **detected activity** only.
- **Flood & Terrain Analysis** is a simple elevation screening simulation. It does not model river flow, drainage, tides, or levees.
- **Evacuation Routes** do not include live road closures or verified shelter capacity. During an active emergency, always follow instructions from local emergency authorities.
- **Forecasts** always include uncertainty and are not replacements for official national weather warnings.
