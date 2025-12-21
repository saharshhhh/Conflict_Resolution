from tools.llm import gemini_flash

def decision_agent(state: dict):
    # 1. Extract the prediction from the previous step
    prediction_text = state.get("prediction", "No prediction available.")
    
    # ⚠️ CRITICAL: Check if we have a numeric risk score passed down
    # (main.py passes 'perception', but usually not risk_score directly to the graph unless added)
    # Ideally, risk score triggered this, so we should mention that.
    
    prompt = f"""
    Decide whether intervention is required.
    
    CONTEXT:
    The mathematical risk model has ALREADY flagged this as HIGH RISK.
    
    Consider:
    - The prediction below
    - The fact that risk is elevated
    - False positives vs Missed interventions

    Respond ONLY with:
    INTERVENE or OBSERVE

    Prediction Analysis:
    {prediction_text}
    """
    
    response = gemini_flash(prompt).strip()
    
    # 2. RETURN A DICTIONARY
    return {
        "decision": response
    }