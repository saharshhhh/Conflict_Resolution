from tools.audio_stream import audio_stream
from graph import agentic_graph
from agents.resolution import resolution_agent
from tools.notification import send_notification

from agents.perception import perception_agent
from risk import RiskEstimator

import time

RISK_THRESHOLD = 0.55
LLM_COOLDOWN_SECONDS = 30


def run_agentic_loop():
    print("🎙️ Agentic Conflict Detection System Started")

    risk_estimator = RiskEstimator()
    last_llm_call_time = 0

    for audio_chunk in audio_stream():

        #  Perception (NO LLM)
        perception = perception_agent({
            "audio": audio_chunk
        })

        emotion = perception.get("emotion", {})

        #  Risk estimation (NO LLM)
        risk = risk_estimator.update_and_score(emotion)
        print(f" Risk Score: {risk:.2f}")

        #  Threshold gate
        if risk < RISK_THRESHOLD:
            print("Risk below threshold → observing")
            continue

        #  Cooldown gate
        now = time.time()
        if now - last_llm_call_time < LLM_COOLDOWN_SECONDS:
            print("LLM cooldown active → skipping")
            continue

        last_llm_call_time = now

        #    Invoke agentic graph ONLY when needed
        result = agentic_graph.invoke({
            "audio": audio_chunk,
            "perception": perception  # pass perception forward
        })

        decision = result.get("decision")
        context = result.get("context")

        # Action layer
        if decision == "INTERVENE":
            message = resolution_agent(context)
            send_notification(message)
            print("Conflict detected → Notification sent")
        else:
            print("Risk high but no intervention required")


if __name__ == "__main__":
    run_agentic_loop()
