from langgraph.graph import StateGraph

# 🔽 IMPORT YOUR AGENTS EXPLICITLY
from agents.perception import perception_agent
from agents.memory import memory_agent
from agents.reasoning import reasoning_agent
from agents.prediction import conflict_prediction_agent
from agents.decision import decision_agent

# (resolution agent is NOT part of the graph – action happens in main.py)

# ----------------------------
# Define graph state
# ----------------------------
graph = StateGraph(dict)

# ----------------------------
# Add nodes
# ----------------------------
graph.add_node("perception", perception_agent)
graph.add_node("memory", memory_agent)
graph.add_node("reasoning", reasoning_agent)
graph.add_node("prediction", conflict_prediction_agent)
graph.add_node("decision", decision_agent)

# ----------------------------
# Define flow
# ----------------------------
graph.set_entry_point("perception")

graph.add_edge("perception", "memory")
graph.add_edge("memory", "reasoning")
graph.add_edge("reasoning", "prediction")
graph.add_edge("prediction", "decision")

# ----------------------------
# Compile graph
# ----------------------------
agentic_graph = graph.compile()
