from insightface.app import FaceAnalysis
from PIL import Image
import numpy as np
import os

# Initialize InsightFace
app = FaceAnalysis()
app.prepare(ctx_id=0)

FACES_DIR = "faces"

known_faces = {}

def load_known_faces():
    global known_faces
    known_faces = {}

    for person in os.listdir(FACES_DIR):

        person_folder = os.path.join(FACES_DIR, person)

        if not os.path.isdir(person_folder):
            continue

        embeddings = []

        for file in os.listdir(person_folder):

            image_path = os.path.join(person_folder, file)

            image = Image.open(image_path).convert("RGB")

            image = np.array(image)

            faces = app.get(image)

            if len(faces) > 0:
                embeddings.append(faces[0].embedding)

        if embeddings:
            known_faces[person] = embeddings

    print("Loaded Faces:", list(known_faces.keys()))