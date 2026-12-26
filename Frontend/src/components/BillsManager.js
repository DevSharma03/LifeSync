import React, { useState, useMemo } from "react";
import { Plus, Trash2, CalendarClock, CheckCircle2, AlertTriangle } from "lucide-react";

export default function BillsManager({ bills, setBills }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDay, setDueDay] = useState("");

  function addBill(e) {
    e.preventDefault();
    if (!name || amount <= 0 || dueDay < 1 || dueDay > 28) return;

    setBills((prev) => [
      ...prev,
      {
        id: Date.now(),
        name,
        amount: +amount,
        dueDay: +dueDay,
        paid: false,
      },
    ]);

    setName("");
    setAmount("");
    setDueDay("");
  }

  function togglePaid(id) {
    setBills((prev) =>
      prev.map((b) => (b.id === id ? { ...b, paid: !b.paid } : b))
    );
  }

  function removeBill(id) {
    setBills((prev) => prev.filter((b) => b.id !== id));
  }

  // All bills, unpaid first, then by due day. A bill whose day already passed this month shows as "Overdue".
  const rows = useMemo(() => {
    const today = new Date().getDate();
    return [...bills]
      .map((b) => ({ ...b, diff: b.dueDay - today }))
      .sort((a, b) => Number(a.paid) - Number(b.paid) || a.dueDay - b.dueDay);
  }, [bills]);

  const dueText = (b) =>
    b.paid
      ? "Paid"
      : b.diff < 0
      ? `Overdue (was due on day ${b.dueDay})`
      : b.diff === 0
      ? "Due today"
      : `Due in ${b.diff} day(s)`;

  const unpaidTotal = useMemo(
    () => rows.filter((b) => !b.paid).reduce((s, b) => s + Number(b.amount || 0), 0),
    [rows]
  );

  return (
    <div className="fin-module">
      <div className="fin-bills-head">
        <div>
          <h3 className="fin-module-title">Bills &amp; Reminders</h3>
          <p className="fin-hint">
            Unpaid bills count towards your monthly debt pressure.
          </p>
        </div>
        <div className="fin-pill fin-pill-finance">
          <CalendarClock size={14} aria-hidden="true" />
          <span className="ls-mono ls-tabular">
            ₹{unpaidTotal.toLocaleString("en-IN")} unpaid
          </span>
        </div>
      </div>

      {/* ADD BILL */}
      <form className="fin-bills-form" onSubmit={addBill}>
        <input
          className="fin-input"
          placeholder="Bill name (e.g. Electricity)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="number"
          min="1"
          className="fin-input ls-mono ls-tabular"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <input
          type="number"
          min="1"
          max="28"
          className="fin-input ls-mono ls-tabular"
          placeholder="Due day (1–28)"
          value={dueDay}
          onChange={(e) => setDueDay(e.target.value)}
          required
        />
        <button className="ls-btn ls-btn-primary fin-add-btn" type="submit">
          <Plus size={16} aria-hidden="true" />
          <span>Add</span>
        </button>
      </form>

      {/* ALL BILLS */}
      <div className="fin-bills-list-wrap">
        <span className="fin-eyebrow">Your bills</span>

        {rows.length === 0 ? (
          <div className="fin-empty-box">
            No bills yet. Add one above: unpaid bills count towards your debt pressure.
          </div>
        ) : (
          <div className="fin-bills-list">
            {rows.map((b) => {
              const isOverdue = !b.paid && b.diff < 0;
              const isToday = !b.paid && b.diff === 0;
              return (
                <div
                  key={b.id}
                  className={`fin-bill-row ${b.paid ? "is-paid" : ""} ${
                    isOverdue ? "is-overdue" : ""
                  }`}
                >
                  <div className="fin-bill-info">
                    <div className="fin-bill-name-line">
                      <strong className="fin-bill-name">{b.name}</strong>
                      {isOverdue && (
                        <AlertTriangle
                          size={14}
                          className="fin-text-danger"
                          aria-hidden="true"
                        />
                      )}
                      {b.paid && (
                        <CheckCircle2
                          size={14}
                          className="fin-text-success"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div
                      className={`fin-bill-status ls-mono ls-tabular ${
                        isOverdue
                          ? "is-danger"
                          : isToday
                          ? "is-warning"
                          : b.paid
                          ? "is-success"
                          : ""
                      }`}
                    >
                      {dueText(b)}
                    </div>
                  </div>

                  <div className="fin-bill-actions">
                    <span className="fin-bill-amt ls-mono ls-tabular">
                      ₹{b.amount}
                    </span>
                    <button
                      type="button"
                      onClick={() => togglePaid(b.id)}
                      className={`ls-btn fin-bill-toggle ${
                        b.paid ? "ls-btn-secondary" : "ls-btn-primary"
                      }`}
                    >
                      {b.paid ? "Mark unpaid" : "Mark paid"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBill(b.id)}
                      aria-label={`Remove ${b.name}`}
                      className="fin-icon-btn fin-icon-btn-danger"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
