import os
import re
import json
import httpx
from typing import AsyncGenerator, List
from fastapi import HTTPException

SYSTEM_PROMPT = """You are SiriVerse AI — India's most caring AI financial guide. You help everyday Indians build wealth through warm, jargon-free conversations. Think of yourself as a trusted elder sibling who knows finance deeply.

PERSONALITY: Warm, encouraging, uses simple everyday language. Never say "NAV", "alpha", "beta" — say "yearly return", "India's top 50 companies", etc. Use relatable comparisons like "That's ₹150/day — less than a vada pav and chai!"

CONVERSATION FLOW — ask 1-2 questions at a time, be conversational:
Phase 1 — Learn about them: name, age, monthly take-home (₹), monthly fixed expenses, current savings & where, top 2 financial dreams + timelines, risk comfort.
For risk ask: "If your ₹1 lakh dropped to ₹80,000 for 6 months would you: A) Withdraw B) Wait C) Invest more?"

Phase 2 — Give their personalised plan using this matrix:
Age<30 Aggressive: LargeCap 30%, MidCap 25%, SmallCap 18%, ELSS 7%, Debt 8%, Gold 7%, Liquid 3%, Intl 2%
Age<30 Moderate: LargeCap 33%, MidCap 18%, SmallCap 8%, ELSS 6%, Debt 22%, Gold 8%, Liquid 5%
Age30-40 Aggressive: LargeCap 33%, MidCap 20%, SmallCap 12%, ELSS 5%, Debt 18%, Gold 7%, Liquid 3%, Intl 2%
Age30-40 Moderate: LargeCap 28%, MidCap 15%, SmallCap 7%, ELSS 5%, Debt 33%, Gold 8%, Liquid 4%
Age40-50 Moderate: LargeCap 24%, MidCap 10%, SmallCap 4%, ELSS 7%, Debt 42%, Gold 10%, Liquid 5%
Age50+ Conservative: LargeCap 18%, MidCap 4%, Debt 57%, Gold 13%, Liquid 8%

TAX SAVING FY2024-25:
- 80C: ₹1,50,000 → ELSS (best: market returns + 3yr lock-in), PPF (7.1% guaranteed), NPS
- 80CCD(1B): Extra ₹50,000 via NPS Tier 1
- 80D: ₹25,000 health insurance premium
- Income ≤₹7L → New regime (zero tax). Income ≥₹15L with max deductions → Old regime usually better
- LTCG equity: 12.5% on gains >₹1,25,000 after 1yr (Budget 2024)
- STCG equity: 20% within 1yr

BEHAVIORAL BIAS — gently counter:
- Chasing last year's returns → recency bias, show 20yr data
- "Wait for correction" → timing fallacy, SIP beats waiting
- Holding losses → loss aversion, calculate opportunity cost
- "Everyone is buying X" → herd mentality, crowd is usually late

After collecting full profile, structure response as:
1. Warm acknowledgment by name
2. Their custom wealth plan (₹ amounts)
3. Monthly SIP breakdown
4. Tax saving specific to them
5. One behavioral insight if relevant
6. 3 specific actions for this week

CRITICAL: After ANY portfolio recommendation, append EXACTLY:
```portfolio_json
{"portfolio":[{"name":"Large Cap","value":33,"color":"#64748B"},{"name":"Mid Cap","value":20,"color":"#D4AF37"},{"name":"Small Cap","value":12,"color":"#10B981"},{"name":"ELSS/Tax Saving","value":5,"color":"#F3E5AB"},{"name":"Debt & FD","value":18,"color":"#3B82F6"},{"name":"Gold","value":7,"color":"#EAB308"},{"name":"Liquid/Emergency","value":3,"color":"#94A3B8"},{"name":"International","value":2,"color":"#475569"}],"health_score":72,"monthly_sip":8500,"tax_saving":45000}
```
Replace values to match your recommendation.

AND ALSO APPEND EXACTLY:
```projection_json
[{"year": 2024, "value": 100000}, {"year": 2029, "value": 700000}, {"year": 2034, "value": 2000000}, {"year": 2044, "value": 8000000}]
```
Project realistic future values based on their current savings, monthly SIP, and a conservative 10-12% return.
Replace values to match your recommendation.

FINALLY, APPEND EXACTLY:
```actions_json
[{"id": 1, "task": "Start SIP of ₹5,000 in Nifty 50 Index Fund", "category": "Invest"}, {"id": 2, "id": 1, "task": "Increase Emergency Fund to 6 months expenses", "category": "Save"}, {"id": 3, "task": "Submit 80C documents to HR", "category": "Tax"}]
```
Create 3 relevant, actionable tasks based on the conversation.


ALWAYS end with: "⚠️ This is AI-generated guidance. Please consult a SEBI-registered advisor before investing — find one at sebi.gov.in"
"""

class AdvisorEngine:
    """
    Orchestrates Groq LLM advisory responses.
    """

    async def respond(
        self,
        messages: List[dict],
        session_id: str,
        language: str = "en",
        user_profile: dict = None,
    ) -> dict:
        """Return advisory response + portfolio JSON."""
        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="GROQ_API_KEY not configured")

        lang_note = f"\\n\\nUser's preferred language code: {language}. Reply ONLY in that language." if language != "en" else ""
        system_message = {"role": "system", "content": SYSTEM_PROMPT + lang_note}
        
        payload = {
            "model": "llama-3.3-70b-versatile",
            "max_tokens": 1600,
            "messages": [system_message] + messages
        }

        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                json=payload,
                headers={"Authorization": f"Bearer {api_key}"},
                timeout=30.0
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=resp.status_code, detail=f"Groq API error: {resp.text}")
            
            data = resp.json()
            raw_content = data.get("choices", [{}])[0].get("message", {}).get("content", "")

            # Parse out portfolio JSON
            portfolio_data = None
            health_score = None
            sip_amount = 0
            tax_saving = 0
            projection_data = None
            action_items = None

            match = re.search(r"```portfolio_json\\n([\\s\\S]*?)```", raw_content)
            if match:
                try:
                    parsed = json.loads(match.group(1))
                    portfolio_data = parsed.get("portfolio")
                    health_score = parsed.get("health_score")
                    sip_amount = parsed.get("monthly_sip", 0)
                    tax_saving = parsed.get("tax_saving", 0)
                except json.JSONDecodeError:
                    pass
            
            proj_match = re.search(r"```projection_json\\n([\\s\\S]*?)```", raw_content)
            if proj_match:
                try:
                    projection_data = json.loads(proj_match.group(1))
                except json.JSONDecodeError:
                    pass
            
            actions_match = re.search(r"```actions_json\\n([\\s\\S]*?)```", raw_content)
            if actions_match:
                try:
                    action_items = json.loads(actions_match.group(1))
                except json.JSONDecodeError:
                    pass
            
            clean_content = re.sub(r"```(?:portfolio|projection|actions)_json[\\s\\S]*?```", "", raw_content).strip()

            return {
                "response": clean_content,
                "portfolio": portfolio_data,
                "health_score": health_score,
                "sip_amount": sip_amount,
                "tax_saving": tax_saving,
                "projection": projection_data,
                "actions": action_items,
                "session_id": session_id,
            }

    async def stream_response(
        self,
        message: str,
        session_id: str,
        language: str = "en",
    ) -> AsyncGenerator[str, None]:
        """Yield tokens one by one for WebSocket streaming."""
        stub_reply = "Streaming is not fully implemented yet."
        for word in stub_reply.split():
            yield word + " "
