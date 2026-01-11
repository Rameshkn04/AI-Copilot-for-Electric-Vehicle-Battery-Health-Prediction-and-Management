import requests

ORS_API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjdhZGY3NjhkNjhlODRhY2U5N2RlMWE0OTliMDIyZGFlIiwiaCI6Im11cm11cjY0In0="

def get_route_geometry(start_lat, start_lon, end_lat, end_lon):
    """
    Returns detailed road geometry as list of [lat, lon]
    Uses OpenRouteService Directions API (POST)
    """

    url = "https://api.openrouteservice.org/v2/directions/driving-car"

    headers = {
        "Authorization": ORS_API_KEY,
        "Accept": "application/geo+json",
        "Content-Type": "application/json",
    }

    payload = {
        "coordinates": [
            [start_lon, start_lat],
            [end_lon, end_lat]
        ],
        "radiuses": [2000, 2000],      # snap to nearest road (2 km)
        "instructions": False
    }

    try:
        response = requests.post(
            url,
            json=payload,
            headers=headers,
            timeout=15
        )

        if response.status_code != 200:
            print("ORS ERROR:", response.status_code, response.text)
            raise Exception("ORS routing failed")

        coords = response.json()["features"][0]["geometry"]["coordinates"]

        # Convert [lon, lat] → [lat, lon] for Leaflet
        return [[lat, lon] for lon, lat in coords]

    except Exception as e:
        print("ORS failed → fallback straight line:", e)

        # ✅ fallback so app NEVER crashes
        return [
            [start_lat, start_lon],
            [end_lat, end_lon]
        ]