import React from "react";
import { Wallet, Sparkles, TrendingUp } from "lucide-react";

export default function IncomeManager({ finance, setFinance }) {
  const salary = Number(finance.monthly_income) || 0;
  const extra = Number(finance.extra_income) || 0;
  const total = salary + extra;
  const salaryPct = total > 0 ? Math.round((salary / total) * 100) : 0;
  const extraPct = total > 0 ? 100 - salaryPct : 0;

  return (
    <div className="fin-module">
      <div className="fin-highlight-banner">
        <div className="fin-highlight-left">
          <span className="fin-eyebrow">Total Monthly Inflow</span>
          <div className="fin-hero-figure ls-mono ls-tabular">
            ₹{total.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="fin-pill fin-pill-finance">
          <TrendingUp size={14} aria-hidden="true" />
          <span className="ls-mono ls-tabular">
            {total > 0 ? `${salaryPct}% base` : "Not set"}
          </span>
        </div>
      </div>

      {total > 0 && (
        <div className="fin-split-bar" aria-label="Income breakdown">
          <div
            className="fin-split-seg fin-split-primary"
            style={{ width: `${salaryPct}%` }}
            title={`Salary: ${salaryPct}%`}
          />
          <div
            className="fin-split-seg fin-split-secondary"
            style={{ width: `${extraPct}%` }}
            title={`Extra: ${extraPct}%`}
          />
        </div>
      )}

      <div className="fin-form-grid-2">
        <div className="fin-field">
          <label htmlFor="fin-monthly-salary">
            <Wallet size={14} aria-hidden="true" />
            Monthly Salary (₹)
          </label>
          <input
            id="fin-monthly-salary"
            aria-label="Monthly Salary"
            type="number"
            min="0"
            className="fin-input ls-mono ls-tabular"
            value={finance.monthly_income}
            onChange={(e) =>
              setFinance((f) => ({
                ...f,
                monthly_income: +e.target.value,
              }))
            }
          />
        </div>

        <div className="fin-field">
          <label htmlFor="fin-extra-income">
            <Sparkles size={14} aria-hidden="true" />
            Extra Income (₹)
          </label>
          <input
            id="fin-extra-income"
            aria-label="Extra Income"
            type="number"
            min="0"
            className="fin-input ls-mono ls-tabular"
            value={finance.extra_income}
            onChange={(e) =>
              setFinance((f) => ({
                ...f,
                extra_income: +e.target.value,
              }))
            }
          />
        </div>
      </div>

      <p className="fin-hint">
        Changes autosave to your Finance profile and update your live LifeSync score.
      </p>
    </div>
  );
}
