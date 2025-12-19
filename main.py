from tools.audio_stream import audio_stream
from graph import agentic_graph
from agents.resolution import resolution_agent
from tools.notification import send_notification


def run_agentic_loop():
    print("🎙️ Agentic Conflict Detection System Started")

    for audio_chunk in audio_stream():

        # Invoke the agentic graph
        result = agentic_graph.invoke({
            "audio": audio_chunk
        })

        """
        Expected `result` structure (example):
        {
            "context": {...},
            "prediction": "...",
            "decision": "INTERVENE" or "OBSERVE"
        }
        """

        decision = result.get("decision")
        context = result.get("context")

        # 🔔 Action Layer (THIS is the update)
        if decision == "INTERVENE":
            message = resolution_agent(context)
            send_notification(message)

            print("⚠️ Conflict detected → Notification sent")
        else:
            print("✅ No intervention required")


if __name__ == "__main__":
    run_agentic_loop()
