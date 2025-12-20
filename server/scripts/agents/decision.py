from tools.llm import gemini_flash

def decision_agent(state: dict):
    # 1. Extract the prediction from the previous step
    prediction_text = state.get("prediction", "No prediction available.")

    prompt = f"""
    Decide whether intervention is required.

    Consider:
    - false positives
    - social context
    - past effectiveness

    Respond ONLY with:
    INTERVENE or OBSERVE

    Prediction:
    {prediction_text}
    """
    
    response = gemini_flash(prompt).strip()
    
    # 2. RETURN A DICTIONARY
    return {
        "decision": response
    }