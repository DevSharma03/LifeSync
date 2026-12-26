import { useState, useEffect } from "react";
import {
  X,
  HeartPulse,
  Wallet,
  Zap,
  Brain,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import api from "../api/client";
import "../styles/scoreDetail.css";

const DOMAIN = {
  Finance: "finance",
  Health: "health",
  Productivity: "productivity",
  Mind: "mind",
};

const PILLAR_META = {
  Health: {
    icon: HeartPulse,
    color: "var(--pillar-health)",
    soft: "var(--pillar-health-soft)",
    border: "var(--pillar-health-border)",
  },
  Finance: {
    icon: Wallet,
    color: "var(--pillar-finance)",
    soft: "var(--pillar-finance-soft)",
    border: "var(--pillar-finance-border)",
  },
  Productivity: {
    icon: Zap,
    color: "var(--pillar-productivity)",
    soft: "var(--pillar-productivity-soft)",
    border: "var(--pillar-productivity-border)",
  },
  Mind: {
    icon: Brain,
    color: "var(--pillar-mind)",
    soft: "var(--pillar-mind-soft)",
    border: "var(--pillar-mind-border)",
  },
};

const pretty = (f) => f.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
const fmt = (n) => (Number.isInteger(n) ? n : Number(n).toFixed(1));
const status = (s) =>
  s >= 80 ? "Excellent" : s >= 55 ? "Good" : s >= 40 ? "Moderate" : "Needs Improvement";
const statusTone = (s) =>
  s >= 80 ? "excellent" : s >= 55 ? "good" : s >= 40 ? "moderate" : "low";

/** Top features moving this score vs a typical person (computed by the ML service). */
function WhyThisScore({ domain }) {
  const [drivers, setDrivers] = useState(undefined); // undefined = loading, null = failed

  useEffect(() => {
    let live = true;
    api
      .get("/api/lifesync/explain")
      .then((r) => live && setDrivers(r.data.drivers?.[domain] ?? []))
      .catch(() => live && setDrivers(null));
    return () => {
      live = false;
    };
  }, [domain]);

  if (drivers === undefined) {
    return (
      <div className="sd-state-box">
        <Sparkles size={16} aria-hidden="true" />
        <p>Working out what drives this score…</p>
      </div>
    );
  }
  if (drivers === null) {
    return (
      <div className="sd-state-box sd-state-error" role="alert">
        <AlertCircle size={16} aria-hidden="true" />
        <p>Could not load the explanation right now.</p>
      </div>
    );
  }
  if (!drivers.length) {
    return (
      <div className="sd-state-box">
        <p>No strong drivers found.</p>
      </div>
    );
  }

  const maxAbs = Math.max(...drivers.map((d) => Math.abs(d.impact || 0)), 1);

  return (
    <div className="sd-drivers-wrap">
      <ul className="sd-driver-list">
        {drivers.map((d) => {
          const isPositive = d.impact >= 0;
          const barPct = Math.min(100, Math.max(10, (Math.abs(d.impact) / maxAbs) * 100));
          return (
            <li key={d.feature} className="sd-driver-card">
              <div className="sd-driver-top">
                <div className="sd-driver-name-col">
                  <strong className="sd-driver-name">{pretty(d.feature)}</strong>
                  <span className="sd-driver-vals ls-mono ls-tabular">
                    {fmt(d.value)} (typical {fmt(d.typical)})
                  </span>
                </div>
                <span
                  className={`sd-driver-impact ${
                    isPositive ? "sd-impact-pos" : "sd-impact-neg"
                  }`}
                >
                  {isPositive ? (
                    <TrendingUp size={13} aria-hidden="true" />
                  ) : (
                    <TrendingDown size={13} aria-hidden="true" />
                  )}
                  <span className="ls-tabular">
                    {isPositive ? "adds" : "costs"} about {Math.abs(d.impact).toFixed(1)} points
                  </span>
                </span>
              </div>
              <div className="sd-driver-bar-track" aria-hidden="true">
                <div
                  className={`sd-driver-bar-fill ${
                    isPositive ? "sd-bar-pos" : "sd-bar-neg"
                  }`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <small className="sd-footnote">
        Compared with a typical profile. Estimated by the model: treat as a guide, not a diagnosis.
      </small>
    </div>
  );
}

const DATA = {
  Finance: {
    title: "Finance Score",
    short: "Evaluates how well you manage expenses, savings, and financial discipline.",
    build:
      "The Finance Score is calculated by analyzing your budgeting behavior, expense tracking consistency, savings ratio, emergency fund readiness, and debt pressure. Positive habits like staying within budget and saving regularly increase the score, while overspending and unpaid bills reduce it.",
    metrics: [
      { name: "Budget Adherence", impact: "High" },
      { name: "Savings Ratio", impact: "High" },
      { name: "Expense Tracking", impact: "Medium" },
      { name: "Emergency Fund", impact: "Medium" },
      { name: "Debt Pressure", impact: "Negative" },
    ],
    improve: [
      "Track expenses daily",
      "Save a fixed percentage every month",
      "Build an emergency fund (3–6 months)",
      "Clear recurring bills before their due date",
    ],
    reduce: ["Frequent overspending", "No emergency savings", "Unpaid overdue bills"],
  },

  Health: {
    title: "Health Score",
    short: "Represents your physical health, sleep rhythm, and movement habits.",
    build:
      "Calculated using sleep quality and duration, exercise frequency, diet balance, daily step activity, sedentary hours, and illness patterns.",
    metrics: [
      { name: "Sleep Consistency", impact: "High" },
      { name: "Exercise Frequency", impact: "High" },
      { name: "Daily Movement", impact: "Medium" },
      { name: "Sedentary Hours", impact: "Negative" },
    ],
    improve: [
      "Maintain a regular 7.5–8h sleep schedule",
      "Exercise at least 3–4 days/week",
      "Break up long sitting blocks with walks",
    ],
    reduce: ["Irregular sleep variance", "Long sedentary hours", "Low weekly movement"],
  },

  Productivity: {
    title: "Productivity Score",
    short: "Measures how reliably you plan, focus, and complete daily tasks.",
    build:
      "Based on task completion ratio, time efficiency, focus levels, energy levels, and high-priority task execution.",
    metrics: [
      { name: "Task Completion", impact: "High" },
      { name: "Focus Level", impact: "High" },
      { name: "Time Efficiency", impact: "Medium" },
      { name: "Productivity Gap", impact: "Negative" },
    ],
    improve: [
      "Plan 3–5 realistic priority tasks per day",
      "Run single-task 25m or 50m focus sprints",
      "Finish high-priority tasks first",
    ],
    reduce: ["Context switching", "Overcommitting task lists", "High distraction load"],
  },

  Mind: {
    title: "Mind (Emotional) Score",
    short: "Reflects emotional stability, stress resilience, and mindfulness practices.",
    build:
      "Derived from stress, anxiety, mood stability, non-work screen time, meditation, breathing exercises, and social support.",
    metrics: [
      { name: "Stress & Anxiety Load", impact: "High" },
      { name: "Mood Stability", impact: "High" },
      { name: "Mindfulness Practice", impact: "Medium" },
      { name: "Excess Screen Time", impact: "Negative" },
    ],
    improve: [
      "Practice 5–10 minutes of breathing or meditation",
      "Wind down non-work screen time before bed",
      "Stay connected with supportive friends and family",
    ],
    reduce: ["Chronic unbuffered stress", "Irregular wind-down", "High late-night screen time"],
  },
};

const TABS = [
  { id: "why", label: "Why this score" },
  { id: "how", label: "How it's built" },
  { id: "metrics", label: "Key metrics" },
  { id: "improve", label: "How to improve" },
];

export default function ScoreDetailsModal({ type, score = 0, onClose }) {
  const [openSection, setOpenSection] = useState("why");

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow || "auto";
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const data = DATA[type];
  if (!data) return null;

  const pillar = PILLAR_META[type] || PILLAR_META.Health;
  const Icon = pillar.icon;

  const impactClass = (impact) => {
    if (impact === "High") return "sd-impact-high";
    if (impact === "Medium") return "sd-impact-medium";
    return "sd-impact-low";
  };

  return (
    <div
      className="sd-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sd-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="sd-modal"
        style={{
          "--pillar-color": pillar.color,
          "--pillar-soft": pillar.soft,
          "--pillar-border": pillar.border,
        }}
      >
        <button
          type="button"
          className="sd-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X size={17} aria-hidden="true" />
        </button>

        {/* Header (from zip ScoreBreakdownModal format) */}
        <header className="sd-header">
          <span className="sd-explain-pill ls-mono">Explainable Score</span>

          <div className="sd-header-top">
            <div className="sd-pillar-badge" aria-hidden="true">
              <Icon size={20} strokeWidth={2.1} />
            </div>
            <div>
              <h2 id="sd-modal-title">{data.title}</h2>
              <p className="sd-description">{data.short}</p>
            </div>
          </div>

          <div className="sd-score-row">
            <span className="sd-score ls-tabular">
              {Number.isFinite(score) ? `${Number(score).toFixed(1).replace(/\.0$/, "")}%` : "0%"}
            </span>
            <span className={`sd-badge sd-tone-${statusTone(score)}`}>{status(score)}</span>
          </div>
        </header>

        {/* Segmented Tabs */}
        <div className="sd-tabs" role="tablist" aria-label="Score breakdown sections">
          {TABS.map((tab) => {
            const active = openSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`sd-tab-btn ${active ? "active" : ""}`}
                onClick={() => setOpenSection(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Panel */}
        <div className="sd-panel" role="tabpanel">
          {openSection === "why" && <WhyThisScore domain={DOMAIN[type]} />}

          {openSection === "how" && (
            <div className="sd-how-wrap">
              <p className="sd-how-text">{data.build}</p>
              {data.reduce?.length > 0 && (
                <div className="sd-reduce-box">
                  <span className="sd-sub-label">Common score drags</span>
                  <div className="sd-reduce-chips">
                    {data.reduce.map((item, idx) => (
                      <span key={idx} className="sd-reduce-chip">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {openSection === "metrics" && (
            <div className="sd-metric-grid">
              {data.metrics.map((m, i) => (
                <div key={i} className="sd-metric-card">
                  <span className="sd-metric-name">{m.name}</span>
                  <span className={`sd-metric-pill ${impactClass(m.impact)}`}>
                    {m.impact} Impact
                  </span>
                </div>
              ))}
            </div>
          )}

          {openSection === "improve" && (
            <ul className="sd-improve-list">
              {data.improve.map((item, idx) => (
                <li key={idx} className="sd-improve-item">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Saved-Only Privacy Reassurance Strip (from zip ScoreBreakdownModal) */}
        <footer className="sd-saved-only-strip">
          <div>
            <p className="sd-saved-title">Saved-Only Modules (Private Reflections &amp; Logs)</p>
            <p className="sd-saved-copy">
              Gratitude notes, hydration, meals, cycle logs, and sentiment checks never penalize your score.
            </p>
          </div>
          <span className="sd-zero-pill ls-mono">0% penalty</span>
        </footer>
      </div>
    </div>
  );
}
