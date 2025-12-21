from google.cloud import speech
from google.oauth2 import service_account  # <--- NEW IMPORT
import librosa
import numpy as np
import os
import json  # <--- NEW IMPORT
from dotenv import load_dotenv
load_dotenv()
# --- INITIALIZATION START ---
try:
    # 1. Get the JSON string from the environment variable
    #    (Make sure you name the variable 'GOOGLE_CREDENTIALS_JSON' in Render/Vercel)
    google_creds_json = os.environ.get("GOOGLE_CREDENTIALS_JSON")

    if google_creds_json:
        # 2. Parse the string into a Python dictionary
        creds_dict = json.loads(google_creds_json)
        
        # 3. Create a Credentials object from the dictionary
        credentials = service_account.Credentials.from_service_account_info(creds_dict)
        
        # 4. Pass credentials explicitly to the client
        speech_client = speech.SpeechClient(credentials=credentials)
        print("✅ Google Cloud Speech Client initialized from JSON string.")
    else:
        # Fallback: Try default file-based auth if the JSON string is missing
        print("⚠️ GOOGLE_CREDENTIALS_JSON not found. Attempting default file auth...")
        speech_client = speech.SpeechClient()
        print("✅ Google Cloud Speech Client initialized (Default File Auth).")

except Exception as e:
    print(f"❌ Failed to init Google Cloud Speech: {e}")
    speech_client = None
# --- INITIALIZATION END ---

MAX_SAMPLES = 16000 * 5  # 5 seconds max

def extract_emotion(audio, sr=16000):
    audio = audio.squeeze()

    rms = librosa.feature.rms(y=audio)[0]
    pitch = librosa.yin(audio, fmin=50, fmax=300, sr=sr)

    return {
        "energy_mean": float(np.mean(rms)),
        "energy_var": float(np.std(rms)),
        "pitch_mean": float(np.nanmean(pitch)),
        "pitch_var": float(np.nanstd(pitch)),
    }

def perception_agent(state: dict):
    audio = state["audio"]

    # 🔥 HARD SAFETY CLIP
    if audio.shape[0] > MAX_SAMPLES:
        audio = audio[:MAX_SAMPLES]

    text = ""
    
    if speech_client:
        try:
            # Convert Float32 (-1.0 to 1.0) -> Int16 (-32768 to 32767)
            audio_int16 = (audio * 32767).astype(np.int16)
            audio_bytes = audio_int16.tobytes()

            audio_recognition = speech.RecognitionAudio(content=audio_bytes)
            config = speech.RecognitionConfig(
                encoding=speech.RecognitionConfig.AudioEncoding.LINEAR16,
                sample_rate_hertz=16000,
                language_code="en-US",
            )

            response = speech_client.recognize(config=config, audio=audio_recognition)

            for result in response.results:
                text += result.alternatives[0].transcript + " "
            
            text = text.strip()
            
        except Exception as e:
            print(f" STT Error: {e}")
    else:
        print(" STT Skipped: No Google Cloud Speech Client available")

    emotion = extract_emotion(audio)

    emotion = extract_emotion(audio)

    return {
        "text": text,
        "emotion": emotion,
        "speakers": "unknown"
    }
