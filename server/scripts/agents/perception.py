from google.cloud import speech
import librosa
import numpy as np
import os

try:
    speech_client = speech.SpeechClient()
    print(" Google Cloud Speech Client initialized.")
except Exception as e:
    print(f" Failed to init Google Cloud Speech: {e}")
    speech_client = None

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
