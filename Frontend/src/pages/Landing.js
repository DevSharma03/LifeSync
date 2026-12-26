import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Play,
  HeartPulse,
  Wallet,
  Zap,
  Brain,
  TrendingUp,
  TrendingDown,
  Scale,
  Lock,
  Cpu,
  PhoneCall,
} from "lucide-react";
import { startDemo, errorMessage } from "../api/client";
import { ThemeSwitcher } from "../context/ThemeContext";
import ErrorBanner from "../components/ErrorBanner";
import "../styles/landing.css";

import imgSleep from "../assets/mind_sleep.png";
import imgBudget from "../assets/finance_budgetplanner.png";
import imgMeditation from "../assets/mind_meditation.png";
import imgSentiment from "../assets/mind_sentimentalAnalysis.png";

const SIM_HABITS = [
  { key: "sleep", label: "+ 8h Sleep (+2.2)", delta: 2.2, tone: "health" },
  { key: "save", label: "+ Budget On-Track (+1.8)", delta: 1.8, tone: "finance" },
  { key: "focus", label: "+ 50m Deep Focus (+1.5)", delta: 1.5, tone: "productivity" },
  { key: "breath", label: "+ 5m Breath Reset (+1.3)", delta: 1.3, tone: "mind" },
];

const PILLARS = [
  {
    key: "health",
    name: "Health & Biometrics",
    score: 86,
    tone: "health",
    colorVar: "var(--pillar-health)",
    softVar: "var(--pillar-health-soft)",
    borderVar: "var(--pillar-health-border)",
    image: imgSleep,
    Icon: HeartPulse,
    desc: "Fitness check-ins, sleep cycles, daily hydration vessel, macro meal planning & menstrual cycle tracking.",
    meta: "Sleep + Fitness feed score",
  },
  {
    key: "finance",
    name: "Finance Hub",
    score: 81,
    tone: "finance",
    colorVar: "var(--pillar-finance)",
    softVar: "var(--pillar-finance-soft)",
    borderVar: "var(--pillar-finance-border)",
    image: imgBudget,
    Icon: Wallet,
    desc: "6 interactive wealth modules: Income, Budget, Expense Tracker, Savings, Emergency Fund & Bills.",
    meta: "Live cashflow + Finance AI",
  },
  {
    key: "productivity",
    name: "Focus & Flow Studio",
    score: 84,
    tone: "productivity",
    colorVar: "var(--pillar-productivity)",
    softVar: "var(--pillar-productivity-soft)",
    borderVar: "var(--pillar-productivity-border)",
    image: imgMeditation,
    Icon: Zap,
    desc: "25m & 50m Pomodoro deep-work sprints, priority task queues, and daily completion momentum.",
    meta: "Completion rate feeds score",
  },
  {
    key: "mind",
    name: "Mind & Aura AI",
    score: 83,
    tone: "mind",
    colorVar: "var(--pillar-mind)",
    softVar: "var(--pillar-mind-soft)",
    borderVar: "var(--pillar-mind-border)",
    image: imgSentiment,
    Icon: Brain,
    desc: "9 illustrated Mind modules, live 4-7-8 breath pacer, private journals, clinical screenings & Aura Coach.",
    meta: "Private journals · 0% penalty",
  },
];

const DRIVERS = [
  { label: "Sleep consistency (7.6h vs typical 7.1h)", impact: "+3.1 pts", positive: true },
  { label: "Monthly budget adherence & zero overdue bills", impact: "+2.4 pts", positive: true },
  { label: "Priority sprint task completion streak", impact: "+1.9 pts", positive: true },
  { label: "Elevated mid-week sedentary hours", impact: "-1.2 pts", positive: false },
];

