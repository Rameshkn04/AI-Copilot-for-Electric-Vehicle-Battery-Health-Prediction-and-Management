import os
import requests
from fastapi import HTTPException

# ✅ Your OpenRouteService (ORS) API base URL
ORS_API_URL = "https://api.openrouteservice.org/v2/directions/driving-car"

# ✅ Set your ORS key here or via environment variable
ORS_API_KEY = os.getenv("ORS_API_KEY", "YOUR_ORS_API_KEY")

def get_route_from_ors(start, end):
    """
    Fetch route information from OpenRouteService API
    given start and end coordinates.
    """
    headers = {
        "Authorization": ORS_API_KEY,
        "Content-Type": "application/json"
    }
    body = {
        "coordinates": [
            [start["lon"], start["lat"]],
            [end["lon"], end["lat"]]
        ]
    }

    response = requests.post(ORS_API_URL, headers=headers, json=body)

    if response.status_code != 200:
        raise HTTPException(status_code=500, detail=f"ORS API error: {response.text}")

    data = response.json()

    if "features" not in data:
        raise HTTPException(status_code=500, detail=f"Invalid ORS response: {data}")

    feature = data["features"][0]
    summary = feature["properties"]["summary"]

    return {
        "distance_km": summary["distance"] / 1000,
        "duration_min": summary["duration"] / 60,
        "geometry": feature["geometry"]["coordinates"]
    }
