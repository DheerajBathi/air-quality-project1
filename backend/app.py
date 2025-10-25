import os, joblib
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime, timezone
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Allow frontend to access API
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Firebase
cred = credentials.Certificate(r"D:\air-quality-project\air-qualityproject-firebase-adminsdk-fbsvc-8666c5c0c6.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

MODEL_PATH = "model.joblib"
MODEL = None

# Load ML model
if os.path.exists(MODEL_PATH):
    MODEL = joblib.load(MODEL_PATH)
else:
    print("Model not found! Train it first.")

# AQI conversion (PM2.5 → AQI)
def pm25_to_aqi(pm):
    breakpoints = [
        (0.0, 12.0, 0, 50),
        (12.1, 35.4, 51, 100),
        (35.5, 55.4, 101, 150),
        (55.5, 150.4, 151, 200),
        (150.5, 250.4, 201, 300),
        (250.5, 350.4, 301, 400),
        (350.5, 500.4, 401, 500)
    ]
    for c_low, c_high, i_low, i_high in breakpoints:
        if c_low <= pm <= c_high:
            aqi = ((i_high - i_low)/(c_high - c_low)) * (pm - c_low) + i_low
            return round(aqi)
    return None

# Sensor payload model
class SensorPayload(BaseModel):
    pm25: float
    pm10: Optional[float] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    co2: Optional[float] = None
    timestamp: Optional[str] = None

# Ingest new sensor reading
@app.post("/ingest")
def ingest(payload: SensorPayload):
    doc = payload.dict()
    if not doc.get("timestamp"):
        doc['timestamp'] = datetime.now(timezone.utc).isoformat()
    db.collection("sensor_readings").add(doc)
    return {"status": "ok"}

# Get latest reading
@app.get("/latest")
def latest():
    docs = list(db.collection("sensor_readings").order_by("timestamp", direction=firestore.Query.DESCENDING).limit(1).stream())
    if not docs:
        raise HTTPException(status_code=404, detail="No data")
    data = docs[0].to_dict()
    data['aqi'] = pm25_to_aqi(data['pm25'])
    return data

# Predict next PM2.5 / AQI
@app.get("/predict")
def predict():
    global MODEL
    if MODEL is None:
        raise HTTPException(status_code=500, detail="Model not loaded")
    docs = list(db.collection("sensor_readings").order_by("timestamp", direction=firestore.Query.DESCENDING).limit(3).stream())
    docs = [d.to_dict() for d in docs][::-1]
    if len(docs) < 3:
        raise HTTPException(status_code=400, detail="Not enough data for prediction")
    X = [[docs[-1-i]['pm25'] for i in range(3)][::-1] + [docs[-1]['pm10'], docs[-1]['temperature'], docs[-1]['humidity'], docs[-1]['co2']]]
    pred_pm25 = float(MODEL.predict(X)[0])
    return {"pred_pm25": round(pred_pm25,2), "pred_aqi": pm25_to_aqi(pred_pm25)}

# Get last N historical readings
@app.get("/history", response_model=List[SensorPayload])
def history(limit: int = 24):
    docs = list(db.collection("sensor_readings").order_by("timestamp", direction=firestore.Query.DESCENDING).limit(limit).stream())
    history_list = [d.to_dict() for d in docs][::-1]
    for d in history_list:
        d['aqi'] = pm25_to_aqi(d['pm25'])
    return history_list