export default function Landing() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeSims, setActiveSims] = useState({
    sleep: false,
    save: false,
    focus: false,
    breath: false,
  });

  const simDelta = SIM_HABITS.reduce(
    (sum, item) => sum + (activeSims[item.key] ? item.delta : 0),
    0
  );
  const simScore = Number(Math.min(100, 82.4 + simDelta).toFixed(1));
  const totalBoost = Number((3.3 + simDelta).toFixed(1));

  const toggleHabit = (key) => {
    setActiveSims((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const tryDemo = async () => {
    setBusy(true);
    setError("");
    try {
      await startDemo();
      navigate("/home");
    } catch (err) {
      setError(errorMessage(err, "Demo is unavailable right now"));
      setBusy(false);
    }
  };

  const endY = Math.max(10, Math.round(24 - simDelta * 2));

  return (
    <div className="landing-page">
      {/* Sticky Pastel Frosted Header */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-brand">
            <span className="landing-brand-mark" aria-hidden="true">
              <Activity size={18} strokeWidth={2.2} />
            </span>
            <span className="landing-brand-name">LifeSync</span>
            <span className="landing-version-pill ls-mono">v3.0</span>
          </Link>

          <nav aria-label="Landing navigation" className="landing-anchor-nav">
            <button type="button" onClick={() => scrollTo("playground")}>
              Playground
            </button>
            <button type="button" onClick={() => scrollTo("pillars")}>
              Pillars
            </button>
            <button type="button" onClick={() => scrollTo("explain")}>
              Why This Score
            </button>
            <button type="button" onClick={() => scrollTo("about")}>
              About &amp; Terms
            </button>
          </nav>

          <div className="landing-nav-right">
            <div className="landing-nav-themes">
              <ThemeSwitcher compact showLabel={false} />
            </div>
            <Link to="/login" className="ls-btn ls-btn-secondary landing-login-link">
              Sign In
            </Link>
            <button
              type="button"
              className="ls-btn ls-btn-primary landing-nav-cta"
              onClick={() => navigate("/register")}
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main className="landing-main">
        {/* Hero Split: Editorial Copy + Interactive Live Score Playground */}
        <section className="landing-hero">
          <div className="landing-hero-copy ls-stagger-item">
            <div className="ls-badge ls-badge-accent landing-pill">
              <Sparkles size={13} aria-hidden="true" />
              <span>Pastel Pop Personal Life-OS</span>
            </div>

            <h1 className="landing-title">
              One lovely, high-craft OS for{" "}
              <span className="landing-title-accent">health, money, focus &amp; mind.</span>
            </h1>

            <p className="landing-subtitle">
              A 15-question check-in builds your 41-feature profile and five explainable scores.
              Daily trackers keep them live, transparent ML drivers show what moves the needle, and
              a multi-agent Aura AI Coach connects all four pillars.
            </p>

            <div className="landing-cta-row">
              <button
                type="button"
                className="ls-btn ls-btn-primary landing-cta-primary"
                onClick={() => navigate("/register")}
              >
                <span>Launch LifeSync</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="ls-btn ls-btn-secondary landing-cta-secondary"
                onClick={tryDemo}
                disabled={busy}
              >
                <Play size={14} aria-hidden="true" />
                <span>{busy ? "Preparing demo…" : "Try the demo"}</span>
              </button>
            </div>

            {error && (
              <div className="landing-error-wrap">
                <ErrorBanner message={error} onRetry={tryDemo} />
              </div>
            )}

            <div className="landing-trust-row">
              <span>
                <ShieldCheck size={14} aria-hidden="true" /> No ads or trackers
              </span>
              <span>·</span>
              <span>24h throwaway demo</span>
              <span>·</span>
              <button
                type="button"
                onClick={() => scrollTo("about")}
                className="landing-inline-link"
              >
                About &amp; Terms
              </button>
            </div>
          </div>

          {/* Interactive Score Playground Card */}
          <div
            id="playground"
            className="landing-playground-card ls-stagger-item"
            aria-label="Interactive Life Score Playground"
          >
            <div className="playground-banner">
              <div className="playground-banner-left">
                <span className="playground-dot" aria-hidden="true" />
                <span className="playground-banner-title">Interactive Habit Simulator</span>
              </div>
              <span className="playground-live-pill ls-mono">41 ML Signals · Live</span>
            </div>

            <div className="playground-body">
              <div className="playground-score-header">
                <div className="playground-score-left">
                  <div className="playground-score-box ls-mono ls-tabular">
                    {simScore.toFixed(1)}
                  </div>
                  <div>
                    <h2 className="playground-heading">Live Score Playground</h2>
                    <p className="playground-sub">Tap daily habits below to simulate your upside</p>
                  </div>
                </div>

                <span className="playground-boost-pill ls-mono ls-tabular">
                  +{totalBoost.toFixed(1)} pts
                </span>
              </div>

              <svg
                viewBox="0 0 420 110"
                className="playground-svg"
                aria-label="Simulated LifeSync score trajectory"
              >
                <defs>
                  <linearGradient id="lpPastelGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--pastel-bronze)" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="var(--pastel-bronze)" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="28" x2="420" y2="28" className="playground-grid" />
                <line x1="0" y1="64" x2="420" y2="64" className="playground-grid" />
                <path
                  d={`M 0 88 L 70 76 L 140 80 L 210 56 L 280 46 L 350 ${endY + 9} L 420 ${endY} L 420 106 L 0 106 Z`}
                  fill="url(#lpPastelGrad)"
                />
                <path
                  d={`M 0 88 L 70 76 L 140 80 L 210 56 L 280 46 L 350 ${endY + 9} L 420 ${endY}`}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle
                  cx="420"
                  cy={endY}
                  r="5.5"
                  fill="var(--ring-primary)"
                  stroke="var(--text-primary)"
                  strokeWidth="2"
                />
              </svg>

              <div className="playground-chips">
                {SIM_HABITS.map((h) => {
                  const active = activeSims[h.key];
                  return (
                    <button
                      key={h.key}
                      type="button"
                      onClick={() => toggleHabit(h.key)}
                      aria-pressed={active}
                      className={`playground-habit-chip tone-${h.tone} ${active ? "is-active" : ""}`}
                    >
                      {h.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 4 Illustrated Pillars Showcase */}
        <section id="pillars" className="landing-section">
          <div className="landing-section-head">
            <span className="landing-eyebrow">ALL 4 PILLARS IN HARMONY</span>
            <h2 className="landing-section-title">Illustrated studios built for real daily flow.</h2>
            <p className="landing-section-sub">
              Every module clearly labels whether it feeds your ML score or stays privately saved
              with zero score penalty.
            </p>
          </div>

          <div className="landing-bento-grid">
            {PILLARS.map(({ key, name, score, colorVar, softVar, borderVar, image, desc, meta }) => (
              <article
                key={key}
                className="ls-card landing-pillar-card"
                style={{
                  "--p-color": colorVar,
                  "--p-soft": softVar,
                  "--p-border": borderVar,
                }}
              >
                <div className="landing-pillar-art-wrap">
                  <img src={image} alt={name} className="landing-pillar-art" />
                  <span className="landing-pillar-score-pill ls-mono ls-tabular">
                    {score} / 100
                  </span>
                </div>
                <h3 className="landing-pillar-heading">{name}</h3>
                <p className="landing-pillar-copy">{desc}</p>
                <span className="landing-pillar-meta ls-mono">{meta}</span>
              </article>
            ))}
          </div>
        </section>

        {/* Explainability Callout ("Why You Got This Score") */}
        <section id="explain" className="landing-section">
          <div className="ls-card landing-explain-card">
            <div className="landing-explain-copy">
              <span className="ls-badge ls-badge-accent">Explainable ML Engine</span>
              <h2 className="landing-section-title" style={{ marginTop: "0.75rem" }}>
                Transparent drivers, never a black box.
              </h2>
              <p className="landing-section-sub">
                Click &ldquo;Why this score&rdquo; on any pillar to run a real feature-swap check
                against typical baselines—showing the top three habits lifting or costing you points.
              </p>
              <div className="landing-explain-actions">
                <button
                  type="button"
                  className="ls-btn ls-btn-primary"
                  onClick={() => navigate("/register")}
                >
                  <span>Build Your Baseline</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="landing-driver-list" aria-label="Sample score breakdown">
              {DRIVERS.map((d) => (
                <div key={d.label} className="landing-driver-row">
                  <span className="landing-driver-label">{d.label}</span>
                  <span
                    className={`landing-driver-impact ls-mono ls-tabular ${
                      d.positive ? "pos" : "neg"
                    }`}
                  >
                    {d.positive ? (
                      <TrendingUp size={12} aria-hidden="true" />
                    ) : (
                      <TrendingDown size={12} aria-hidden="true" />
                    )}
                    {d.impact}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About LifeSync, Terms, Ethics & Data Trust Section (Replaces Global Footer) */}
        <section id="about" className="landing-section" aria-labelledby="about-heading">
          <div className="landing-section-head">
            <span className="landing-eyebrow">ABOUT LIFESYNC · TERMS &amp; TRUST</span>
            <h2 id="about-heading" className="landing-section-title">
              Built for calm self-reflection, full transparency &amp; user ownership.
            </h2>
            <p className="landing-section-sub">
              Everything you should know about how LifeSync models your habits, protects your data,
              and defines its boundaries before you dive in.
            </p>
          </div>

          <div className="ls-card landing-about-shell">
            <div className="landing-about-grid">
              {/* 1. About the Platform & ML Architecture */}
              <article className="landing-about-tile tile-cornsilk">
                <div className="landing-about-icon tone-finance">
                  <Cpu size={18} aria-hidden="true" />
                </div>
                <h3>About LifeSync &amp; Scoring</h3>
                <p>
                  LifeSync turns a 15-question cold-start check-in into a deterministic 41-signal
                  profile using Gaussian Mixture clustering and cascaded LightGBM models across{" "}
                  <strong>Health, Mind, Focus, Finance, and Life Score</strong>. You can retake the
                  check-in anytime while keeping your tracked sleep, expenses, bills, and tasks.
                </p>
              </article>

              {/* 2. Scoring Contract & Saved-Only Privacy */}
              <article className="landing-about-tile tile-beige">
                <div className="landing-about-icon tone-health">
                  <Lock size={18} aria-hidden="true" />
                </div>
                <h3>Private &amp; Zero-Penalty Logs</h3>
                <p>
                  Sleep, fitness, expenses/budgets/bills, tasks, and clinical mood screenings feed
                  your scores. <strong>Gratitude journals, sentiment checks, hydration, meal plans,
                  and menstrual cycle logs</strong> are explicitly <em>Saved Only (0% penalty)</em>{" "}
                  so personal care never punishes your score.
                </p>
              </article>

              {/* 3. Terms of Use & Non-Advisory Disclaimer */}
              <article className="landing-about-tile tile-blush">
                <div className="landing-about-icon tone-mind">
                  <Scale size={18} aria-hidden="true" />
                </div>
                <h3>Terms &amp; Advisory Disclaimer</h3>
                <p>
                  Models are trained on <strong>synthetic data</strong>, and AI Coach responses come
                  from third-party LLMs (Groq &amp; Gemini) that can make mistakes. LifeSync is a
                  personal reflection tool—<strong>not medical diagnosis, psychotherapy, or
                  certified financial advice</strong>.
                </p>
              </article>

              {/* 4. Data Ownership & Crisis Support */}
              <article className="landing-about-tile tile-sky">
                <div className="landing-about-icon tone-productivity">
                  <PhoneCall size={18} aria-hidden="true" />
                </div>
                <h3>Data Rights &amp; Crisis Support</h3>
                <p>
                  Zero ads, zero data sales. Export all your data as JSON in one click or delete
                  your account permanently from Profile (throwaway demo accounts auto-delete after
                  24h). If you are in crisis, contact local emergency services,{" "}
                  <strong>988</strong> (US/CA), or <strong>14416 Tele-MANAS</strong> (IN) right away.
                </p>
              </article>
            </div>

            <div className="landing-about-bar">
              <div className="landing-about-bar-left">
                <span className="ls-mono">LifeSync Personal Life-OS v3.0</span>
                <span>·</span>
                <span>MIT Licensed</span>
                <span>·</span>
                <span>Mobile-First PWA</span>
              </div>

              <div className="landing-about-bar-actions">
                <Link to="/privacy" className="ls-btn ls-btn-secondary">
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>Privacy &amp; Data Policy</span>
                </Link>
                <button
                  type="button"
                  onClick={tryDemo}
                  disabled={busy}
                  className="ls-btn ls-btn-primary"
                >
                  <Play size={14} aria-hidden="true" />
                  <span>{busy ? "Opening…" : "Explore Demo"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
