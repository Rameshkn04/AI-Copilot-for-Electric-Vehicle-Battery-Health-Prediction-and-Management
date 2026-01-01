from pydantic import BaseModel
from typing import List

class Telemetry(BaseModel):
    voltage: float
    current: float
    temperature: float
    soc: float

class BatteryRequest(BaseModel):
    telemetry: List[Telemetry]
