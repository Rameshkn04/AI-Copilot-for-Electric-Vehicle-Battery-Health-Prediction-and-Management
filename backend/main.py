from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Any, Dict, List, Optional
from pathlib import Path
import pandas as pd
import numpy as np
import joblib
import os
import sqlite3
from database import db

# -------------------------------------------------
# 🧠 FastAPI App Setup
# -------------------------------------------------
app = FastAPI(title="EV Battery Copilot API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # change to frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------------------------
# 🗂️ Static Data Path Setup
# -------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data" / "nasa"
MODEL_DIR = BASE_DIR / "models"

os.makedirs(DATA_DIR, exist_ok=True)

# -------------------------------------------------
# ⚙️ Load Trained ML Models
# -------------------------------------------------
# -------------------------------------------------
# ⚙️ Lazy Load ML Models (Fast Startup)
# -------------------------------------------------
soc_model = None
soh_model = None

def load_models():
    """Load SOC and SOH models only once when first needed."""
    global soc_model, soh_model
    if soc_model is None or soh_model is None:
        try:
            from joblib import load
            soc_model = load(MODEL_DIR / "soc_model.pkl")
            soh_model = load(MODEL_DIR / "soh_model.pkl")
            print("✅ SOC & SOH models loaded successfully (lazy)")
        except Exception as e:
            print(f"⚠️ Could not load models: {e}")


# -------------------------------------------------
# ⚡ Cached Dataset Loader
# -------------------------------------------------
_cached_df = None

def get_cached_data():
    """Load the dataset once and reuse it."""
    global _cached_df
    if _cached_df is None:
        print("📂 Loading EVBatteryData.csv into memory...")
        _cached_df = pd.read_csv(DATA_PATH)
        print(f"✅ Loaded {_cached_df.shape[0]} rows from EVBatteryData.csv")
    return _cached_df


# -------------------------------------------------
# 📊 Pydantic Schemas
# -------------------------------------------------
class TelemetryItem(BaseModel):
    vehicle_id: str
    timestamp: float
    voltage_v: float
    current_a: float
    temperature_c: float
    state_of_charge: float
    state_of_health: Optional[float] = None

class TelemetryList(BaseModel):
    telemetry: List[TelemetryItem]

class AgentRequest(BaseModel):
    user_input: str
    context: Optional[Dict[str, Any]] = None

class PredictRequest(BaseModel):
    telemetry: Optional[List[Dict[str, Any]]] = None
    csv_file_id: Optional[str] = None

class IngestRequest(BaseModel):
    title: str
    content: str
    category: Optional[str] = "general"
    tags: Optional[List[str]] = []

# -------------------------------------------------
# 🤖 Agent Endpoint
# -------------------------------------------------
@app.post("/battery/agent")
async def battery_agent(req: AgentRequest):
    user = req.user_input
    response_text = f"Echo: {user}"
    db.add_chat_history(user_input=user, agent_response=response_text, task_type="echo", context=req.context)
    return {"response": response_text}

# -------------------------------------------------
# 🔋 Telemetry Prediction (Manual Input)
# -------------------------------------------------
@app.post("/battery/predict")
async def battery_predict(req: PredictRequest):
    if not req.telemetry:
        raise HTTPException(status_code=400, detail="Telemetry list is empty")

    last = req.telemetry[-1]
    soc = float(last.get("state_of_charge", 0))
    soh = float(last.get("state_of_health", 1.0))
    range_km = max(0.0, soh * soc * 400)

    preds = {
        "soc_next": max(0.0, soc - 0.01),
        "soh_next": soh,
        "range_km": range_km,
        "confidence": 0.5
    }

    telemetry_id = db.add_telemetry(last)
    db.add_prediction(telemetry_id, preds, confidence=preds["confidence"])

    return {"features": last, "predictions": preds}

# -------------------------------------------------
# 📁 Save NASA Telemetry
# -------------------------------------------------
@app.post("/battery/nasa/save")
def save_nasa_data(data: TelemetryList):
    if not data.telemetry:
        raise HTTPException(status_code=400, detail="No telemetry data provided")

    vehicle_id = data.telemetry[0].vehicle_id

    # Delete existing data for vehicle
    with sqlite3.connect(db.db_path) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            DELETE FROM predictions 
            WHERE telemetry_id IN (SELECT id FROM telemetry WHERE vehicle_id = ?)
        """, (vehicle_id,))
        cursor.execute("DELETE FROM telemetry WHERE vehicle_id = ?", (vehicle_id,))
        conn.commit()

    # Insert new telemetry
    saved_ids = []
    for row in data.telemetry:
        telemetry_dict = row.dict()
        telemetry_id = db.add_telemetry(telemetry_dict)
        saved_ids.append(telemetry_id)

    return {"status": "ok", "message": f"Replaced data for {vehicle_id}", "saved_ids": saved_ids}

# -------------------------------------------------
# 🧩 NASA ML Prediction Endpoint
# -------------------------------------------------

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import joblib
import os
import numpy as np

app = FastAPI(title="EV Battery Copilot API")

# Allow frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# Define your dataset and model directories
BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data1" / "EVBatteryData.csv"
MODEL_DIR = BASE_DIR / "models"

# Load your trained models
soc_model = joblib.load(MODEL_DIR / "soc_model.pkl")
soh_model = joblib.load(MODEL_DIR / "soh_model.pkl")



@app.get("/battery/nasa/predict")
def predict_from_combined_csv():
    """Predict battery metrics from the combined EVBatteryData.csv"""
    try:
        df = get_cached_data().copy()

        # Convert all possible numeric columns
        numeric_cols = ["Voltage_measured", "Current_measured", "Temperature_measured",
                        "Battery_impedance", "Current_ratio"]
        df[numeric_cols] = df[numeric_cols].apply(pd.to_numeric, errors="coerce")

        # Drop rows where all numeric values are missing
        df = df.dropna(subset=numeric_cols, how="all")

        if df.empty:
            return {"error": "Dataset has no valid numeric rows"}

        # Fill NaNs with column means
        for col in numeric_cols:
            df[col] = df[col].fillna(df[col].mean())

        # Prepare averaged feature input for model
        features = df[numeric_cols].mean().values.reshape(1, -1)

        # Predict SOC and SOH using trained models
        soc_pred = float(soc_model.predict(features)[0])
        soh_pred = float(soh_model.predict(features)[0])

        # Compute derived values
        range_km = round(soc_pred * soh_pred * 300)
        remaining_life = int(max(0, (soh_pred - 0.6) * 1000))
        avg_voltage = df["Voltage_measured"].mean()
        avg_temp = df["Temperature_measured"].mean()

        # Generate multi-timeframe predictions
        predictions = {
            "1h": {"soc_next": soc_pred, "soh_next": soh_pred, "range_km": range_km,
                   "remaining_useful_life_days": remaining_life, "confidence": 0.95},
            "24h": {"soc_next": max(0, soc_pred - 0.02), "soh_next": max(0.5, soh_pred - 0.01),
                    "range_km": range_km - 5, "remaining_useful_life_days": remaining_life - 10, "confidence": 0.93},
            "7d": {"soc_next": max(0, soc_pred - 0.05), "soh_next": max(0.5, soh_pred - 0.03),
                   "range_km": range_km - 15, "remaining_useful_life_days": remaining_life - 25, "confidence": 0.9},
            "30d": {"soc_next": max(0, soc_pred - 0.1), "soh_next": max(0.5, soh_pred - 0.06),
                    "range_km": range_km - 25, "remaining_useful_life_days": remaining_life - 50, "confidence": 0.88},
            "avgVoltage": avg_voltage,
            "avgTemp": avg_temp
        }

        return {"file_id": "EVBatteryData", "predictions": predictions}

    except Exception as e:
        return {"error": str(e)}




# -------------------------------------------------
# 🧹 Manual Data Clear Endpoint
# -------------------------------------------------
@app.delete("/battery/nasa/clear")
def clear_nasa_data(vehicle_id: str = Query(..., description="Vehicle ID to delete data for")):
    try:
        with sqlite3.connect(db.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                DELETE FROM predictions 
                WHERE telemetry_id IN (SELECT id FROM telemetry WHERE vehicle_id = ?)
            """, (vehicle_id,))
            cursor.execute("DELETE FROM telemetry WHERE vehicle_id = ?", (vehicle_id,))
            conn.commit()
        return {"status": "ok", "message": f"Data cleared for {vehicle_id}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting data: {e}")

