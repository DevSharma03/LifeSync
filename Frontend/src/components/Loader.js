import React, { useEffect, useState } from "react";

export default function Loader({ label = "Loading...", slowAfterMs = 4000 }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), slowAfterMs);
    return () => clearTimeout(t);
  }, [slowAfterMs]);

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        padding: "2rem 1.25rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        textAlign: "center",
        color: "var(--text-secondary)",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 26,
          height: 26,
          borderRadius: "50%",
          border: "2.5px solid var(--border-default)",
          borderTopColor: "var(--accent)",
          animation: "lsSpin 750ms linear infinite",
        }}
      />
      <style>{`@keyframes lsSpin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ fontSize: "0.9rem", fontWeight: 500, color: "var(--text-primary)" }}>
        {label}
      </div>
      {slow && (
        <small style={{ color: "var(--text-muted)", maxWidth: "40ch", lineHeight: 1.45 }}>
          Waking up the server... free hosting can take up to a minute on first load.
        </small>
      )}
    </div>
  );
}
