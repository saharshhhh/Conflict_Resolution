def reflection_agent(outcome, memory_agent, context):
    context["outcome"] = outcome
    memory_agent(context)
