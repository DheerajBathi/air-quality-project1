import firebase_admin
from firebase_admin import credentials, firestore

# cred = credentials.Certificate("D:\air-quality-project\air-qualityproject-firebase-adminsdk-fbsvc-8666c5c0c6.json")
cred = credentials.Certificate(r"D:\air-quality-project\air-qualityproject-firebase-adminsdk-fbsvc-8666c5c0c6.json")

firebase_admin.initialize_app(cred)
db = firestore.client()

# Add test document
doc_ref = db.collection("test_collection").document("doc1")
doc_ref.set({"hello": "world"})
print("Document written!")
