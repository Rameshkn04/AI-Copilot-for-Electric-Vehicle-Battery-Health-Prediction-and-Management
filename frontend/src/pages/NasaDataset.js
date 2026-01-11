import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  RefreshCw,
  TrendingUp,
  SlidersHorizontal,
  Activity,
  Table,
} from "lucide-react";
import TimeSeriesChart from "../components/TimeSeriesChart";

const API_BASE_URL = "http://127.0.0.1:8000";

const NasaDataset = () => {
  const [predictions, setPredictions] = useState(null);
  const [manualSOC, setManualSOC] = useState(0.9);
  const [manualSOH, setManualSOH] = useState(0.95);
  const [manualPredictions, setManualPredictions] = useState(null);
  const [telemetryData, setTelemetryData] = useState([]);
  const [loading, setLoading] = useState(false);

  // 🔹 Fetch backend predictions from unified dataset
  const loadPredictions = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/battery/nasa/predict`);
      setPredictions(res.data?.predictions || null);
    } catch (err) {
      console.error("Prediction fetch error:", err);
      alert("Failed to fetch backend predictions");
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Generate manual predictions
  const generateManualPredictions = () => {
    const soc = parseFloat(manualSOC);
    const soh = parseFloat(manualSOH);
    const baseRange = Math.round(soc * soh * 350);
    const baseConfidence = 0.9;

    const decay = (factor) => ({
      soc_next: +(soc * factor).toFixed(3),
      soh_next: +(soh * factor).toFixed(3),
      range_km: Math.round(baseRange * factor),
      remaining_useful_life_days: Math.round(365 * factor),
      confidence: +(baseConfidence - (1 - factor) * 0.2).toFixed(2),
    });

    setManualPredictions({
      "1h": decay(1.0),
      "24h": decay(0.98),
      "7d": decay(0.95),
      "30d": decay(0.9),
    });
  };

  // 🔹 Fetch live telemetry data (for chart + table)
  const loadTelemetry = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/telemetry?limit=50`);

      // ✅ Ensure we only set an array
      const data =
        Array.isArray(res.data) 
          ? res.data 
          : Array.isArray(res.data.telemetry) 
          ? res.data.telemetry 
          : [];

      setTelemetryData(data);
    } catch (err) {
      console.error("Telemetry fetch error:", err);
      setTelemetryData([]); // Prevent map errors
    }
  };

  // 🔹 Auto-refresh telemetry every 10 seconds
  useEffect(() => {
    loadPredictions();
    loadTelemetry();
    const interval = setInterval(() => loadTelemetry(), 10000);
    return () => clearInterval(interval);
  }, []);

  // ✅ Safe access helper
  const safe = (v) => (v !== undefined && v !== null ? v : "--");

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6 text-blue-800">
        Unified NASA EV Battery Dataset Dashboard
      </h1>

      {/* 🔹 Backend Predictions */}
      <div className="card mb-8 bg-white shadow-md p-5 rounded-xl">
        <div className="flex items-center mb-4">
          <RefreshCw className="h-5 w-5 text-blue-500 mr-2" />
          <h2 className="text-xl font-semibold">
            Automatic Predictions (From Model)
          </h2>
        </div>

        <button
          onClick={loadPredictions}
          className="bg-blue-600 text-white px-4 py-2 rounded-md mb-4"
          disabled={loading}
        >
          {loading ? "Loading..." : "🔁 Refresh Predictions"}
        </button>

        {predictions ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(predictions).map(([period, p]) =>
              typeof p === "object" ? (
                <div
                  key={period}
                  className="border rounded-md p-4 shadow hover:shadow-lg bg-gradient-to-b from-blue-50 to-white transition"
                >
                  <h3 className="text-lg font-semibold mb-2 text-blue-700">
                    {period.toUpperCase()}
                  </h3>
                  <p className="text-sm text-gray-500">SOC</p>
                  <p className="text-2xl font-bold">
                    {(p.soc_next * 100).toFixed(1)}%
                  </p>
                  <p className="text-sm text-gray-500 mt-2">SOH</p>
                  <p className="text-2xl font-bold">
                    {(p.soh_next * 100).toFixed(1)}%
                  </p>
                  <p className="text-sm text-gray-500 mt-2">Range</p>
                  <p className="text-xl font-bold">{p.range_km} km</p>
                  <p className="text-sm text-gray-500 mt-2">Life</p>
                  <p className="text-lg font-semibold text-gray-800">
                    {p.remaining_useful_life_days} days
                  </p>
                  <p className="text-sm text-gray-500 mt-2">Confidence</p>
                  <p className="text-lg font-semibold text-green-600">
                    {(p.confidence * 100).toFixed(1)}%
                  </p>
                </div>
              ) : null
            )}
          </div>
        ) : (
          <p className="text-gray-500 italic">No predictions loaded yet.</p>
        )}
      </div>

      {/* 🔹 Manual Predictions */}
      <div className="card mb-8 bg-white shadow-md p-5 rounded-xl">
        <div className="flex items-center mb-4">
          <SlidersHorizontal className="h-5 w-5 text-green-500 mr-2" />
          <h2 className="text-xl font-semibold">Manual Predictions</h2>
        </div>

        <div className="flex flex-wrap gap-4 mb-4">
          <div>
            <label className="text-gray-600 font-semibold block mb-1">
              State of Charge (SOC)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={manualSOC}
              onChange={(e) => setManualSOC(e.target.value)}
              className="border rounded p-2 w-40"
            />
          </div>
          <div>
            <label className="text-gray-600 font-semibold block mb-1">
              State of Health (SOH)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={manualSOH}
              onChange={(e) => setManualSOH(e.target.value)}
              className="border rounded p-2 w-40"
            />
          </div>
          <button
            onClick={generateManualPredictions}
            className="bg-green-600 text-white px-4 py-2 rounded-md flex items-center"
          >
            <TrendingUp className="h-4 w-4 mr-2" />
            Generate Manual Predictions
          </button>
        </div>

        {manualPredictions && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(manualPredictions).map(([period, p]) => (
              <div
                key={period}
                className="border rounded-md p-4 shadow hover:shadow-lg bg-gradient-to-b from-green-50 to-white transition"
              >
                <h3 className="text-lg font-semibold mb-2 text-green-700">
                  {period.toUpperCase()}
                </h3>
                <p className="text-sm text-gray-500">SOC</p>
                <p className="text-2xl font-bold">
                  {(p.soc_next * 100).toFixed(1)}%
                </p>
                <p className="text-sm text-gray-500 mt-2">SOH</p>
                <p className="text-2xl font-bold">
                  {(p.soh_next * 100).toFixed(1)}%
                </p>
                <p className="text-sm text-gray-500 mt-2">Range</p>
                <p className="text-xl font-bold">{p.range_km} km</p>
                <p className="text-sm text-gray-500 mt-2">Life</p>
                <p className="text-lg font-semibold text-gray-800">
                  {p.remaining_useful_life_days} days
                </p>
                <p className="text-sm text-gray-500 mt-2">Confidence</p>
                <p className="text-lg font-semibold text-green-600">
                  {(p.confidence * 100).toFixed(1)}%
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 🔹 Live Telemetry Chart */}
      <div className="card mb-8 bg-white shadow-md p-5 rounded-xl">
        <div className="flex items-center mb-4">
          <Activity className="h-5 w-5 text-purple-500 mr-2" />
          <h2 className="text-xl font-semibold">Live Battery Telemetry</h2>
        </div>

        {telemetryData.length > 0 ? (
          <TimeSeriesChart
            data={telemetryData.map((d, i) => ({
              time_s: i,
              voltage_v: safe(d.voltage_v),
              current_a: safe(d.current_a),
              temperature_c: safe(d.temperature_c),
              soc: safe(d.state_of_charge),
              soh: safe(d.state_of_health),
            }))}
            xKey="time_s"
            lines={[
              { dataKey: "voltage_v", color: "#3b82f6", name: "Voltage (V)" },
              { dataKey: "current_a", color: "#ef4444", name: "Current (A)" },
              { dataKey: "temperature_c", color: "#f97316", name: "Temperature (°C)" },
            ]}
            height={400}
            grid
            showLegend
          />
        ) : (
          <p className="text-gray-500 italic">No telemetry data found.</p>
        )}
      </div>

      {/* 🔹 Telemetry Table */}
      <div className="card bg-white shadow-md p-5 rounded-xl">
        <div className="flex items-center mb-4">
          <Table className="h-5 w-5 text-indigo-500 mr-2" />
          <h2 className="text-xl font-semibold">Telemetry Data Table</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm border">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 border">#</th>
                <th className="p-2 border">Voltage (V)</th>
                <th className="p-2 border">Current (A)</th>
                <th className="p-2 border">Temp (°C)</th>
                <th className="p-2 border">SOC</th>
                <th className="p-2 border">SOH</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(telemetryData) &&
                telemetryData.map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50 text-center">
                    <td className="p-2 border">{i + 1}</td>
                    <td className="p-2 border">{safe(row.voltage_v)}</td>
                    <td className="p-2 border">{safe(row.current_a)}</td>
                    <td className="p-2 border">{safe(row.temperature_c)}</td>
                    <td className="p-2 border">
                      {row.state_of_charge
                        ? (row.state_of_charge * 100).toFixed(1) + "%"
                        : "--"}
                    </td>
                    <td className="p-2 border">
                      {row.state_of_health
                        ? (row.state_of_health * 100).toFixed(1) + "%"
                        : "--"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default NasaDataset;
