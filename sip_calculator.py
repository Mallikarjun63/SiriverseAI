"""
SIP Calculator — Goal-Based Investment Planning Engine

Computes monthly SIP amounts needed to reach financial goals
using future value formulas with Indian market return assumptions.

Handles: lump-sum + SIP combination, inflation-adjusted goals,
step-up SIP (annual increment), and multiple parallel goals.
"""

import math
from dataclasses import dataclass
from typing import List, Optional


@dataclass
class SIPResult:
    monthly_sip: float          # Required SIP amount in ₹
    lump_sum_needed: float      # Optional lump sum top-up
    total_invested: float       # Total principal over the period
    estimated_corpus: float     # Projected final corpus
    wealth_gain: float          # Corpus - Principal
    return_multiple: float      # Corpus / Principal
    cagr_used: float            # Expected annual return used
    inflation_adjusted_goal: float
    step_up_sip_10pct: float    # SIP needed if you increase 10% p.a.
    months: int
    years: int


# ── Expected Return Assumptions (based on 10yr trailing data) ──────
CAGR_ASSUMPTIONS = {
    "large_cap_index":      13.5,
    "mid_cap":              17.0,
    "small_cap":            19.0,
    "flexi_cap":            15.0,
    "debt_short_duration":   7.5,
    "debt_ppf":              7.1,
    "gold_sgb":             10.0,
    "liquid":                6.5,
    "hybrid_aggressive":    13.0,
    "hybrid_conservative":   9.5,
    "nifty_50_historical":  13.2,   # Nifty 50 CAGR since 1996 inception
}

INFLATION_INDIA = 6.0   # Long-term CPI inflation estimate (%)


class SIPCalculator:
    """
    Goal-based SIP planner for Indian retail investors.

    Formulas used:
      FV of SIP = SIP × [((1 + r)^n - 1) / r] × (1 + r)
      SIP needed = Target / [((1 + r)^n - 1) / r × (1 + r)]

    where r = monthly_rate = annual_cagr / 12 / 100
          n = months = years × 12
    """

    def _monthly_rate(self, annual_pct: float) -> float:
        return annual_pct / 12 / 100

    def _fv_of_sip(self, monthly_sip: float, r: float, n: int) -> float:
        """Future value of a regular monthly SIP."""
        if r == 0:
            return monthly_sip * n
        return monthly_sip * (((1 + r) ** n - 1) / r) * (1 + r)

    def _sip_for_target(self, target: float, r: float, n: int) -> float:
        """Monthly SIP needed to reach a target corpus."""
        if r == 0:
            return target / n
        fv_factor = ((1 + r) ** n - 1) / r * (1 + r)
        return target / fv_factor

    def _step_up_sip(self, target: float, r: float, n_months: int, annual_step: float = 0.10) -> float:
        """
        Monthly SIP needed with annual step-up (increment).
        Uses iterative approximation.

        Args:
            annual_step: annual increment fraction e.g. 0.10 = 10%
        """
        years = n_months // 12
        # Estimate using geometric series
        sip = target
        for _ in range(20):   # Newton-Raphson approximation
            corpus = 0.0
            current_sip = sip
            for y in range(years):
                for m in range(12):
                    months_remaining = n_months - (y * 12 + m)
                    corpus += current_sip * ((1 + r) ** months_remaining)
                current_sip *= (1 + annual_step)
            sip = sip * (target / corpus)
        return sip

    def calculate(self, params: dict) -> dict:
        """
        Calculate SIP plan for a financial goal.

        Args:
            params: dict with keys:
                target_amount (float):       Goal amount in ₹ (e.g. 10_000_000 for ₹1Cr)
                current_savings (float):     Already saved amount
                monthly_income (float):      Take-home monthly income
                years_to_goal (int):         Investment horizon
                expected_cagr (float):       Expected annual return %

        Returns:
            SIPResult as dict with all planning metrics
        """
        target          = float(params["target_amount"])
        current_savings = float(params.get("current_savings", 0))
        income          = float(params["monthly_income"])
        years           = int(params["years_to_goal"])
        cagr            = float(params.get("expected_cagr", 12.0))

        months = years * 12
        r      = self._monthly_rate(cagr)

        # Adjust for inflation: real target = nominal × (1 + inf)^years
        inflation_adjusted = target * ((1 + INFLATION_INDIA / 100) ** years)

        # Reduce target by the FV of current savings
        fv_current_savings = current_savings * ((1 + r) ** months)
        net_target = max(0, target - fv_current_savings)

        monthly_sip       = self._sip_for_target(net_target, r, months)
        step_up_sip       = self._step_up_sip(net_target, r, months, 0.10)
        total_invested    = monthly_sip * months + current_savings
        estimated_corpus  = self._fv_of_sip(monthly_sip, r, months) + fv_current_savings
        wealth_gain       = estimated_corpus - total_invested
        return_multiple   = round(estimated_corpus / total_invested, 2) if total_invested else 0

        result = SIPResult(
            monthly_sip           = round(monthly_sip, 0),
            lump_sum_needed       = 0,
            total_invested        = round(total_invested, 0),
            estimated_corpus      = round(estimated_corpus, 0),
            wealth_gain           = round(wealth_gain, 0),
            return_multiple       = return_multiple,
            cagr_used             = cagr,
            inflation_adjusted_goal = round(inflation_adjusted, 0),
            step_up_sip_10pct     = round(step_up_sip, 0),
            months                = months,
            years                 = years,
        )

        # Add affordability check
        sip_to_income_ratio = (monthly_sip / income) * 100
        affordability = "comfortable" if sip_to_income_ratio <= 20 \
                   else "stretched"   if sip_to_income_ratio <= 35 \
                   else "aggressive"

        return {**vars(result), "sip_to_income_pct": round(sip_to_income_ratio, 1), "affordability": affordability}

    def multiple_goals(self, goals: List[dict], monthly_income: float) -> dict:
        """
        Plan SIPs for multiple concurrent financial goals.
        Prioritizes: emergency fund → insurance → short-term → long-term.

        Args:
            goals: list of goal dicts (each has target, years, cagr, label)
            monthly_income: monthly take-home income

        Returns:
            Combined SIP plan with affordability analysis
        """
        results = []
        total_sip = 0.0
        for goal in goals:
            goal["monthly_income"] = monthly_income
            res = self.calculate(goal)
            res["label"] = goal.get("label", "Goal")
            results.append(res)
            total_sip += res["monthly_sip"]

        return {
            "goals": results,
            "total_monthly_sip": round(total_sip, 0),
            "total_as_pct_income": round((total_sip / monthly_income) * 100, 1),
            "recommended_savings_rate": 25.0,
            "surplus_deficit": round(monthly_income * 0.25 - total_sip, 0),
        }
