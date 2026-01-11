import requests
from math import radians, cos, sqrt

OCM_API_KEY = "1626da5f-a419-46fe-8b56-f80b72e3a330"

def fetch_chargers_along_route(route_geometry, corridor_km=80):
    """
    Fetch real charging stations near a route polyline
    """
    if not route_geometry or len(route_geometry) < 2:
        return []

    chargers = []

    for lat, lon in route_geometry[::10]:  # sample every 10th point
        url = "https://api.openchargemap.io/v3/poi/"

        params = {
            "output": "json",
            "latitude": lat,
            "longitude": lon,
            "distance": corridor_km,
            "distanceunit": "KM",
            "maxresults": 50,
            "compact": True,
            "verbose": False,
            "key": OCM_API_KEY,
        }

        headers = {
            "User-Agent": "EV-Battery-Copilot"
        }

        r = requests.get(url, params=params, headers=headers)
        r.raise_for_status()

        data = r.json()

        for s in data:
            if not s.get("AddressInfo"):
                continue

            chargers.append({
                "name": s["AddressInfo"].get("Title", "Charging Station"),
                "latitude": s["AddressInfo"]["Latitude"],
                "longitude": s["AddressInfo"]["Longitude"],
                "connector_type": (
                    s.get("Connections", [{}])[0].get("ConnectionType", {}).get("Title")
                ),
                "power_kw": (
                    s.get("Connections", [{}])[0].get("PowerKW")
                ),
                "source": "OCM"
            })

    # Remove duplicates
    unique = {
        (c["latitude"], c["longitude"]): c
        for c in chargers
    }

    return list(unique.values())
