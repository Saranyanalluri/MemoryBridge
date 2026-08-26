# MemoryBridge

### AI-Powered Voice & Memory Companion for Neurological Care

MemoryBridge is an AI-assisted healthcare platform designed to support people affected by neurological disorders such as Parkinson's disease and ALS.

The system combines facial recognition, voice analysis, personalized memory assistance, and Augmented Reality (AR) to create a contactless and personalized healthcare experience.

---

## Problem

Neurological disorders can gradually affect speech, memory, communication, and daily independence.

Traditional assessments often depend on periodic hospital visits and manual patient identification, making continuous monitoring difficult.

MemoryBridge aims to provide a more accessible approach through AI-powered voice monitoring and personalized assistance.

---

## Solution

MemoryBridge provides:

* Automatic patient identification using facial recognition
* Voice-based neurological monitoring
* Personalized memory and contextual reminders
* Dynamic registration of new patients
* Long-term tracking of voice characteristics
* AR-based assistance
* Remote and contactless monitoring

---

## Key Features

### Automatic Face Recognition

Uses InsightFace to identify registered individuals through the camera.

### Dynamic Patient Registration

Unknown visitors can be identified and registered through the application, allowing them to be recognized during future visits.

### Personalized Memory Assistance

After identifying a person, the system retrieves their stored relationship, memories, visit information, and personalized reminders.

### Voice-Based Neurological Analysis

The system is designed to analyze speech characteristics such as:

* Speech pauses
* Pitch variation
* Speech stability
* Jitter
* Shimmer
* Fluency

These features can help track changes over time and support neurological assessment.

> **Note:** The system is intended as an assistive monitoring tool and not as a replacement for professional medical diagnosis.

### AR Assistance

Future AR-glasses integration will provide contextual information, reminders, and patient assistance directly through the user's field of view.

---

## System Architecture

```text
              Camera / Microphone
                       |
                       v
              Next.js Frontend
              React + TypeScript
                       |
                       v
                  FastAPI
                   Backend
                       |
             +---------+---------+
             |                   |
             v                   v
       Face Analysis       Voice Analysis
        InsightFace           Librosa
             |                   |
             +---------+---------+
                       |
                       v
                Patient Memory
                  JSON Store
```

---

## Tech Stack

### Frontend

* Next.js
* React.js
* TypeScript
* Tailwind CSS
* Web Speech API

### Backend

* Python
* FastAPI

### AI / ML

* InsightFace
* ONNX Runtime
* NumPy
* OpenCV
* Pillow
* Librosa

### Data Storage

* JSON

### Browser APIs

* MediaDevices API
* Speech-to-Text
* Text-to-Speech

---

## Security & Privacy

Because the platform processes sensitive healthcare information, security is a core design consideration.

Planned security architecture includes:

* TLS/HTTPS for data transmission
* AES-256-GCM encryption for sensitive data
* Secure API-key management using environment variables
* Authentication and authorization
* Privacy-preserving patient identifiers

---

## Current Implementation

### Completed

* [x] Live webcam integration
* [x] Face detection and recognition
* [x] Automatic patient identification
* [x] Patient memory retrieval
* [x] Personalized AI reminders
* [x] Text-to-speech reminders
* [x] Unknown visitor detection
* [x] New patient registration interface

### In Development

* [ ] Automatic face-image capture during registration
* [ ] Dynamic face-database update
* [ ] Voice feature extraction
* [ ] Parkinson's / ALS speech progression tracking
* [ ] AI-generated clinical summaries
* [ ] Secure encrypted cloud communication
* [ ] AR glasses integration

---

## Project Structure

```text
MemoryBridge/
|
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   └── services/
│   │       └── face_service.py
│   │
│   ├── data/
│   │   └── memories.json
│   │
│   └── faces/
│       ├── ritesh/
│       └── saranya/
│
├── frontend/
│   ├── public/
│   └── src/
│       └── app/
│           ├── page.tsx
│           ├── layout.tsx
│           └── globals.css
│
└── .gitignore
```

---

## Running Locally

### Backend

```bash
cd backend

venv\Scripts\activate

uvicorn app.main:app --reload
```

Backend:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend:

```text
http://localhost:3000
```

---

## Methodology

```text
Camera / Microphone
        |
        v
Patient Identification
        |
        v
Face Recognition
        |
        v
Retrieve Patient Profile
        |
        v
Voice Recording
        |
        v
Speech Feature Extraction
        |
        v
Neurological Pattern Analysis
        |
        v
Longitudinal Tracking
        |
        v
AI-Assisted Summary
        |
        v
AR / Voice-Based Patient Assistance
```

---

## Uniqueness

1. AI + AR Assisted Healthcare
2. Automatic Face Recognition
3. Dynamic New Patient Registration
4. Real-Time Voice-Based Disease Tracking
5. Continuous and Contactless Telehealth Monitoring

---

## Disclaimer

MemoryBridge is a prototype developed for research and demonstration purposes.

It is not a medical diagnostic device and should not be used as a substitute for professional medical evaluation.

---

## Project Vision

Our goal is to build an intelligent healthcare companion that can:

> **Identify the patient → understand their speech → track neurological changes → provide personalized assistance → and support caregivers through AI and AR.**

---

## Future Scope

* AR glasses deployment
* Real-time voice biomarkers
* Advanced neurological ML models
* Secure cloud-based patient records
* Doctor and caregiver dashboard
* Multi-patient management
* Longitudinal health analytics
* Emergency alerts
