// frontend/src/components/TripSummary.js
import React from "react";

export default function TripSummary({ plan }) {
  return (
    <div className="bg-white shadow-md rounded-lg p-4">
      <h3 className="text-lg font-bold mb-2 text-gray-800">Trip Summary</h3>
      <p>Distance: <b>{plan.total_distance_km?.toFixed(2)} km</b></p>
      <p>Estimated Range: <b>{plan.estimated_range_km?.toFixed(2)} km</b></p>
      <p>Status: <b>{plan.message}</b></p>

      {plan.suggested_stops?.length > 0 && (
        <div className="mt-3">
          <h4 className="font-semibold">Charging Stops:</h4>
          <ul className="list-disc ml-6 text-sm text-gray-700">
            {plan.suggested_stops.map((s, i) => (
              <li key={i}>
                ⚡ {s.name} ({s.connector_type})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
