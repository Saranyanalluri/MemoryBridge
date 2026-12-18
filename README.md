# MemoryBridge

**A local research prototype for visitor recognition and personalized memory cues.**

[![Next.js 16.3.0](https://img.shields.io/badge/Next.js-16.3.0-black)](https://nextjs.org/docs/app/getting-started/installation)
[![FastAPI](https://img.shields.io/badge/API-FastAPI-009688)](https://fastapi.tiangolo.com/tutorial/request-files/)
[![ONNX Runtime](https://img.shields.io/badge/Inference-ONNX_Runtime-005CED)](https://onnxruntime.ai/docs/install/)

[Feature status](#feature-status) · [Architecture](#system-architecture) · [API](#application-and-api) · [Privacy](#storage-and-privacy-review) · [Local setup](#local-installation-and-execution) · [Verification](#verification) · [Research](#neurological-monitoring-research-and-future-work)

## Executive summary

MemoryBridge explores how a camera-assisted interface can help someone recall who is visiting and bring a familiar topic into the conversation. The browser sends periodic webcam stills to a local FastAPI service. A pretrained InsightFace model extracts a face embedding, and the service compares it with a gallery built from enrollment photos. An accepted match selects a written memory cue from a JSON file. The interface presents the cue as text and can read it aloud through browser speech synthesis.

The repository contains a prototype for visitor orientation and caregiver-assisted demonstrations using fictional records. The face match is an identity suggestion. A false match can show or read out the wrong person's information. There is no clinical validation, neurological monitoring, diagnostic or treatment evidence, or assessment of HIPAA or GDPR compliance.

## Healthcare motivation and intended users

Recognizing a visitor and recalling the context of a previous visit can involve separate tasks. A person may need a prompt for a name, relationship, or conversation topic, and a caregiver may need to supply the same context repeatedly. MemoryBridge makes those cues available in a single view. Its design poses a research question about whether an optional cue can support conversation while preserving autonomy and minimizing incorrect or unwanted disclosures.

| Intended user or setting | Example use case |
| --- | --- |
| Older adults and people who benefit from memory cues | Read or hear a short reminder about a familiar visitor during a supervised demonstration. |
| Family caregivers and support workers | Help prepare a fictional relationship card and select a short conversation prompt. The current interface has no caregiver account or record editor. |
| Assistive technology and healthcare researchers | Study whether people can interpret the cue, recover from a mistaken match, or proceed when camera access is denied. |

Potential study settings include home-care simulations, supervised memory-support sessions, and accessibility evaluations. Real-world use with patients, visitors, or private records would require consent, data protection, and human-factors evaluation.

## Feature status

“Verified” refers to the audit described under [Verification](#verification). The tests of source logic use synthetic fixtures and mocked dependencies.

| Status | Capability | Evidence and scope |
| --- | --- | --- |
| Fully implemented and verified | Case-insensitive memory lookup and missing-person response | Executed the repository's handler with a synthetic JSON fixture. |
| Fully implemented and verified | Cosine similarity, best-candidate selection, strict threshold and no-face return | Executed the repository's matcher with synthetic vectors and a mocked detector. |
| Fully implemented and verified | API startup and no-face detection on CPU | Loaded the official model pack in a temporary environment and verified the no-face response to a blank image through FastAPI. |
| Fully implemented and verified | Browser frame polling and speech request wiring | Headless Chromium sent synthetic camera frames to FastAPI and passed the unknown-visitor cue to a stubbed speech method. |
| Implemented but unverified | Physical device use, face-positive identification with pretrained embeddings, successful visitor-card rendering and audible playback | The build and synthetic checks exercise only part of the device and model workflow. |
| Partially implemented | Dynamic registration | The browser submits name and relationship and attempts ten image uploads. The server logs the metadata and saves image bytes. A restart is needed to rebuild the gallery, and a matching memory entry must be prepared separately. |
| Partially implemented | Unknown visitor UX and camera overlay | The backend distinguishes a rejected face from no face by its bounding box. The interface directs both to registration and renders a fixed guide with an optional two-dimensional information card. |
| Planned or proposed | Speech-to-text, Librosa voice analysis, Parkinson’s and ALS monitoring, longitudinal records and clinical summaries | Research directions. The repository contains no audio capture, feature extractor, disease model, longitudinal store or summary generator. |
| Planned or proposed | Consent management, access control, encryption, biometric lifecycle controls and AR glasses integration | Design work remains. The current card uses CSS positioning over the webcam view. |

## System architecture

```mermaid
flowchart LR
    camera["Camera via browser permission"] --> ui["Next.js client page"]
    ui -->|"JPEG stills and enrollment requests"| api["FastAPI on loopback"]
    api -->|"Decoded images"| vision["InsightFace and ONNX Runtime"]
    models[("Model cache under the user profile")] --> vision
    photos[("Enrollment photos in backend/faces")] -->|"Decoded during startup"| vision
    api -->|"Enrollment uploads"| photos
    vision -->|"Enrollment vectors"| gallery[("In-process embedding gallery")]
    vision -->|"Probe vector and face box"| match["NumPy cosine matcher"]
    gallery --> match
    match -->|"Candidate identity and face box"| api
    ui -->|"Lookup by identity"| api
    api -->|"Parse JSON per lookup"| memory[("backend/data/memories.json")]
    api -->|"Recognition and memory responses"| ui
    ui -->|"User requests spoken cue"| speech["Browser speech synthesis"]
```

### End-to-end interaction

```mermaid
sequenceDiagram
    actor Visitor
    participant UI as Browser and Next.js
    participant API as FastAPI
    participant Face as Face service
    participant Store as Local JSON and photo files
    Visitor->>UI: Grant camera access for a demo
    loop Next attempt about one second after the previous attempt finishes
        UI->>API: POST /recognize with a JPEG screenshot
        API->>Face: Decode RGB pixels and match first detected face
        Face-->>API: Candidate and box, or no accepted candidate
        API-->>UI: recognized, person, bbox
        alt Accepted identity and frontend requests its record
            UI->>API: GET /memory/{person}
            API->>Store: Read JSON and look up lowercase key
            API-->>UI: Stored cue or missing-person object
            UI-->>Visitor: Render the visitor card
        else Rejected face or no face
            UI-->>Visitor: Show unknown visitor and registration action
        end
    end
    opt User chooses Speak Reminder
        Visitor->>UI: Click the speech button
        UI-->>Visitor: Browser speaks stored or fallback text
    end
    opt User opens enrollment
        Visitor->>UI: Enter fictional name and relationship
        UI->>API: POST /register with JSON metadata
        API-->>UI: Acknowledge and log metadata
        loop Up to ten captured screenshots
            UI->>API: POST /upload-face with name and JPEG
            API->>Store: Write numbered image file
        end
    end
```

### Recognition and memory data flow

```mermaid
flowchart TD
    q["Webcam JPEG"] --> rgb["Pillow decodes RGB into a NumPy array"]
    rgb --> detection{"InsightFace detects a face"}
    detection -->|No| none["recognized false, person null, bbox null"]
    detection -->|Yes| first["First detected face: embedding and integer bbox"]
    first --> sim["Compare with every stored enrollment vector"]
    gallery[("In-memory gallery from startup photos")] --> sim
    sim --> decision{"Maximum cosine score greater than 0.45"}
    decision -->|No| unknown["recognized false, person null, bbox present"]
    decision -->|Yes| known["recognized true, person key and bbox"]
    known --> lookup["Browser requests record by lowercase identity key"]
    records[("JSON memory records")] --> lookup
    lookup --> cue["Card fields and prewritten reminder"]
```

## Face detection and identification

- [`face_service.py`](backend/app/services/face_service.py) instantiates `FaceAnalysis()` at module import and calls `prepare(ctx_id=0, det_size=(320, 320))`. The detector uses a 320 × 320 configured input size. The browser requests a 640 × 480 camera stream, and the actual capture dimensions may vary by device.
- The upstream default `buffalo_l` pack uses SCRFD detection and a ResNet-50 recognition model. InsightFace handles inference and face alignment for embedding extraction through ONNX Runtime. The repository leaves the model pack, provider selection and allowed modules to upstream defaults. `ctx_id=0` alone does not establish GPU use. The UI consumes identity and box fields only. [InsightFace model zoo](https://github.com/deepinsight/insightface/blob/master/model_zoo/README.md), [ONNX Runtime installation](https://onnxruntime.ai/docs/install/)
- Pillow decodes enrollment photos and query images as RGB NumPy arrays. Both paths use `faces[0]`, with no application-level face prioritization or multi-person matching. Check the RGB/BGR assumptions of the installed InsightFace version before calibrating or changing preprocessing.
- The gallery keeps one embedding for each usable photo under its parent directory name. There is no template averaging, dimension hardcoding, or vector database. The app stores vectors in process memory and builds them again from photos when the server starts.

For a probe vector $q$ and an enrollment vector $e_i$, the score is

$$
s(q,e_i)=\frac{q\cdot e_i}{\lVert q\rVert_2\lVert e_i\rVert_2}, \qquad i^*=\operatorname*{arg\,max}_i s(q,e_i).
$$

This is open-set, one-to-many identification. The winning template's directory label is returned only when its score is **strictly greater than 0.45**. A score equal to 0.45 is rejected. With no detected face the returned box is `null`. With a detected face and no accepted match, including an empty gallery, the box is present. The API exposes neither the score nor competing candidates. The UI uses the same registration prompt for both negative results.

### Accuracy and threshold limits

The threshold is a hardcoded similarity cutoff. It has no documented calibration, probability interpretation, or measured MemoryBridge accuracy. Selecting the maximum over individual samples can make outcomes sensitive to gallery size and unequal photo counts. The system uses one frame at a time and has no liveness check, image-quality gate, second-best margin, or caregiver confirmation. Lighting, pose, occlusion, look-alikes, camera quality and multiple faces can affect the result. A false acceptance can disclose a visitor card, and a false rejection can prompt unnecessary enrollment.

A project-specific evaluation would separate enrollment, calibration and held-out capture sessions, include both enrolled and unenrolled probes, and report false positive identification rate (FPIR), false negative identification rate (FNIR), and failure-to-detect rate. Sweep the threshold and stratify results by capture conditions, gallery size and relevant cohorts where consent and sample size support it. Benchmark numbers from an upstream model are specific to its evaluation protocol. [NIST FRTE 1:N methodology](https://pages.nist.gov/frvt/html/frvt1N.html), [Deng et al., ArcFace](https://openaccess.thecvf.com/content_CVPR_2019/papers/Deng_ArcFace_Additive_Angular_Margin_Loss_for_Deep_Face_Recognition_CVPR_2019_paper.pdf)

## Registration, memory and speech

1. The unknown visitor card exposes a registration form. `POST /register` accepts a name and relationship, prints both and returns an acknowledgement. It creates no profile.
2. The browser attempts ten sequential screenshots, sleeping 500 ms after each upload attempt that has a screenshot. Skipped captures and HTTP errors can still lead to a completion alert. Recognition polling continues during registration.
3. `POST /upload-face` lowercases the submitted name, uses it as a subdirectory under `faces/` and saves the uploaded bytes in a numbered `.jpg` file. The route does not validate the image or rebuild the gallery. Restart the backend to load new photos.
4. For a matched visitor, `GET /memory/{person}` uses the lowercase identity as a key. Add a matching fictional record in a disposable demo copy to show the complete visitor card. The last-visit value is authored data. The detection time shown in the UI is a browser timestamp and does not update the file.

| Component | Behavior |
| --- | --- |
| Pretrained AI | InsightFace detects faces and produces embeddings. The repository contains no model training or fine-tuning. |
| Deterministic retrieval | NumPy chooses a candidate, and the memory route performs an exact lookup of the normalized key. The displayed `ai_reminder` text is stored in JSON or supplied by a frontend fallback. |
| Text-to-speech | The **Speak Reminder** button passes the text to `speechSynthesis.speak(new SpeechSynthesisUtterance(...))`. Voice selection and offline availability depend on the browser and OS. The app does not select a local-only voice or handle speech errors. [MDN speech synthesis](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis), [MDN local and remote voices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) |
| Speech-to-text and voice features | No microphone stream, transcript, audio upload, Librosa dependency, or extraction of pitch, pauses, jitter, shimmer or fluency. Webcam audio is explicitly disabled. |
| Generative AI | No LLM, prompt pipeline, vector retrieval for text, generated reminders or clinical summaries. |

## Application and API

### Frontend

[`page.tsx`](frontend/src/app/page.tsx) is a single client component with React state for the selected visitor, memory card, detection time, registration and capture progress. A ref guards against overlapping recognition requests within the polling loop. The next attempt is scheduled after the previous attempt finishes. The page has no polling teardown, and the callback can retain its initial `currentPerson` value, leading to repeated lookups for a visitor who stays in frame.

The camera and memory panels use a responsive Tailwind grid. The camera guide is drawn at fixed coordinates. The backend bounding box is stored in React state and does not drive the guide. The optional card sits beside the camera at a fixed offset, with no AR session, pose tracking or spatial anchoring. The root layout uses `next/font/google` for Geist and Geist Mono and retains starter metadata. [Next.js font module](https://nextjs.org/docs/app/api-reference/components/font)

### Backend and HTTP contract

[`main.py`](backend/app/main.py) registers the routes on a single FastAPI app. It loads the gallery at import and again on FastAPI startup. `/health` is a process response with no model-provider or gallery readiness checks. CORS permits the frontend origin `http://localhost:3000` and enables credentials, all methods and all headers for that origin.

| Method and path | Request | Response and behavior |
| --- | --- | --- |
| `GET /` | — | HTTP 200 with a `message` string. |
| `GET /health` | — | HTTP 200 with `{"status":"healthy"}`. |
| `GET /memory/{person}` | `person` path string | HTTP 200 with a stored record, or `{"error":"Person not found"}`. The frontend treats the returned object as a card even when fields are missing. |
| `POST /recognize` | `multipart/form-data` with `file` | HTTP 200 with `recognized: boolean`, `person: string or null` and `bbox: [x1, y1, x2, y2] or null` in input-frame pixel coordinates. |
| `POST /register` | `application/json` with required string fields `name` and `relationship` | HTTP 200 with `{"message":"Registration request received"}`. Logs fields without saving a memory record. |
| `POST /upload-face` | `multipart/form-data` with text `name` and `file` | HTTP 200 with `{"message":"Image N saved"}` after writing bytes. |
| `GET /docs`, `GET /redoc`, `GET /openapi.json` | — | FastAPI’s default interactive docs and generated OpenAPI schema. |

FastAPI validates required body and multipart fields and normally returns HTTP 422 for request validation failures. The app declares no typed response models. Invalid image data or missing, malformed or unreadable storage can produce unhandled server errors. [FastAPI file and multipart requests](https://fastapi.tiangolo.com/tutorial/request-files/)

## Storage and privacy review

| Store | Location and behavior |
| --- | --- |
| Written memories | `backend/data/memories.json`, resolved from the source file. A top-level object maps lowercase identity keys to records with five string fields. Each lookup reads and parses the whole file. |
| Enrollment photos | `faces/<lowercase-name>/` relative to the backend process working directory. When run as documented this is `backend/faces/`. The current checkout has no tracked photo directory. |
| Biometric templates | A process-local mapping from directory names to lists of NumPy embedding arrays. Each worker would have a separate gallery and would rebuild it from photos. |
| Transient inputs | Recognition screenshots are sent as multipart uploads and decoded for inference. The route does not explicitly archive them. Framework upload spooling and OS temporary storage may apply. |

Use a fictional record like this in a disposable demo copy of the JSON file.

```json
{
  "avery_demo": {
    "name": "Avery Demo",
    "relationship": "Friend",
    "last_visit": "2025-01-15",
    "shared_memory": "You solved a crossword together.",
    "ai_reminder": "Ask Avery about the next puzzle."
  }
}
```

The JSON store has no migration, locking or transactional write path. A concurrent external edit can expose an incomplete document to readers. Photo uploads choose filenames by counting directory entries, so concurrent uploads or gaps in numbering can cause collisions. Templates also remain stale after enrollment until the process reloads.

| Area | Finding |
| --- | --- |
| Sensitive repository paths | `backend/data/memories.json` is tracked and contains person-linked names, relationships, visit information and memories of unverified provenance. Git history also contains face-image paths matching `backend/faces/*/*.jpg` and `backend/faces/*/*.jpeg`. Those paths are grouped to avoid publishing identity labels. No data files were removed or altered during this audit. |
| Authentication and authorization | No sign-in, sessions, roles, per-person authorization or audit trail. CORS is a browser control. API clients able to reach the server can call memory and upload routes. |
| Patient, visitor and caregiver consent | The browser handles device permissions. The app has no informed-consent record, caregiver delegation, withdrawal process, capture pause control or retention policy. Camera permission does not establish permission from everyone in frame. |
| Transport and storage encryption | Local requests use HTTP. The application implements no TLS, file encryption or key management. Photos and records are readable by accounts with filesystem access. Host-level security was outside the audit. |
| Biometric protection | Raw photos persist; embeddings are held in application memory and linked to directory labels. There is no app-level deletion workflow, template protection, access logging, or backup policy. A face embedding remains sensitive biometric data. |
| Uploads and logs | The upload route lacks app-level file size and content checks or path confinement for submitted names. A corrupt photo can prevent the gallery from loading. Registration prints submitted names and relationships, and gallery loading logs identity labels. The root `.gitignore` does not exclude the enrollment directory. |
| Credentials and configuration | No hardcoded credential was identified by source review and a credential-pattern scan of tracked files. The two localhost addresses are hardcoded configuration. The scan cannot establish that Git history contains no secrets. |
| Camera and microphone | Browser camera permission and a secure context are required. Localhost qualifies in supported browsers. The webcam is configured with `audio={false}`, so the app does not request microphone input. The UI’s camera and engine availability labels are hardcoded. [MDN camera permission and secure contexts](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) |
| External dependencies | Initial setup may contact package registries and the InsightFace model host. Next.js may retrieve Google Fonts during compilation. Browser voices may use a remote service. The vision request itself goes to the configured loopback backend and the repository contains no cloud vision API call. |

Keep demonstrations on loopback with fictional records and synthetic images. For assistive studies, prioritize informed participation, explicit start and stop controls, a manual cue option, correction of identity suggestions, and access, retention and deletion controls for photos and records. Report incorrect prompts and unintended disclosures as safety outcomes.

## Stack and repository layout

| Layer | Technology |
| --- | --- |
| Web | Next.js 16.3.0 App Router, React and React DOM 19.2.8, TypeScript 5.9.3, Tailwind CSS 4.3.3, react-webcam 7.2.0. Versions reflect the tracked lockfile. |
| API | Python, FastAPI, Pydantic, Uvicorn, python-multipart. The repository does not pin Python dependencies. |
| Vision | InsightFace, ONNX Runtime, NumPy and Pillow. OpenCV is an upstream InsightFace dependency. |
| Speech and persistence | Browser Web Speech synthesis, local JSON, local image files and an in-memory embedding gallery. |
| Tooling | npm lockfile, ESLint 9.39.5, Next.js and TypeScript configuration, PostCSS. |

```text
MemoryBridge/
├── .gitignore
├── README.md
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   └── services/
│   │       └── face_service.py
│   └── data/
│       └── memories.json
└── frontend/
    ├── .gitignore
    ├── AGENTS.md
    ├── CLAUDE.md
    ├── README.md
    ├── eslint.config.mjs
    ├── next.config.ts
    ├── package-lock.json
    ├── package.json
    ├── postcss.config.mjs
    ├── public/
    │   ├── file.svg
    │   ├── globe.svg
    │   ├── next.svg
    │   ├── vercel.svg
    │   └── window.svg
    ├── src/app/
    │   ├── favicon.ico
    │   ├── globals.css
    │   ├── layout.tsx
    │   └── page.tsx
    └── tsconfig.json
```

The tree lists files in the current Git checkout. The local `backend/venv/` and required `backend/faces/` directory are created during setup. The frontend README is the Next.js starter guide. There is no tracked Python dependency manifest, test suite, CI workflow or project license file.

## Local installation and execution

### Prerequisites and model setup

- Use a 64-bit Python environment supported by ONNX Runtime. Python 3.12 was used for the Windows checks. On Linux, ensure Python's `venv` module is installed. On macOS, use a Python build matching the machine architecture. Windows ONNX Runtime packages require the Microsoft Visual C++ runtime. [ONNX Runtime installation](https://onnxruntime.ai/docs/install/)
- Install Node.js 20.9 or newer with npm. Use a modern desktop browser, a webcam for live recognition, and an audio output device for speech. The local setup uses the CPU ONNX Runtime package. GPU execution depends on the installed provider and hardware, and CUDA requires compatible CUDA and cuDNN versions. There is no verified minimum amount of RAM, VRAM, or CPU throughput. [Next.js system requirements](https://nextjs.org/docs/app/getting-started/installation), [ONNX Runtime installation](https://onnxruntime.ai/docs/install/)
- The repository ships no weights. The ordinary `FaceAnalysis()` call uses the upstream default pack, `buffalo_l`, which is listed at about **326 MB**. Allow disk space for the models, dependencies and any downloaded archive. InsightFace can fetch the pack into `~/.insightface/models/buffalo_l/` on initialization. For an offline run, obtain the upstream model archive in advance and unpack the `.onnx` files directly inside that directory for the account running Uvicorn. [InsightFace PyPI package](https://pypi.org/project/insightface/), [Official model release](https://github.com/deepinsight/insightface/releases/tag/v0.7), [Model zoo and pack size](https://github.com/deepinsight/insightface/blob/master/model_zoo/README.md)
- InsightFace publishes its inference code under MIT and restricts the public pretrained weights to non-commercial research. Commercial use of those weights requires a separate license. The MemoryBridge repository has no project license file, so clarify reuse terms with the repository owner. [InsightFace licensing](https://www.insightface.ai/#licensing)

### Terminal 1 · FastAPI

Run from the repository root. Keep the backend working directory at `backend/` because `faces` is a relative path. Create an empty gallery directory before the first import. Use a disposable copy with a synthetic memory file if you plan to exercise the visitor card or enrollment.

**Windows PowerShell**

```powershell
Set-Location backend
python -m venv venv
New-Item -ItemType Directory -Path faces -Force | Out-Null
.\venv\Scripts\python.exe -m pip install fastapi pydantic uvicorn python-multipart pillow numpy insightface onnxruntime
.\venv\Scripts\python.exe -m pip check
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Linux and macOS**

```bash
cd backend
python3 -m venv venv
mkdir -p faces
./venv/bin/python -m pip install fastapi pydantic uvicorn python-multipart pillow numpy insightface onnxruntime
./venv/bin/python -m pip check
./venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Once the server starts, open [the health endpoint](http://127.0.0.1:8000/health) and [interactive API documentation](http://127.0.0.1:8000/docs). This install command is inferred from imports and runtime requirements. Exact resolved package versions depend on the platform and package index. Avoid adding a second ONNX Runtime distribution to the same environment when trying GPU inference.

### Terminal 2 · Next.js

From the repository root, try the lockfile installation.

```bash
cd frontend
npm ci
```

On Windows PowerShell use `npm.cmd` if script execution policy blocks `npm.ps1`. With npm 11.6.2, the tracked lockfile produced an `EUSAGE` error for a missing `@emnapi/runtime` entry. If this happens, use `npm install` **in a disposable copy** of the frontend. That command may update the copied lockfile. Once installation succeeds, start the dev server on loopback.

```bash
npm run dev -- --hostname 127.0.0.1
```

Use `npm run lint` and `npm run build` for separate checks. A successful build can be served with `npm run start -- --hostname 127.0.0.1`.

Open [http://localhost:3000](http://localhost:3000) and grant camera access for a camera demo. Keep that hostname and port because FastAPI permits that exact frontend origin. The backend URL in the browser is `http://127.0.0.1:8000`. For a synthetic recognition demo, prepare a validated synthetic face image under `backend/faces/avery_demo/` and use the fictional JSON record above. Start or restart the backend after adding photos. Present a separate synthetic query image to `POST /recognize` using the API docs, or use the browser flow with a synthetic camera feed. Matching depends on whether the detector and recognition model can process the chosen synthetic images.

### Configuration

The application reads no custom environment variables, `.env` files or API keys. There is no `NEXT_PUBLIC_*` backend URL setting.

| Setting | Location or value |
| --- | --- |
| Browser API base URL | Inline in `frontend/src/app/page.tsx`, `http://127.0.0.1:8000` |
| Allowed frontend origin | `backend/app/main.py`, `http://localhost:3000` |
| Model, runtime provider and cache | `FaceAnalysis()` library defaults and the current OS user’s model cache |
| Detection size and identity threshold | `backend/app/services/face_service.py`, `(320, 320)` and strict `> 0.45` |
| Gallery and JSON paths | Working-directory-relative `faces/` and source-relative `backend/data/memories.json` |
| Polling and capture | Frontend schedules the next poll after 1,000 ms, attempts ten enrollment captures, and waits 500 ms after each upload with a screenshot |

## Verification

Checks ran on Windows with Python 3.12.10, Node.js 26.15.0 and npm 11.6.2. Dependencies, model files, enrollments and build artifacts used for integration checks lived in temporary directories outside the checkout.

| Check | Observed result |
| --- | --- |
| Existing tests | `python -m pytest --capture=no -p no:cacheprovider` collected zero tests (exit 5). The frontend defines no test script. |
| Static and synthetic checks | Both Python modules parsed. The tracked JSON parsed with the declared field types. Nine synthetic source assertions passed for lookup, similarity, best-match selection, strict cutoff, empty gallery and no-face handling. |
| Python dependencies | `pip check` passed in a fresh audit venv with FastAPI 0.168.3, InsightFace 2.2 and ONNX Runtime 1.32.0. The system environment separately reported an unrelated `azure-iot-device` and `paho-mqtt` conflict. |
| FastAPI and model | TestClient checks passed for root, health, OpenAPI, CORS, lookup, missing record, required upload, registration and photo upload without gallery or memory refresh. The official `buffalo_l` detector ran on `CPUExecutionProvider` and returned no face for a blank image. Face-positive and rejected-candidate responses used synthetic embeddings and a mocked detector. |
| Frontend install and dependency check | `npm ci` failed on the tracked lockfile with `EUSAGE` and a missing `@emnapi/runtime` entry. `npm install` succeeded in a temporary frontend copy. `npm ls --depth=0` exited successfully and listed three extraneous optional/WASM-related packages. |
| Frontend build and lint | `npm run build` passed in the temporary copy, including TypeScript and static generation. `npm run lint` exited successfully with two warnings for unused `bbox` and a missing `useEffect` dependency. |
| Headless browser and live servers | Next.js served its production build and FastAPI served `/health` and `/docs` over loopback. Chromium displayed the unknown visitor flow from a synthetic camera stream, passed the fallback reminder to a stubbed speech method, and uploaded ten synthetic enrollment frames. |
| Documentation | All three Mermaid diagrams parsed and the repository-relative file links resolved. All three badge URLs returned SVGs. |

Physical webcam and speaker behavior, positive identification with real model embeddings, clinical outcomes, GPU inference, Linux/macOS execution and accessibility with assistive devices remain unverified. External package registries, the model download and build-time font fetching were available for this audit after network access was enabled. The app does not integrate a clinical service or a cloud inference endpoint.

### Reproduction protocol

1. Run `python -m pytest --capture=no -p no:cacheprovider` at the root. Use `python -m pip check` inside the intended backend environment and `npm ls --depth=0` inside the installed frontend.
2. Parse both Python modules and validate the JSON schema using field names and primitive types without printing record contents. Stub the detector and use synthetic vectors to test accepted matches, scores equal to or below the threshold, an empty gallery, and no detected face. Exercise mixed-case and missing keys with a fictional JSON fixture.
3. Run the backend with an empty gallery, then repeat with synthetic enrollment photos. Check `/health` and both recognized and rejected response shapes. Verify missing records, invalid uploads, enrollment before and after a restart, and a wrong-person recovery scenario using synthetic data.
4. Build and lint the frontend separately. For browser and device coverage, check granted and denied camera permission, API failure, small-screen layout, keyboard and screen-reader use, and speech with both available and unavailable voices.

## Computational cost and performance

Let $N$ be the number of stored embeddings, $d$ the embedding dimension, and $B$ the JSON file size in bytes. For each detected probe, template search takes $O(Nd)$ time and the gallery uses $O(Nd)$ vector storage, plus Python object overhead. The implementation recomputes vector norms during each comparison. A memory request parses $O(B)$ bytes. Startup decodes images and runs model inference for each enrollment photo twice under the current import and startup hooks. Concurrent server workers would duplicate the gallery and model sessions.

Camera cadence is request duration plus about one second, including screenshot generation, upload, image decoding and inference. The ten-image enrollment loop includes up to about five seconds of programmed spacing plus upload and processing time. ONNX execution and image input costs depend on hardware and capture conditions. The audit measured no inference latency, sustained throughput, peak memory or hardware limits. A benchmark should report cold and warm startup, median and tail end-to-end latency, peak resident memory, gallery size, camera dimensions, package versions and the actual execution provider.

## Accessibility and human factors

The interface has separated panels, text headings, prominent status text, large main actions and optional speech for the reminder. It has limited recovery guidance. The camera and engine indicators do not reflect failures, status updates lack live announcements, and registration input fields use placeholders without visible persistent labels. The fixed card offset can obscure adjacent content or overflow on small screens. Native buttons provide a starting point for keyboard navigation, while focus behavior, screen-reader announcements, zoom, reflow, contrast and target sizes still need hands-on checks.

A study with older adults, people with cognitive impairments and caregivers should evaluate readability, time to understand a cue, confidence in correcting it, permission recovery, and whether audible cues expose personal information in shared spaces. Give participants a manual route to the cue and control over speech and camera scanning. [W3C WCAG 2.2 guidance](https://www.w3.org/WAI/WCAG22/Understanding/), [W3C cognitive accessibility guidance](https://www.w3.org/TR/coga-usable/)

## Neurological monitoring research and future work

MemoryBridge’s proposed voice research would ask whether repeated, consented speech tasks can yield stable within-person measures under realistic recording conditions. A protocol could examine pause durations, speaking rate, fundamental-frequency variability and voice-quality estimates such as jitter and shimmer. It would need microphone and task standardization, test–retest evaluation, participant-level data splits, missingness analysis and control for device, noise, fatigue and other confounders. Speech-to-text could support timing or transcription tasks, with independent evaluation of errors on impaired speech.

Parkinson’s disease and ALS are separate research populations with distinct clinical questions. Future observational work would define outcomes and reference measures with clinicians, secure appropriate ethics review and compare longitudinal features against those references. The current prototype collects no audio or clinical outcomes and has no disease-specific model. [Parkinson’s vocal-feature systematic review](https://pubmed.ncbi.nlm.nih.gov/40149841/), [Motor neuron disease speech-biomarker review](https://pubmed.ncbi.nlm.nih.gov/38062079/), [PROSA longitudinal study protocol](https://pubmed.ncbi.nlm.nih.gov/37516990/)

| Current limitation | Next research or engineering step |
| --- | --- |
| Fixed, uncalibrated identity cutoff | Use held-out open-set evaluation, add a confirmation step and study recovery from misidentification before displaying private cues. |
| Enrollment and memory are separate writes | Use validated uploads, a stable non-name identifier, a transactional store and a deliberate index update with consistent worker state. |
| Local plaintext storage and open endpoints | Design explicit consent, access control, audit logging, encrypted storage and transport, and verified revocation and deletion. |
| No audio pipeline or clinical summaries | Define a recording and feature protocol, evaluate repeatability and handle missing data. Any future summary would need traceable source observations and reviewer oversight. |
| CSS camera overlay | Evaluate browser-based cue placement and usability before considering a separate AR glasses prototype. |

## Contributing

Open an issue or propose a pull request scoped to a reproducible behavior or a clearly labeled research question. Include the platform, dependency and model versions, the execution provider if known, and the exact checks run. Use fictional metadata and synthetic media for issues, examples and fixtures. Keep enrollment directories, private records, model weights and credentials out of contributions. For recognition changes, explain how they affect rejected faces, false matches and threshold evaluation. For interface changes, document how permission failures and keyboard navigation were tested.
