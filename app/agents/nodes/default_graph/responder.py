from app.agents.state import AgentState
from app.services.llm_gateway import get_robust_llm
import logfire
import time
from pydantic import BaseModel, Field

# Lazy initialization so startup succeeds even without API keys in prototype mode
_structured_llm = None


def _get_structured_llm():
    global _structured_llm
    if _structured_llm is None:
        llm = get_robust_llm(temperature=0)
        if llm is not None:
            _structured_llm = llm.with_structured_output(OutputSchema)
    return _structured_llm

class OutputSchema(BaseModel):
    answer: str = Field(description="The highly detailed, comprehensive, and professional markdown-formatted answer to the user's query.")
    suggested_questions: list[str] = Field(description="Up to 2 short follow-up questions formulated from the USER's perspective (e.g., 'Bagaimana cara kerjanya?', 'Apa langkah selanjutnya?'). Harus dalam bahasa Indonesia.")


def _prototype_fallback_response(query: str, user_msg: str, documents: list):
    if query == "CONVERSATIONAL":
        return (
            "Halo! Saya **Hanka Enterprise AI** (Mode Prototype).\n\n"
            "> 💡 Anda dapat langsung menanyakan isi dokumen SOP, laporan, atau materi teknis yang ada di Knowledge Base workspace Anda.",
            ["Dokumen apa saja yang tersedia di workspace ini?", "Bagaimana cara kerja semantic caching Hanka?"],
        )

    if not documents:
        return (
            f"### Ringkasan Prototype untuk: *\"{user_msg}\"*\n\n"
            "Saat ini backend berjalan dalam **Mode Prototype (tanpa API key Groq/OpenAI/Qdrant)** dan belum ada dokumen terindeks untuk tenant ini.\n\n"
            "> **Tips:** Masuk sebagai Admin Tenant untuk mengunggah dokumen `.pdf`/`.docx`/`.txt`, atau tambahkan API Key di `.env` untuk mengaktifkan penalaran AI penuh.",
            ["Bagaimana cara mengunggah dokumen SOP?", "Apa keunggulan paket Business Hanka?"],
        )

    snippets = []
    sources = []
    for doc in documents[:3]:
        src = doc.get("metadata", {}).get("source", "Dokumen") if isinstance(doc, dict) else "Dokumen"
        txt = (doc.get("page_content", str(doc)) if isinstance(doc, dict) else str(doc)).strip()
        excerpt = txt[:550] + ("..." if len(txt) > 550 else "")
        sources.append(src)
        snippets.append(f"- **Sumber `{src}`:**\n  {excerpt}")

    unique_sources = ", ".join(dict.fromkeys(sources))
    answer = (
        f"### Jawaban dari Knowledge Base (Mode Prototype)\n\n"
        f"Berdasarkan pencarian pada dokumen **{unique_sources}**, berikut informasi paling relevan untuk pertanyaan Anda (*\"{user_msg}\"*):\n\n"
        + "\n\n".join(snippets)
        + "\n\n> **Mode Prototype Aktif:** Respons ini dirangkum langsung dari chunk dokumen lokal. Tambahkan `GROQ_API_KEY`, `OPENAI_API_KEY`, dan `QDRANT_CLUSTER_ENDPOINT` di `.env` untuk sintesis LLM penuh."
    )
    return answer, ["Bisa jelaskan detail langkah teknis dari dokumen tersebut?", "Ringkas poin terpentingnya dalam bentuk poin"]


