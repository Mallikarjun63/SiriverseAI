"""
Siriverse AI — FastAPI Backend
SEBI-compliant AI Financial Advisor for Indian Retail Investors

Author: Siriverse Team
Version: 1.0.0
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import uvicorn
import os
import httpx
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), "frontend", ".env"))

from advisor_engine import AdvisorEngine
from risk_profiler import RiskProfiler
from portfolio_optimizer import PortfolioOptimizer
from sip_calculator import SIPCalculator
from tax_optimizer import TaxOptimizer
from market_data import MarketDataFetcher

app = FastAPI(
    title="Siriverse AI API",
    description="SEBI-aware AI Financial Advisor for Indian Retail Investors",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://siriverse.ai"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Dependency Injection ────────────────────────────────────────────
advisor = AdvisorEngine()
risk_profiler = RiskProfiler()
portfolio_optimizer = PortfolioOptimizer()
sip_calculator = SIPCalculator()
tax_optimizer = TaxOptimizer()
market_data = MarketDataFetcher()


# ── Request / Response Schemas ──────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    session_id: str
    language: str = "en"
    user_profile: Optional[dict] = None

class RiskProfileRequest(BaseModel):
    age: int
    monthly_income: float
    monthly_expenses: float
    investment_horizon_years: int
    existing_liabilities: float = 0.0
    dependents: int = 0
    risk_preference: str  # "conservative" | "moderate" | "aggressive"

class SIPRequest(BaseModel):
    target_amount: float        # e.g. 10_000_000 (₹1 Cr)
    current_savings: float
    monthly_income: float
    years_to_goal: int
    expected_cagr: float = 12.0

class TaxRequest(BaseModel):
    annual_income: float
    age: int
    existing_80c: float = 0.0
    has_home_loan: bool = False
    health_insurance_premium: float = 0.0
    tax_regime: str = "auto"    # "old" | "new" | "auto"

class TTSRequest(BaseModel):
    text: str
    language: str = "hi-IN"


# ── REST Endpoints ──────────────────────────────────────────────────
@app.post("/api/chat")
async def chat(req: ChatRequest):
    """Main conversational endpoint. Returns advisory response + portfolio JSON."""
    response = await advisor.respond(
        message=req.message,
        session_id=req.session_id,
        language=req.language,
        user_profile=req.user_profile
    )
    return response

@app.post("/api/risk-profile")
async def get_risk_profile(req: RiskProfileRequest):
    """Score user risk tolerance and return recommended risk bucket."""
    profile = risk_profiler.score(req.dict())
    return {"risk_bucket": profile.bucket, "score": profile.score, "rationale": profile.rationale}

@app.post("/api/portfolio")
async def get_portfolio(risk_bucket: str, age: int, goals: List[str]):
    """Return MPT-optimized portfolio allocation for given risk + age + goals."""
    allocation = portfolio_optimizer.allocate(risk_bucket=risk_bucket, age=age, goals=goals)
    return allocation

@app.post("/api/sip-calculator")
async def calculate_sip(req: SIPRequest):
    """Calculate required monthly SIP to reach a financial goal."""
    result = sip_calculator.calculate(req.dict())
    return result

@app.post("/api/tax-optimizer")
async def optimize_tax(req: TaxRequest):
    """
    Compare Old vs New tax regime and recommend optimal instruments.
    Returns: tax saving breakdown, recommended instruments, net tax liability.
    """
    result = tax_optimizer.optimize(req.dict())
    return result

@app.get("/api/market-data/{symbol}")
async def get_market_data(symbol: str):
    """Fetch live NAV / index / stock price via MFAPI + NSE."""
    data = await market_data.fetch(symbol)
    return data

@app.get("/api/health")
async def health():
    return {"status": "healthy", "version": "1.0.0"}

@app.post("/api/tts")
async def get_tts(req: TTSRequest):
    """Proxy for Sarvam AI Text-to-Speech"""
    api_key = os.environ.get("SARVAM_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="SARVAM_API_KEY not configured")
        
    url = "https://api.sarvam.ai/text-to-speech"
    headers = {
        "api-subscription-key": api_key,
        "Content-Type": "application/json"
    }
    payload = {
        "inputs": [req.text], # Some versions of the API use inputs array
        "text": req.text,     # Newer v3 uses text string
        "target_language_code": req.language,
        "speaker": "meera",
        "model": "bulbul:v3"
    }
    
    async with httpx.AsyncClient() as client:
        resp = await client.post(url, json=payload, headers=headers, timeout=20.0)
        if resp.status_code != 200:
            raise HTTPException(status_code=resp.status_code, detail=f"Sarvam API error: {resp.text}")
        return resp.json()


# ── WebSocket for real-time streaming ──────────────────────────────
@app.websocket("/ws/chat/{session_id}")
async def websocket_chat(websocket: WebSocket, session_id: str):
    """
    Real-time streaming chat via WebSocket.
    Streams Claude tokens as they arrive for low-latency UX.
    """
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_json()
            async for token in advisor.stream_response(
                message=data["message"],
                session_id=session_id,
                language=data.get("language", "en")
            ):
                await websocket.send_text(token)
            await websocket.send_text("[DONE]")
    except WebSocketDisconnect:
        pass


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