# -------------------------------------------------
# 🗺️ Trip Planning Utilities
# -------------------------------------------------
def haversine(lat1, lon1, lat2, lon2):
    from math import radians, sin, cos, sqrt, atan2
    R = 6371.0
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = sin(dlat / 2)**2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2)**2
    return R * 2 * atan2(sqrt(a), sqrt(1 - a))
def point_to_line_distance_km(point, line_start, line_end):
    """
    Calculates the perpendicular distance (in km) between a station (point)
    and the straight line joining origin → destination.
    """
    from math import radians, cos, sqrt

    # Convert lat/lon to radians
    lat1, lon1 = map(radians, [line_start["lat"], line_start["lon"]])
    lat2, lon2 = map(radians, [line_end["lat"], line_end["lon"]])
    lat3, lon3 = map(radians, [point["lat"], point["lon"]])

    # Earth radius
    R = 6371.0

    # Approximate coordinates onto flat plane
    x1, y1 = R * lon1 * cos((lat1 + lat2) / 2), R * lat1
    x2, y2 = R * lon2 * cos((lat1 + lat2) / 2), R * lat2
    x3, y3 = R * lon3 * cos((lat1 + lat2) / 2), R * lat3

    dx, dy = x2 - x1, y2 - y1
    if dx == dy == 0:
        return sqrt((x3 - x1) ** 2 + (y3 - y1) ** 2)

    # Projection to closest point on line segment
    t = max(0, min(1, ((x3 - x1) * dx + (y3 - y1) * dy) / (dx * dx + dy * dy)))
    x_closest, y_closest = x1 + t * dx, y1 + t * dy

    # Distance between station and that closest point
    return sqrt((x3 - x_closest) ** 2 + (y3 - y_closest) ** 2)


