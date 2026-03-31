import io
import json
import time
import uuid
import numpy as np
import soundfile as sf
from flask import Flask, request, jsonify, g
from flask_cors import CORS
from flask_sock import Sock
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
import sys
import os
from dotenv import load_dotenv
from twilio.rest import Client
from passlib.context import CryptContext

load_dotenv()

# --- PATH SETUP ---
TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")
TWILIO_PHONE_NUMBER = os.getenv("TWILIO_PHONE_NUMBER")
MY_REAL_NUMBER = "+917702444000"

current_dir = os.path.dirname(os.path.abspath(__file__))
scripts_path = os.path.join(current_dir, "scripts")

if scripts_path not in sys.path:
    sys.path.insert(0, scripts_path)

try:
    from agents.perception import perception_agent
    from agents.resolution import resolution_agent
    from graph import agentic_graph
    from risk import RiskEstimator
    from google import genai
    print("✅ Google GenAI SDK found.")
except ImportError as e:
    print(f"\n❌ IMPORT ERROR: {e}")
    sys.exit(1)

# --- FLASK APP SETUP ---
app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///./sql_app.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv("JWT_SECRET_KEY", "your-secret-key-for-development")

CORS(app)
sock = Sock(app)
db = SQLAlchemy(app)
jwt = JWTManager(app)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# --- DATABASE MODELS ---
class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    hashed_password = db.Column(db.String(120), nullable=False)
    credits = db.Column(db.Integer, default=100)

with app.app_context():
    db.create_all()

# --- AUTH ROUTES ---
@app.route("/api/auth/signup", methods=["POST"])
def signup():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")

    if User.query.filter_by(username=username).first():
        return jsonify({"detail": "Username already registered"}), 400

    hashed_password = pwd_context.hash(password)
    new_user = User(username=username, hashed_password=hashed_password)
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"username": new_user.username, "credits": new_user.credits})

@app.route("/api/auth/login", methods=["POST"])
def login():
    if request.is_json:
        data = request.get_json()
        username = data.get("username")
        password = data.get("password")
    else:
        username = request.form.get("username")
        password = request.form.get("password")

    user = User.query.filter_by(username=username).first()
    if not user or not pwd_context.verify(password, user.hashed_password):
        return jsonify({"detail": "Incorrect username or password"}), 401

    access_token = create_access_token(identity=username)
    return jsonify({"access_token": access_token, "token_type": "bearer"})

@app.route("/api/users/me", methods=["GET"])
@jwt_required()
def read_users_me():
    username = get_jwt_identity()
    user = User.query.filter_by(username=username).first()
    return jsonify({"username": user.username, "credits": user.credits})

@app.route("/")
def health_check():
    return jsonify({"status": "active", "system": "Harmony Mediator", "version": "1.0"})

# --- AUDIO WEBSOCKET ENDPOINT ---
@sock.route("/ws/stream")
def websocket_endpoint(ws):
    print(f"✅ Client Connected via Sock")

    with app.app_context():
        # Receive token for auth
        token = ws.receive()
        from flask_jwt_extended import decode_token
        try:
            decoded_token = decode_token(token)
            username = decoded_token['sub']
        except Exception:
            ws.close()
            return

        current_user = User.query.filter_by(username=username).first()
        if not current_user:
            ws.close()
            return

        print(f"✅ Client Authenticated: {current_user.username}")

        risk_estimator = RiskEstimator()
        last_llm_call_time = 0

        CHUNK_DURATION = 3
        SAMPLE_RATE = 16000
        BYTES_PER_SAMPLE = 4
        BUFFER_THRESHOLD = CHUNK_DURATION * SAMPLE_RATE * BYTES_PER_SAMPLE
        RISK_THRESHOLD = 0.3
        LLM_COOLDOWN_SECONDS = 120
        audio_buffer = bytearray()

        try:
            while True:
                chunk = ws.receive()
                if not chunk: break

                audio_buffer.extend(chunk)

                if len(audio_buffer) >= BUFFER_THRESHOLD:
                    if current_user.credits <= 0:
                        ws.send(json.dumps({"type": "error", "message": "Insufficient credits"}))
                        audio_buffer = bytearray()
                        continue

                    current_user.credits -= 1
                    db.session.commit()

                    try:
                        data = np.frombuffer(audio_buffer, dtype=np.float32)
                        audio_buffer = bytearray()

                        perception = perception_agent({"audio": data})
                        emotion = perception.get("emotion", {})
                        text = perception.get("text", "")
                        
                        risk_score = risk_estimator.update_and_score(emotion)

                        response_payload = {
                            "type": "analysis",
                            "risk_score": round(risk_score * 100, 1),
                            "transcript": text,
                            "sentiment_data": round(emotion.get("energy_mean", 0) * 100, 1)
                        }

                        now = time.time()
                        if risk_score > RISK_THRESHOLD and (now - last_llm_call_time > LLM_COOLDOWN_SECONDS):
                            last_llm_call_time = now
                            result = agentic_graph.invoke({"audio": data, "perception": perception})
                            decision = result.get("decision")

                            if decision == "INTERVENE":
                                resolution_msg = resolution_agent(result)
                                response_payload["intervention"] = {
                                    "message": resolution_msg,
                                    "decision": "INTERVENE",
                                    "timestamp": time.strftime("%H:%M:%S")
                                }

                        ws.send(json.dumps(response_payload))

                    except Exception as e:
                        print(f"❌ Processing Error: {e}")
                        audio_buffer = bytearray()
        except Exception as e:
            print(f"🔥 Server Error: {e}")

# --- VIDEO ENDPOINT ---
@app.route("/api/analyze-video", methods=["POST"])
@jwt_required()
def analyze_video():
    username = get_jwt_identity()
    user = User.query.filter_by(username=username).first()

    if user.credits <= 0:
         return jsonify({"detail": "Insufficient credits"}), 402

    user.credits -= 1
    db.session.commit()

    video = request.files.get('video')
    session_id = request.form.get('sessionId')
    timestamp = request.form.get('timestamp')

    print(f"📹 Received video chunk: {video.filename if video else 'N/A'}, {session_id}")
    return jsonify({
        "status": "processed",
        "sessionId": session_id,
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
        return True
    except Exception as e:
        print(f"❌ SMS Failed: {e}")
        return False

@app.route("/api/sos-alert", methods=["POST"])
@jwt_required()
def sos_alert():
    data = request.get_json()
    lat = data.get('latitude')
    long = data.get('longitude')
    urgency = data.get('urgency', 'HIGH')
    
    maps_link = f"https://www.google.com/maps?q={lat},{long}" if lat and long else "Unknown Location"
    sms_body = f"🆘 Urgency: {urgency}\n📍 Location: {maps_link}\nImmediate assistance required."
    sms_status = send_real_sms(sms_body)

    return jsonify({
        "status": "alert_sent" if sms_status else "alert_failed_locally",
        "sms_sent": sms_status,
        "location": maps_link,
        "timestamp": time.time()
    })

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
