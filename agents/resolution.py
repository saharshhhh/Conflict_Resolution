# resolution.py
from tools.llm import gemini_flash

def resolution_agent(context: dict):
    prompt = f"""
Generate a short, calm, neutral message
to reduce tension without blaming anyone.

Context:
{context}
"""
    return gemini_flash(prompt)
