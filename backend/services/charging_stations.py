import requests

OPEN_CHARGE_MAP_KEY = "1626da5f-a419-46fe-8b56-f80b72e3a330"

def fetch_charging_stations(lat: float, lon: float, radius_km: int = 50):
    url = "https://api.openchargemap.io/v3/poi/"
    params = {
        "output": "json",
        "latitude": lat,
        "longitude": lon,
        "distance": radius_km,
        "distanceunit": "KM",
        "maxresults": 15,
        "compact": True,
        "verbose": False,
        "key": OPEN_CHARGE_MAP_KEY,
    }

    response = requests.get(
        url,
        params=params,
        headers={"User-Agent": "EV-Battery-Trip-Planner"}
    )
    response.raise_for_status()

    stations = []
    for s in response.json():
        stations.append({
            "name": s["AddressInfo"]["Title"],
            "lat": s["AddressInfo"]["Latitude"],
            "lon": s["AddressInfo"]["Longitude"],
            "power_kw": s.get("Connections", [{}])[0].get("PowerKW"),
            "connector": s.get("Connections", [{}])[0]
                .get("ConnectionType", {})
                .get("Title"),
        })

    return stations