def generate_node(state: AgentState):
    start_time = time.time()
    query = state["current_query"]
     
    history_str = ""
    # Hanya ambil 6 pesan terakhir
    for msg in state["messages"][-7:-1]:
        role = "User" if msg["role"] == "user" else "Assistant"
        history_str += f"{role}: {msg['content']}"
    
    user_msg = state["messages"][-1]["content"] if state["messages"] else ""
    
    if query == "CONVERSATIONAL":
        logfire.info("Generating conversational response using memory.")
        
        prompt = f"""
            You are a friendly and helpful Enterprise AI Assistant.
            Answer the user's latest message using the CONVERSATION HISTORY below.
            
            CRITICAL INSTRUCTIONS FOR YOUR ANSWER:
            1. Be highly detailed, comprehensive, and professional. 
            2. Use markdown formatting (bullet points, bold text, code blocks if necessary) to make the information easy to read.
            3. Do NOT provide brief or shallow answers.
            4. You MUST provide up to 2 short, highly relevant follow-up questions formulated from the USER's perspective.
            5. CRITICAL: DO NOT write or include the suggested questions inside your main text answer. They must ONLY be placed in the designated `suggested_questions` structured output field.
            6. Use blockquotes (`>`) to highlight important TIPS, WARNINGS, or DEFINITIONS so they render as callouts.

            CONVERSATION HISTORY:
            {history_str}

            LATEST MESSAGE:
            "{user_msg}"
        """
        
    else:
        logfire.info("Generating technical RAG response.")
        max_context_chars = 25000
        full_context = ""

        for doc in state["documents"]:
            # Handle both new dict format and old string format
            doc_content = doc.get("page_content", str(doc)) if isinstance(doc, dict) else str(doc)
            
            if len(full_context) + len(doc_content) < max_context_chars:
                full_context += doc_content + "\n\n"
            else:
                logfire.warning("Context truncated to fit Groq TPM limits.")
                break

        prompt = f"""
            You are a Senior Technical Architect and Enterprise AI Assistant.
            Your task is to answer the user's question using the provided TECHNICAL CONTEXT and CONVERSATION HISTORY.
            
            CRITICAL INSTRUCTIONS FOR YOUR ANSWER:
            1. Be highly detailed, comprehensive, and professional. 
            2. Use markdown formatting (bullet points, bold text, code blocks if necessary) to make the information easy to read.
            3. Do NOT provide brief or shallow answers; explain the technical context thoroughly.
            4. You MUST provide up to 2 short, highly relevant follow-up questions formulated from the USER's perspective based on the context.
            5. CRITICAL: DO NOT write or include the suggested questions inside your main text answer. They must ONLY be placed in the designated `suggested_questions` structured output field.
            6. Use blockquotes (`>`) to highlight important TIPS, WARNINGS, or DEFINITIONS so they render as callouts.

            TECHNICAL CONTEXT:
            {full_context}

            CONVERSATION HISTORY:
            {history_str}

            USER QUESTION:
            "{user_msg}"
        """
        
    with logfire.span(" --- LLM Synthesis"):
        try:
            structured_llm = _get_structured_llm()
            if structured_llm is None:
                ans, sugg = _prototype_fallback_response(query, user_msg, state.get("documents", []))
                return {
                    "final_answer": ans,
                    "suggested_questions": sugg,
                    "status": "Response generated (Prototype Mode).",
                    "plan": state["plan"] + ["Prototype Synthesizer"],
                    "messages": [{"role": "assistant", "content": ans}],
                    "cache_hit": state.get("cache_hit", False),
                    "contextualized_query": state.get("contextualized_query", "")
                }

            response = structured_llm.invoke(prompt)
            logfire.info("+++ Respone systhesised via LLM with structured output")
            logfire.info(f"⏱️ [Responder] Execution Time: {time.time() - start_time:.2f} seconds")
            
            return {
                "final_answer" : response.answer,
                "suggested_questions": response.suggested_questions,
                "status" : "Response generated.",
                "plan" : state["plan"],
                "messages" : [{"role": "assistant", "content": response.answer}],
                "cache_hit" : state.get("cache_hit", False),
                "contextualized_query" : state.get("contextualized_query", "")
            }
        
        except Exception as e:
            logfire.error(f"LLM Generation failed ({e}); trying plain LLM or prototype fallback.")
            try:
                plain_llm = get_robust_llm(temperature=0)
                if plain_llm is not None:
                    plain_resp = plain_llm.invoke(prompt)
                    plain_text = plain_resp.content if hasattr(plain_resp, "content") else str(plain_resp)
                    return {
                        "final_answer": plain_text,
                        "suggested_questions": [],
                        "status": "Response generated (Plain LLM fallback).",
                        "plan": state["plan"] + ["Plain LLM Fallback"],
                        "messages": [{"role": "assistant", "content": plain_text}],
                        "cache_hit": state.get("cache_hit", False),
                        "contextualized_query": state.get("contextualized_query", "")
                    }
            except Exception as plain_err:
                logfire.error(f"Plain LLM fallback also failed ({plain_err}); using prototype fallback.")

            ans, sugg = _prototype_fallback_response(query, user_msg, state.get("documents", []))
            return {
                "final_answer": ans,
                "suggested_questions": sugg,
                "status": "Response generated (Prototype Fallback).",
                "plan": state["plan"] + ["Prototype Fallback"],
                "messages": [{"role": "assistant", "content": ans}],
                "cache_hit": state.get("cache_hit", False),
                "contextualized_query": state.get("contextualized_query", "")
            }