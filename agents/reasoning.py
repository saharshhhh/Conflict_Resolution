from tools.llm import gemini_flash

def reasoning_agent(state: dict):
    # ✅ Extract required state slices
    perception = state.get("perception", {})
    memory = state.get("memory", [])

    text = perception.get("text", "")
    emotion = perception.get("emotion", {})
    speakers = perception.get("speakers", "")

    prompt = f"""
You are an AI agent analyzing a live human conversation.

CURRENT CONVERSATION:
{text}

SPEAKER INFORMATION:
{speakers}

EMOTIONAL SIGNALS:
{emotion}

SIMILAR PAST CONVERSATIONAL SITUATIONS:
{memory}

TASK:
Explain what is happening emotionally and conversationally.
Focus on tension, disagreement patterns, and escalation signals.
Maintain a neutral, non-judgmental tone.
"""

    response = gemini_flash(prompt)

    return {
        "reasoning": {
            "analysis": response
        }
    }
