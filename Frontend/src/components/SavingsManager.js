import React from "react";
import { PiggyBank, Target } from "lucide-react";

export default function SavingsManager({ finance, savedTillNow, setFinance }) {
  const planned = finance.planned_saving || 0;
  const effectiveSaved = Math.max(0, savedTillNow);
  const progress =
    planned > 0 ? Math.min(100, (effectiveSaved / planned) * 100) : 0;
  const remaining = Math.max(0, planned - effectiveSaved);

  return (
    <div className="fin-module">
      <div className="fin-form-grid-2">
        <div className="fin-field">
          <label htmlFor="fin-savings-goal">
            <Target size={14} aria-hidden="true" />
            Monthly Saving Goal (₹)
          </label>
          <input
            id="fin-savings-goal"
            type="number"
            min="0"
            aria-label="Monthly Saving Goal"
            className="fin-input ls-mono ls-tabular"
            value={finance.savings_goal}
            onChange={(e) =>
              setFinance((f) => ({
                ...f,
                savings_goal: +e.target.value,
              }))
            }
          />
        </div>

        <div className="fin-field">
          <label htmlFor="fin-planned-saving">
            <PiggyBank size={14} aria-hidden="true" />
            Planned Savings This Month (₹)
          </label>
          <input
            id="fin-planned-saving"
            type="number"
            min="0"
            aria-label="Planned Savings This Month"
            className="fin-input ls-mono ls-tabular"
            value={finance.planned_saving}
            onChange={(e) =>
              setFinance((f) => ({
                ...f,
                planned_saving: +e.target.value,
              }))
            }
          />
        </div>
      </div>

      {/* ===== SUMMARY ===== */}
      <div className="fin-summary-pair">
        <div className="fin-stat-tile">
          <span className="fin-eyebrow">Saved Till Now</span>
          <strong className="fin-stat-val ls-mono ls-tabular">
            ₹{effectiveSaved.toLocaleString("en-IN")}
          </strong>
        </div>
        <div className="fin-stat-tile">
          <span className="fin-eyebrow">Remaining</span>
          <strong className="fin-stat-val ls-mono ls-tabular">
            ₹{remaining.toLocaleString("en-IN")}
          </strong>
        </div>
      </div>

      {/* ===== PROGRESS ===== */}
      <div className="fin-progress-block">
        <div className="fin-progress-track">
          <div
            className="fin-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="fin-muted ls-mono ls-tabular">
          {progress.toFixed(1)}% of planned savings achieved
        </p>
      </div>
    </div>
  );
}
