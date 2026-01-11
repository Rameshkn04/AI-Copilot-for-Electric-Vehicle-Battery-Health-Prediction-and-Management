// frontend/src/utils/api.js
import axios from "axios";

// Base URL for your FastAPI backend
// If your backend runs on http://127.0.0.1:8000
// and your endpoints look like /api/trip/plan
const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
