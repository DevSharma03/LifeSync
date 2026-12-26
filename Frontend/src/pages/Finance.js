import React, { useMemo, useState, useRef, useEffect, useCallback } from "react";
import {
  CalendarClock,
  Send,
  X,
  ArrowLeft,
  Sparkles,
  Plus,
} from "lucide-react";
import api, { llm, toHistory, extractReply, chatErrorMessage } from "../api/client";
import useTracker from "../hooks/useTracker";
import Loader from "../components/Loader";
import ErrorBanner from "../components/ErrorBanner";
import "../styles/Finance.css";

import IncomeManager from "../components/IncomeManager";
import BudgetManager from "../components/BudgetManager";
import ExpenseTracker from "../components/ExpenseTracker";
import SavingsManager from "../components/SavingsManager";
import EmergencyFund from "../components/EmergencyFund";
import BillsManager from "../components/BillsManager";

import imgSavings from "../assets/finance_saving.png";
import imgEmergency from "../assets/finance_energencefund.png";
import imgExpense from "../assets/finance_expenceTracker.png";
import imgIncome from "../assets/finance_incomemanager.png";
import imgBudget from "../assets/finance_budgetplanner.png";

// Zeros, not sample numbers: saved values drive the finance score, so nothing may be invented here.
const DEFAULT_FINANCE = {
  monthly_income: 0,
  extra_income: 0,
  budget_limit: 0,
  savings_goal: 0,
  planned_saving: 0,
  emergency_fund_target: 0,
  emergency_fund_current: 0,
  monthly_debt_payment: 0,
};

