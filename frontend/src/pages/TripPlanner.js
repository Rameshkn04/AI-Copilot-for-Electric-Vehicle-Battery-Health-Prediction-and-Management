import React, { useState } from "react";
import MapView from "../components/MapView";
import TripSummary from "../components/TripSummary";
import VehicleForm from "../components/VehicleForm";
import api from "../utils/api";

export default function TripPlanner() {
  // Preset routes
  const [routes] = useState([
    { name: "Bangalore → Chennai", origin: { lat: 12.9716, lon: 77.5946 }, destination: { lat: 13.0827, lon: 80.2707 }, distance: 330 },
    { name: "Bangalore → Hyderabad", origin: { lat: 12.9716, lon: 77.5946 }, destination: { lat: 17.385, lon: 78.4867 }, distance: 575 },
    { name: "Pune → Mumbai", origin: { lat: 18.5204, lon: 73.8567 }, destination: { lat: 19.076, lon: 72.8777 }, distance: 150 },
    { name: "Delhi → Jaipur", origin: { lat: 28.6139, lon: 77.209 }, destination: { lat: 26.9124, lon: 75.7873 }, distance: 280 },
  ]);

  const [selectedRoute, setSelectedRoute] = useState(routes[0]);
  const [origin, setOrigin] = useState(selectedRoute.origin);
  const [destination, setDestination] = useState(selectedRoute.destination);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [distanceInfo, setDistanceInfo] = useState({ distanceKm: null, timeHr: null });

  // 🧭 Main trip planning handler
  const handlePlanTrip = async () => {
    if (!selectedVehicle) {
      setError("⚠️ Please select or register a vehicle first.");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await api.post("/trip/plan_with_stops", {
        vehicle_id: selectedVehicle.vehicle_id,
        start_lat: origin.lat,
        start_lon: origin.lon,
        end_lat: destination.lat,
        end_lon: destination.lon,
      });

      setPlan(res.data);
    } catch (err) {
      console.error("❌ Trip planning failed:", err);
      setError("Unable to plan trip. Please check backend or database.");
    } finally {
      setLoading(false);
    }
  };

  // ⚡ Callback when user clicks “Plan trip to here” on map
  const handlePlanToStation = ({ lat, lon }) => {
    setDestination({ lat, lon });
    handlePlanTrip();
  };

  return (
    <div className="flex flex-col md:flex-row p-4 space-x-4">
      {/* 🌍 Map Section */}
      <div className="flex-1">
        <MapView
          route={{
            origin,
            destination,
            stops: plan?.suggested_stops || [],
            showStations:
              plan && plan.plan
                ? !plan.plan.can_complete_trip // only show if can't complete
                : plan
                ? !plan.can_complete_trip
                : false,
          }}
          onDistanceUpdate={(info) => setDistanceInfo(info)}
          onPlanTo={handlePlanToStation}
        />

      </div>

      {/* 📋 Sidebar Section */}
      <div className="w-full md:w-1/3 p-4 bg-gray-50 rounded-xl shadow-lg space-y-6">
        <h2 className="text-xl font-bold text-gray-800">🚗 Vehicle Details</h2>

        <VehicleForm onSave={(vehicleData) => setSelectedVehicle(vehicleData)} />

        <h2 className="text-xl font-bold text-gray-800">🗺️ Trip Planner</h2>
        <select
          value={selectedRoute.name}
          onChange={(e) => {
            const route = routes.find((r) => r.name === e.target.value);
            if (route) {
              setSelectedRoute(route);
              setOrigin(route.origin);
              setDestination(route.destination);
              setPlan(null); // reset old results
            }
          }}
          className="w-full border border-gray-300 rounded-lg p-2 mb-3"
        >
          {routes.map((r) => (
            <option key={r.name} value={r.name}>
              {r.name}
            </option>
          ))}
        </select>

        <button
          onClick={handlePlanTrip}
          disabled={loading || !selectedVehicle}
          className={`rounded-xl p-3 w-full text-white ${
            selectedVehicle
              ? "bg-blue-600 hover:bg-blue-700"
              : "bg-gray-400 cursor-not-allowed"
          }`}
        >
          {loading ? "Planning..." : "Plan Trip"}
        </button>

        {error && <p className="text-red-500 mt-2">{error}</p>}

        {/* 📏 Show live distance/time */}
        {distanceInfo.distanceKm && (
          <p className="text-sm text-gray-600">
            Estimated distance: <b>{distanceInfo.distanceKm} km</b> ({distanceInfo.timeHr} hrs)
          </p>
        )}

        {/* 📊 Trip Summary */}
        {plan && (
          <TripSummary
            plan={plan}
            origin={origin}
            destination={destination}
          />
        )}
      </div>
    </div>
  );
}