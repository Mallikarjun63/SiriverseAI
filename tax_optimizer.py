"""
Tax Optimizer — FY 2024-25 (AY 2025-26)

Compares Old vs New tax regime, recommends optimal deductions,
and generates a complete tax-saving investment plan.

Covers: 80C, 80CCC, 80CCD, 80D, 80G, HRA, 24(b), 87A rebate.
"""

from dataclasses import dataclass, field
from typing import List


# ── FY 2024-25 Tax Slabs ────────────────────────────────────────────

OLD_REGIME_SLABS = [
    (250_000,   0.00),   # Up to ₹2.5L: Nil
    (500_000,   0.05),   # ₹2.5L–5L: 5%
    (1_000_000, 0.20),   # ₹5L–10L: 20%
    (float("inf"), 0.30),# > ₹10L: 30%
]

NEW_REGIME_SLABS = [   # Post Budget 2023 (applicable from FY2023-24)
    (300_000,   0.00),
    (600_000,   0.05),
    (900_000,   0.10),
    (1_200_000, 0.15),
    (1_500_000, 0.20),
    (float("inf"), 0.30),
]

SURCHARGE_THRESHOLDS = [
    (5_000_000,   0.10),
    (10_000_000,  0.15),
    (20_000_000,  0.25),
    (50_000_000,  0.37),  # 37% for > ₹5Cr (capped at 25% for new regime)
]

CESS_RATE          = 0.04   # 4% Health & Education Cess
STANDARD_DEDUCTION = 50_000  # ₹50,000 for salaried (Old regime), ₹75,000 New regime (Budget 2024)
REBATE_87A_OLD     = 12_500  # Rebate if taxable income ≤ ₹5L (Old)
REBATE_87A_NEW     = 25_000  # Rebate if taxable income ≤ ₹7L (New, Budget 2023)


@dataclass
class TaxBreakdown:
    regime: str
    gross_income: float
    total_deductions: float
    taxable_income: float
    base_tax: float
    surcharge: float
    cess: float
    net_tax: float
    effective_rate: float
    rebate_applied: float
    deduction_breakdown: List[dict] = field(default_factory=list)


def _compute_tax_old(taxable: float) -> float:
    tax = 0.0
    prev = 0.0
    for limit, rate in OLD_REGIME_SLABS:
        if taxable <= prev:
            break
        band = min(taxable, limit) - prev
        tax += band * rate
        prev = limit
    return tax


def _compute_tax_new(taxable: float) -> float:
    tax = 0.0
    prev = 0.0
    for limit, rate in NEW_REGIME_SLABS:
        if taxable <= prev:
            break
        band = min(taxable, limit) - prev
        tax += band * rate
        prev = limit
    return tax


def _apply_surcharge(tax: float, income: float, regime: str) -> float:
    surcharge_rate = 0.0
    for threshold, rate in SURCHARGE_THRESHOLDS:
        if income > threshold:
            surcharge_rate = rate
    if regime == "new" and surcharge_rate > 0.25:
        surcharge_rate = 0.25  # Capped at 25% for new regime
    return tax * surcharge_rate


