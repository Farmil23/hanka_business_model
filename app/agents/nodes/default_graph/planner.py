from app.agents.state import AgentState
from app.services.llm_gateway import get_robust_llm
import logfire
import time

# Lazy initialization
_llm = None


def _get_planner_llm():
    global _llm
    if _llm is None:
        _llm = get_robust_llm(temperature=0, is_fast=True)
    return _llm

def planner_node ( state: AgentState):
    """
    Planner node ditujukan untuk dapat memberikan arah terkait input yang diberikan,
    arah tersebut akan mengatur node mana yang akan dijalankan apakah memerlukan retriever dari database vector atau bisa langsung dijawab secara direct
    Args:
        state (AgentState) : State AI Agent
    """
    start_time = time.time()
    
    history = ""
    # Hanya ambil 6 pesan terakhir
    for msg in state["messages"][-7:-1]:
        role = "User" if msg["role"] == "user" else "Assistant"
        history += f"{role}: {msg['content']}"
        
    user_message = state["messages"][-1]["content"] if state["messages"] else ""
    
    prompt = f"""
        You are an intelligent Assistant Planner. 
        Analyze the conversation history and the latest user message.
        
        CONVERSATION HISTORY:
        {history}
        
        LATEST MESSAGE:
        "{user_message}"
        
        Task:
        1. ONLY if the message is a simple greeting (hi, hello, selamat pagi) or a casual chat, respond with 'CONVERSATIONAL'.
        2. FOR EVERYTHING ELSE (any question, any request for explanation, any mention of jobs/campus/technical terms), YOU MUST output a refined search query. Do NOT try to answer from your own knowledge.
        
        Output ONLY 'CONVERSATIONAL' or the search query.
    """
    
    with logfire.span("🧠 Planner Decision"):
        llm = _get_planner_llm()
        greetings = {"halo", "hai", "hi", "hello", "terima kasih", "makasih", "thanks", "ok", "oke"}
        fallback_decision = "CONVERSATIONAL" if user_message.strip().lower() in greetings else (state.get("contextualized_query") or user_message)
        if llm is None:
            decision = fallback_decision
        else:
            try:
                decision = llm.invoke(prompt).content.strip()
            except Exception as e:
                logfire.warning(f"Planner LLM failed ({e}); using local fallback.")
                decision = fallback_decision
        logfire.info(f"Intent identified: {decision}")
    
    if "conversational" in decision.lower() or decision.strip() == "":
        logfire.info(f"⏱️ [Planner] Execution Time: {time.time() - start_time:.2f} seconds")
        return {
            "current_query": "CONVERSATIONAL",
            "status": "Handling conversationally (using memory)...",
            "plan": ["Intent: Conversational/Memory", "Retrieval: Skipped"]
        }
    
    logfire.info(f"⏱️ [Planner] Execution Time: {time.time() - start_time:.2f} seconds")
    return {
        "current_query": decision,
        "status": f"Technical research needed. Searching for: {decision}",
        "plan": ["Intent: Technical", f"Search Term: {decision}"]
    }