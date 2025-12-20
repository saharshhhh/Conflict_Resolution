import os
import time
from google import genai
from google.genai import errors
from dotenv import load_dotenv

load_dotenv(override=True)
# 1. Validation: Fail fast if the key is missing
api_key = os.getenv("GOOGLE_API_KEY")
print(api_key)
if not api_key:
    raise ValueError("❌ GOOGLE_API_KEY not found in environment variables.")

# 2. Initialization: Create the client
client = genai.Client(api_key=api_key)
MODEL_NAME = "gemini-2.0-flash"

def gemini_flash(prompt: str, retries=5):
    """
    Calls Gemini 2.0 Flash with exponential backoff for rate limits.
    """
    for attempt in range(retries):
        try:
            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=prompt
            )
            return response.text

        except errors.ClientError as e:
            # 3. Handle Rate Limits specifically (Error 429)
            if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
                wait_time = (2 ** attempt) + 2  # 3s, 6s, 10s, 18s...
                print(f"⚠️ Quota hit (429). Cooling down for {wait_time}s...")
                time.sleep(wait_time)
            else:
                # If it's another error (like 400 Bad Request), crash immediately
                print(f"❌ Gemini API Error: {e}")
                raise e

        except Exception as e:
            print(f"🔥 Unexpected Error: {e}")
            if attempt < retries - 1:
                time.sleep(2)
            else:
                raise e

    return "Error: Gemini unavailable after max retries."