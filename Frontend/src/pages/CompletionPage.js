import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Sparkles, HeartPulse, Wallet, Zap, Brain } from "lucide-react";
import api, { errorMessage } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";
import "../styles/CompletionPage.css";

const PILLAR_SUMMARY = [
  {
    label: "Health",
    count: "5 signals synced",
    color: "var(--pillar-health)",
    soft: "var(--pillar-health-soft)",
    border: "var(--pillar-health-border)",
    Icon: HeartPulse,
  },
  {
    label: "Mind",
    count: "5 signals synced",
    color: "var(--pillar-mind)",
    soft: "var(--pillar-mind-soft)",
    border: "var(--pillar-mind-border)",
    Icon: Brain,
  },
  {
    label: "Productivity",
    count: "3 signals synced",
    color: "var(--pillar-productivity)",
    soft: "var(--pillar-productivity-soft)",
    border: "var(--pillar-productivity-border)",
    Icon: Zap,
  },
  {
    label: "Finance",
    count: "2 signals synced",
    color: "var(--pillar-finance)",
    soft: "var(--pillar-finance-soft)",
    border: "var(--pillar-finance-border)",
    Icon: Wallet,
  },
];

export default function CompletionPage({ answers }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submitProfile = async () => {
    setBusy(true);
    setError("");
    try {
      await api.post("/api/lifesync/infer-profile", answers);
      navigate("/home");
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Profile generation failed."));
      setBusy(false);
    }
  };

  return (
    <div className="completion-container">
      <div className="completion-card">
        <div className="completion-icon-wrap" aria-hidden="true">
          <CheckCircle2 size={30} />
        </div>

        <span className="completion-eyebrow ls-mono">15 / 15 COMPLETE</span>
        <h1>Baseline Check-In Complete</h1>
        <p className="completion-copy">
          Your 15 responses are ready to generate your 41-feature LifeSync profile and compute your
          Health, Mind, Focus, Finance, and overall Life Scores.
        </p>

        <div className="completion-pillars" aria-label="Completed pillars">
          {PILLAR_SUMMARY.map(({ label, count, color, soft, border, Icon }) => (
            <div
              key={label}
              className="completion-pillar-pill"
              style={{ background: soft, borderColor: border }}
            >
              <span
                className="completion-pillar-icon"
                style={{ background: "var(--bg-surface)", color }}
                aria-hidden="true"
              >
                <Icon size={16} />
              </span>
              <div className="completion-pillar-text">
                <span className="completion-pillar-name" style={{ color }}>
                  {label}
                </span>
                <span className="completion-pillar-count ls-mono">{count}</span>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="ls-btn ls-btn-primary completion-cta"
          onClick={submitProfile}
          disabled={busy}
        >
          <Sparkles size={16} aria-hidden="true" />
          <span>{busy ? "Building your 41-signal profile…" : "Generate My LifeSync Dashboard"}</span>
        </button>

        {error && (
          <div className="completion-error">
            <ErrorBanner message={error} onRetry={submitProfile} />
          </div>
        )}
      </div>
    </div>
  );
}
