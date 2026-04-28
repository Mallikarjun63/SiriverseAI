"""
Risk Profiler — Investor Risk Scoring Engine

Converts age, income, liabilities, horizon, and stated preference
into a Conservative / Moderate / Aggressive risk bucket.

Scoring model uses a 100-point scale across 6 dimensions.
"""

from dataclasses import dataclass


@dataclass
class RiskProfile:
    bucket: str      # "conservative" | "moderate" | "aggressive"
    score: int       # 0-100
    rationale: str


class RiskProfiler:
    """
    Scores investor risk tolerance on a 100-point scale and
    maps to one of three risk buckets.

    Dimensions:
        1. Age (younger = more capacity for risk)
        2. Income surplus (income - expenses)
        3. Investment horizon
        4. Liabilities ratio
        5. Dependents
        6. Stated risk preference
    """

    def score(self, params: dict) -> RiskProfile:
        """
        Args:
            params: dict with age, monthly_income, monthly_expenses,
                    investment_horizon_years, existing_liabilities,
                    dependents, risk_preference

        Returns:
            RiskProfile with bucket, score, and rationale
        """
        score = 0

        # 1. Age (max 20 pts)
        age = params.get("age", 35)
        if age < 30:
            score += 20
        elif age < 40:
            score += 15
        elif age < 50:
            score += 10
        else:
            score += 5

        # 2. Income surplus ratio (max 20 pts)
        income = params.get("monthly_income", 50000)
        expenses = params.get("monthly_expenses", 30000)
        surplus_ratio = (income - expenses) / income if income > 0 else 0
        score += int(min(surplus_ratio * 40, 20))

        # 3. Investment horizon (max 20 pts)
        horizon = params.get("investment_horizon_years", 5)
        if horizon >= 10:
            score += 20
        elif horizon >= 7:
            score += 15
        elif horizon >= 5:
            score += 10
        elif horizon >= 3:
            score += 5

        # 4. Liabilities ratio (max 15 pts — lower liabilities = higher score)
        liabilities = params.get("existing_liabilities", 0)
        annual_income = income * 12
        liab_ratio = liabilities / annual_income if annual_income > 0 else 0
        if liab_ratio < 0.5:
            score += 15
        elif liab_ratio < 1.0:
            score += 10
        elif liab_ratio < 2.0:
            score += 5

        # 5. Dependents (max 10 pts)
        dependents = params.get("dependents", 0)
        score += max(0, 10 - dependents * 3)

        # 6. Stated risk preference (max 15 pts)
        pref = params.get("risk_preference", "moderate").lower()
        if pref == "aggressive":
            score += 15
        elif pref == "moderate":
            score += 8
        else:
            score += 2

        # Map to bucket
        if score >= 70:
            bucket = "aggressive"
            rationale = f"Score {score}/100 — high surplus, long horizon, and growth-oriented preference."
        elif score >= 45:
            bucket = "moderate"
            rationale = f"Score {score}/100 — balanced profile with moderate risk capacity."
        else:
            bucket = "conservative"
            rationale = f"Score {score}/100 — lower risk capacity; capital preservation prioritized."

        return RiskProfile(bucket=bucket, score=score, rationale=rationale)
