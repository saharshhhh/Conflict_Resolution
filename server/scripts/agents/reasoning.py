from tools.llm import gemini_flash

def reasoning_agent(state: dict):
    # ✅ Extract required state slices
    perception = state.get("perception", {})
    memory = state.get("memory", [])

    text = perception.get("text", "")
    emotion = perception.get("emotion", {})
    speakers = perception.get("speakers", "")

    prompt = f"""
You are an expert conflict analyst observing a live conversation.

CURRENT CONVERSATION:
{text}

SPEAKER INFORMATION:
{speakers}

EMOTIONAL SIGNALS:
{emotion}

SIMILAR PAST CONVERSATIONAL SITUATIONS:
{memory}

TASK:
Analyze exactly what is happening.
1. Identify the *Specific Disputed Fact* or specific topic of disagreement.
2. Extract *Direct Quotes* that show where the conflict lies.
3. Explain the specific emotional escalation (e.g., "Speaker A raised their voice when...").

OUTPUT FORMAT:
- Disputed Topic: [One sentence specific summary]
- Key Quotes: [Quote 1], [Quote 2]
- Escalation Analysis: [Specific analysis]

DO NOT give generic summaries like "They are arguing." Be extremely specific.
"""

    response = gemini_flash(prompt)

    return {
        "reasoning": {
            "analysis": response
        }
    }