# -------------------------------------------------
# 🗺️ Trip Planning with Charging Stops
# -------------------------------------------------
class TripWithStopsRequest(BaseModel):
    vehicle_id: str
    trip_distance_km: float
    start_lat: float
    start_lon: float
    end_lat: float
    end_lon: float
@app.post("/api/trip/plan_with_stops")
def trip_plan_with_stops(request: dict):
    """
    Plan a trip between origin and destination with charging stops,
    based on the vehicle's range, SOC, and available charging stations.
    """
    try:
        # Extract parameters
        vehicle_id = request.get("vehicle_id")
        start_lat = request.get("start_lat")
        start_lon = request.get("start_lon")
        end_lat = request.get("end_lat")
        end_lon = request.get("end_lon")

        if not vehicle_id or None in [start_lat, start_lon, end_lat, end_lon]:
            raise HTTPException(status_code=400, detail="Missing required parameters")

        # Calculate trip distance using Haversine formula
        distance_km = haversine(start_lat, start_lon, end_lat, end_lon)

        # Retrieve vehicle info
        vehicle = db.get_vehicle(vehicle_id)
        if not vehicle:
            raise HTTPException(status_code=404, detail=f"Vehicle {vehicle_id} not found. Please register first.")

        brand = vehicle.get("brand", "Unknown")
        model = vehicle.get("model", "")
        max_range_km = float(vehicle.get("max_range_km", 300))
        battery_capacity = float(vehicle.get("battery_capacity", 50))

        # Retrieve telemetry for SOC & SOH
        telemetry = db.get_telemetry(vehicle_id=vehicle_id, limit=1)
        if telemetry:
            soc = telemetry[0].get("state_of_charge", 80) / 100
            soh = telemetry[0].get("state_of_health", 1.0)
        else:
            soc, soh = 1.0, 1.0  # defaults

        usable_range = max_range_km * soc * soh

        # Retrieve charging stations
        stations = db.get_charging_stations()
        if not stations:
            raise HTTPException(status_code=404, detail="No charging stations found in database")

        # ✅ If trip can be completed without charging
        stops = []
        if distance_km <= usable_range:
            return {
                "can_complete_trip": True,
                "total_distance_km": round(distance_km, 2),
                "estimated_range_km": round(usable_range, 2),
                "suggested_stops": stops,
                "vehicle": {
                    "vehicle_id": vehicle_id,
                    "brand": brand,
                    "model": model,
                    "battery_capacity": battery_capacity,
                    "max_range_km": max_range_km
                },
                "message": f"Trip planned successfully for {brand} {model}. No charging stops required."
            }

        # ✅ Otherwise, find reachable charging stations dynamically
        current_lat, current_lon = start_lat, start_lon
        remaining_distance = distance_km

        while remaining_distance > usable_range:
            # Find all reachable stations within usable range
            # ✅ Filter stations that are both reachable and near the travel corridor
            MAX_CORRIDOR_DISTANCE_KM = 20  # chargers within ±20 km of the route line

            reachable = []
            for s in stations:
                distance_to_route = point_to_line_distance_km(
                    {"lat": s["latitude"], "lon": s["longitude"]},
                    {"lat": start_lat, "lon": start_lon},
                    {"lat": end_lat, "lon": end_lon},
                )

                # must be within usable range *and* close to the route
                RANGE_BUFFER = 1.25  # 25% tolerance buffer for long-distance planning
                MAX_CORRIDOR_DISTANCE_KM = 20  # stay near main highway

                reachable = []
                for s in stations:
                    distance_to_route = point_to_line_distance_km(
                        {"lat": s["latitude"], "lon": s["longitude"]},
                        {"lat": start_lat, "lon": start_lon},
                        {"lat": end_lat, "lon": end_lon},
                    )

                    # ✅ Allow stations up to 25% beyond usable range, and near route
                    if (
                        haversine(current_lat, current_lon, s["latitude"], s["longitude"]) <= usable_range * RANGE_BUFFER
                        and distance_to_route <= MAX_CORRIDOR_DISTANCE_KM
                    ):
                        reachable.append(s)


            if not reachable:
                # ✅ Suggest the closest charger along the route line (even if beyond range)
                next_stop = min(
                    stations,
                    key=lambda s: point_to_line_distance_km(
                        {"lat": s["latitude"], "lon": s["longitude"]},
                        {"lat": start_lat, "lon": start_lon},
                        {"lat": end_lat, "lon": end_lon},
                    ),
                )

                stops.append({
                    "name": f"⚠️ Out of range! Next charger: {next_stop['name']}",
                    "latitude": next_stop["latitude"],
                    "longitude": next_stop["longitude"],
                    "connector_type": next_stop["connector_type"],
                    "city": next_stop.get("city"),
                    "state": next_stop.get("state"),
                    "soc_at_arrival": 0,
                    "estimated_range_km": 0,
                })
                break


            # Choose the closest next station
            next_stop = min(
                reachable,
                key=lambda s: haversine(current_lat, current_lon, s["latitude"], s["longitude"])
            )

            distance_to_stop = haversine(current_lat, current_lon, next_stop["latitude"], next_stop["longitude"])
            soc_after = max(0, soc - (distance_to_stop / max_range_km))
            est_range_after = soc_after * max_range_km

            stops.append({
                "name": next_stop["name"],
                "latitude": next_stop["latitude"],
                "longitude": next_stop["longitude"],
                "connector_type": next_stop["connector_type"],
                "city": next_stop.get("city"),
                "state": next_stop.get("state"),
                "soc_at_arrival": round(soc_after * 100, 1),
                "estimated_range_km": round(est_range_after, 1)
            })

            # Move forward
            current_lat, current_lon = next_stop["latitude"], next_stop["longitude"]
            remaining_distance = haversine(current_lat, current_lon, end_lat, end_lon)
            soc = soc_after
            stations.remove(next_stop)

        return {
            "can_complete_trip": True,
            "total_distance_km": round(distance_km, 2),
            "estimated_range_km": round(usable_range, 2),
            "vehicle": {
                "vehicle_id": vehicle_id,
                "brand": brand,
                "model": model,
                "battery_capacity": battery_capacity,
                "max_range_km": max_range_km
            },
            "suggested_stops": stops,
            "message": f"Trip planned successfully for {brand} {model} with {len(stops)} charging stop(s)."
        }

    except Exception as e:
        print("Trip planning failed:", e)
        raise HTTPException(status_code=500, detail=f"Trip planning failed: {e}")


