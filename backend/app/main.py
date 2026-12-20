import json
import os
import sys
from pathlib import Path
from typing import Dict, Any, Optional, List
from fastapi import FastAPI, HTTPException, Query, Body
from fastapi.middleware.cors import CORSMiddleware

# Ensure both backend dir and repo root are in sys.path
CURRENT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = CURRENT_DIR.parent
ROOT_DIR = BACKEND_DIR.parent
for p in [str(ROOT_DIR), str(BACKEND_DIR), str(CURRENT_DIR)]:
    if p not in sys.path:
        sys.path.insert(0, p)

try:
    from backend.app.models import (
        AssetVulnerabilityRequest,
        InundationRequest,
        ParametricReleaseRequest,
        FieldPhotoInspectionRequest,
        EvacuationRouteRequest,
        VoiceQueryRequest,
        TTSRequest,
        WeatherLocationRequest
    )
    from backend.app.gemini_reasoner import GeminiVulnerabilityAgent
    from backend.app.gee_inundation_engine import GEEInundationEngine
    from backend.app.parametric_liquidity import ParametricLiquidityEngine
    from backend.app.multi_dialect_tts import MultiDialectBroadcaster
    from backend.app.bigquery_gis import BigQueryGISConnector
    from backend.app.vertex_vision import VertexVisionInspector
    from backend.app.evacuation_router import EvacuationRouterEngine
    from backend.app.dialogflow_voice import DialogflowVoiceAgent
    from backend.app.public_data_imd_isro import PublicDataIntegrationEngine
    from backend.app.weather_gee_service import WeatherGEEService
    from backend.app.predictive_vertex_model import VertexPredictiveModelEngine, VertexPredictiveInferenceRequest
    from backend.app.firebase_sync import FirebaseRealtimeSyncEngine
    from backend.app.disaster_relief_fund import DisasterReliefFundEngine
except ImportError:
    try:
        from app.models import (
            AssetVulnerabilityRequest,
            InundationRequest,
            ParametricReleaseRequest,
            FieldPhotoInspectionRequest,
            EvacuationRouteRequest,
            VoiceQueryRequest,
            TTSRequest,
            WeatherLocationRequest
        )
        from app.gemini_reasoner import GeminiVulnerabilityAgent
        from app.gee_inundation_engine import GEEInundationEngine
        from app.parametric_liquidity import ParametricLiquidityEngine
        from app.multi_dialect_tts import MultiDialectBroadcaster
        from app.bigquery_gis import BigQueryGISConnector
        from app.vertex_vision import VertexVisionInspector
        from app.evacuation_router import EvacuationRouterEngine
        from app.dialogflow_voice import DialogflowVoiceAgent
        from app.public_data_imd_isro import PublicDataIntegrationEngine
        from app.weather_gee_service import WeatherGEEService
        from app.predictive_vertex_model import VertexPredictiveModelEngine, VertexPredictiveInferenceRequest
        from app.firebase_sync import FirebaseRealtimeSyncEngine
        from app.disaster_relief_fund import DisasterReliefFundEngine
    except ImportError:
        from models import (
            AssetVulnerabilityRequest,
            InundationRequest,
            ParametricReleaseRequest,
            FieldPhotoInspectionRequest,
            EvacuationRouteRequest,
            VoiceQueryRequest,
            TTSRequest,
            WeatherLocationRequest
        )
        from gemini_reasoner import GeminiVulnerabilityAgent
        from gee_inundation_engine import GEEInundationEngine
        from parametric_liquidity import ParametricLiquidityEngine
        from multi_dialect_tts import MultiDialectBroadcaster
        from bigquery_gis import BigQueryGISConnector
        from vertex_vision import VertexVisionInspector
        from evacuation_router import EvacuationRouterEngine
        from dialogflow_voice import DialogflowVoiceAgent
        from public_data_imd_isro import PublicDataIntegrationEngine
        from weather_gee_service import WeatherGEEService
        from predictive_vertex_model import VertexPredictiveModelEngine, VertexPredictiveInferenceRequest
        from firebase_sync import FirebaseRealtimeSyncEngine
        from disaster_relief_fund import DisasterReliefFundEngine

