import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  HeartPulse,
  Wallet,
  Zap,
  Brain,
  Sparkles,
  RefreshCw,
  ArrowUpRight,
  BarChart3,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import api from "../api/client";
import useTracker from "../hooks/useTracker";
import Loader from "../components/Loader";
import ErrorBanner from "../components/ErrorBanner";
import ScoreDetailsModal from "../components/ScoreDetailsModal.js";
import TrendCard from "../components/TrendCard";
import "../styles/Home.css";

import imgBudget from "../assets/finance_budgetplanner.png";
import imgSleep from "../assets/mind_sleep.png";
import imgMeditation from "../assets/mind_meditation.png";
import imgSentiment from "../assets/mind_sentimentalAnalysis.png";

/* =========================================================
   Helpers & Constants
========================================================= */
function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 18) return "Good afternoon";
  return "Good evening";
}

function getFirstName() {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    return parsed?.name ? parsed.name.split(" ")[0] : "";
  } catch {
    return "";
  }
}

function getScoreMeta(score) {
  if (score >= 80) {
    return {
      label: "Excellent",
      tone: "excellent",
      copy: "All four pillars are firing in sync. Protect your sleep window and recovery.",
    };
  }
  if (score >= 55) {
    return {
      label: "Good",
      tone: "good",
      copy: "Solid baseline across daily habits. Lifting your lowest pillar unlocks Excellent.",
    };
  }
  if (score >= 40) {
    return {
      label: "Moderate",
      tone: "moderate",
      copy: "Steady foundation with clear upside. Tap Why this score on any pillar below.",
    };
  }
  return {
    label: "Needs Improvement",
    tone: "low",
    copy: "A few key habits are pulling your index down. Inspect your top ML drivers below.",
  };
}

const VIBE_CONFIG = {
  locked: {
    label: "Locked In",
    quote: "High focus bandwidth today — tackle your top priority sprint before checking feeds.",
  },
  grounded: {
    label: "Grounded",
    quote: "Steady, sustainable pace — pair one deep-work block with hydration and an early wind-down.",
  },
  rest: {
    label: "Rest & Reset",
    quote: "Recovery protects tomorrow's score — keep tasks light and try a 5-minute 4-7-8 breath reset.",
  },
};

const HABIT_SIMS = [
  { key: "sleep", label: "+ 8h Sleep (+2.2)", delta: 2.2, tone: "health" },
  { key: "save", label: "+ Budget Discipline (+1.8)", delta: 1.8, tone: "finance" },
  { key: "focus", label: "+ 50m Deep Work (+1.5)", delta: 1.5, tone: "productivity" },
  { key: "mind", label: "+ 10m Mindfulness (+1.4)", delta: 1.4, tone: "mind" },
];

const SPARKLINE_PATHS = {
  Health: "M 0 28 L 28 22 L 56 25 L 84 14 L 112 16 L 140 8 L 160 10",
  Finance: "M 0 30 L 28 26 L 56 22 L 84 20 L 112 14 L 140 12 L 160 6",
  Productivity: "M 0 24 L 28 18 L 56 22 L 84 12 L 112 18 L 140 10 L 160 12",
  Mind: "M 0 26 L 28 24 L 56 18 L 84 20 L 112 14 L 140 16 L 160 11",
};

/* =========================================================
   Concentric Multi-Pillar Gauge
========================================================= */
function ConcentricLifeGauge({ life = 0, health = 0, focus = 0 }) {
  const clamp = (v) => Math.min(100, Math.max(0, Number(v) || 0));
  const outerC = 2 * Math.PI * 46;
  const midC = 2 * Math.PI * 35;
  const innerC = 2 * Math.PI * 24;

  return (
    <svg
      viewBox="0 0 112 112"
      className="ls-concentric-gauge"
      aria-label={`Concentric Life Score gauge ${clamp(life).toFixed(1)}`}
    >
      <circle cx="56" cy="56" r="46" fill="none" stroke="var(--bg-subtle)" strokeWidth="8" />
      <circle
        cx="56"
        cy="56"
        r="46"
        fill="none"
        stroke="var(--ring-primary)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={outerC.toFixed(2)}
        strokeDashoffset={(outerC - (clamp(life) / 100) * outerC).toFixed(2)}
        transform="rotate(-90 56 56)"
        className="ls-ring-progress"
      />

      <circle cx="56" cy="56" r="35" fill="none" stroke="var(--bg-subtle)" strokeWidth="5.5" />
      <circle
        cx="56"
        cy="56"
        r="35"
        fill="none"
        stroke="var(--pillar-health)"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray={midC.toFixed(2)}
        strokeDashoffset={(midC - (clamp(health) / 100) * midC).toFixed(2)}
        transform="rotate(-90 56 56)"
        className="ls-ring-progress"
      />

      <circle cx="56" cy="56" r="24" fill="none" stroke="var(--bg-subtle)" strokeWidth="4.5" />
      <circle
        cx="56"
        cy="56"
        r="24"
        fill="none"
        stroke="var(--pillar-productivity)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray={innerC.toFixed(2)}
        strokeDashoffset={(innerC - (clamp(focus) / 100) * innerC).toFixed(2)}
        transform="rotate(-90 56 56)"
        className="ls-ring-progress"
      />

      <text
        x="56"
        y="60"
        textAnchor="middle"
        fill="var(--text-primary)"
        fontFamily="var(--font-mono)"
        fontWeight="700"
        fontSize="13.5"
      >
        {Math.round(clamp(life))}%
      </text>
    </svg>
  );
}

