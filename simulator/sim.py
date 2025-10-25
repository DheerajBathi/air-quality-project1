import time, random, math
from datetime import datetime, timezone
import firebase_admin
from firebase_admin import credentials, firestore

cred = credentials.Certificate(r"D:\air-quality-project\air-qualityproject-firebase-adminsdk-fbsvc-8666c5c0c6.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

def simulate_reading():
    hour = datetime.now().hour
    pm25 = max(0, 40 + 20 * math.sin((hour-7)*math.pi/12) + random.gauss(0,5))
    pm10 = max(pm25, pm25*(1 + random.uniform(0.1,0.4)))
    temperature = 25 + 6*math.sin((hour-3)*math.pi/12) + random.gauss(0,1)
    humidity = 50 + 10*math.cos((hour-5)*math.pi/12) + random.gauss(0,2)
    co2 = 400 + 20*math.sin(hour/24*2*math.pi) + random.gauss(0,10)

    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "pm25": round(pm25,2),
        "pm10": round(pm10,2),
        "temperature": round(temperature,2),
        "humidity": round(humidity,2),
        "co2": round(co2,1)
    }

def main():
    while True:
        doc = simulate_reading()
        db.collection("sensor_readings").add(doc)
        print("Pushed:", doc)
        time.sleep(10)

if __name__ == "__main__":
    main()


