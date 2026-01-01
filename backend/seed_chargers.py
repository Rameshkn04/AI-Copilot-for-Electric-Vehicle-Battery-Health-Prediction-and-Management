import sqlite3
from database import db

db.add_knowledge("Charger1", "Fast DC Charger", "station", [])

with sqlite3.connect("ev_battery_copilot.db") as conn:
    conn.execute("""
        INSERT INTO charging_stations (name, latitude, longitude, connector_type, availability)
        VALUES ('Bangalore Supercharge', 12.9716, 77.5946, 'CCS', 1),
               ('Vellore ChargePoint', 12.9165, 79.1325, 'CCS', 1),
               ('Chennai EV Hub', 13.0827, 80.2707, 'Type2', 1)
    """)
    conn.commit()

print("✅ Seeded 3 charging stations successfully!")
