import os
import pandas as pd
import numpy as np
import joblib
from firebase_admin import credentials, firestore, initialize_app
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
from datetime import datetime

# Initialize Firebase
# cred = credentials.Certificate("D:\\air-quality-project\\serviceAccountKey.json")
cred = credentials.Certificate(r"D:\air-quality-project\air-qualityproject-firebase-adminsdk-fbsvc-8666c5c0c6.json")
initialize_app(cred)
db = firestore.client()

# Fetch Firestore data
def fetch_data():
    docs = db.collection("sensor_readings").stream()
    data = [d.to_dict() for d in docs]
    df = pd.DataFrame(data)
    df['timestamp'] = pd.to_datetime(df['timestamp'])
    df = df.sort_values('timestamp')
    return df

# Prepare features and target
def prepare_features(df, lags=3):
    df = df.reset_index(drop=True)
    for lag in range(1, lags+1):
        df[f'pm25_lag_{lag}'] = df['pm25'].shift(lag)
    df['target_pm25_next'] = df['pm25'].shift(-1)  # predict next reading
    df = df.dropna()
    X = df[[f'pm25_lag_{i}' for i in range(1, lags+1)] + ['pm10','temperature','humidity','co2']]
    y = df['target_pm25_next']
    return X, y

# Train model
def train_model():
    df = fetch_data()
    if len(df) < 10:
        print("Not enough data to train. Run simulator longer.")
        return
    X, y = prepare_features(df)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=False)
    pipeline = Pipeline([
        ('scaler', StandardScaler()),
        ('model', RandomForestRegressor(n_estimators=100, random_state=42))
    ])
    pipeline.fit(X_train, y_train)
    preds = pipeline.predict(X_test)
    print("MAE:", round(mean_absolute_error(y_test, preds),2))
    joblib.dump(pipeline, 'model.joblib')
    print("Model saved as model.joblib")

if __name__ == "__main__":
    train_model()

