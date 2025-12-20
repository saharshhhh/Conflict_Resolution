import chromadb
from chromadb.utils import embedding_functions
import uuid

client = chromadb.Client()
embedder = embedding_functions.DefaultEmbeddingFunction()

memory = client.get_or_create_collection(
    name="conflict_memory",
    embedding_function=embedder
)

def _clean_metadata(metadata: dict) -> dict:
    clean = {}
    for k, v in metadata.items():
        if v is None:
            continue
        if isinstance(v, (str, int, float, bool)):
            clean[k] = v
    return clean

def memory_agent(state: dict):
    perception = state.get("perception", {})
    text = perception.get("text", "")
    emotion = perception.get("emotion", {})

    raw_metadata = {
        "energy_mean": emotion.get("energy_mean"),
        "energy_var": emotion.get("energy_var"),
        "pitch_mean": emotion.get("pitch_mean"),
        "pitch_var": emotion.get("pitch_var"),
    }

    safe_metadata = {
        k: v for k, v in raw_metadata.items()
        if isinstance(v, (int, float, str, bool))
    }

    # ✅ CRITICAL FIX: ensure metadata is never empty
    if not safe_metadata:
        safe_metadata = {
            "has_emotion_data": False
        }

    memory.add(
        documents=[text],
        metadatas=[safe_metadata],
        ids=[str(uuid.uuid4())]
    )

    results = memory.query(
        query_texts=[text],
        n_results=5
    )

    return {
        "memory": results.get("metadatas", [])
    }

