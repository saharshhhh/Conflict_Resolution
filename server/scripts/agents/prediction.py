from tools.llm import gemini_flash

def conflict_prediction_agent(state: dict):
    # 1. Extract the reasoning from the previous step
    # (Safe access using .get in case reasoning is missing)
    reasoning_data = state.get("reasoning", {})
    analysis_text = reasoning_data.get("analysis", "No analysis provided.")

    prompt = f"""
    Based on the analysis below, estimate the likelihood
    of conflict escalation in the next 1–2 minutes.

    Provide:
    - probability (0–1)
    - explanation

    Analysis:
    {analysis_text}
    """
    
    response = gemini_flash(prompt)
    
    # 2. RETURN A DICTIONARY (Critical Fix)
    return {
        "prediction": response
    }