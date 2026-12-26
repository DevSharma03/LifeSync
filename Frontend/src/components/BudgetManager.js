import React from "react";
import { Gauge, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function BudgetManager({ budget, totalExpense, setBudget }) {
  const safeBudget = Number(budget) || 0;
  const pct = safeBudget > 0 ? Math.min(100, (totalExpense / safeBudget) * 100) : 0;
  const remaining = Math.max(0, safeBudget - totalExpense);
  const overBudget = safeBudget > 0 && totalExpense > safeBudget;
  const nearLimit = !overBudget && pct >= 80;

  return (
    <div className="fin-module">
      <div className="fin-highlight-banner">
        <div className="fin-highlight-left">
          <span className="fin-eyebrow">
            {overBudget ? "Over Budget By" : "Remaining This Month"}
          </span>
          <div
            className={`fin-hero-figure ls-mono ls-tabular ${
              overBudget ? "fin-text-danger" : ""
            }`}
          >
            ₹
            {(overBudget
              ? totalExpense - safeBudget
              : remaining
            ).toLocaleString("en-IN")}
          </div>
        </div>
        <div
          className={`fin-pill ${
            overBudget
              ? "fin-pill-danger"
              : nearLimit
              ? "fin-pill-warning"
              : "fin-pill-success"
          }`}
        >
          {overBudget ? (
            <AlertTriangle size={14} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={14} aria-hidden="true" />
          )}
          <span>
            {safeBudget === 0
              ? "No limit"
              : overBudget
              ? "Over limit"
              : nearLimit
              ? "Near limit"
              : "On track"}
          </span>
        </div>
      </div>

      <div className="fin-field">
        <label htmlFor="fin-budget-limit">
          <Gauge size={14} aria-hidden="true" />
          Budget Limit (₹)
        </label>
        <input
          id="fin-budget-limit"
          aria-label="Budget Limit"
          type="number"
          min="0"
          className="fin-input ls-mono ls-tabular"
          value={budget}
          onChange={(e) => setBudget(+e.target.value)}
        />
      </div>

      <div className="fin-progress-block">
        <div className="fin-progress-track">
          <div
            className={`fin-progress-fill ${
              pct >= 100
                ? "is-danger"
                : nearLimit
                ? "is-warning"
                : ""
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="fin-muted ls-mono ls-tabular">
          Spent ₹{totalExpense} • {pct.toFixed(1)}% used
        </p>
      </div>
    </div>
  );
}
