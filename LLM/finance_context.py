"""Turns the finance data the web app sends with a chat message into a short, bounded prompt snippet.

Only numbers and short alphanumeric category names reach the prompt, so a crafted payload cannot inject instructions.
"""
import re
from collections import defaultdict

_FIELDS = {
    "monthly_income": "Monthly income",
    "extra_income": "Extra income",
    "budget_limit": "Monthly budget",
    "total_expense": "Spent this month",
    "savings_goal": "Monthly savings goal",
    "planned_saving": "Planned savings",
    "emergency_fund_target": "Emergency fund target",
    "emergency_fund_current": "Emergency fund saved",
    "monthly_debt_payment": "Monthly debt payments",
}


def _num(v):
    try:
        n = float(v)
    except (TypeError, ValueError):
        return None
    return n if n == n and abs(n) < 1e12 else None  # n == n drops NaN


def summarize_finance(finance_context, expenses) -> str:
    lines = []
    ctx = finance_context if isinstance(finance_context, dict) else {}
    for key, label in _FIELDS.items():
        n = _num(ctx.get(key))
        if n is not None and n > 0:
            lines.append(f"{label}: {n:.0f}")

    by_cat = defaultdict(float)
    for e in (expenses if isinstance(expenses, list) else [])[:500]:
        if not isinstance(e, dict):
            continue
        n = _num(e.get("amount"))
        if n is None or n < 0:
            continue
        cat = re.sub(r"[^A-Za-z0-9 ]", "", str(e.get("category", "Other")))[:30].strip() or "Other"
        by_cat[cat] += n
    if by_cat:
        top = sorted(by_cat.items(), key=lambda kv: kv[1], reverse=True)[:5]
        lines.append("Spending by category: " + ", ".join(f"{c} {v:.0f}" for c, v in top))
    return "; ".join(lines)
