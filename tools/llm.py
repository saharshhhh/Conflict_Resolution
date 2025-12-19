from google import genai
import os
import time

# Create client
client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))

MODEL_NAME = "gemini-2.0-flash"

def gemini_flash(prompt: str, retries=3, cooldown=5):
    for attempt in range(retries):
        try:
            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=prompt
            )
            return response.text

        except Exception as e:
            print(f"[Gemini Error] {e}")
            if attempt < retries - 1:
                print("⏳ Cooling down...")
                time.sleep(cooldown)
            else:
                return "Gemini unavailable due to quota or model error."
