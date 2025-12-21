import io
import json
import time
import uuid
import numpy as np
import soundfile as sf
import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import sys
import os
from dotenv import load_dotenv
from twilio.rest import Client

load_dotenv()

# --- PATH SETUP ---
TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")
TWILIO_PHONE_NUMBER = os.getenv("TWILIO_PHONE_NUMBER") # Your Twilio number
MY_REAL_NUMBER = "+917702444000"
print(TWILIO_PHONE_NUMBER)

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
    RISK_THRESHOLD = 0.3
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

                    # 3. Run Perception Agent
                    perception = perception_agent({"audio": data})
                    emotion = perception.get("emotion", {})
                    text = perception.get("text", "")
                    
                    if text.strip():
                        print(f"🧠 Perception: {text} (Energy: {emotion.get('energy_mean', 0):.2f})")
                    else:
                        print(f"🎤 Audio received (Energy: {emotion.get('energy_mean', 0):.2f}) - No speech detected")

                    # 4. Estimate Risk
                    risk_score = risk_estimator.update_and_score(emotion)
                    print(f"⚠️ Risk Score: {risk_score:.2f}")

                    # 5. Prepare Response Payload
                    response_payload = {
                        "type": "analysis",
                        "risk_score": round(risk_score * 100, 1),
                        "transcript": text,
                        "sentiment_data": round(emotion.get("energy_mean", 0) * 100, 1)
                    }

                    # 6. Conditional Logic: Invoke Agentic Graph (LLM)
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
                            context = result # Pass the full state as context
                            resolution_msg = resolution_agent(context)
                            
                            response_payload["intervention"] = {
                                "message": resolution_msg,
                                "decision": "INTERVENE",
                                "timestamp": time.strftime("%H:%M:%S")
                            }
                            print(f"🤖 Intervention: {resolution_msg}")

                    # 7. Send back to Frontend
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
async def analyze_video(
    video: UploadFile = File(...), 
    sessionId: str = Form(...),
    timestamp: str = Form(...)
):
    print(f"📹 Received video chunk: {video.filename}, {video.size} bytes")
    # Dummy response for now
    return JSONResponse({
        "status": "processed",
        "sessionId": sessionId,
        "timestamp": timestamp,
        "tensionLevel": 45, 
        "newMessage": None
    })

def send_real_sms(message_body):
    try:
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        message = client.messages.create(
            body=message_body,
            from_=TWILIO_PHONE_NUMBER,
            to=MY_REAL_NUMBER
        )
        print(f"✅ SMS Sent! SID: {message.sid}")
        return True
    except Exception as e:
        print(f"❌ SMS Failed: {e}")
        return False

@app.post("/api/sos-alert")
async def sos_alert(data: dict):
    print(f"🚨 SOS ALERT RECEIVED: {data}")
    
    # 1. Extract Precise Data
    lat = data.get('latitude')
    long = data.get('longitude')
    urgency = data.get('urgency', 'HIGH')
    session_id = data.get('sessionId')
    
    # 2. Create Google Maps Link
    maps_link = "Unknown Location"
    if lat and long:
        maps_link = f"https://www.google.com/maps?q={lat},{long}"

    # 3. Format the SMS Message
    sms_body = (
        f"🆘 Urgency: {urgency}\n"
        f"📍 Location: {maps_link}\n"
        f"Immediate assistance required."
    )

    # 4. Send Real SMS
    sms_status = send_real_sms(sms_body)

    return JSONResponse({
        "status": "alert_sent" if sms_status else "alert_failed_locally",
        "sms_sent": sms_status,
        "location": maps_link,
        "timestamp": time.time()
    })

if __name__ == "__main__":
    print("🚀 Starting Harmony Mediator Backend...")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)