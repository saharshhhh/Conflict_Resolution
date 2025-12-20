import io
import json
import time
import uuid
import tempfile
import shutil
import numpy as np
import soundfile as sf
import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from moviepy import VideoFileClip
import sys
import os

# --- PATH SETUP ---
current_dir = os.path.dirname(os.path.abspath(__file__))
scripts_path = os.path.join(current_dir, "scripts")

if scripts_path not in sys.path:
    sys.path.insert(0, scripts_path)

# Debug: Verify paths
print(f"📂 Execution Path: {current_dir}")
print(f"📂 Scripts Path Added: {scripts_path}")

try:
    from agents.perception import perception_agent
    from agents.resolution import resolution_agent
    from graph import agentic_graph
    from risk import RiskEstimator
    from google import genai
    print("✅ Google GenAI SDK found.")
except ImportError as e:
    print(f"\n❌ IMPORT ERROR: {e}")
    print(f"Current sys.path: {sys.path}")
    sys.exit(1)

# --- FASTAPI APP SETUP ---
app = FastAPI(title="Harmony Mediator Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "active", "system": "Harmony Mediator", "version": "1.0"}

def analyze_audio_segment(audio_data, risk_estimator):
    """
    Helper function to process a segment of audio data.
    """
    # 1. Run Perception Agent
    perception = perception_agent({"audio": audio_data})
    emotion = perception.get("emotion", {})
    text = perception.get("text", "")

    if text.strip():
        print(f"🧠 Perception: {text[:50]}... (Energy: {emotion.get('energy_mean', 0):.2f})")

    # 2. Estimate Risk
    risk_score = risk_estimator.update_and_score(emotion)
    print(f"⚠️ Risk Score: {risk_score:.2f}")

    return risk_score, text, emotion, perception

# --- AUDIO WEBSOCKET ENDPOINT ---
@app.websocket("/ws/stream")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print(f"✅ Client Connected: {websocket.client}")

    # --- SESSION STATE ---
    risk_estimator = RiskEstimator()
    last_llm_call_time = 0
    session_id = str(uuid.uuid4())

    # 3 Seconds of audio at 16kHz float32
    CHUNK_DURATION = 3 
    SAMPLE_RATE = 16000
    BYTES_PER_SAMPLE = 4 # Float32 is 4 bytes
    BUFFER_THRESHOLD = CHUNK_DURATION * SAMPLE_RATE * BYTES_PER_SAMPLE
    RISK_THRESHOLD = 0.4
    LLM_COOLDOWN_SECONDS = 120
    audio_buffer = bytearray() 

    try:
        while True:
            # A. Receive tiny continuous packets from Frontend
            chunk = await websocket.receive_bytes()
            
            # B. Accumulate them in our buffer
            audio_buffer.extend(chunk)

            # C. CHECK: Do we have enough data yet? (e.g., 3 seconds)
            if len(audio_buffer) >= BUFFER_THRESHOLD:
                print(f"📦 Processing {len(audio_buffer)} bytes buffer...") # Optional debug

                # --- START PROCESSING ---
                try:
                    # 1. Convert the accumulated buffer to Numpy
                    data = np.frombuffer(audio_buffer, dtype=np.float32)
                    
                    # 2. CLEAR the buffer immediately for the next phrase
                    # (Resetting this here ensures we don't process old audio)
                    audio_buffer = bytearray() 

                    # 3. Analyze Audio Segment
                    risk_score, text, emotion, perception = analyze_audio_segment(data, risk_estimator)

                    # 4. Prepare Response Payload
                    response_payload = {
                        "type": "analysis",
                        "risk_score": round(risk_score * 100, 1),
                        "transcript": text,
                        "sentiment_data": round(emotion.get("energy_mean", 0) * 100, 1)
                    }

                    # 5. Conditional Logic: Invoke Agentic Graph (LLM)
                    now = time.time()
                    if risk_score > RISK_THRESHOLD and (now - last_llm_call_time > LLM_COOLDOWN_SECONDS):
                        print(f"🚨 High Risk ({risk_score:.2f}) -> Invoking AI Agents")
                        last_llm_call_time = now

                        # Run the LangGraph
                        result = agentic_graph.invoke({
                            "audio": data,
                            "perception": perception
                        })
                        print(f"🤖 Result: {result}")

                        decision = result.get("decision")
                        
                        # If intervention is decided
                        if decision == "INTERVENE":
                            context = result.get("context", {})
                            resolution_msg = resolution_agent(context)
                            
                            response_payload["intervention"] = {
                                "message": resolution_msg,
                                "decision": "INTERVENE",
                                "timestamp": time.strftime("%H:%M:%S")
                            }
                            print(f"🤖 Intervention: {resolution_msg}")

                    # 6. Send back to Frontend
                    await websocket.send_json(response_payload)
                    # print(f"📤 Sent analysis to frontend")

                except Exception as e:
                    print(f"❌ Processing Error: {e}")
                    # If conversion fails, clear buffer to avoid infinite error loop
                    audio_buffer = bytearray()

    except WebSocketDisconnect:
        print("❌ Client Disconnected")
    except Exception as e:
        print(f"🔥 Server Error: {e}")
        await websocket.close()

# --- VIDEO ENDPOINT ---
@app.post("/api/analyze-video")
def analyze_video(
    video: UploadFile = File(...), 
    sessionId: str = Form(...),
    timestamp: str = Form(...)
):
    print(f"📹 Received video chunk: {video.filename}, {video.size} bytes")

    # Create temp files
    with tempfile.NamedTemporaryFile(delete=False, suffix=".mp4") as temp_video:
        shutil.copyfileobj(video.file, temp_video)
        temp_video_path = temp_video.name

    temp_audio_path = temp_video_path.replace(".mp4", ".wav")

    try:
        # Extract audio using MoviePy
        video_clip = VideoFileClip(temp_video_path)
        if video_clip.audio is None:
             return JSONResponse({
                "status": "processed",
                "sessionId": sessionId,
                "timestamp": timestamp,
                "tensionLevel": 0,
                "newMessage": None,
                "error": "No audio found in video"
            })

        # Write audio at 16kHz, mono, pcm_f32le (float32)
        # We use ffmpeg_params to force mono channel if moviepy doesn't handle nchannels directly
        video_clip.audio.write_audiofile(
            temp_audio_path,
            fps=16000,
            nbytes=4,
            codec='pcm_f32le',
            ffmpeg_params=["-ac", "1"],
            logger=None
        )
        video_clip.close()

        # Read audio file
        # sf.read will return shape (N,) for mono because we forced it with ffmpeg
        audio_data, sample_rate = sf.read(temp_audio_path)

        # Ensure it is float32 (should be already, but safety check)
        audio_data = audio_data.astype(np.float32)

        # Process in chunks (simulate streaming for risk estimation)
        risk_estimator = RiskEstimator()
        CHUNK_DURATION = 3
        chunk_samples = CHUNK_DURATION * sample_rate

        max_risk_score = 0
        full_transcript = []
        intervention_message = None

        RISK_THRESHOLD = 0.4

        # Split into chunks
        num_chunks = int(np.ceil(len(audio_data) / chunk_samples))

        for i in range(num_chunks):
            start = i * chunk_samples
            end = min((i + 1) * chunk_samples, len(audio_data))
            chunk = audio_data[start:end]

            # Pad last chunk if needed? Not strictly necessary for this logic but good for consistency
            # if len(chunk) < chunk_samples: ...

            risk_score, text, emotion, perception = analyze_audio_segment(chunk, risk_estimator)

            max_risk_score = max(max_risk_score, risk_score)
            if text:
                full_transcript.append(text)

            # Check for intervention (take the first one or the one with highest risk?)
            # Here we check if risk is high enough to trigger agentic graph
            if risk_score > RISK_THRESHOLD and intervention_message is None:
                print(f"🚨 High Risk in Video ({risk_score:.2f}) -> Invoking AI Agents")
                result = agentic_graph.invoke({
                    "audio": chunk,
                    "perception": perception
                })

                decision = result.get("decision")
                if decision == "INTERVENE":
                    context = result.get("context", {})
                    intervention_message = resolution_agent(context)

        return JSONResponse({
            "status": "processed",
            "sessionId": sessionId,
            "timestamp": timestamp,
            "tensionLevel": round(max_risk_score * 100, 1),
            "newMessage": intervention_message,
            "transcript": " ".join(full_transcript)
        })

    except Exception as e:
        print(f"❌ Video Processing Error: {e}")
        return JSONResponse({
            "status": "error",
            "message": str(e)
        }, status_code=500)

    finally:
        # Cleanup
        if os.path.exists(temp_video_path):
            os.remove(temp_video_path)
        if os.path.exists(temp_audio_path):
            os.remove(temp_audio_path)

# --- SOS ALERT ENDPOINT ---
@app.post("/api/sos-alert")
async def sos_alert(data: dict):
    print(f"🚨 SOS ALERT RECEIVED: {data}")
    return JSONResponse({
        "status": "alert_sent",
        "sessionId": data.get('sessionId'),
        "timestamp": time.time()
    })

if __name__ == "__main__":
    print("🚀 Starting Harmony Mediator Backend...")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)