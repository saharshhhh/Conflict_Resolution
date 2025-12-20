from tools.llm import gemini_flash

def conflict_prediction_agent(reasoning_output: str):
    prompt = f"""
    Based on the analysis below, estimate the likelihood
    of conflict escalation in the next 1–2 minutes.

    Provide:
    - probability (0–1)
    - explanation

    Analysis:
    {reasoning_output}
    """
    return gemini_flash(prompt)
