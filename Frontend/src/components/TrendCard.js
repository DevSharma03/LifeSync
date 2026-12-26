import { useEffect, useState } from "react";
import { Flame, TrendingUp, Activity } from "lucide-react";
import api from "../api/client";

const LABELS = {
  life_score: "Life",
  health_score: "Health",
  finance_score: "Finance",
  productivity_score: "Focus",
  mind_score: "Mind",
};

const RANGES = [
  { key: "30D", days: 30 },
  { key: "14D", days: 14 },
  { key: "7D", days: 7 },
];

const today = () => new Date().toISOString().slice(0, 10);

const W = 320;
const H = 80;

/** Pure helper: map points to an SVG polyline string (0-100 scale). Exported for tests. */
export function toPolyline(points, key) {
  const vals = points.map((p) => p[key]).filter((v) => Number.isFinite(v));
  if (vals.length < 2) return "";
  return vals
    .map(
      (v, i) =>
        `${((i / (vals.length - 1)) * W).toFixed(1)},${(
          H -
          (Math.min(100, Math.max(0, v)) / 100) * H
        ).toFixed(1)}`
    )
    .join(" ");
}

export default function TrendCard({ refreshKey }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [range, setRange] = useState("30D");
  const [inspected, setInspected] = useState(null);

  useEffect(() => {
    let live = true;
    api
      .get("/api/lifesync/history?days=30")
      .then((r) => live && setData(r.data))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [refreshKey]);

  if (failed) return null; // trend is secondary: never block the dashboard
  if (!data) return null;

  const activeDays = RANGES.find((r) => r.key === range)?.days || 30;
  const visiblePoints = Array.isArray(data.points) ? data.points.slice(-activeDays) : [];

  const line = toPolyline(visiblePoints, "life_score");
  const areaPoints = line ? `0,${H} ${line} ${W},${H}` : "";
  const coords = line
    ? line.split(" ").map((pair, idx) => {
        const [x, y] = pair.split(",").map(Number);
        return { x, y, pt: visiblePoints[idx] };
      })
    : [];

  const needsTodayLog =
    !data.points.length || data.points[data.points.length - 1].day !== today();

  return (
    <section className="ls-bento-card ls-trend-card ls-stagger-item" aria-label="Score trend">
      <div className="ls-trend-header">
        <div className="ls-trend-title-group">
          <span className="ls-eyebrow">
            <TrendingUp size={13} aria-hidden="true" />
            <span>Momentum Trajectory</span>
          </span>
          <h2 className="ls-trend-title">Your 30-day trend</h2>
          {inspected && <p className="ls-trend-inspect ls-mono">{inspected}</p>}
        </div>

        <div className="ls-trend-controls">
          {data.streak > 0 && (
            <div className="ls-streak-pill" title="Consecutive active days">
              <Flame size={13} aria-hidden="true" />
              <strong className="ls-tabular">{data.streak}-day streak</strong>
            </div>
          )}

          <div className="ls-range-pills" role="group" aria-label="Trend window">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => {
                  setRange(r.key);
                  setInspected(null);
                }}
                className={`ls-range-btn ls-mono ${range === r.key ? "is-active" : ""}`}
              >
                {r.key}
              </button>
            ))}
          </div>
        </div>
      </div>

      {data.streak > 0 && needsTodayLog && (
        <p className="ls-trend-nudge">Log something today to keep your streak going.</p>
      )}

      {line ? (
        <div className="ls-trend-chart-wrap">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="ls-trend-svg"
            role="img"
            aria-label="Life score over the last 30 days"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="lsPastelTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ring-primary)" stopOpacity="0.48" />
                <stop offset="65%" stopColor="var(--pillar-health)" stopOpacity="0.16" />
                <stop offset="100%" stopColor="var(--ring-primary)" stopOpacity="0" />
              </linearGradient>
            </defs>

            <line x1="0" y1="20" x2={W} y2="20" className="ls-trend-gridline" />
            <line x1="0" y1="40" x2={W} y2="40" className="ls-trend-gridline" />
            <line x1="0" y1="60" x2={W} y2="60" className="ls-trend-gridline" />

            <polygon points={areaPoints} fill="url(#lsPastelTrendFill)" />

            <polyline
              points={line}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />

            {coords.map((c, idx) => {
              const isLast = idx === coords.length - 1;
              return (
                <circle
                  key={c.pt?.day || idx}
                  cx={c.x}
                  cy={c.y}
                  r={isLast ? 4.4 : 3.2}
                  fill={isLast ? "var(--ring-primary)" : "var(--accent)"}
                  stroke={isLast ? "var(--text-primary)" : "var(--bg-surface)"}
                  strokeWidth="1.5"
                  style={{ cursor: "pointer" }}
                  onClick={() =>
                    c.pt &&
                    setInspected(
                      `${c.pt.day}: Life ${Number(c.pt.life_score).toFixed(1)} · Health ${Math.round(
                        c.pt.health_score ?? 0
                      )} · Finance ${Math.round(c.pt.finance_score ?? 0)}`
                    )
                  }
                />
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="ls-trend-empty">
          <Activity size={18} aria-hidden="true" />
          <p>Check back after your scores change on another day. History starts today.</p>
        </div>
      )}

      {data.delta && (
        <div className="ls-trend-footer">
          <ul className="ls-delta-list">
            {Object.entries(LABELS).map(([k, label]) => {
              const val = data.delta[k];
              if (val === undefined) return null;
              const tone = val > 0 ? "positive" : val < 0 ? "negative" : "neutral";
              return (
                <li key={k} className={`ls-delta-pill ls-delta-${tone}`}>
                  <span className="ls-delta-label">{label}</span>
                  <strong className="ls-delta-val ls-mono ls-tabular">
                    {val > 0 ? `+${val}` : val}
                  </strong>
                </li>
              );
            })}
          </ul>
          <p className="ls-trend-caption">Change since your previous recorded day.</p>
        </div>
      )}
    </section>
  );
}
