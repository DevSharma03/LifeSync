import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      style={{
        background: "var(--status-danger-soft)",
        color: "var(--status-danger)",
        border: "1px solid var(--status-danger)",
        borderRadius: "var(--radius-md)",
        padding: "0.75rem 1rem",
        margin: "0.75rem 0",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.75rem",
        fontSize: "0.88rem",
        fontWeight: 500,
      }}
    >
      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem" }}>
        <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
        <span>{message}</span>
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="ls-btn"
          style={{
            padding: "0.4rem 0.75rem",
            fontSize: "0.8rem",
            background: "var(--bg-surface)",
            color: "var(--status-danger)",
            border: "1px solid var(--border-default)",
            flexShrink: 0,
          }}
        >
          <RotateCcw size={13} aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
