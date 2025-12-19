from tools.llm import gemini_flash

def decision_agent(prediction):
    prompt = f"""
    Decide whether intervention is required.

    Consider:
    - false positives
    - social context
    - past effectiveness

    Respond ONLY with:
    INTERVENE or OBSERVE

    Prediction:
    {prediction}
    """
    return gemini_flash(prompt).strip()
