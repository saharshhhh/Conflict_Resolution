from tools.llm import gemini_flash

def resolution_agent(context):
    prompt = f"""
    Generate a short, neutral, preventive message
    to cool down the conversation without blaming anyone.

    Context:
    {context}
    """
    return gemini_flash(prompt)
