import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import api from "../utils/api";

// ------------------- Default marker fix -------------------
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// ------------------- Custom icons -------------------
const chargingIcon = new L.Icon({
  iconUrl: "/charging-station.png",
  iconSize: [35, 35],
  iconAnchor: [17, 35],
  popupAnchor: [0, -35],
  shadowUrl: markerShadow,
  shadowSize: [41, 41],
  shadowAnchor: [14, 41],
});

const stopIcon = new L.Icon({
  iconUrl: "/route-stop.png", // optional: replace with your own
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -25],
  shadowUrl: markerShadow,
  shadowSize: [41, 41],
  shadowAnchor: [14, 41],
});

// ------------------- Utilities -------------------
const getChargingIcon = (soc) => chargingIcon;
const adjustPosition = (lat, lon, offset = 0.015) => [lat - offset, lon - offset];

// ------------------- Route layer component -------------------
function RouteLayer({ origin, destination, onDistanceUpdate }) {
  const map = useMap();
  const routingRef = React.useRef(null);

  useEffect(() => {
    if (!origin || !destination || !map) return;

    // Destroy any existing route before adding a new one
    if (routingRef.current && routingRef.current._map) {
      map.removeControl(routingRef.current);
      routingRef.current = null;
    }

    const control = L.Routing.control({
      waypoints: [
        L.latLng(origin.lat, origin.lon),
        L.latLng(destination.lat, destination.lon),
      ],
      lineOptions: { styles: [{ color: "blue", weight: 5 }] },
      routeWhileDragging: false,
      addWaypoints: false,
      draggableWaypoints: false,
      show: false,
    });

    control.addTo(map);
    routingRef.current = control;

    control.on("routesfound", (e) => {
      const route = e.routes[0];
      const distanceKm = (route.summary.totalDistance / 1000).toFixed(1);
      const timeHr = (route.summary.totalTime / 3600).toFixed(1);
      if (onDistanceUpdate) onDistanceUpdate({ distanceKm, timeHr });
    });

    return () => {
      // 🔒 Safe cleanup — only remove if still attached to map
      if (routingRef.current && routingRef.current._map) {
        try {
          map.removeControl(routingRef.current);
        } catch (err) {
          console.warn("Routing cleanup skipped:", err.message);
        } finally {
          routingRef.current = null;
        }
      }
    };
  }, [origin?.lat, origin?.lon, destination?.lat, destination?.lon]);

  return null;
}


// ------------------- Main Map Component -------------------
export default function MapView({ route, onDistanceUpdate, onPlanTo }) {
  const { origin, destination, stops = [], showStations = false } = route;
  const [stations, setStations] = useState([]);

  useEffect(() => {
    if (!showStations) {
      setStations([]); // clear old data
      return;
    }

    async function fetchStations() {
      try {
        const res = await api.get("/stations/all");
        setStations(res.data.stations || []);
      } catch (err) {
        console.error("Failed to load charging stations:", err);
      }
    }
    fetchStations();
  }, [showStations]);


  const path = [
    [origin.lat, origin.lon],
    ...stops.map((s) => [s.latitude, s.longitude]),
    [destination.lat, destination.lon],
  ];

  const center = [origin.lat, origin.lon];

  return (
    <MapContainer center={center} zoom={7} style={{ height: "80vh", width: "100%" }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />

      {/* ✅ Draw calculated route */}
      <RouteLayer
        origin={origin}
        destination={destination}
        onDistanceUpdate={onDistanceUpdate}
      />

      {/* ⚡ Charging stops computed by backend */}
      {stops.map((stop, idx) => {
        const nearOrigin =
          Math.abs(stop.latitude - origin.lat) < 0.02 &&
          Math.abs(stop.longitude - origin.lon) < 0.02;
        const position = nearOrigin
          ? adjustPosition(stop.latitude, stop.longitude)
          : [stop.latitude, stop.longitude];

        return (
          <Marker
            key={`stop-${idx}`}
            position={position}
            icon={
              stop.soc_at_arrival !== undefined
                ? getChargingIcon(stop.soc_at_arrival)
                : stopIcon
            }
            zIndexOffset={200}
          >
            <Popup>
              ⚡ <b>{stop.name}</b> ({stop.connector_type})
              <br />
              SOC on arrival: {stop.soc_at_arrival ?? "N/A"}%
              <br />
              Est. Range: {stop.estimated_range_km ?? "N/A"} km
            </Popup>
          </Marker>
        );
      })}

      {/* 🏁 Origin + Destination markers */}
      <Marker position={[origin.lat, origin.lon]} zIndexOffset={1000}>
        <Popup>🏠 Origin</Popup>
      </Marker>
      <Marker position={[destination.lat, destination.lon]} zIndexOffset={1000}>
        <Popup>🏁 Destination</Popup>
      </Marker>

      {/* 📍 All available charging stations */}
      {showStations &&
      stations.map((s) => (
        <Marker
          key={`station-${s.id}`}
          position={[s.latitude, s.longitude]}
          icon={chargingIcon}
        >
          <Popup>
            <strong>{s.name}</strong><br />
            {s.city}, {s.state}<br />
            Connector: {s.connector_type}<br />
            <button
              onClick={() =>
                onPlanTo && onPlanTo({ lat: s.latitude, lon: s.longitude })
              }
              style={{
                marginTop: 8,
                padding: "5px 8px",
                borderRadius: 6,
                border: "none",
                background: "#2563eb",
                color: "white",
              }}
            >
              Plan trip to here
            </button>
          </Popup>
        </Marker>
      ))}


      {/* Optional gray guideline */}
      <Polyline positions={path} color="gray" dashArray="5, 10" />
    </MapContainer>
  );
}