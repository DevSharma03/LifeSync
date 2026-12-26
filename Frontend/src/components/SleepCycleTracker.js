import React, { useState, useEffect } from "react";
import { Moon, Sparkles, X, Clock } from "lucide-react";
import useTracker from "../hooks/useTracker";
import Loader from "./Loader";
import ErrorBanner from "./ErrorBanner";
import "../styles/SleepCycleTracker.css";

export default function SleepCycleTracker({ onClose }) {
  const [logs, setLogs, { loading, error, saving }] = useTracker("sleep", []);
  const [sleep, setSleep] = useState("");
  const [wake, setWake] = useState("");

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const addLog = () => {
    if (!sleep || !wake) return;
    setLogs(
      [...logs.filter((l) => l.date !== today), { date: today, sleep, wake }].slice(
        -7
      )
    );
  };

  const hours = (s, w) => {
    const start = new Date(`1970-01-01T${s}`);
    let end = new Date(`1970-01-01T${w}`);
    if (end < start) end.setDate(end.getDate() + 1);
    return ((end - start) / 36e5).toFixed(1);
  };

  const avgHours =
    logs.length > 0
      ? (
          logs.reduce((acc, l) => acc + Number(hours(l.sleep, l.wake)), 0) /
          logs.length
        ).toFixed(1)
      : null;

  const latestHours =
    logs.length > 0
      ? hours(logs[logs.length - 1].sleep, logs[logs.length - 1].wake)
      : null;

  const formatShortDate = (dateStr) => {
    const parts = dateStr.split("-");
    return parts.length === 3 ? `${parts[1]}/${parts[2]}` : dateStr;
  };

  return (
    <div
      className="sleep_overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sleep-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sleep_modal">
        <div className="sleep_header">
          <div className="sleep_header_left">
            <div className="sleep_icon_tile">
              <Moon size={18} strokeWidth={2.2} />
            </div>
            <div>
              <h3 id="sleep-modal-title">Sleep Tracker</h3>
              <span className="sleep_score_badge">
                <Sparkles size={11} />
                Feeds Health Score
              </span>
            </div>
          </div>
          <button
            type="button"
            className="sleep_icon_close"
            onClick={onClose}
            aria-label="Close Sleep Tracker"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sleep_form">
          <div className="sleep_field">
            <label htmlFor="sleep-bedtime">
              <Clock size={13} /> Sleep Time
            </label>
            <input
              id="sleep-bedtime"
              type="time"
              value={sleep}
              onChange={(e) => setSleep(e.target.value)}
            />
          </div>

          <div className="sleep_field">
            <label htmlFor="sleep-waketime">
              <Clock size={13} /> Wake Time
            </label>
            <input
              id="sleep-waketime"
              type="time"
              value={wake}
              onChange={(e) => setWake(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="sleep_save_btn"
            onClick={addLog}
            disabled={!sleep || !wake || saving}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>

        <ErrorBanner message={error} />
        {loading && <Loader label="Loading sleep logs..." />}

        {!loading && logs.length > 0 && (
          <div className="sleep_stats_strip">
            <div className="sleep_stat_box">
              <span className="sleep_stat_label">7-Day Average</span>
              <strong className="sleep_stat_val ls-mono ls-tabular">
                {avgHours}h
              </strong>
            </div>
            <div className="sleep_stat_box">
              <span className="sleep_stat_label">Latest Night</span>
              <strong className="sleep_stat_val ls-mono ls-tabular">
                {latestHours}h
              </strong>
            </div>
            <div className="sleep_stat_box">
              <span className="sleep_stat_label">Target</span>
              <strong className="sleep_stat_val ls-mono ls-tabular">8.0h</strong>
            </div>
          </div>
        )}

        {!loading && logs.length === 0 && (
          <p className="sleep_empty">No sleep logged yet.</p>
        )}

        {!loading && logs.length > 0 && (
          <div className="sleep_chart_card">
            <div className="sleep_chart_head">
              <span>Last {logs.length} logged night{logs.length > 1 ? "s" : ""}</span>
              <span className="sleep_chart_hint">8h target line</span>
            </div>
            <div className="sleep_week">
              {logs.map((l) => {
                const h = Number(hours(l.sleep, l.wake));
                const pct = Math.min((h / 12) * 100, 100);
                return (
                  <div key={l.date} className="sleep_day">
                    <span className="sleep_day_hours ls-mono ls-tabular">
                      {h.toFixed(1)}h
                    </span>
                    <div className="sleep_bar_track">
                      <div
                        className={`sleep_bar ${h >= 7 ? "optimal" : "low"}`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="sleep_day_date ls-tabular">
                      {formatShortDate(l.date)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="sleep_footer">
          <button type="button" className="sleep_close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
