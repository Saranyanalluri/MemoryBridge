"use client";
import Webcam from "react-webcam";
import { useState, useRef, useEffect } from "react";

export default function Home() {
  const webcamRef = useRef<Webcam>(null);
  const [currentPerson, setCurrentPerson] = useState("");
 const isRecognizing = useRef(false);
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

    if (
        result.recognized &&
        result.person !== currentPerson
    ) {
        setCurrentPerson(result.person);
        await recognizeVisitor(result.person);
    }
    else if (!result.recognized) {

      setCurrentPerson("");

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
        </div>

        {/* Memory Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 min-h-[700px]">

          <h2 className="text-2xl font-bold mb-6 text-gray-900">
            👤 Current Visitor
          </h2>
        <div className="flex gap-3 mb-6 flex-wrap">

          <button
            onClick={() => recognizeVisitor("saranya")}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Saranya
          </button>

          <button
            onClick={() => recognizeVisitor("ritesh")}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            Ritesh
          </button>

          <button
            onClick={() => recognizeVisitor("ramcharan")}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
          >
            Ramcharan
          </button>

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

          <button
            className="mt-6 w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl text-lg font-semibold"
          >
            ➕ Register New Person
          </button>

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