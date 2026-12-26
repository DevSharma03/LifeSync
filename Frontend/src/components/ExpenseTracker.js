import React, { useMemo, useState } from "react";
import { Plus, Trash2, Receipt, Tag, AlertCircle } from "lucide-react";

const CATEGORIES = [
  "Food",
  "Groceries",
  "Rent",
  "Travel",
  "Utilities",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Others",
];

// onAdd / onRemove (optional) persist to the server; without them it edits local state only.
export default function ExpenseTracker({ expenses, setExpenses, onAdd, onRemove }) {
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");

  /* ================= ANALYTICS ================= */
  const totalExpense = useMemo(
    () => expenses.reduce((s, e) => s + e.amount, 0),
    [expenses]
  );

  const categoryEntries = useMemo(() => {
    const map = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const topCategory = categoryEntries[0]?.[0] || "—";

  async function addExpense(e) {
    e.preventDefault();
    if (!amount || !category) return;

    const draft = {
      title,
      amount: +amount,
      category,
      date: new Date().toISOString().slice(0, 10),
    };
    setActionError("");
    setBusy(true);
    try {
      if (onAdd) await onAdd(draft);
      else setExpenses((prev) => [...prev, { id: Date.now(), ...draft }]);
      setTitle("");
      setAmount("");
      setCategory("");
    } catch {
      setActionError("Could not save the expense. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeExpense(id) {
    setActionError("");
    try {
      if (onRemove) await onRemove(id);
      else setExpenses((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setActionError("Could not delete the expense. Please try again.");
    }
  }

  return (
    <div className="fin-module">
      {/* ================= INSIGHTS ================= */}
      <div className="fin-exp-insights">
        <div className="fin-stat-tile">
          <span className="fin-eyebrow">Total Spent</span>
          <strong className="fin-stat-val ls-mono ls-tabular">
            ₹{totalExpense.toLocaleString("en-IN")}
          </strong>
          <span className="fin-stat-sub ls-mono ls-tabular">
            {expenses.length} {expenses.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        <div className="fin-stat-tile">
          <span className="fin-eyebrow">Top Category</span>
          <strong className="fin-stat-val">{topCategory}</strong>
          <span className="fin-stat-sub ls-mono ls-tabular">
            {categoryEntries[0] && totalExpense > 0
              ? `${Math.round((categoryEntries[0][1] / totalExpense) * 100)}% of spend`
              : "No spend yet"}
          </span>
        </div>

        <div className="fin-exp-ring" aria-hidden="true">
          <svg viewBox="0 0 36 36">
            <path
              className="fin-ring-bg"
              d="M18 2.0845
                 a 15.9155 15.9155 0 0 1 0 31.831
                 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className="fin-ring-progress"
              strokeDasharray={`${Math.min(100, (totalExpense / 1000) * 100)}, 100`}
              d="M18 2.0845
                 a 15.9155 15.9155 0 0 1 0 31.831
                 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <text x="18" y="20.35" className="fin-ring-text">
              ₹{totalExpense}
            </text>
          </svg>
        </div>
      </div>

      {/* ================= CATEGORY BREAKDOWN ================= */}
      {categoryEntries.length > 0 && (
        <div className="fin-cat-bars">
          {categoryEntries.map(([cat, val]) => {
            const share = totalExpense > 0 ? (val / totalExpense) * 100 : 0;
            return (
              <div key={cat} className="fin-cat-row">
                <span className="fin-cat-name">
                  <Tag size={12} aria-hidden="true" />
                  {cat}
                </span>
                <div className="fin-cat-track">
                  <div
                    className="fin-cat-fill"
                    style={{ width: `${share}%` }}
                  />
                </div>
                <span className="fin-cat-val ls-mono ls-tabular">
                  ₹{val.toLocaleString("en-IN")}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= ADD EXPENSE ================= */}
      <form className="fin-exp-form" onSubmit={addExpense}>
        <input
          aria-label="Expense name"
          placeholder="Expense name"
          className="fin-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <input
          type="number"
          min="0"
          aria-label="Expense amount"
          placeholder="Amount (₹)"
          className="fin-input ls-mono ls-tabular"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />

        <select
          aria-label="Expense category"
          className="fin-input"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Select category</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <button className="ls-btn ls-btn-primary fin-add-btn" disabled={busy}>
          <Plus size={16} aria-hidden="true" />
          <span>{busy ? "Adding..." : "Add"}</span>
        </button>
      </form>

      {actionError && (
        <div className="fin-inline-alert" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {/* ================= LOGS ================= */}
      <div className="fin-section-subhead">
        <Receipt size={15} aria-hidden="true" />
        <span>Expense Logs</span>
      </div>

      {expenses.length === 0 ? (
        <div className="fin-empty-box">
          No expenses added yet. Log a purchase above to see live category analytics.
        </div>
      ) : (
        <div className="fin-table-wrap">
          <table className="fin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Date</th>
                <th className="fin-num-col">Amount</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="fin-td-title">{e.title || "Untitled"}</td>
                  <td>
                    <span className="fin-cat-chip">{e.category}</span>
                  </td>
                  <td className="ls-mono ls-tabular fin-td-date">{e.date}</td>
                  <td className="fin-num-col ls-mono ls-tabular fin-td-amt">
                    ₹{Number(e.amount).toLocaleString("en-IN")}
                  </td>
                  <td className="fin-td-act">
                    <button
                      type="button"
                      className="fin-icon-btn fin-icon-btn-danger"
                      onClick={() => removeExpense(e.id)}
                      aria-label={`Delete ${e.title || e.category} expense`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
