import logfire
from app.config import settings
from langchain_groq import ChatGroq
from langchain_openai import ChatOpenAI


def get_robust_llm(temperature=0, is_fast=False):
    """
    Membangun LLM Gateway dengan fitur Fallback bawaan LangChain.
    Jika API Utama terkena Rate Limit, secara otomatis akan dialihkan ke API cadangan.
    Urutan: Groq Utama -> Groq Cadangan -> OpenAI (gpt-4o-mini).
    Returns None when no LLM API keys are configured (prototype mode).
    """
    target_model = settings.GROQ_MODEL_FAST if is_fast else settings.GROQ_MODEL
    target_model_openai = settings.OPENAI_MODEL_FAST if is_fast else settings.OPENAI_MODEL

    candidates = []

    if getattr(settings, "GROQ_API_KEY", None):
        candidates.append(
            ChatGroq(
                api_key=settings.GROQ_API_KEY,
                model=target_model,
                temperature=temperature,
            )
        )

    if getattr(settings, "GROQ_FALLBACK_API_KEY", None):
        candidates.append(
            ChatGroq(
                api_key=settings.GROQ_FALLBACK_API_KEY,
                model=target_model,
                temperature=temperature,
            )
        )

    if getattr(settings, "OPENAI_API_KEY", None):
        candidates.append(
            ChatOpenAI(
                api_key=settings.OPENAI_API_KEY,
                model=target_model_openai,
                temperature=temperature,
            )
        )

    if not candidates:
        return None
    if len(candidates) == 1:
        return candidates[0]
    return candidates[0].with_fallbacks(candidates[1:])
