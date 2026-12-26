import React from "react";
import { Info } from "lucide-react";

export default function Disclaimer({ compact = false }) {
  if (compact) {
    return (
      <p
        role="note"
        style={{
          fontSize: "0.75rem",
          lineHeight: 1.5,
          color: "var(--text-muted)",
          margin: "0 auto 0.55rem",
          maxWidth: "70ch",
        }}
      >
        LifeSync is not medical, mental-health or financial advice. Scores are self-reflection
        estimates. If you feel unwell or are in crisis, contact local emergency services or a crisis
        helpline right away.
      </p>
    );
  }

  return (
    <div
      role="note"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        fontSize: "0.82rem",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
        background: "var(--bg-elevated)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-md)",
        padding: "0.75rem 1rem",
        margin: "0.25rem 0",
      }}
    >
      <Info
        size={15}
        aria-hidden="true"
        style={{ color: "var(--accent)", flexShrink: 0 }}
      />
      <p style={{ margin: 0 }}>
        LifeSync is not medical, mental-health or financial advice. Scores are self-reflection
        estimates. If you feel unwell or are in crisis, contact your local emergency services or a
        crisis helpline right away.
      </p>
    </div>
  );
}
