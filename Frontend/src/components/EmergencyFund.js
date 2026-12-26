import React from "react";
import { ShieldCheck, ShieldAlert } from "lucide-react";

export default function EmergencyFund({ finance, setFinance }) {
  const target = finance.emergency_fund_target || 0;
  const current = finance.emergency_fund_current || 0;
  const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
  const remaining = Math.max(0, target - current);

  return (
    <div className="fin-module">
      <div className="fin-form-grid-2">
        <div className="fin-field">
          <label htmlFor="fin-ef-target">
            <ShieldAlert size={14} aria-hidden="true" />
            Target Amount (₹)
          </label>
          <input
            id="fin-ef-target"
            type="number"
            min="0"
            aria-label="Emergency fund target"
            className="fin-input ls-mono ls-tabular"
            value={target}
            onChange={(e) =>
              setFinance((f) => ({
                ...f,
                emergency_fund_target: +e.target.value,
              }))
            }
          />
        </div>

        <div className="fin-field">
          <label htmlFor="fin-ef-saved">
            <ShieldCheck size={14} aria-hidden="true" />
            Saved Amount (₹)
          </label>
          <input
            id="fin-ef-saved"
            type="number"
            min="0"
            aria-label="Emergency fund saved"
            className="fin-input ls-mono ls-tabular"
            value={current}
            onChange={(e) =>
              setFinance((f) => ({
                ...f,
                emergency_fund_current: +e.target.value,
              }))
            }
          />
        </div>
      </div>

      {/* ===== SUMMARY ===== */}
      <div className="fin-summary-pair">
        <div className="fin-stat-tile">
          <span className="fin-eyebrow">Saved</span>
          <strong className="fin-stat-val ls-mono ls-tabular">
            ₹{current.toLocaleString("en-IN")}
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
            className={`fin-progress-fill ${pct >= 100 ? "is-success" : ""}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="fin-muted ls-mono ls-tabular">
          {pct.toFixed(1)}% of emergency fund ready
        </p>
      </div>
    </div>
  );
}