const formatINR = (val) => `₹${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;

export default function Finance() {
  const [expenses, setExpenses] = useState([]);
  const [expLoading, setExpLoading] = useState(true);
  const [expError, setExpError] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [activeModule, setActiveModule] = useState("overview");

  /* Quick Expense Form in Header (shown only on Overview so never doubled!) */
  const [quickTitle, setQuickTitle] = useState("");
  const [quickAmt, setQuickAmt] = useState("");
  const [quickCat, setQuickCat] = useState("Food");
  const [quickBusy, setQuickBusy] = useState(false);

  /* ===== Finance State ===== */
  const [financeRaw, setFinance, { loading: finLoading, error: finError }] =
    useTracker("finance", DEFAULT_FINANCE);
  const finance = useMemo(
    () => ({ ...DEFAULT_FINANCE, ...(financeRaw || {}) }),
    [financeRaw]
  );

  const loadExpenses = useCallback(async () => {
    setExpLoading(true);
    setExpError("");
    try {
      const res = await api.get("/api/finance/expenses");
      setExpenses(
        (res.data.expenses || []).map((e) => ({ ...e, amount: Number(e.amount) }))
      );
    } catch {
      setExpError("Could not load your expenses.");
    } finally {
      setExpLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const addExpense = async (draft) => {
    const res = await api.post("/api/finance/expenses", draft);
    const e = res.data.expense;
    setExpenses((prev) => [...prev, { ...e, amount: Number(e.amount) }]);
  };

  const removeExpense = async (id) => {
    await api.delete(`/api/finance/expenses/${id}`);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const handleQuickLog = async (e) => {
    e.preventDefault();
    const amt = parseFloat(quickAmt);
    if (!quickTitle.trim() || !Number.isFinite(amt) || amt <= 0 || quickBusy) return;
    setQuickBusy(true);
    try {
      await addExpense({
        title: quickTitle.trim(),
        amount: amt,
        category: quickCat,
        date: new Date().toISOString().slice(0, 10),
      });
      setQuickTitle("");
      setQuickAmt("");
    } catch {
      setExpError("Could not log expense.");
    } finally {
      setQuickBusy(false);
    }
  };

  /* ===== Finance AI Assistant (contextualized with live numbers) ===== */
  const [messages, setMessages] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatBoxRef = useRef(null);

  /* ================= DERIVED ================= */
  const totalExpense = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const totalIncome = finance.monthly_income + finance.extra_income;

  const savedTillNow = useMemo(
    () => Math.max(0, totalIncome - totalExpense),
    [totalIncome, totalExpense]
  );

  const budgetPct = useMemo(
    () =>
      finance.budget_limit > 0
        ? Math.min(100, (totalExpense / finance.budget_limit) * 100)
        : 0,
    [finance.budget_limit, totalExpense]
  );

  const savingsRate = useMemo(
    () => (totalIncome > 0 ? Math.round((savedTillNow / totalIncome) * 100) : 0),
    [totalIncome, savedTillNow]
  );

  const emergencyPct = useMemo(
    () =>
      finance.emergency_fund_target > 0
        ? Math.min(
            100,
            (finance.emergency_fund_current / finance.emergency_fund_target) * 100
          )
        : 0,
    [finance.emergency_fund_current, finance.emergency_fund_target]
  );

  const billsList = useMemo(() => finance.bills || [], [finance.bills]);
  const unpaidBills = useMemo(() => billsList.filter((b) => !b.paid), [billsList]);
  const unpaidBillsTotal = useMemo(
    () => unpaidBills.reduce((s, b) => s + Number(b.amount || 0), 0),
    [unpaidBills]
  );

  const setBills = useCallback(
    (u) =>
      setFinance((f) => ({
        ...f,
        bills: typeof u === "function" ? u(f.bills || []) : u,
      })),
    [setFinance]
  );

  const toggleBillPaidQuick = (billId) => {
    setBills((prev) =>
      prev.map((b) => (b.id === billId ? { ...b, paid: !b.paid } : b))
    );
  };

  const categoryBreakdown = useMemo(() => {
    const map = {};
    expenses.forEach((e) => {
      const cat = e.category || "Other";
      map[cat] = (map[cat] || 0) + (Number(e.amount) || 0);
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [expenses]);

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async () => {
    if (!userInput.trim() || loading) return;

    const query = userInput.trim();
    setMessages((prev) => [...prev, { sender: "user", text: query }]);
    setUserInput("");
    setLoading(true);

    try {
      const { data } = await llm.post("/query", {
        user_query: query,
        finance_context: {
          ...finance,
          total_income: totalIncome,
          total_expense: totalExpense,
        },
        expenses,
        messages: toHistory(messages),
      });

      const botText = extractReply(data);
      setMessages((prev) => [...prev, { sender: "bot", text: botText }]);
    } catch (err) {
      setMessages((prev) => [...prev, { sender: "bot", text: chatErrorMessage(err) }]);
    } finally {
      setLoading(false);
    }
  };

  /* 6 Illustrated Wealth Module Selector Cards (Single Canonical Navigation!) */
  const wealthCards = [
    {
      id: "savings",
      title: "Savings Planner",
      metric: `${savingsRate}% saved`,
      sub: formatINR(savedTillNow),
      image: imgSavings,
      tone: "finance",
    },
    {
      id: "emergency",
      title: "Emergency Fund",
      metric: formatINR(finance.emergency_fund_current),
      sub: `${emergencyPct.toFixed(0)}% of target`,
      image: imgEmergency,
      tone: "health",
    },
    {
      id: "expenses",
      title: "Expense Tracker",
      metric: formatINR(totalExpense),
      sub: `${expenses.length} logged`,
      image: imgExpense,
      tone: "mind",
    },
    {
      id: "income",
      title: "Income Manager",
      metric: formatINR(totalIncome),
      sub:
        finance.extra_income > 0
          ? `+${formatINR(finance.extra_income)} extra`
          : "Monthly inflow",
      image: imgIncome,
      tone: "productivity",
    },
    {
      id: "budget",
      title: "Budget Planner",
      metric: formatINR(finance.budget_limit),
      sub: `${budgetPct.toFixed(0)}% utilized`,
      image: imgBudget,
      tone: "cornsilk",
    },
    {
      id: "bills",
      title: "Bills & Reminders",
      metric: `${unpaidBills.length} unpaid`,
      sub: unpaidBillsTotal > 0 ? `${formatINR(unpaidBillsTotal)} due` : "All clear ✓",
      Icon: CalendarClock,
      tone: "mind",
    },
  ];

  const selectedMeta = wealthCards.find((w) => w.id === activeModule);
  const maxFlowBar = Math.max(totalIncome, totalExpense, savedTillNow, finance.budget_limit, 1);

  return (
    <div className="fin-page">
      <main className="fin-main">
        {/* ================= HEADER ================= */}
        <header className="fin-header">
          <div className="fin-header-left">
            <div className="fin-title-row">
              <h1 className="fin-page-title">Finance Hub</h1>
              <span className="fin-rate-pill ls-mono ls-tabular">
                {savingsRate}% saved · {formatINR(savedTillNow)} net
              </span>
            </div>
            <p className="fin-page-sub">
              Tap any wealth card below to edit goals, log transactions, or manage recurring bills.
            </p>
          </div>

          <div className="fin-header-actions">
            {activeModule === "overview" && (
              <form onSubmit={handleQuickLog} className="fin-quick-form">
                <input
                  type="text"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="Matcha, Cab, Groceries..."
                  aria-label="Quick expense title"
                  className="fin-quick-input"
                />
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={quickAmt}
                  onChange={(e) => setQuickAmt(e.target.value)}
                  placeholder="₹250"
                  aria-label="Quick expense amount"
                  className="fin-quick-amt ls-mono"
                />
                <select
                  value={quickCat}
                  onChange={(e) => setQuickCat(e.target.value)}
                  aria-label="Quick expense category"
                  className="fin-quick-cat"
                >
                  <option value="Food">Food</option>
                  <option value="Transport">Transport</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Bills">Bills</option>
                  <option value="Other">Other</option>
                </select>
                <button
                  type="submit"
                  disabled={quickBusy}
                  className="ls-btn ls-btn-primary fin-quick-btn"
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Quick Log</span>
                </button>
              </form>
            )}

            <button
              type="button"
              className="ls-btn ls-btn-secondary fin-ai-trigger"
              onClick={() => setShowChat(true)}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Ask Finance AI</span>
            </button>
          </div>
        </header>

        {(expLoading || finLoading) && <Loader label="Loading your finances..." />}
        <ErrorBanner message={expError} onRetry={loadExpenses} />
        <ErrorBanner message={finError} />

        {/* ================= 6 ILLUSTRATED WEALTH MODULE SELECTOR CARDS ================= */}
        <section className="fin-wealth-cards" aria-label="Wealth modules">
          {wealthCards.map((mod) => {
            const active = activeModule === mod.id;
            const Icon = mod.Icon;
            return (
              <button
                key={mod.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveModule(active ? "overview" : mod.id)}
                className={`fin-wealth-card fin-wealth-card-select ls-stagger-item ${
                  active ? "is-selected" : ""
                }`}
              >
                <div className={`fin-wealth-art tone-${mod.tone}`}>
                  {mod.image ? (
                    <img src={mod.image} alt={mod.title} />
                  ) : (
                    <div className="fin-wealth-icon-fallback">
                      <Icon size={28} strokeWidth={1.9} />
                    </div>
                  )}
                </div>
                <div className="fin-wealth-text">
                  <p className="fin-wealth-title">{mod.title}</p>
                  <p className={`fin-wealth-metric ls-mono ls-tabular tone-${mod.tone}`}>
                    {mod.metric}
                  </p>
                  <span className="fin-wealth-sub ls-tabular">{mod.sub}</span>
                </div>
              </button>
            );
          })}
        </section>

        {/* ================= CONTENT WORKSPACE ================= */}
        {activeModule === "overview" ? (
          <section className="fin-overview-split" aria-label="Cashflow and live feed">
            {/* Left: Real Cashflow & Category Allocation Card */}
            <article className="fin-overview-card">
              <div className="fin-ov-head">
                <div>
                  <h2 className="fin-ov-title">Monthly Cashflow &amp; Allocation</h2>
                  <p className="fin-ov-sub">
                    Income {formatINR(totalIncome)} · Budget {formatINR(finance.budget_limit)} · Spent{" "}
                    {formatINR(totalExpense)}
                  </p>
                </div>
                <span className="fin-net-badge ls-mono ls-tabular">
                  +{formatINR(savedTillNow)} net
                </span>
              </div>

              <div className="fin-bars-stage" aria-label="Cashflow comparison bars">
                {[
                  { label: "Income", val: totalIncome, color: "var(--pillar-productivity)" },
                  { label: "Budget", val: finance.budget_limit, color: "var(--pillar-finance)" },
                  { label: "Spent", val: totalExpense, color: "var(--pillar-mind)" },
                  { label: "Saved", val: savedTillNow, color: "var(--pillar-health)" },
                ].map((b) => {
                  const pct = Math.max(4, Math.round((b.val / maxFlowBar) * 100));
                  return (
                    <div key={b.label} className="fin-bar-col">
                      <span className="fin-bar-val ls-mono ls-tabular">{formatINR(b.val)}</span>
                      <div className="fin-bar-track-v">
                        <div
                          className="fin-bar-fill-v"
                          style={{ height: `${pct}%`, background: b.color }}
                        />
                      </div>
                      <span className="fin-bar-lbl ls-mono">{b.label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="fin-ov-cats">
                <div className="fin-ov-cats-head">
                  <span>Top Spending Categories</span>
                  <button
                    type="button"
                    className="fin-link-btn"
                    onClick={() => setActiveModule("expenses")}
                  >
                    Open Expense Tracker →
                  </button>
                </div>
                {categoryBreakdown.length === 0 ? (
                  <p className="fin-muted">
                    Log an expense above or open Expense Tracker to see category trends.
                  </p>
                ) : (
                  <div className="fin-ov-cat-grid">
                    {categoryBreakdown.map(([cat, amt]) => {
                      const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
                      return (
                        <div key={cat} className="fin-ov-cat-item">
                          <div className="fin-ov-cat-top">
                            <strong>{cat}</strong>
                            <span className="ls-mono ls-tabular">
                              {formatINR(amt)} ({pct}%)
                            </span>
                          </div>
                          <div className="fin-mini-track">
                            <div className="fin-mini-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>

            {/* Right: Upcoming Bills & Live Expense Feed */}
            <article className="fin-overview-card">
              <div className="fin-ov-head">
                <div>
                  <h2 className="fin-ov-title">Upcoming Bills &amp; Live Feed</h2>
                  <p className="fin-ov-sub">Recurring bills + latest logged transactions</p>
                </div>
                <button
                  type="button"
                  className="fin-link-btn"
                  onClick={() => setActiveModule("bills")}
                >
                  Manage bills →
                </button>
              </div>

              <div className="fin-feed-list">
                {billsList.map((bill) => (
                  <div key={`bill-${bill.id}`} className="fin-feed-item is-bill">
                    <div className="fin-feed-meta">
                      <p className="fin-feed-title">{bill.name}</p>
                      <p className="fin-feed-sub ls-tabular">
                        Due day {bill.dueDay} · {formatINR(bill.amount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBillPaidQuick(bill.id)}
                      className={`fin-bill-chip ${bill.paid ? "is-paid" : "is-due"}`}
                    >
                      {bill.paid ? "Paid ✓" : "Mark Paid"}
                    </button>
                  </div>
                ))}

                {[...expenses]
                  .slice(-6)
                  .reverse()
                  .map((exp) => (
                    <div key={`exp-${exp.id}`} className="fin-feed-item">
                      <div className="fin-feed-meta">
                        <p className="fin-feed-title">{exp.title}</p>
                        <p className="fin-feed-sub">
                          {exp.date || "Recent"} · {exp.category || "General"}
                        </p>
                      </div>
                      <span className="fin-feed-amt ls-mono ls-tabular">
                        -{formatINR(exp.amount)}
                      </span>
                    </div>
                  ))}

                {billsList.length === 0 && expenses.length === 0 && (
                  <div className="fin-empty-box">
                    No bills or transactions logged yet. Use Quick Log above or tap any wealth card
                    to get started.
                  </div>
                )}
              </div>
            </article>
          </section>
        ) : (
          <section className="fin-inline-panel">
            <div className="fin-panel-topbar">
              <div>
                <span className="fin-eyebrow">Active Wealth Studio</span>
                <h2 className="fin-module-title">{selectedMeta?.title}</h2>
              </div>
              <button
                type="button"
                className="ls-btn ls-btn-secondary fin-back-overview-btn"
                onClick={() => setActiveModule("overview")}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Cashflow Overview</span>
              </button>
            </div>

            {activeModule === "income" && (
              <IncomeManager finance={finance} setFinance={setFinance} />
            )}
            {activeModule === "budget" && (
              <BudgetManager
                budget={finance.budget_limit}
                totalExpense={totalExpense}
                setBudget={(v) => setFinance((f) => ({ ...f, budget_limit: v }))}
              />
            )}
            {activeModule === "expenses" && (
              <ExpenseTracker
                expenses={expenses}
                setExpenses={setExpenses}
                onAdd={addExpense}
                onRemove={removeExpense}
              />
            )}
            {activeModule === "savings" && (
              <SavingsManager
                finance={finance}
                savedTillNow={savedTillNow}
                setFinance={setFinance}
              />
            )}
            {activeModule === "emergency" && (
              <EmergencyFund finance={finance} setFinance={setFinance} />
            )}
            {activeModule === "bills" && (
              <BillsManager bills={billsList} setBills={setBills} />
            )}
          </section>
        )}
      </main>

      {/* ================= FINANCE AI DRAWER (Single Header Trigger, No Redundant FAB) ================= */}
      {showChat && (
        <div
          className="fin-chat-overlay"
          onClick={() => setShowChat(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Finance Assistant"
        >
          <div className="fin-chat-panel" onClick={(e) => e.stopPropagation()}>
            <header className="fin-chat-header">
              <div className="fin-chat-title-wrap">
                <Sparkles size={16} aria-hidden="true" />
                <h4>Aura Finance Assistant</h4>
              </div>
              <button
                type="button"
                className="fin-modal-close"
                onClick={() => setShowChat(false)}
                aria-label="Close Finance Assistant"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>

            <div className="fin-chat-messages" ref={chatBoxRef}>
              {messages.length === 0 && (
                <div className="fin-chat-empty">
                  Grounded in your live numbers ({formatINR(totalIncome)} income,{" "}
                  {formatINR(totalExpense)} spent). Ask about budgets, burn rate, or savings goals!
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`fin-chat-bubble fin-chat-${m.sender}`}>
                  {m.text}
                </div>
              ))}
              {loading && (
                <div className="fin-chat-bubble fin-chat-bot fin-chat-typing">
                  Thinking with your live cashflow…
                </div>
              )}
            </div>

            <footer className="fin-chat-footer">
              <textarea
                rows={1}
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="Ask about budget, savings, expenses..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
              />
              <button
                type="button"
                className="ls-btn ls-btn-primary fin-chat-send"
                onClick={sendMessage}
                disabled={!userInput.trim() || loading}
                aria-label="Send message"
              >
                <Send size={15} aria-hidden="true" />
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
