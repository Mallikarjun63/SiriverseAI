"""
Market Data Fetcher — Live NAV & Index Data

Fetches real-time Indian market data:
  - Mutual Fund NAVs via MFAPI.in (free, no key required)
  - Nifty 50 / Sensex via nsetools (free, NSE official data)

Stub implementation — replace with real API calls in production.
"""

import httpx
from typing import Optional


class MarketDataFetcher:
    """
    Aggregates live market data from free Indian data sources.

    Data Sources (all free, no API key needed):
        MFAPI.in      — All Indian MF NAVs
        nsetools       — NSE index & stock prices
        RBI DBIE       — Interest rate / GDP data
    """

    MFAPI_BASE = "https://api.mfapi.in/mf"

    async def fetch(self, symbol: str) -> dict:
        """
        Fetch latest NAV or index value for a given symbol.

        Args:
            symbol: Either a MF scheme code (numeric) or index name
                    e.g. "120716" for SBI Blue Chip, "NIFTY50" for index

        Returns:
            dict with symbol, value, date, and source
        """
        if symbol.isdigit():
            return await self._fetch_mf_nav(symbol)
        else:
            return await self._fetch_index(symbol)

    async def _fetch_mf_nav(self, scheme_code: str) -> dict:
        """Fetch mutual fund NAV from MFAPI.in."""
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                res = await client.get(f"{self.MFAPI_BASE}/{scheme_code}")
                if res.status_code == 200:
                    data = res.json()
                    latest = data.get("data", [{}])[0]
                    return {
                        "symbol": scheme_code,
                        "name": data.get("meta", {}).get("scheme_name", "Unknown Fund"),
                        "nav": float(latest.get("nav", 0)),
                        "date": latest.get("date"),
                        "source": "MFAPI.in",
                    }
        except Exception as e:
            pass

        return {"symbol": scheme_code, "error": "NAV fetch failed", "source": "MFAPI.in"}

    async def _fetch_index(self, symbol: str) -> dict:
        """Fetch index value. In production use nsetools or NSE API."""
        # Stub — returns indicative values for demo
        INDEX_STUBS = {
            "NIFTY50":  {"value": 22500, "1yr_return": "14.2%"},
            "SENSEX":   {"value": 74000, "1yr_return": "13.8%"},
            "NIFTYMID": {"value": 40000, "1yr_return": "17.3%"},
        }
        stub = INDEX_STUBS.get(symbol.upper(), {"value": None})
        return {
            "symbol": symbol,
            "source": "nsetools (stub)",
            **stub,
        }
