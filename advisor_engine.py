"""
Advisor Engine — Claude Sonnet Orchestration (Stub)

In production this would use LangChain + Anthropic SDK for multi-turn
conversation memory, tool calling, and streaming responses.

This stub allows the FastAPI server to start without all dependencies.
"""

from typing import AsyncGenerator


class AdvisorEngine:
    """
    Orchestrates Claude Sonnet advisory responses with conversation memory.
    Stub implementation — replace with full LangChain chain in production.
    """

    async def respond(
        self,
        message: str,
        session_id: str,
        language: str = "en",
        user_profile: dict = None,
    ) -> dict:
        """Return advisory response + optional portfolio JSON."""
        return {
            "response": (
                "Namaste! I'm Siriverse AI. To give you a personalised plan, "
                "please share your age, monthly income, and top financial goals."
            ),
            "portfolio": None,
            "session_id": session_id,
        }

    async def stream_response(
        self,
        message: str,
        session_id: str,
        language: str = "en",
    ) -> AsyncGenerator[str, None]:
        """Yield tokens one by one for WebSocket streaming."""
        stub_reply = "Please configure your ANTHROPIC_API_KEY to enable live advisory."
        for word in stub_reply.split():
            yield word + " "