app = FastAPI(
    title="VayuKavach 360 API",
    description="Global Weather Intelligence & Disaster Safety Platform backend services.",
    version="3.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize all 7-Pillar engines
gemini_agent = GeminiVulnerabilityAgent()
gee_engine = GEEInundationEngine()
liquidity_engine = ParametricLiquidityEngine()
tts_broadcaster = MultiDialectBroadcaster()
bigquery_gis = BigQueryGISConnector()
vertex_vision = VertexVisionInspector()
evacuation_router = EvacuationRouterEngine()
dialogflow_agent = DialogflowVoiceAgent()
public_data_engine = PublicDataIntegrationEngine()
weather_service = WeatherGEEService()
vertex_predictive = VertexPredictiveModelEngine()
firebase_sync = FirebaseRealtimeSyncEngine()
relief_fund_engine = DisasterReliefFundEngine()

def get_data_file(filename: str) -> str:
    possible_paths = [
        BACKEND_DIR / "data" / filename,
        ROOT_DIR / "backend" / "data" / filename,
        ROOT_DIR / "data" / filename,
    ]
    for p in possible_paths:
        if p.exists():
            return str(p)
    return str(possible_paths[0])

@app.get("/")
def read_root():
    return {
        "system": "VayuKavach 360 — Global Weather Intelligence & Disaster Safety Platform",
        "status": "running",
        "version": "3.0.0",
        "note": "Primary global weather, disaster alerts, elevation screening, and routing are fetched live from Open-Meteo, GDACS, NASA EONET, USGS, OSRM, and OpenStreetMap."
    }

@app.get("/api/v1/tech-stack/audit")
def get_tech_stack_audit():
    """
    Returns honest status of backend modules and external data integrations.
    """
    return {
        "platform": "VayuKavach 360",
        "version": "3.0.0",
        "mode": "global",
        "ml_note": "No trained PyTorch model is bundled in this repository. Analytical physics formulas are clearly labeled as simulations.",
        "data_sources": [
            {"name": "Open-Meteo Forecast API", "type": "forecast", "api_key_required": False},
            {"name": "Open-Meteo Elevation API (Copernicus DEM)", "type": "terrain", "api_key_required": False},
            {"name": "GDACS", "type": "live_alerts", "api_key_required": False},
            {"name": "NASA EONET", "type": "live_events", "api_key_required": False},
            {"name": "USGS Earthquakes", "type": "live_seismic", "api_key_required": False},
            {"name": "OSRM / OpenStreetMap", "type": "routing", "api_key_required": False}
        ]
    }

# --- 1. Generative AI & Agents ---
@app.post("/api/v1/vulnerability/analyze")
def analyze_asset_vulnerability(req: AssetVulnerabilityRequest):
    infra_file = get_data_file("coastal_infrastructure.json")
    if not os.path.exists(infra_file):
        raise HTTPException(status_code=404, detail="Infrastructure dataset missing")
        
    with open(infra_file, "r", encoding="utf-8") as f:
        assets = json.load(f)
        
    target_asset = next((a for a in assets if a["id"] == req.asset_id), None)
    if not target_asset:
        target_asset = assets[0]
        
    report = gemini_agent.analyze_asset_vulnerability(
        asset=target_asset,
        predicted_surge_m=req.predicted_surge_m,
        max_wind_speed_kmh=req.max_wind_speed_kmh
    )
    return report

@app.get("/api/v1/vulnerability/all")
def analyze_all_infrastructure(surge_m: float = 4.2, wind_kmh: float = 213.0):
    infra_file = get_data_file("coastal_infrastructure.json")
    if not os.path.exists(infra_file):
        return []
    with open(infra_file, "r", encoding="utf-8") as f:
        assets = json.load(f)
        
    results = []
    for asset in assets:
        rep = gemini_agent.analyze_asset_vulnerability(asset, predicted_surge_m=surge_m, max_wind_speed_kmh=wind_kmh)
        rep["asset_details"] = asset
        results.append(rep)
    return results

# --- 2. Predictive Modelling (Vertex AI) ---
@app.post("/api/v1/predictive/vertex-model")
def run_vertex_predictive_inference(req: VertexPredictiveInferenceRequest):
    return vertex_predictive.predict_surge_and_wind_decay(req)

# --- 3. Vision & Multimodal (Vertex AI Vision & Gemini) ---
@app.post("/api/v1/vision/inspect-photo")
def inspect_field_photo(req: FieldPhotoInspectionRequest):
    return vertex_vision.analyze_field_photo(
        image_base64=req.image_base64,
        asset_context=req.asset_context or "Coastal Emergency Infrastructure"
    )

# --- 4. Language & Voice (TTS, STT, Translation, Dialogflow) ---
@app.post("/api/v1/tts/broadcast")
def generate_tts_broadcast(req: TTSRequest):
    return tts_broadcaster.generate_broadcast_audio(
        lang_code=req.language,
        custom_text=req.alert_text
    )

@app.post("/api/v1/dialogflow/voice-query")
def process_dialogflow_voice(req: VoiceQueryRequest):
    return dialogflow_agent.process_query(
        user_text=req.user_text,
        language_code=req.language_code or "or"
    )

# --- 5. Geospatial (GEE & Google Maps) ---
@app.get("/api/v1/cyclone-track")
def get_cyclone_track():
    track_file = get_data_file("cyclone_tracks.json")
    if os.path.exists(track_file):
        with open(track_file, "r", encoding="utf-8") as f:
            return json.load(f)
    raise HTTPException(status_code=404, detail="Cyclone track data not found")

@app.get("/api/v1/infrastructure")
def get_infrastructure_assets():
    infra_file = get_data_file("coastal_infrastructure.json")
    if os.path.exists(infra_file):
        with open(infra_file, "r", encoding="utf-8") as f:
            return json.load(f)
    raise HTTPException(status_code=404, detail="Infrastructure data not found")

@app.post("/api/v1/inundation")
def calculate_gee_inundation(req: InundationRequest):
    return gee_engine.calculate_inundation_grid(
        base_latitude=req.latitude,
        base_longitude=req.longitude,
        surge_height_m=req.surge_height_m
    )

@app.post("/api/v1/evacuation/surge-route")
def calculate_surge_route(req: EvacuationRouteRequest):
    return evacuation_router.calculate_surge_aware_route(
        origin_panchayat=req.origin_panchayat or "Paradeep Coastal Village #4",
        origin_lat=req.origin_lat or 20.2684,
        origin_lon=req.origin_lon or 86.6715,
        surge_height_m=req.surge_height_m or 4.2
    )

# --- 6. Data & Backend (BigQuery, Firebase, Parametric Liquidity) ---
@app.get("/api/v1/gis/query-radius")
def query_spatial_assets(lat: float = 20.2684, lon: float = 86.6715, radius_km: float = 150.0):
    return bigquery_gis.query_vulnerable_assets_in_radius(lat, lon, radius_km)

@app.get("/api/v1/firebase/live-sync")
def get_firebase_sync_status():
    return firebase_sync.get_firebase_status()

@app.get("/api/v1/liquidity/summary")
def get_liquidity_summary():
    return liquidity_engine.get_summary()

@app.post("/api/v1/liquidity/authorize")
def authorize_parametric_release(req: ParametricReleaseRequest):
    return liquidity_engine.authorize_grant(
        panchayat_name=req.panchayat_name,
        district=req.district,
        affected_population=req.affected_population,
        predicted_surge_m=req.predicted_surge_m,
        trigger_threshold_m=req.trigger_threshold_m
    )

# --- 7. Public Data & Live 48h Weather ---
@app.get("/api/v1/public-data/imd-bulletin")
def get_imd_bulletin():
    return public_data_engine.get_imd_bulletin()

@app.get("/api/v1/public-data/isro-bhuvan")
def get_isro_bhuvan():
    return public_data_engine.get_isro_bhuvan_geospatial()

@app.get("/api/v1/public-data/fao-who")
def get_fao_who_data():
    return public_data_engine.get_fao_who_data()

@app.post("/api/v1/weather/location-report")
def get_location_weather_report(req: WeatherLocationRequest):
    return weather_service.get_weather_report(
        location_query=req.location_query,
        latitude=req.latitude,
        longitude=req.longitude,
        predicted_surge_m=req.surge_height_m or 4.2
    )

# --- 8. Global Disaster Relief Funding & Fund Management (Demo / Prototype Workflow) ---
@app.get("/api/v1/relief-fund/dashboard")
def get_relief_fund_dashboard():
    return relief_fund_engine.get_dashboard()

@app.get("/api/v1/relief-fund/transparency")
def get_relief_fund_transparency():
    return relief_fund_engine.get_transparency_portal()

@app.post("/api/v1/relief-fund/organizations")
def register_relief_organization(payload: Dict[str, Any] = Body(...)):
    try:
        return relief_fund_engine.register_organization(payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=f"Missing required field: {exc}")

@app.post("/api/v1/relief-fund/organizations/{org_id}/verify")
def verify_relief_organization(org_id: str, payload: Dict[str, Any] = Body(...)):
    try:
        return relief_fund_engine.verify_organization(
            org_id=org_id,
            status=str(payload.get("status", "UNDER_VERIFICATION")),
            reviewer_name=str(payload.get("reviewer_name", "Compliance Reviewer")),
            reviewer_role=str(payload.get("reviewer_role", "PUBLIC_VIEWER")),
            notes=str(payload.get("notes", "")),
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

@app.post("/api/v1/relief-fund/commitments")
def create_relief_commitment(payload: Dict[str, Any] = Body(...)):
    try:
        return relief_fund_engine.create_commitment(payload)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

@app.post("/api/v1/relief-fund/commitments/{commitment_id}/receipt")
def record_relief_receipt_demo(commitment_id: str, payload: Dict[str, Any] = Body(...)):
    try:
        return relief_fund_engine.record_receipt_demo(
            commitment_id=commitment_id,
            amount=float(payload.get("amount", 0)),
            actor_name=str(payload.get("actor_name", "Partner Escrow Officer")),
            actor_role=str(payload.get("actor_role", "PUBLIC_VIEWER")),
            reference=str(payload.get("reference", "DEMO-ESCROW-RECEIPT")),
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

@app.post("/api/v1/relief-fund/allocations")
def create_relief_allocation(payload: Dict[str, Any] = Body(...)):
    try:
        return relief_fund_engine.create_allocation(payload)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

@app.post("/api/v1/relief-fund/release-requests")
def create_relief_release_request(payload: Dict[str, Any] = Body(...)):
    try:
        return relief_fund_engine.create_release_request(payload)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

@app.post("/api/v1/relief-fund/release-requests/{request_id}/action")
def act_on_relief_release_request(request_id: str, payload: Dict[str, Any] = Body(...)):
    try:
        return relief_fund_engine.act_on_release_request(
            request_id=request_id,
            action=str(payload.get("action", "")),
            actor_name=str(payload.get("actor_name", "Authorized Officer")),
            actor_role=str(payload.get("actor_role", "PUBLIC_VIEWER")),
            note=str(payload.get("note", "")),
            partner_institution=payload.get("partner_institution"),
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

@app.post("/api/v1/relief-fund/reset-demo")
def reset_relief_fund_demo(payload: Dict[str, Any] = Body(...)):
    try:
        return relief_fund_engine.reset_demo_data(actor_role=str(payload.get("actor_role", "PUBLIC_VIEWER")))
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
