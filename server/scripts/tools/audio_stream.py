import sounddevice as sd
import queue
import numpy as np

audio_queue = queue.Queue()
SAMPLE_RATE = 16000
CHUNK_SECONDS = 3

def callback(indata, frames, time, status):
    audio_queue.put(indata.copy())

import sounddevice as sd
import numpy as np
import queue

SAMPLE_RATE = 16000
CHUNK_SECONDS = 5
CHUNK_SIZE = SAMPLE_RATE * CHUNK_SECONDS

audio_queue = queue.Queue()

def callback(indata, frames, time, status):
    if status:
        print(status)
    audio_queue.put(indata.copy())

def audio_stream():
    with sd.InputStream(
        samplerate=SAMPLE_RATE,
        channels=1,
        callback=callback,
    ):
        frames = []

        while True:
            frames.append(audio_queue.get())

            total_samples = sum(len(f) for f in frames)

            if total_samples >= CHUNK_SIZE:
                # Concatenate once (cheap)
                chunk = np.concatenate(frames, axis=0)[:CHUNK_SIZE]

                # Reset buffer cleanly
                frames = []

                yield chunk.squeeze()  # shape: (samples,)

