import math
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any
from database import db
from .ors_helper import get_route_from_ors  # Make sure ors_helper.py exists

router = APIRouter()

class TripRequest(BaseModel):
    vehicle_id: str
    start_lat: float
    start_lon: float
    end_lat: float
    end_lon: float

@router.post("/plan_with_stops")
def plan_with_stops(req: TripRequest):
    """
    Plan a trip using OpenRouteService and add charging stops based on vehicle range.
    """

    # ✅ Always define stops early to avoid UnboundLocalError
    stops = []

    # 1️⃣ Get vehicle details
    vehicle = db.get_vehicle_profile(req.vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail=f"Vehicle {req.vehicle_id} not found in database.")

    # 2️⃣ Get route data via ORS API
    start = {"lat": req.start_lat, "lon": req.start_lon}
    end = {"lat": req.end_lat, "lon": req.end_lon}

    try:
        route_data = get_route_from_ors(start, end)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Route calculation failed: {str(e)}")

    distance_km = route_data["distance_km"]
    duration_min = route_data["duration_min"]

    # 3️⃣ Estimate usable range
    max_range_km = float(vehicle.get("max_range_km", 300))
    usable_range_km = max_range_km * 0.85

    # 4️⃣ If trip distance < usable range, return directly (no stops needed)
    if distance_km <= usable_range_km:
        return {
            "status": f"Trip planned successfully for {vehicle.get('brand', 'Unknown')} {vehicle.get('model', '')}.",
            "vehicle": vehicle,
            "distance_km": round(distance_km, 2),
            "duration_min": round(duration_min, 1),
            "estimated_range_km": round(usable_range_km, 2),
            "suggested_stops": stops,  # ✅ defined already
            "geometry": route_data.get("geometry", []),
        }

    # 5️⃣ If trip requires charging stops
    num_stops = max(0, math.ceil(distance_km / usable_range_km) - 1)
    for i in range(num_stops):
        stops.append({
            "name": f"⚡ Charging Stop {i+1}",
            "lat": start["lat"] + (end["lat"] - start["lat"]) * ((i+1)/(num_stops+1)),
            "lon": start["lon"] + (end["lon"] - start["lon"]) * ((i+1)/(num_stops+1))
        })

    # 6️⃣ Final response
    return {
        "status": f"Trip planned successfully for {vehicle.get('brand', 'Unknown')} {vehicle.get('model', '')} with charging stops.",
        "vehicle": vehicle,
        "distance_km": round(distance_km, 2),
        "duration_min": round(duration_min, 1),
        "estimated_range_km": round(usable_range_km, 2),
        "suggested_stops": stops,
        "geometry": route_data.get("geometry", []),
    }
