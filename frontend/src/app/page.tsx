"use client";
import Webcam from "react-webcam";
import { useState, useRef, useEffect } from "react";


export default function Home() {
  const webcamRef = useRef<Webcam>(null);
  const [currentPerson, setCurrentPerson] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [lastDetection, setLastDetection] = useState("--");
  const [systemStatus, setSystemStatus] = useState("Waiting for Visitor...");
  const [newName, setNewName] = useState("");
  const [newRelationship, setNewRelationship] = useState("");
  const [captureProgress, setCaptureProgress] = useState(0);
  const [bbox, setBbox] = useState<number[] | null>(null);
  const isRecognizing = useRef(false);
  const [showARCard, setShowARCard] = useState(false);
  const [memory, setMemory] = useState({
  name: "No visitor",
  relationship: "-",
  last_visit: "-",
  shared_memory: "-",
  ai_reminder: "Waiting for visitor..."
});
  const recognizeVisitor = async (person: string) => {
  const response = await fetch(`http://127.0.0.1:8000/memory/${person}`);
  const data = await response.json();
  setMemory(data);
};
const recognizeFromCamera = async () => {
  if (isRecognizing.current) return;

  isRecognizing.current = true;

  try {
    if (!webcamRef.current) return;

    const imageSrc = webcamRef.current.getScreenshot();

    if (!imageSrc) return;

    const blob = await fetch(imageSrc).then((res) => res.blob());

    const formData = new FormData();
    formData.append("file", blob, "frame.jpg");

    const response = await fetch(
      "http://127.0.0.1:8000/recognize",
      {
        method: "POST",
        body: formData,
      }
    );
    if (!response.ok) {
        throw new Error("Backend request failed");
    }
    const result = await response.json();

    if (result.recognized) {
        setBbox(result.bbox);

        if (result.person !== currentPerson) {
          setCurrentPerson(result.person);
          
          setLastDetection(
            new Date().toLocaleTimeString()
          );

          setSystemStatus("Visitor Recognized");

          await recognizeVisitor(result.person);
          setShowARCard(true);
        }
    } 
       
    else if (!result.recognized) {

      setCurrentPerson("");
      setShowARCard(false);
      setBbox(result.bbox);
      setLastDetection(
        new Date().toLocaleTimeString()
      );

      setSystemStatus("Registration Required");

      setMemory({
        name: "Unknown Visitor",
        relationship: "-",
        last_visit: "-",
        shared_memory: "This person is not registered.",
        ai_reminder: "Please register this visitor."
      });

    }
  } catch (err) {
    console.error(err);
  } finally {
    isRecognizing.current = false;

    setTimeout(() => {
      recognizeFromCamera();
    }, 1000);
  }
};
useEffect(() => {
  recognizeFromCamera();
}, []);

  return (
    <main className="min-h-screen w-screen bg-gray-100 p-8">
      <h1 className="text-4xl font-bold text-center text-blue-700 mb-8">
        🧠 MemoryBridge
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full max-w-[1600px] mx-auto">

        {/* Camera Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6 min-h-[700px]">
          <h2 className="text-2xl font-bold mb-4 text-gray-900">
            📷 Live Camera
          </h2>

          <div className="relative inline-block">

            <Webcam
              ref={webcamRef}
              audio={false}
              screenshotFormat="image/jpeg"
              videoConstraints={{
                width: 640,
                height: 480,
                facingMode: "user",
              }}
              className="rounded-xl w-full h-80 object-cover"
            />

            <div
              className="absolute border-4 border-green-500 rounded-2xl pointer-events-none"
              style={{
                width: "210px",
                height: "200px",
                left: "60%",
                top: "50%",
                transform: "translate(-50%, -50%)",
              }}
            />
            {showARCard && (
              <div
                className="absolute bg-white rounded-xl shadow-2xl border border-gray-300 p-4"
                style={{
                  top: "15%",
                  right: "-280px",
                  width: "250px",
                  zIndex: 100,
                }}
              >
                <h3 className="text-lg font-bold text-blue-700">
                  😊 {memory.name}
                </h3>

                <p className="mt-2 text-black">
                  ❤️ {memory.relationship}
                </p>

                <p className="mt-2 text-black">
                  🕒 {memory.last_visit}
                </p>

                <p className="mt-2 text-black text-sm">
                  📸 {memory.shared_memory}
                </p>

              </div>
            )}
          </div>
        </div>

        {/* Memory Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 min-h-[700px]">

          <h2 className="text-2xl font-bold mb-6 text-gray-900">
            👤 Current Visitor
          </h2>
          <div className="bg-gray-100 border rounded-xl p-4 mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              🤖 AI Recognition Engine
            </h3>

            <div className="space-y-2 text-black">

              <p>🟢 <b>Camera</b> : Connected</p>

              <p>🟢 <b>AI Engine</b> : Running</p>

              <p>
                👤 <b>Visitor Status</b> :
                {" "}
                {currentPerson || "Unknown Visitor"}
              </p>

              <p>
                🕒 <b>Last Detection</b> :
                {" "}
                {lastDetection}
              </p>

              <p>
                📡 <b>System Status</b> :
                {" "}
                {systemStatus}
              </p>

            </div>

          </div>
         

          <div className="space-y-4">

            <div>
              <p className="text-gray-800 font-semibold">Name</p>
              <h3 className="text-2xl font-bold text-black">
                {memory.name}
              </h3>
            </div>

            <div>
              <p className="text-gray-800 font-semibold">Relationship</p>
              <h3 className="text-xl text-black">
                ❤️ {memory.relationship}
              </h3>
            </div>

            <div>
              <p className="text-gray-800 font-semibold">Last Visit</p>
              <h3 className="text-xl text-black">
                🕒 {memory.last_visit}
              </h3>
            </div>

            <div>
              <p className="text-gray-800 font-semibold">Shared Memory</p>
              <h3 className="text-xl text-black">
                📸 {memory.shared_memory}
              </h3>
            </div>

            <div className="mt-8 bg-blue-100 rounded-xl p-5 border border-blue-300">

              <h3 className="text-xl font-bold mb-3 text-blue-900">
                🤖 AI Reminder
              </h3>

              <p className="text-lg leading-8 text-black">
                {memory.ai_reminder}
              </p>

            </div>
        {memory.name === "Unknown Visitor" && (
          <>
          <button
            className="mt-6 w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl text-lg font-semibold"
            onClick={() => setShowRegister(true)}
          >
            ➕ Register New Person
          </button>
          
          {showRegister && (

            <div className="mt-6 p-4 bg-gray-100 rounded-xl border">

              <h3 className="text-xl font-bold mb-4 text-black">
                Register New Person
              </h3>
              {captureProgress > 0 && (
                <p className="text-center text-blue-700 font-semibold mb-3">
                  📷 Capturing Images... {captureProgress}/10
                </p>
              )}


              <input
                type="text"
                placeholder="Enter Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full p-2 border rounded mb-3 text-black"
              />

              <input
                type="text"
                placeholder="Relationship"
                value={newRelationship}
                onChange={(e) => setNewRelationship(e.target.value)}
                className="w-full p-2 border rounded mb-3 text-black"
              />

              <button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded"
                onClick={async () => {

                  const response = await fetch(
                    "http://127.0.0.1:8000/register",
                    {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      name: newName,
                      relationship: newRelationship,
                    }),
                  }
                );

                const result = await response.json();

                alert(result.message);
                for (let i = 1; i <= 10; i++) {

                  setCaptureProgress(i);

                  const imageSrc = webcamRef.current?.getScreenshot();

                  if (!imageSrc) continue;

                  const blob = await fetch(imageSrc).then((res) => res.blob());

                  const formData = new FormData();

                  formData.append("name", newName);
                  formData.append("file", blob, `${i}.jpg`);

                  await fetch("http://127.0.0.1:8000/upload-face", {
                    method: "POST",
                    body: formData,
                  });

                  // Wait 500ms before taking the next picture
                  await new Promise((resolve) => setTimeout(resolve, 500));
                }

                setCaptureProgress(0);

                alert("Registration Completed!");
              }}
            >
              Register
            </button>
            </div>

          )}

      </>
    )}
            <button
              className="mt-6 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-lg font-semibold"
              onClick={() => speechSynthesis.speak(new SpeechSynthesisUtterance(memory.ai_reminder))}
            >
              🎤 Speak Reminder
            </button>

          </div>

        </div>

      </div>
    </main>
  );
}