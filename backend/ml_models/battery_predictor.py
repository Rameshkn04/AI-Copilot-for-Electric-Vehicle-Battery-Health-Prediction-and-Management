import os
import joblib
import numpy as np
from datetime import datetime

# Paths relative to this file
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_SOC_PATH = os.path.join(BASE_DIR, "soc_model.pkl")
MODEL_SOH_PATH = os.path.join(BASE_DIR, "soh_model.pkl")

# Load models at startup
try:
    soc_model = joblib.load(MODEL_SOC_PATH)
    soh_model = joblib.load(MODEL_SOH_PATH)
    print("✅ SOC & SOH Models Loaded Successfully")
except Exception as e:
    print(f"⚠️ Model load error: {e}")
    soc_model, soh_model = None, None


def predict_battery_health(vehicle_id: str):
    """
    High-level API that your trip planner or telemetry routes can call.
    It returns a compact health summary dict.
    """

    # Example synthetic input (replace with live telemetry in future)
    voltage = np.random.uniform(3.5, 4.1)
    current = np.random.uniform(-1.5, 1.5)
    temperature = np.random.uniform(25, 40)
    soc_input = np.array([[voltage, current, temperature]])

    # --- SOC prediction ---
    soc_pred = None
    if soc_model:
        soc_pred = soc_model.predict(soc_input)[0]
    else:
        soc_pred = 75.0  # fallback

    # --- SOH prediction ---
    soh_input = np.array([[voltage, current, temperature, soc_pred]])
    soh_pred = None
    if soh_model:
        soh_pred = soh_model.predict(soh_input)[0]
    else:
        soh_pred = 92.0  # fallback

    # --- Output summary ---
    result = {
        "vehicle_id": vehicle_id,
        "timestamp": datetime.now().isoformat(),
        "voltage": round(voltage, 3),
        "current": round(current, 3),
        "temperature": round(temperature, 2),
        "soc": round(soc_pred, 2),
        "soh": round(soh_pred, 2),
        "health_score": round((soh_pred + soc_pred) / 2, 2),
    }

    return result


def predict_soc(voltage: float, current: float, temperature: float):
    """
    Predict State of Charge (SOC)
    """
    if not soc_model:
        return None
    features = np.array([[voltage, current, temperature]])
    return float(soc_model.predict(features)[0])


def predict_soh(voltage: float, current: float, temperature: float, soc: float):
    """
    Predict State of Health (SOH)
    """
    if not soh_model:
        return None
    features = np.array([[voltage, current, temperature, soc]])
    return float(soh_model.predict(features)[0])
