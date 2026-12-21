import json, os

def call_llm(prompt: str) -> str:
    """Plug in HireFlow's client here; return the model's text response."""
    raise NotImplementedError

def llm_skills(description: str, allowed: list[str]) -> list[str]:
    prompt = (
        "From the job description below, list the skills it requires.\n"
        f"Choose ONLY from this list: {json.dumps(allowed)}\n"
        'Reply with JSON only: {"skills": [...]}\n\n'
        f"{description[:6000]}"
    )
    data = json.loads(call_llm(prompt))
    return [s for s in data.get("skills", []) if s in allowed]  # discard anything not in the list