/* =========================================================
   Live Synced Daily Flow Widget (Real Productivity Tasks)
========================================================= */
function DailyFlowWidget() {
  const [tasks, setTasks, { loading, saving }] = useTracker("productivity", []);
  const [draft, setDraft] = useState("");
  const [priority, setPriority] = useState("Medium");

  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const doneCount = safeTasks.filter((t) => t.done).length;

  const handleAdd = (e) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    setTasks([...safeTasks, { id: Date.now(), task: clean, priority, done: false }]);
    setDraft("");
  };

  const toggleTask = (id) => {
    setTasks(safeTasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  return (
    <article className="ls-bento-card ls-daily-flow-card">
      <div className="ls-flow-head">
        <div>
          <h2 className="ls-flow-title">Today&apos;s Daily Flow</h2>
          <p className="ls-flow-sub">Synced live with Focus Studio</p>
        </div>
        <span className="ls-flow-count ls-mono ls-tabular">
          {saving ? "Saving…" : `${doneCount} / ${safeTasks.length} done`}
        </span>
      </div>

      {loading ? (
        <p className="ls-flow-empty">Syncing tasks…</p>
      ) : safeTasks.length === 0 ? (
        <div className="ls-flow-empty-box">
          <p>No tasks queued yet. Add a priority win below to build today&apos;s momentum.</p>
        </div>
      ) : (
        <div className="ls-flow-list">
          {safeTasks.slice(0, 5).map((item) => (
            <label key={item.id} className={`ls-flow-row ${item.done ? "is-done" : ""}`}>
              <span className="ls-flow-row-left">
                <input
                  type="checkbox"
                  checked={!!item.done}
                  onChange={() => toggleTask(item.id)}
                />
                <span className="ls-flow-task-text">{item.task}</span>
              </span>
              <span
                className={`ls-flow-pill ls-mono ${
                  item.done ? "is-done" : `prio-${String(item.priority || "Medium").toLowerCase()}`
                }`}
              >
                {item.done ? "Done ✓" : item.priority || "Medium"}
              </span>
            </label>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className="ls-flow-form">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a daily task or ritual..."
          aria-label="Add daily task"
          maxLength={120}
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          aria-label="Task priority"
        >
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <button type="submit" className="ls-flow-add-btn" aria-label="Add task">
          <Plus size={16} aria-hidden="true" />
        </button>
      </form>
    </article>
  );
}

/* =========================================================
   Live 41-Signal Profile Telemetry Snapshot (Non-Duplicating!)
========================================================= */
function LiveSignalsCard() {
  const [features, setFeatures] = useState(null);

  useEffect(() => {
    let live = true;
    api
      .get("/api/lifesync/profile")
      .then((r) => live && setFeatures(r.data?.features || {}))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const items = [
    {
      label: "Nightly Sleep",
      val: features?.sleep_hours !== undefined ? `${Number(features.sleep_hours).toFixed(1)} hrs` : "—",
      tone: "health",
    },
    {
      label: "Daily Steps",
      val:
        features?.steps_count !== undefined
          ? `${Math.round(Number(features.steps_count)).toLocaleString()}`
          : "—",
      tone: "health",
    },
    {
      label: "Hydration",
      val:
        features?.water_intake_liters !== undefined
          ? `${Number(features.water_intake_liters).toFixed(1)} L`
          : "—",
      tone: "productivity",
    },
    {
      label: "Savings Ratio",
      val:
        features?.savings_ratio !== undefined
          ? `${Math.round(Number(features.savings_ratio))}%`
          : "—",
      tone: "finance",
    },
    {
      label: "Focus Level",
      val:
        features?.focus_level !== undefined
          ? `${Math.round(Number(features.focus_level))}%`
          : "—",
      tone: "productivity",
    },
    {
      label: "Mood Stability",
      val:
        features?.mood_stability_score !== undefined
          ? `${Math.round(Number(features.mood_stability_score))}%`
          : "—",
      tone: "mind",
    },
  ];

  return (
    <article className="ls-bento-card ls-signals-card">
      <div className="ls-flow-head">
        <div>
          <h2 className="ls-flow-title">Live Baseline Signals</h2>
          <p className="ls-flow-sub">Key drivers sampled from your 41-feature ML profile</p>
        </div>
        <Link to="/profile" className="ls-signals-edit-link">
          <SlidersHorizontal size={13} aria-hidden="true" />
          <span>All 41 signals</span>
        </Link>
      </div>

      <div className="ls-signals-grid">
        {items.map((item) => (
          <div key={item.label} className={`ls-signal-tile tone-${item.tone}`}>
            <span className="ls-signal-label">{item.label}</span>
            <strong className="ls-signal-val ls-mono ls-tabular">{item.val}</strong>
          </div>
        ))}
      </div>
    </article>
  );
}

/* =========================================================
   Single Unified Illustrated Pillar Studio Card
========================================================= */
function KeyAreaCard({
  areaKey,
  title,
  description,
  score,
  icon: Icon,
  image,
  pillarVar,
  pillarSoftVar,
  pillarBorderVar,
  route,
  onClick,
}) {
  const numericScore = Number.isFinite(score) ? score : 0;
  const meta = getScoreMeta(numericScore);

  return (
    <article
      className="ls-bento-card ls-pillar-card ls-stagger-item"
      style={{
        "--pillar-color": `var(${pillarVar})`,
        "--pillar-soft": `var(${pillarSoftVar})`,
        "--pillar-border": `var(${pillarBorderVar})`,
      }}
    >
      <div className="ls-pillar-top">
        <span className="ls-pillar-tag">
          <Icon size={13} aria-hidden="true" />
          <span>{areaKey}</span>
        </span>
        <span className="ls-pillar-big-score ls-mono ls-tabular">
          {score !== undefined && score !== null ? score.toFixed(0) : "--"}
        </span>
      </div>

      <div className="ls-pillar-hero-row">
        <div className="ls-pillar-mid">
          <h3 className="ls-pillar-title">{title}</h3>
          <p className="ls-pillar-desc">{description}</p>
        </div>
        <div className="ls-pillar-thumb" aria-hidden="true">
          <img src={image} alt="" />
        </div>
      </div>

      <svg viewBox="0 0 160 32" className="ls-pillar-spark" aria-hidden="true">
        <path
          d={SPARKLINE_PATHS[areaKey] || SPARKLINE_PATHS.Health}
          fill="none"
          stroke="var(--pillar-color)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>

      <div className="ls-pillar-meter">
        <div className="ls-pillar-meter-row">
          <span className={`ls-status-pill ls-status-${meta.tone}`}>{meta.label}</span>
          <span className="ls-pillar-pct ls-mono ls-tabular">
            {score !== undefined && score !== null ? `${score.toFixed(1)}%` : "--%"}
          </span>
        </div>
        <div className="ls-pillar-track">
          <div
            className="ls-pillar-fill"
            style={{ width: `${Math.min(100, Math.max(0, numericScore))}%` }}
          />
        </div>
      </div>

      <div className="ls-pillar-actions">
        <button type="button" className="ls-pillar-why-btn" onClick={onClick}>
          <BarChart3 size={14} aria-hidden="true" />
          <span>Why this score</span>
        </button>
        <Link to={route} className="ls-pillar-tracker-link">
          <span>Open Studio</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

/* =========================================================
   Main Dashboard Component
========================================================= */
export default function Home() {
  const [scores, setScores] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [error, setError] = useState("");
  const [vibe, setVibe] = useState(() => {
    try {
      return localStorage.getItem("lifesync_vibe") || "grounded";
    } catch {
      return "grounded";
    }
  });
  const [habitSims, setHabitSims] = useState({
    sleep: false,
    save: false,
    focus: false,
    mind: false,
  });

  const navigate = useNavigate();

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get("/api/lifesync/dashboard");
      if (!res.data.scores) return navigate("/questions", { replace: true });
      setScores(res.data.scores);
      setError("");
    } catch (err) {
      console.error("Dashboard fetch failed:", err);
      setError("Could not load your scores.");
    }
  }, [navigate]);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const selectVibe = (next) => {
    setVibe(next);
    try {
      localStorage.setItem("lifesync_vibe", next);
    } catch {}
  };

  const toggleHabitSim = (key) => {
    setHabitSims((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetSims = () => {
    setHabitSims({ sleep: false, save: false, focus: false, mind: false });
  };

  const simBonus = HABIT_SIMS.reduce(
    (sum, item) => sum + (habitSims[item.key] ? item.delta : 0),
    0
  );

  const baseLifeScore = scores?.life_score ?? 0;
  const displayedLifeScore = Math.min(100, Number((baseLifeScore + simBonus).toFixed(1)));
  const lifeMeta = getScoreMeta(displayedLifeScore);
  const firstName = getFirstName();
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());

  const keyAreas = [
    {
      key: "Health",
      title: "Health & Sleep",
      description: "Sleep cycles, fitness & hydration",
      score: scores?.health_score,
      icon: HeartPulse,
      image: imgSleep,
      pillarVar: "--pillar-health",
      pillarSoftVar: "--pillar-health-soft",
      pillarBorderVar: "--pillar-health-border",
      route: "/health",
    },
    {
      key: "Finance",
      title: "Finance Hub",
      description: "Cashflow, budgets, savings & bills",
      score: scores?.finance_score,
      icon: Wallet,
      image: imgBudget,
      pillarVar: "--pillar-finance",
      pillarSoftVar: "--pillar-finance-soft",
      pillarBorderVar: "--pillar-finance-border",
      route: "/finance",
    },
    {
      key: "Productivity",
      title: "Focus Studio",
      description: "50m sprints & priority tasks",
      score: scores?.productivity_score,
      icon: Zap,
      image: imgMeditation,
      pillarVar: "--pillar-productivity",
      pillarSoftVar: "--pillar-productivity-soft",
      pillarBorderVar: "--pillar-productivity-border",
      route: "/productivity",
    },
    {
      key: "Mind",
      title: "Mind Studio",
      description: "Breathwork, journal & screenings",
      score: scores?.mind_score,
      icon: Brain,
      image: imgSentiment,
      pillarVar: "--pillar-mind",
      pillarSoftVar: "--pillar-mind-soft",
      pillarBorderVar: "--pillar-mind-border",
      route: "/mind",
    },
  ];

  const lowestPillar = scores
    ? [...keyAreas].sort((a, b) => (a.score ?? 100) - (b.score ?? 100))[0]
    : null;

  return (
    <div className="ls-home-page">
      <div className="ls-home-container">
        {/* Top Greeting & Quick Pill Actions */}
        <header className="ls-home-header">
          <div className="ls-home-greeting">
            <h1 className="ls-home-title">
              {firstName ? `${getGreeting()}, ${firstName}` : "Overall Life Balance"}
            </h1>
            <p className="ls-home-subtitle">
              {formattedDate} · All 4 life pillars synced
            </p>
          </div>

          <div className="ls-home-shortcuts">
            {simBonus > 0 && (
              <button
                type="button"
                onClick={resetSims}
                className="ls-btn ls-btn-secondary ls-shortcut-pill"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset Sim</span>
              </button>
            )}
            <Link to="/questions" className="ls-btn ls-btn-secondary ls-shortcut-pill">
              <RefreshCw size={14} aria-hidden="true" />
              <span>Retake Check-in</span>
            </Link>
            <Link to="/ai" className="ls-btn ls-btn-primary ls-shortcut-pill">
              <Sparkles size={15} aria-hidden="true" />
              <span>Ask Aura AI</span>
            </Link>
          </div>
        </header>

        {!scores && !error && <Loader label="Loading your scores..." />}
        <ErrorBanner message={error} onRetry={fetchDashboard} />

        {/* Aura Coach Pulse Strip */}
        {scores && (
          <section
            className="ls-bento-card ls-pulse-strip ls-stagger-item"
            aria-label="Aura Coach daily pulse"
          >
            <div className="ls-pulse-art">
              <img src={imgSentiment} alt="" aria-hidden="true" />
              <span className="ls-pulse-ready-pill ls-mono">Live Sync</span>
            </div>

            <div className="ls-pulse-copy">
              <div className="ls-pulse-eyebrow">
                <Sparkles size={13} aria-hidden="true" />
                <span>Aura Coach Pulse</span>
                {lowestPillar && (
                  <span className="ls-pulse-focus-hint ls-mono">
                    · Biggest upside: {lowestPillar.key} ({Math.round(lowestPillar.score ?? 0)})
                  </span>
                )}
              </div>
              <p className="ls-pulse-quote">
                {(VIBE_CONFIG[vibe] || VIBE_CONFIG.grounded).quote}
              </p>
              <span className="ls-pulse-sub">Tap your current state to tune today&apos;s flow:</span>
            </div>

            <div className="ls-pulse-vibes" role="group" aria-label="Current daily state">
              {Object.entries(VIBE_CONFIG).map(([key, cfg]) => {
                const active = vibe === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectVibe(key)}
                    className={`ls-vibe-chip ${active ? "is-active" : ""}`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Hero Bento Row: Concentric Overall Score + Momentum Trajectory */}
        <section className="ls-bento-hero" aria-label="Life Score overview">
          <article className="ls-bento-card ls-overall-card ls-stagger-item">
            <div className="ls-overall-top">
              <div className="ls-overall-score-meta">
                <span className="ls-eyebrow">Overall Life Score</span>
                <div className="ls-overall-num-row">
                  <span className="ls-overall-num ls-tabular">
                    {Number.isFinite(displayedLifeScore) ? displayedLifeScore.toFixed(1) : "0.0"}
                  </span>
                  <span className={`ls-status-pill ls-status-${lifeMeta.tone}`}>
                    {lifeMeta.label}
                  </span>
                  {simBonus > 0 && (
                    <span className="ls-sim-boost-pill ls-mono ls-tabular">
                      +{simBonus.toFixed(1)} sim
                    </span>
                  )}
                </div>
                <p className="ls-overall-copy">{lifeMeta.copy}</p>
              </div>

              <ConcentricLifeGauge
                life={displayedLifeScore}
                health={scores?.health_score ?? 0}
                focus={scores?.productivity_score ?? 0}
              />
            </div>

            <div className="ls-sim-block">
              <span className="ls-sim-label">Simulate today&apos;s habits (what-if preview):</span>
              <div className="ls-sim-chips">
                {HABIT_SIMS.map((sim) => {
                  const active = habitSims[sim.key];
                  return (
                    <button
                      key={sim.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleHabitSim(sim.key)}
                      className={`ls-sim-chip tone-${sim.tone} ${active ? "is-active" : ""}`}
                    >
                      {sim.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {scores && (
              <div className="ls-overall-footer">
                <div className="ls-ring-legend">
                  <span>
                    <i style={{ background: "var(--ring-primary)" }} /> Overall
                  </span>
                  <span>
                    <i style={{ background: "var(--pillar-health)" }} /> Health
                  </span>
                  <span>
                    <i style={{ background: "var(--pillar-productivity)" }} /> Focus
                  </span>
                </div>

                {lowestPillar && (
                  <button
                    type="button"
                    className="ls-why-link"
                    onClick={() =>
                      setActiveModal({
                        type: lowestPillar.key,
                        score: lowestPillar.score ?? 0,
                      })
                    }
                  >
                    Inspect {lowestPillar.key} drivers →
                  </button>
                )}
              </div>
            )}
          </article>

          {scores && <TrendCard refreshKey={scores.life_score} />}
        </section>

        {/* 4 Unified Illustrated Pillar Studio Cards (Shown Once!) */}
        <section className="ls-pillars-section" aria-label="Life Pillars">
          <div className="ls-pillar-grid">
            {keyAreas.map((area) => (
              <KeyAreaCard
                key={area.key}
                areaKey={area.key}
                title={area.title}
                description={area.description}
                score={area.score}
                icon={area.icon}
                image={area.image}
                pillarVar={area.pillarVar}
                pillarSoftVar={area.pillarSoftVar}
                pillarBorderVar={area.pillarBorderVar}
                route={area.route}
                onClick={() =>
                  setActiveModal({
                    type: area.key,
                    score: area.score ?? 0,
                  })
                }
              />
            ))}
          </div>
        </section>

        {/* Bottom Row: Live Daily Flow + Distinct 41-Signal Baseline Snapshot */}
        {scores && (
          <section className="ls-bottom-bento" aria-label="Daily tasks and live profile signals">
            <DailyFlowWidget />
            <LiveSignalsCard />
          </section>
        )}
      </div>

      {activeModal && (
        <ScoreDetailsModal
          type={activeModal.type}
          score={activeModal.score}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
