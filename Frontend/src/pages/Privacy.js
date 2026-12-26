import React from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowLeft, ShieldCheck } from "lucide-react";
import { ThemeSwitcher } from "../context/ThemeContext";
import Disclaimer from "../components/Disclaimer";

export default function Privacy() {
  const hasSession = Boolean(localStorage.getItem("token"));
  const backPath = hasSession ? "/home" : "/";
  const backLabel = hasSession ? "Dashboard" : "Home";

  return (
    <div
      style={{
        minHeight: "100dvh",
        backgroundColor: "var(--bg-canvas)",
        color: "var(--text-primary)",
      }}
    >
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          background: "var(--bg-canvas-glass)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          borderBottom: "1px solid var(--border-subtle)",
          paddingTop: "env(safe-area-inset-top, 0px)",
        }}
      >
        <div
          style={{
            maxWidth: 820,
            margin: "0 auto",
            padding: "0.65rem 1rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <Link
              to={backPath}
              className="ls-btn ls-btn-secondary"
              style={{ padding: "0.4rem 0.8rem", fontSize: "0.8rem" }}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>{backLabel}</span>
            </Link>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                fontWeight: 800,
                fontSize: "0.95rem",
              }}
            >
              <Activity size={16} />
              <span>LifeSync</span>
            </span>
          </div>
          <ThemeSwitcher compact showLabel={false} />
        </div>
      </header>

      <main
        style={{
          maxWidth: 820,
          margin: "0 auto",
          padding: "1.65rem 1rem calc(3rem + env(safe-area-inset-bottom, 0px))",
          lineHeight: 1.65,
        }}
      >
        <div style={{ marginBottom: "1.25rem" }}>
          <span className="ls-badge ls-badge-accent" style={{ marginBottom: "0.65rem" }}>
            <ShieldCheck size={13} aria-hidden="true" />
            <span>Privacy &amp; Data Controls</span>
          </span>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.75rem, 4vw, 2.3rem)",
              fontWeight: 800,
              marginBottom: "0.4rem",
            }}
          >
            Privacy
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
            Plain-language breakdown of what LifeSync stores, how scores are computed, and how you
            stay in full control.
          </p>
        </div>

        <Disclaimer />

        <div style={{ display: "flex", flexDirection: "column", gap: "0.95rem", marginTop: "1.15rem" }}>
          <section className="ls-card">
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "0.6rem" }}>
              What we store
            </h2>
            <ul
              style={{
                paddingLeft: "1.2rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                color: "var(--text-secondary)",
                fontSize: "0.88rem",
              }}
            >
              <li>Your name, email and a hashed password.</li>
              <li>
                Your 15 questionnaire answers turned into a 41-value profile, and the five scores
                computed from it.
              </li>
              <li>
                What you log: expenses, income, budget, bills, sleep, tasks, mood quizzes, fitness,
                meal plan, journal and cycle entries.
              </li>
              <li>One score snapshot per day, so we can show your trend and streak.</li>
            </ul>
          </section>

          <section className="ls-card">
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "0.6rem" }}>
              What we do with it
            </h2>
            <ul
              style={{
                paddingLeft: "1.2rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                color: "var(--text-secondary)",
                fontSize: "0.88rem",
              }}
            >
              <li>
                Scores are calculated by machine-learning models trained on{" "}
                <strong style={{ color: "var(--text-primary)" }}>synthetic</strong> data. They are
                estimates for self-reflection, not medical, mental-health or financial advice.
              </li>
              <li>
                When you use the AI Counsellor, your message, recent chat turns and (on the Finance
                page) your finance totals are sent to the AI providers (Groq and Google Gemini) to
                generate a reply.
              </li>
              <li>We do not sell your data and we do not run ads or analytics trackers.</li>
            </ul>
          </section>

          <section className="ls-card">
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "0.6rem" }}>
              Your controls
            </h2>
            <ul
              style={{
                paddingLeft: "1.2rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
                color: "var(--text-secondary)",
                fontSize: "0.88rem",
              }}
            >
              <li>
                <strong style={{ color: "var(--text-primary)" }}>Export:</strong> Profile page,
                &quot;Download my data (JSON)&quot;.
              </li>
              <li>
                <strong style={{ color: "var(--text-primary)" }}>Delete:</strong> Profile page,
                &quot;Delete my account&quot; removes your account and everything above.
              </li>
              <li>
                <strong style={{ color: "var(--text-primary)" }}>Demo accounts</strong> are deleted
                automatically after 24 hours.
              </li>
              <li>
                <strong style={{ color: "var(--text-primary)" }}>Sign-in token:</strong> stored in
                your browser&apos;s local storage and cleared when you log out.
              </li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
