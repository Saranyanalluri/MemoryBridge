from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import json
from pathlib import Path
from app.services.face_service import load_known_faces
from fastapi import UploadFile, File
from PIL import Image
import numpy as np
import os
import shutil

from fastapi import UploadFile, File, Form

from app.services.face_service import load_known_faces, recognize_face

app = FastAPI()
load_known_faces()
@app.on_event("startup")
def startup_event():
    load_known_faces()

# Allow frontend to access backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Path to memories.json
BASE_DIR = Path(__file__).resolve().parent.parent
MEMORY_FILE = BASE_DIR / "data" / "memories.json"


@app.get("/")
def home():
    return {"message": "MemoryBridge Backend Running 🚀"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/memory/{person}")
def get_memory(person: str):
    with open(MEMORY_FILE, "r", encoding="utf-8") as file:
        memories = json.load(file)

    person = person.lower()

    if person in memories:
        return memories[person]

    return {"error": "Person not found"}
@app.post("/recognize")
async def recognize(file: UploadFile = File(...)):

    image = Image.open(file.file).convert("RGB")
    image = np.array(image)

    result = recognize_face(image)

    if result["person"] is None:
        return {
            "recognized": False,
            "person": None,
            "bbox": result["bbox"]
        }

    return {
        "recognized": True,
        "person": result["person"],
        "bbox": result["bbox"]
    }
from pydantic import BaseModel

class RegisterRequest(BaseModel):
    name: str
    relationship: str


@app.post("/register")
def register_person(data: RegisterRequest):

    print("New Person:")
    print("Name:", data.name)
    print("Relationship:", data.relationship)

    return {
        "message": "Registration request received"
    }
from fastapi import UploadFile, File, Form
import shutil

@app.post("/upload-face")
async def upload_face(
    name: str = Form(...),
    file: UploadFile = File(...)
):

    folder = os.path.join("faces", name.lower())
    os.makedirs(folder, exist_ok=True)

    image_count = len(os.listdir(folder)) + 1

    image_path = os.path.join(
        folder,
        f"{image_count}.jpg"
    )

    with open(image_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {
        "message": f"Image {image_count} saved"
    }