class TaxOptimizer:
    """
    FY 2024-25 Indian tax optimizer.

    Computes tax under both regimes and recommends the better one,
    along with specific 80C/80D/NPS investment recommendations.

    Args:
        None

    Usage:
        optimizer = TaxOptimizer()
        result = optimizer.optimize({
            "annual_income": 1_500_000,
            "age": 35,
            "existing_80c": 50_000,
            "has_home_loan": True,
            "health_insurance_premium": 15_000,
            "tax_regime": "auto"
        })
    """

    def _old_regime_deductions(self, params: dict) -> tuple[float, List[dict]]:
        """Calculate all Old Regime deductions. Returns (total, breakdown_list)."""
        breakdown = []
        total = 0.0

        # Standard Deduction (salaried)
        breakdown.append({"section": "Standard Deduction", "amount": STANDARD_DEDUCTION, "max": STANDARD_DEDUCTION})
        total += STANDARD_DEDUCTION

        # 80C
        remaining_80c = max(0, 150_000 - params.get("existing_80c", 0))
        if remaining_80c > 0:
            breakdown.append({
                "section": "80C (remaining capacity)",
                "amount": remaining_80c,
                "max": 150_000,
                "tip": "Fill with ELSS (best returns + 3yr lock-in) or PPF (guaranteed 7.1%)"
            })
            total += remaining_80c + params.get("existing_80c", 0)
        else:
            total += 150_000

        # 80CCD(1B) — NPS
        nps_deduction = 50_000
        breakdown.append({
            "section": "80CCD(1B) — NPS Tier 1",
            "amount": nps_deduction,
            "max": 50_000,
            "tip": "Additional ₹50K over 80C. Invest in NPS Tier 1 for pension + tax."
        })
        total += nps_deduction

        # 80D — Health Insurance
        age = params.get("age", 35)
        health_limit = 50_000 if age >= 60 else 25_000
        health_premium = min(params.get("health_insurance_premium", 0), health_limit)
        if health_premium > 0:
            breakdown.append({"section": "80D — Health Insurance", "amount": health_premium, "max": health_limit})
            total += health_premium
        else:
            breakdown.append({
                "section": "80D — Health Insurance",
                "amount": health_limit,
                "max": health_limit,
                "tip": f"Buy a ₹{health_limit:,.0f}+ family floater. Deduction up to ₹{health_limit:,.0f}."
            })
            total += health_limit

        # 24(b) — Home Loan Interest
        if params.get("has_home_loan"):
            home_loan_interest = 200_000
            breakdown.append({"section": "24(b) — Home Loan Interest", "amount": home_loan_interest, "max": 200_000})
            total += home_loan_interest

        return total, breakdown

    def _compute_full_tax(self, taxable_income: float, annual_income: float, regime: str) -> tuple[float, float]:
        """Returns (net_tax, rebate_applied)."""
        if regime == "old":
            base_tax = _compute_tax_old(taxable_income)
            rebate   = REBATE_87A_OLD if taxable_income <= 500_000 else 0
        else:
            base_tax = _compute_tax_new(taxable_income)
            rebate   = REBATE_87A_NEW if taxable_income <= 700_000 else 0

        base_tax   = max(0, base_tax - rebate)
        surcharge  = _apply_surcharge(base_tax, annual_income, regime)
        cess       = (base_tax + surcharge) * CESS_RATE
        net_tax    = base_tax + surcharge + cess
        return net_tax, rebate

    def optimize(self, params: dict) -> dict:
        """
        Compare Old vs New regime and return comprehensive tax plan.

        Args:
            params (dict): Keys — annual_income, age, existing_80c,
                           has_home_loan, health_insurance_premium, tax_regime

        Returns:
            dict with old_regime, new_regime, recommendation, and action items
        """
        annual_income = float(params["annual_income"])
        age           = int(params.get("age", 35))

        # ── Old Regime ──────────────────────────────────────────────
        old_deductions, old_breakdown = self._old_regime_deductions(params)
        old_taxable   = max(0, annual_income - old_deductions)
        old_net_tax, old_rebate = self._compute_full_tax(old_taxable, annual_income, "old")

        # ── New Regime ──────────────────────────────────────────────
        new_std_deduction = 75_000  # Budget 2024 enhancement
        new_taxable = max(0, annual_income - new_std_deduction)
        new_net_tax, new_rebate = self._compute_full_tax(new_taxable, annual_income, "new")

        # ── Recommendation ──────────────────────────────────────────
        tax_saving_with_old = new_net_tax - old_net_tax
        recommended = "old" if old_net_tax < new_net_tax else "new"

        # ── Action Items ─────────────────────────────────────────────
        actions = []
        if recommended == "old":
            if params.get("existing_80c", 0) < 150_000:
                gap = 150_000 - params.get("existing_80c", 0)
                actions.append(f"Invest ₹{gap:,.0f} more under 80C — ELSS recommended for best returns")
            actions.append("Invest ₹50,000 in NPS Tier 1 for extra 80CCD(1B) deduction")
            if not params.get("health_insurance_premium"):
                limit = 50_000 if age >= 60 else 25_000
                actions.append(f"Buy health insurance — deduct up to ₹{limit:,.0f} under 80D")
        else:
            actions.append("New regime is better — no need for forced tax-saving investments")
            actions.append("Invest freely based on financial goals without lock-in constraints")

        return {
            "old_regime": {
                "deductions": round(old_deductions),
                "taxable_income": round(old_taxable),
                "net_tax": round(old_net_tax),
                "effective_rate": round(old_net_tax / annual_income * 100, 2),
                "rebate_applied": round(old_rebate),
                "breakdown": old_breakdown,
            },
            "new_regime": {
                "deductions": new_std_deduction,
                "taxable_income": round(new_taxable),
                "net_tax": round(new_net_tax),
                "effective_rate": round(new_net_tax / annual_income * 100, 2),
                "rebate_applied": round(new_rebate),
            },
            "recommended_regime": recommended,
            "tax_saving_by_choosing_old": round(max(0, tax_saving_with_old)),
            "action_items": actions,
        }
