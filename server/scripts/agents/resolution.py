from tools.llm import gemini_flash

def resolution_agent(context: dict):
    prompt = f"""
    You are a neutral adjudicator delivering a final, binding resolution to the conflict described below.
    
    CONTEXT:
    {context}

    INSTRUCTIONS:
    Write your ruling as a SINGLE, CONTINUOUS PARAGRAPH. 
    Do NOT use bold text, headers, bullet points, or lists. 
    
    Your narrative must:
    1. State the specific actions that Party A is mandated to take.
    2. State the specific actions that Party B is mandated to take.
    3. Justify these directives by citing specific facts from the context and applying a relevant legal or logical principle (such as the burden of proof, unjust enrichment, or duty of care).
    
    Start directly with the ruling.
    """
    return gemini_flash(prompt).strip()