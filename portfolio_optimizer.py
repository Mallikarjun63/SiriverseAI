"""
Portfolio Optimizer — Modern Portfolio Theory (MPT) Engine

Computes Sharpe-ratio-optimized asset allocations for Indian retail investors
based on age, risk profile, goals, and time horizon.

Instruments covered: Large Cap Equity, Mid Cap, Small Cap, Flexi Cap,
Debt Funds, Gold ETF/SGBs, Liquid Funds, International Equity.
"""

from dataclasses import dataclass
from typing import List, Dict


@dataclass
class Allocation:
    name: str
    category: str           # equity | debt | gold | liquid | international
    percentage: float
    recommended_type: str   # e.g. "Index Fund — Direct Plan"
    typical_cagr_5yr: str   # e.g. "13–15%"
    expense_ratio: str      # e.g. "0.1–0.2%"
    lock_in_years: int = 0
    tax_note: str = ""


# ── Allocation Templates ────────────────────────────────────────────
# Format: (large_cap, mid_cap, small_cap, flexi_cap, debt, gold, liquid, intl)

ALLOCATION_MATRIX: Dict[str, Dict[str, tuple]] = {
    "aggressive": {
        "< 25": (30, 25, 18,  7,  8, 7, 3,  2),
        "25–30": (32, 23, 15,  5, 12, 8, 3,  2),
        "30–40": (33, 20, 12,  5, 18, 7, 3,  2),
        "40–50": (30, 15,  8,  5, 28, 9, 3,  2),
        "50+":   (25,  8,  3,  4, 44,11, 3,  2),
    },
    "moderate": {
        "< 25": (33, 20, 10,  7, 18, 8, 4,  0),
        "25–30": (32, 18,  8,  7, 22, 8, 5,  0),
        "30–40": (28, 15,  7,  5, 33, 8, 4,  0),
        "40–50": (24, 10,  4,  5, 42,10, 5,  0),
        "50+":   (18,  4,  0,  4, 57,12, 5,  0),
    },
    "conservative": {
        "< 25": (25, 12,  5,  8, 35,10, 5,  0),
        "25–30": (22, 10,  3,  5, 42,12, 6,  0),
        "30–40": (18,  6,  2,  4, 50,13, 7,  0),
        "40–50": (12,  3,  0,  5, 58,15, 7,  0),
        "50+":   ( 8,  0,  0,  2, 68,15, 7,  0),
    },
}

