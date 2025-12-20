from faster_whisper import WhisperModel
import librosa
import numpy as np

whisper = WhisperModel("base", compute_type="int8")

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
    max_samples = state.get("max_samples", MAX_SAMPLES)

    # 🔥 HARD SAFETY CLIP
    if max_samples and audio.shape[0] > max_samples:
        audio = audio[:max_samples]

    segments, _ = whisper.transcribe(
        audio,
        language="en",
        vad_filter=True
    )

    text = " ".join([s.text for s in segments]).strip()

    emotion = extract_emotion(audio)

    return {
        "text": text,
        "emotion": emotion,
        "speakers": "unknown"
    }
