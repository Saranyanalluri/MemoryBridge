from insightface.app import FaceAnalysis
from PIL import Image
import numpy as np
import os
from numpy.linalg import norm

# Initialize InsightFace
app = FaceAnalysis()
app.prepare(
    ctx_id=0,
    det_size=(320, 320)
)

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

def cosine_similarity(a, b):
      return np.dot(a, b) / (norm(a) * norm(b))

def recognize_face(image):

    faces = app.get(image)

    if len(faces) == 0:
      return {
        "person": None,
        "bbox": None
    }

    embedding = faces[0].embedding
    bbox = faces[0].bbox.astype(int).tolist()

    best_match = None
    best_score = -1

    for person, embeddings in known_faces.items():

        for known_embedding in embeddings:

            score = cosine_similarity(embedding, known_embedding)

            if score > best_score:
                best_score = score
                best_match = person

    if best_score > 0.45:
      return {
        "person": best_match,
        "bbox": bbox
      }

    return {
       "person": None,
        "bbox": bbox
    }