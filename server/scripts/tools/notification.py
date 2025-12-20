import os
import requests

PUSHOVER_URL = "https://api.pushover.net/1/messages.json"

def send_notification(message):
    payload = {
        "token": os.getenv("PUSHOVER_TOKEN"),
        "user": os.getenv("PUSHOVER_USER"),
        "title": "Conflict Alert",
        "message": message,
        "priority": 0
    }

    response = requests.post(PUSHOVER_URL, data=payload)

    if response.status_code != 200:
        print("Pushover error:", response.text)