# -------------------------------------------------

@app.get("/api/trip/plan_realtime")
def trip_plan_realtime(vehicle_id: str, dest_lat: float, dest_lon: float, current_lat: float, current_lon: float):
    telemetry = db.get_telemetry(vehicle_id=vehicle_id, limit=1)
    vehicle = db.get_vehicle(vehicle_id)
    if not telemetry or not vehicle:
        return {"error": "Vehicle or telemetry not found"}

    soc = telemetry[0]["state_of_charge"]
    soh = telemetry[0].get("state_of_health", 1.0)
    max_range = vehicle["max_range_km"] * (soc / 100) * soh
    distance_to_dest = haversine(current_lat, current_lon, dest_lat, dest_lon)
    can_reach = max_range >= distance_to_dest
    stations = db.get_charging_stations()
    reachable_stations = [s for s in stations if haversine(current_lat, current_lon, s["latitude"], s["longitude"]) <= max_range]
    return {"can_reach_destination": can_reach, "estimated_range": max_range, "reachable_stations": reachable_stations}

# -------------------------------------------------
# 📈 Recent Telemetry Endpoint
# -------------------------------------------------
@app.get("/api/telemetry")
def get_recent_telemetry(limit: int = 50):
    """
    Returns recent telemetry data (limited to `limit` rows)
    from EVBatteryData.csv file for dashboard display.
    """
    try:
        df = get_cached_data().copy()
        print(f"✅ Loaded {len(df)} rows from {DATA_PATH}")
        print(f"✅ Columns: {list(df.columns)}")

        # ✅ These are the columns your model expects
        input_cols = [
            "Voltage_measured",
            "Current_measured",
            "Temperature_measured",
            "Battery_impedance",
            "Current_ratio",
        ]

        # ✅ Ensure all columns exist in the dataset
        existing_cols = [c for c in input_cols if c in df.columns]
        missing_cols = [c for c in input_cols if c not in df.columns]
        if missing_cols:
            print(f"⚠️ Missing columns in CSV: {missing_cols}")

        # ✅ For missing columns, create them filled with mean(0.0)
        for col in missing_cols:
            df[col] = 0.0

        # ✅ Convert to numeric safely
        df = df[input_cols].apply(pd.to_numeric, errors="coerce")

        # ✅ Fill NaNs with column means (robust against empty columns)
        df = df.fillna(df.mean(numeric_only=True)).fillna(0.0)

        # ✅ Limit to recent rows
        df = df.tail(limit).reset_index(drop=True)

        # ✅ Predict SOC and SOH using loaded models
        if soc_model is not None and soh_model is not None:
            soc_pred = np.clip(soc_model.predict(df[input_cols]), 0, 1)
            soh_pred = np.clip(soh_model.predict(df[input_cols]), 0, 1)
            df["state_of_charge"] = soc_pred
            df["state_of_health"] = soh_pred
        else:
            df["state_of_charge"] = 0.0
            df["state_of_health"] = 0.0

        # ✅ Rename for frontend readability
        df = df.rename(
            columns={
                "Voltage_measured": "voltage_v",
                "Current_measured": "current_a",
                "Temperature_measured": "temperature_c",
            }
        )

        # ✅ Clean any invalid values
        df = df.replace([np.inf, -np.inf], np.nan).fillna(0.0)

        # ✅ Reverse so latest readings appear first
        df = df.iloc[::-1].reset_index(drop=True)

        print(f"✅ Returning {len(df)} telemetry rows to frontend")
        return {"telemetry": df.to_dict(orient="records")}

    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="EVBatteryData.csv not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Telemetry fetch failed: {e}")