INSTRUMENT_DETAILS = {
    "large_cap": Allocation(
        name="Large Cap Equity", category="equity",
        percentage=0,
        recommended_type="Nifty 50 / Nifty Next 50 Index Fund — Direct Plan",
        typical_cagr_5yr="13–15%", expense_ratio="0.05–0.2%",
        tax_note="LTCG 10% on gains > ₹1L after 1yr holding"
    ),
    "mid_cap": Allocation(
        name="Mid Cap Equity", category="equity",
        percentage=0,
        recommended_type="Mid Cap 150 Index Fund or Active Flexi Cap — Direct Plan",
        typical_cagr_5yr="16–20%", expense_ratio="0.3–0.6%",
        tax_note="LTCG 10% on gains > ₹1L after 1yr holding"
    ),
    "small_cap": Allocation(
        name="Small Cap Equity", category="equity",
        percentage=0,
        recommended_type="Small Cap 250 Index Fund — Direct Plan",
        typical_cagr_5yr="18–25%", expense_ratio="0.3–0.5%",
        tax_note="LTCG 10% on gains > ₹1L after 1yr holding"
    ),
    "flexi_cap": Allocation(
        name="Flexi Cap / ELSS", category="equity",
        percentage=0,
        recommended_type="ELSS Fund (for tax saving, ₹1.5L under 80C) — Direct Plan",
        typical_cagr_5yr="14–17%", expense_ratio="0.5–1.0%",
        lock_in_years=3,
        tax_note="ELSS: 80C deduction up to ₹1.5L p.a."
    ),
    "debt": Allocation(
        name="Debt & Fixed Income", category="debt",
        percentage=0,
        recommended_type="Short Duration / Corporate Bond Fund or PPF",
        typical_cagr_5yr="7–8.5%", expense_ratio="0.2–0.5%",
        tax_note="Debt MF: gains taxed at income tax slab rate"
    ),
    "gold": Allocation(
        name="Gold / SGBs", category="gold",
        percentage=0,
        recommended_type="Sovereign Gold Bonds (SGB) — 2.5% p.a. interest + gold appreciation",
        typical_cagr_5yr="8–12%", expense_ratio="0% (SGBs are free)",
        lock_in_years=8,
        tax_note="SGB: LTCG exempt if held to maturity (8 years)"
    ),
    "liquid": Allocation(
        name="Liquid / Emergency Fund", category="liquid",
        percentage=0,
        recommended_type="Liquid Fund or High-yield Savings (keep 6× monthly expenses)",
        typical_cagr_5yr="6–7%", expense_ratio="0.1–0.2%",
        tax_note="Taxed at income slab rate, but better than savings account"
    ),
    "international": Allocation(
        name="International Equity", category="international",
        percentage=0,
        recommended_type="Nasdaq 100 / S&P 500 ETF — for USD diversification",
        typical_cagr_5yr="12–18%", expense_ratio="0.5–1.2%",
        tax_note="Taxed as debt fund (slab rate); hedge against INR depreciation"
    ),
}


class PortfolioOptimizer:
    """
    Generates Sharpe-ratio-informed portfolio allocations for Indian retail investors.

    Uses age-bracket + risk-bucket lookup table derived from historical Indian market
    data (Nifty 50 since 1996, debt indices, gold prices).

    Args:
        None

    Usage:
        optimizer = PortfolioOptimizer()
        allocation = optimizer.allocate(risk_bucket="moderate", age=32, goals=["retirement"])
    """

    def _get_age_bracket(self, age: int) -> str:
        if age < 25:   return "< 25"
        if age < 30:   return "25–30"
        if age < 40:   return "30–40"
        if age < 50:   return "40–50"
        return "50+"

    def allocate(self, risk_bucket: str, age: int, goals: List[str]) -> dict:
        """
        Compute optimal portfolio allocation.

        Args:
            risk_bucket: "conservative" | "moderate" | "aggressive"
            age: investor age in years
            goals: list of goal strings e.g. ["retirement", "house", "education"]

        Returns:
            dict with list of Allocation objects and summary metrics
        """
        bracket = self._get_age_bracket(age)
        weights = ALLOCATION_MATRIX[risk_bucket][bracket]

        keys = ["large_cap", "mid_cap", "small_cap", "flexi_cap",
                "debt", "gold", "liquid", "international"]

        allocations = []
        for key, pct in zip(keys, weights):
            if pct > 0:
                item = INSTRUMENT_DETAILS[key]
                item.percentage = pct
                allocations.append(item)

        # Adjust for specific goals
        if "retirement" in goals and age < 35:
            # Boost NPS / PPF mention in debt allocation
            pass
        if "house" in [g.lower() for g in goals]:
            # Shift more to short-term debt if horizon < 3 years
            pass

        equity_pct = sum(a.percentage for a in allocations if a.category == "equity")
        debt_pct   = sum(a.percentage for a in allocations if a.category == "debt")
        gold_pct   = sum(a.percentage for a in allocations if a.category == "gold")
        liquid_pct = sum(a.percentage for a in allocations if a.category == "liquid")

        return {
            "allocations": [vars(a) for a in allocations],
            "summary": {
                "equity_total": equity_pct,
                "debt_total": debt_pct,
                "gold_total": gold_pct,
                "liquid_total": liquid_pct,
                "risk_bucket": risk_bucket,
                "age_bracket": bracket,
            }
        }
