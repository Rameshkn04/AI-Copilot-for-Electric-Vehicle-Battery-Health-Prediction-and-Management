import sqlite3
import json
import math
from datetime import datetime
from typing import List, Dict, Any, Optional


class DatabaseManager:
    def __init__(self, db_path: str = "ev_battery_copilot.db"):
        self.db_path = db_path
        self.init_database()

    # ==============================================================
    # 🚀 DATABASE INITIALIZATION
    # ==============================================================
    def init_database(self):
        """Initialize all required tables"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()

            # Telemetry table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS telemetry (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    vehicle_id TEXT NOT NULL,
                    timestamp REAL NOT NULL,
                    voltage_v REAL NOT NULL,
                    current_a REAL NOT NULL,
                    temperature_c REAL NOT NULL,
                    state_of_charge REAL NOT NULL,
                    state_of_health REAL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')

            # Knowledge base table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS knowledge_base (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    content TEXT NOT NULL,
                    category TEXT,
                    tags TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')

            # Predictions table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS predictions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    telemetry_id INTEGER,
                    soc_next REAL,
                    soh_next REAL,
                    range_km REAL,
                    confidence REAL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (telemetry_id) REFERENCES telemetry (id)
                )
            ''')

            # Chat history table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS chat_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_input TEXT NOT NULL,
                    agent_response TEXT NOT NULL,
                    task_type TEXT,
                    context TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')

            # Vehicle profiles table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS vehicle_profiles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    vehicle_id TEXT UNIQUE NOT NULL,
                    make TEXT,
                    model TEXT,
                    year INTEGER,
                    battery_capacity_kwh REAL,
                    max_range_km REAL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')

            # Vehicles table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS vehicles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    vehicle_id TEXT UNIQUE,
                    brand TEXT,
                    model TEXT,
                    battery_capacity REAL,
                    max_range_km REAL,
                    efficiency_km_per_kwh REAL
                )
            ''')
                        # ⚡ Charging stations table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS charging_stations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    latitude REAL NOT NULL,
                    longitude REAL NOT NULL,
                    connector_type TEXT DEFAULT 'CCS'
                )
            ''')

            # ✅ Auto-migrate columns if missing
            self.ensure_charging_station_columns()

            # seed charging stations if empty
            cursor.execute("SELECT COUNT(*) FROM charging_stations")
            if cursor.fetchone()[0] == 0:
                cursor.executemany('''
                    INSERT INTO charging_stations (name, latitude, longitude, connector_type, availability)
                    VALUES (?, ?, ?, ?, 1)
                ''', [
                    ("Bangalore Supercharger", 12.9716, 77.5946, "CCS"),
                    ("Krishnagiri Fast Charger", 12.5333, 78.2333, "CCS"),
                    ("Vellore EV Hub", 12.9165, 79.1325, "CCS"),
                    ("Chennai Supercharger", 13.0827, 80.2707, "CCS")
                ])



            conn.commit()

    # ==============================================================
    # 🧩 AUTO MIGRATION CHECKER
    # ==============================================================
    
    def ensure_charging_station_columns(self):
        """Ensure all required columns exist in charging_stations table."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()

            # Get existing columns
            cursor.execute("PRAGMA table_info(charging_stations);")
            existing_columns = [row[1] for row in cursor.fetchall()]

            # Define required columns
            required_columns = {
                "city": "TEXT",
                "state": "TEXT",
                "availability": "INTEGER DEFAULT 1"
            }

            # Add any missing ones
            for column, col_type in required_columns.items():
                if column not in existing_columns:
                    print(f"⚙️  Adding missing column '{column}' to charging_stations...")
                    cursor.execute(f"ALTER TABLE charging_stations ADD COLUMN {column} {col_type}")

            conn.commit()


    # ==============================================================
    # ⚡ VEHICLE MANAGEMENT
    # ==============================================================
    def add_vehicle_profile(self, vehicle_id: str, make: str, model: str,
                            battery_capacity_kwh: float, max_range_km: float,
                            efficiency_km_per_kwh: float = None, year: int = 2025):
        """Add or update a vehicle profile"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT OR REPLACE INTO vehicle_profiles
                (vehicle_id, make, model, year, battery_capacity_kwh, max_range_km)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (vehicle_id, make, model, year, battery_capacity_kwh, max_range_km))
            conn.commit()
            return cursor.lastrowid

    def get_vehicle_profile(self, vehicle_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve vehicle profile by ID"""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM vehicle_profiles WHERE vehicle_id = ?", (vehicle_id,))
            row = cursor.fetchone()
            return dict(row) if row else None
    def get_vehicle(self, vehicle_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve vehicle details from 'vehicles' table"""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM vehicles WHERE vehicle_id = ?", (vehicle_id,))
            row = cursor.fetchone()
            return dict(row) if row else None
    def get_all_vehicles(self) -> List[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM vehicles")
            return [dict(r) for r in cursor.fetchall()]

    def get_charging_stations(self) -> List[Dict[str, Any]]:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM charging_stations")
            return [dict(r) for r in cursor.fetchall()]



    # ==============================================================
    # 🔋 TELEMETRY
    # ==============================================================
    def add_telemetry(self, telemetry_data: Dict[str, Any]) -> int:
        """Insert telemetry record"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO telemetry (vehicle_id, timestamp, voltage_v, current_a, temperature_c, state_of_charge, state_of_health)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (
                telemetry_data['vehicle_id'],
                telemetry_data['timestamp'],
                telemetry_data['voltage_v'],
                telemetry_data['current_a'],
                telemetry_data['temperature_c'],
                telemetry_data['state_of_charge'],
                telemetry_data.get('state_of_health')
            ))
            conn.commit()
            return cursor.lastrowid

    def get_telemetry(self, vehicle_id: Optional[str] = None, limit: int = 100) -> List[Dict[str, Any]]:
        """Retrieve telemetry data"""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            if vehicle_id:
                cursor.execute(
                    "SELECT * FROM telemetry WHERE vehicle_id = ? ORDER BY timestamp DESC LIMIT ?",
                    (vehicle_id, limit)
                )
            else:
                cursor.execute("SELECT * FROM telemetry ORDER BY timestamp DESC LIMIT ?", (limit,))
            return [dict(row) for row in cursor.fetchall()]

    # ==============================================================
    # 🧠 KNOWLEDGE BASE
    # ==============================================================
    def add_knowledge(self, title: str, content: str, category: str = "general", tags: List[str] = None) -> int:
        """Add knowledge document"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            tags_json = json.dumps(tags or [])
            cursor.execute('''
                INSERT INTO knowledge_base (title, content, category, tags)
                VALUES (?, ?, ?, ?)
            ''', (title, content, category, tags_json))
            conn.commit()
            return cursor.lastrowid

    # ==============================================================
    # 📈 PREDICTIONS
    # ==============================================================
    def add_prediction(self, telemetry_id: int, predictions: Dict[str, float], confidence: float = 0.95) -> int:
        """Insert prediction result"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO predictions (telemetry_id, soc_next, soh_next, range_km, confidence)
                VALUES (?, ?, ?, ?, ?)
            ''', (
                telemetry_id,
                predictions.get('soc_next'),
                predictions.get('soh_next'),
                predictions.get('range_km'),
                confidence
            ))
            conn.commit()
            return cursor.lastrowid

    # ==============================================================
    # 🗺️ TRIP PLANNING
    # ==============================================================
    def haversine(self, lat1, lon1, lat2, lon2):
        """Distance in KM between two coordinates"""
        R = 6371.0
        phi1, phi2 = math.radians(lat1), math.radians(lat2)
        d_phi = math.radians(lat2 - lat1)
        d_lambda = math.radians(lon2 - lon1)
        a = math.sin(d_phi / 2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2)**2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return R * c

    def plan_trip_with_stops(self, vehicle_id: str, trip_distance_km: float, start: tuple, end: tuple):
        """Plan a trip with charging stops based on SOC & max range"""
        vehicle = self.get_vehicle(vehicle_id)
        if not vehicle:
            return {"error": "Vehicle not found"}

        telemetry = self.get_telemetry(vehicle_id=vehicle_id, limit=1)
        if not telemetry:
            return {"error": "Telemetry not found"}

        soc = telemetry[0]["state_of_charge"]
        soh = telemetry[0].get("state_of_health", 1.0)
        max_range = vehicle["max_range_km"] * (soc / 100) * soh

        if max_range >= trip_distance_km:
            return {
                "can_complete_trip": True,
                "estimated_range": max_range,
                "suggested_stops": []
            }

        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM charging_stations")
            stations = [dict(row) for row in cursor.fetchall()]

        remaining_range = max_range
        current_loc = start
        stops = []

        while self.haversine(current_loc[0], current_loc[1], end[0], end[1]) > remaining_range:
            reachable = [s for s in stations if self.haversine(current_loc[0], current_loc[1], s["latitude"], s["longitude"]) <= remaining_range]
            if not reachable:
                stops.append("No reachable charging station. Trip not feasible.")
                break
            next_stop = min(reachable, key=lambda s: self.haversine(current_loc[0], current_loc[1], s["latitude"], s["longitude"]))
            stops.append(next_stop["name"])
            current_loc = (next_stop["latitude"], next_stop["longitude"])
            remaining_range = vehicle["max_range_km"]
            stations.remove(next_stop)

        return {
            "can_complete_trip": False,
            "estimated_range": max_range,
            "suggested_stops": stops
        }

        

# 🌟 Global database instance
db = DatabaseManager()