# -------------------------------------------------
# backend/routes/trip_routes.py
from fastapi import APIRouter, HTTPException
import requests

router = APIRouter()  # ✅ Create the router here

@router.post("/trip/plan")
def plan_trip(data: dict):
    """
    Plan EV trip using OpenRouteService or fallback route generator
    """
    try:
        origin = data.get("origin")
        destination = data.get("destination")

        if not origin or not destination:
            raise HTTPException(status_code=400, detail="Origin and destination required")

        # ✅ Example with OpenRouteService (you can replace with your API key)
        api_key = "YOUR_OPENROUTESERVICE_KEY"
        url = (
            f"https://api.openrouteservice.org/v2/directions/driving-car?"
            f"api_key={api_key}&start={origin['lon']},{origin['lat']}&end={destination['lon']},{destination['lat']}"
        )

        response = requests.get(url)
        if response.status_code != 200:
            raise HTTPException(status_code=500, detail=f"Routing API failed: {response.text}")

        route = response.json()

        # ✅ Support both possible response formats
        if "features" in route:
            distance_km = route["features"][0]["properties"]["summary"]["distance"] / 1000
            duration_hr = route["features"][0]["properties"]["summary"]["duration"] / 3600
            geometry = route["features"][0]["geometry"]
        elif "routes" in route:
            distance_km = route["routes"][0]["summary"]["distance"] / 1000
            duration_hr = route["routes"][0]["summary"]["duration"] / 3600
            geometry = route["routes"][0]["geometry"]
        else:
            raise HTTPException(status_code=500, detail=f"Unexpected response format: {route}")

        return {
            "distance_km": round(distance_km, 2),
            "duration_hr": round(duration_hr, 2),
            "geometry": geometry,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Trip planning failed: {e}")

# -------------------------------------------------
@app.post("/vehicle/register")
def register_vehicle(vehicle_id: str, max_range_km: float = 400):
    db.add_vehicle({
        "vehicle_id": vehicle_id,
        "max_range_km": max_range_km,
        "battery_capacity_kwh": 60,
        "make": "Generic EV",
        "model": "Prototype"
    })
    return {"status": "registered", "vehicle_id": vehicle_id}
# -------------------------------------------------
from routes import vehicle_routes
app.include_router(vehicle_routes.router, prefix="/api", tags=["Vehicle"])

@app.get("/api/vehicle/{vehicle_id}")
def check_vehicle(vehicle_id: str):
    vehicle = db.get_vehicle_profile(vehicle_id)
    if vehicle:
        return {"registered": True, "vehicle": vehicle}
    else:
        return {"registered": False, "vehicle": None}
    
# -------------------------------------------------
# 🚗 Vehicle Management Endpoints
# -------------------------------------------------
@app.post("/vehicle/add")
def add_vehicle(data: dict):
    """Add or update a vehicle in vehicles table"""
    try:
        with sqlite3.connect(db.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT OR REPLACE INTO vehicles
                (vehicle_id, brand, model, battery_capacity, max_range_km, efficiency_km_per_kwh)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (
                data.get("vehicle_id"),
                data.get("brand"),
                data.get("model"),
                float(data.get("battery_capacity")),
                float(data.get("max_range_km")),
                float(data.get("efficiency_km_per_kwh")),
            ))
            conn.commit()
        return {"status": "ok", "vehicle": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Vehicle save failed: {e}")


@app.get("/vehicles/all")
def get_all_vehicles():
    """Return all registered vehicles"""
    try:
        vehicles = db.get_all_vehicles()
        return {"vehicles": vehicles}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching vehicles: {e}")


from routes import trip_routes

app.include_router(trip_routes.router, prefix="/api/trip", tags=["Trip"])

# --------------------------------------------------
# ⚡ Seed Charging Stations Endpoint
# --------------------------------------------------
@app.post("/api/stations/seed")
def seed_charging_stations():
    """
    Seed demo charging stations across all major routes.
    """
    try:
        stations = [
            # Bangalore → Chennai
            ("Bangalore Supercharger", 12.9716, 77.5946, "CCS", "Bangalore", "Karnataka", 1),
            ("Krishnagiri Fast Charger", 12.5333, 78.2333, "CCS", "Krishnagiri", "Tamil Nadu", 1),
            ("Vellore EV Hub", 12.9165, 79.1325, "CCS", "Vellore", "Tamil Nadu", 1),
            ("Chennai Supercharger", 13.0827, 80.2707, "CCS", "Chennai", "Tamil Nadu", 1),

            # Bangalore → Hyderabad
            ("Kurnool FastCharge", 15.828, 78.037, "CCS", "Kurnool", "Andhra Pradesh", 1),
            ("Hyderabad EV Station", 17.385, 78.4867, "CCS", "Hyderabad", "Telangana", 1),

            # Pune → Mumbai
            ("Lonavala ChargeZone", 18.754, 73.407, "CCS", "Lonavala", "Maharashtra", 1),
            ("Mumbai Supercharger", 19.076, 72.877, "CCS", "Mumbai", "Maharashtra", 1),

            # Delhi → Jaipur
            ("Gurugram EV Hub", 28.459, 77.026, "CCS", "Gurugram", "Haryana", 1),
            ("Neemrana FastCharge", 27.988, 76.379, "CCS", "Neemrana", "Rajasthan", 1),
            ("Jaipur Supercharger", 26.912, 75.787, "CCS", "Jaipur", "Rajasthan", 1)
        ]

        with sqlite3.connect(db.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM charging_stations")  # optional clear
            cursor.executemany('''
                INSERT INTO charging_stations (name, latitude, longitude, connector_type, city, state, availability)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', stations)
            conn.commit()

        return {"status": "✅ success", "message": f"Seeded {len(stations)} charging stations."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to seed charging stations: {e}")

# --------------------------------------------------
# 🔋 Fetch All Charging Stations
# --------------------------------------------------
@app.get("/api/stations/all")
def get_all_charging_stations():
    """Return all charging stations in database"""
    try:
        stations = db.get_charging_stations()
        return {"count": len(stations), "stations": stations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch stations: {e}")

# --------------------------------------------------
# 🏁 Root Route
# --------------------------------------------------
@app.get("/")
def root():
    return {"message": "🚗 EV Battery Copilot backend running successfully!"}