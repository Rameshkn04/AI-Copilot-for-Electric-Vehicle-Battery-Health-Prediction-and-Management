import React, { useState, useEffect } from "react";
import api from "../utils/api";

export default function VehicleForm({ onSave }) {
  const [vehicle, setVehicle] = useState({
    vehicle_id: "",
    brand: "",
    model: "",
    battery_capacity: "",
    max_range_km: "",
    efficiency_km_per_kwh: "",
  });

  const [status, setStatus] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [vehicles, setVehicles] = useState([]);

  // ----------------------------------------------------
  // 🔄 Load all registered vehicles on mount
  // ----------------------------------------------------
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const res = await api.get("/vehicles/all");
        setVehicles(res.data.vehicles || []);
      } catch (err) {
        console.error("Failed to load vehicles:", err);
      }
    };
    fetchVehicles();
  }, []);

  // ----------------------------------------------------
  // ✏️ Handle input change
  // ----------------------------------------------------
  const handleChange = (e) => {
    setVehicle({ ...vehicle, [e.target.name]: e.target.value });
  };

  // ----------------------------------------------------
  // 🧩 When user selects a registered vehicle
  // ----------------------------------------------------
  const handleVehicleSelect = (e) => {
    const selectedId = e.target.value;
    if (selectedId === "") {
      // Reset form for new registration
      setVehicle({
        vehicle_id: "",
        brand: "",
        model: "",
        battery_capacity: "",
        max_range_km: "",
        efficiency_km_per_kwh: "",
      });
      setIsRegistered(false);
      setStatus("➡️ Ready to register new vehicle.");
      return;
    }

    const selected = vehicles.find((v) => v.vehicle_id === selectedId);
    if (selected) {
      setVehicle({
        vehicle_id: selected.vehicle_id,
        brand: selected.brand || "",
        model: selected.model || "",
        battery_capacity: selected.battery_capacity || "",
        max_range_km: selected.max_range_km || "",
        efficiency_km_per_kwh: selected.efficiency_km_per_kwh || "",
      });
      setIsRegistered(true);
      setStatus(`✅ Loaded ${selected.brand} ${selected.model}`);
      // Notify parent that a vehicle was selected so TripPlanner can use it
      if (onSave) onSave(selected);
    }
  };

  // ----------------------------------------------------
  // 🚗 Save or update vehicle
  // ----------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!vehicle.vehicle_id) {
      setStatus("❌ Vehicle ID is required.");
      return;
    }

    try {
      const res = await api.post("/vehicle/add", {
        ...vehicle,
        battery_capacity: parseFloat(vehicle.battery_capacity),
        max_range_km: parseFloat(vehicle.max_range_km),
        efficiency_km_per_kwh: parseFloat(vehicle.efficiency_km_per_kwh),
      });
      setStatus(`✅ Vehicle ${vehicle.vehicle_id} saved successfully.`);
      setIsRegistered(true);

      // reload the list so newly added one appears
      const all = await api.get("/vehicles/all");
      setVehicles(all.data.vehicles || []);

      // Pass the saved vehicle object to parent (not the raw server message)
      const savedVehicle = {
        vehicle_id: vehicle.vehicle_id,
        brand: vehicle.brand,
        model: vehicle.model,
        battery_capacity: parseFloat(vehicle.battery_capacity),
        max_range_km: parseFloat(vehicle.max_range_km),
        efficiency_km_per_kwh: parseFloat(vehicle.efficiency_km_per_kwh) || null,
      };
      if (onSave) onSave(savedVehicle);
    } catch (err) {
      console.error("Vehicle save failed:", err);
      setStatus("❌ Failed to save vehicle. Check backend.");
    }
  };

  // ----------------------------------------------------
  // ✅ Render Form
  // ----------------------------------------------------
  return (
    <div className="space-y-3 p-4 bg-white rounded-xl shadow border">
      {/* 🚘 Select Registered Vehicle */}
      <div>
        <label className="block text-gray-700 font-semibold mb-1">
          Select Registered Vehicle
        </label>
        <select
          value={vehicle.vehicle_id || ""}
          onChange={handleVehicleSelect}
          className="w-full border rounded p-2"
        >
          <option value="">-- Add New Vehicle --</option>
          {vehicles.map((v) => (
            <option key={v.vehicle_id} value={v.vehicle_id}>
              {v.brand} {v.model} ({v.max_range_km} km)
            </option>
          ))}
        </select>
      </div>

      {/* 🆔 Vehicle ID */}
      <input
        name="vehicle_id"
        placeholder="Vehicle ID"
        value={vehicle.vehicle_id}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />

      {/* 🔧 Brand & Model */}
      <input
        name="brand"
        placeholder="Brand"
        value={vehicle.brand}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />
      <input
        name="model"
        placeholder="Model"
        value={vehicle.model}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />

      {/* ⚡ Battery Info */}
      <input
        name="battery_capacity"
        type="number"
        placeholder="Battery Capacity (kWh)"
        value={vehicle.battery_capacity}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />
      <input
        name="max_range_km"
        type="number"
        placeholder="Max Range (km)"
        value={vehicle.max_range_km}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />
      <input
        name="efficiency_km_per_kwh"
        type="number"
        placeholder="Efficiency (km/kWh)"
        value={vehicle.efficiency_km_per_kwh}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />

      {/* 💾 Save / Update */}
      <button
        type="submit"
        onClick={handleSubmit}
        className={`p-2 rounded w-full text-white ${
          isRegistered
            ? "bg-blue-600 hover:bg-blue-700"
            : "bg-green-600 hover:bg-green-700"
        }`}
      >
        {isRegistered ? "Update Vehicle" : "Register Vehicle"}
      </button>

      {status && <p className="mt-2 text-sm">{status}</p>}
    </div>
  );
}
