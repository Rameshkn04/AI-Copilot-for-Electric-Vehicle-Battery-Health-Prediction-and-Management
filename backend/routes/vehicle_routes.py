from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from database import db
import sqlite3


router = APIRouter()

class Vehicle(BaseModel):
    vehicle_id: str
    brand: str
    model: str
    battery_capacity: float
    max_range_km: float
    efficiency_km_per_kwh: float = None

@router.post("/vehicle/add")
def add_vehicle(vehicle: Vehicle):
    try:
        db.add_vehicle_profile(
            vehicle_id=vehicle.vehicle_id,
            make=vehicle.brand,
            model=vehicle.model,
            year=2025,
            battery_capacity_kwh=vehicle.battery_capacity,
            max_range_km=vehicle.max_range_km
        )
        return {"status": "ok", "message": f"✅ Vehicle {vehicle.vehicle_id} added or updated successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error adding vehicle: {e}")
    
@router.get("/vehicles/all")
def get_all_vehicles():
    try:
        with sqlite3.connect(db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM vehicles")
            rows = [dict(row) for row in cursor.fetchall()]
        return {"vehicles": rows}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching vehicles: {e}")
