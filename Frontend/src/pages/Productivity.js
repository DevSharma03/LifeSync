import React, { useState, useEffect, useMemo } from "react";
import {
  Zap,
  Plus,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  Timer,
  Flame,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import useTracker from "../hooks/useTracker";
import Loader from "../components/Loader";
import ErrorBanner from "../components/ErrorBanner";
import "../styles/Productivity.css";

const PRIORITIES = ["High", "Medium", "Low"];

const TIMER_MODES = [
  { id: "deep", label: "50m Deep", minutes: 50 },
  { id: "focus", label: "25m Focus", minutes: 25 },
  { id: "short", label: "5m Break", minutes: 5 },
  { id: "long", label: "15m Rest", minutes: 15 },
];

const FILTERS = ["All", "Active", "Completed", "High"];

const todaySprintKey = () => `lifesync_sprints_${new Date().toISOString().slice(0, 10)}`;

export default function Productivity() {
  const [tasks, setTasks, { loading, error, saving }] = useTracker("productivity", []);
  const [text, setText] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [filter, setFilter] = useState("All");

  // Single Authoritative Deep Work & Pomodoro Timer
  const [timerMode, setTimerMode] = useState("deep");
  const [secondsLeft, setSecondsLeft] = useState(50 * 60);
  const [running, setRunning] = useState(false);
  const [completedSprints, setCompletedSprints] = useState(() => {
    try {
      return Number(localStorage.getItem(todaySprintKey())) || 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (timerMode === "deep" || timerMode === "focus") {
            setCompletedSprints((c) => {
              const next = c + 1;
              try {
                localStorage.setItem(todaySprintKey(), String(next));
              } catch {}
              return next;
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, timerMode]);

  const selectMode = (mode) => {
    setTimerMode(mode.id);
    setRunning(false);
    setSecondsLeft(mode.minutes * 60);
  };

  const resetTimer = () => {
    const active = TIMER_MODES.find((m) => m.id === timerMode) || TIMER_MODES[0];
    setRunning(false);
    setSecondsLeft(active.minutes * 60);
  };

  const formattedTime = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [secondsLeft]);

  const add = (e) => {
    e.preventDefault();
    const task = text.trim();
    if (!task) return;
    setTasks([...tasks, { id: Date.now(), task, priority, done: false }]);
    setText("");
  };

  const toggle = (id) =>
    setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  const remove = (id) => setTasks(tasks.filter((t) => t.id !== id));

  const done = tasks.filter((t) => t.done).length;
  const activeCount = tasks.length - done;
  const highOpenCount = tasks.filter((t) => !t.done && t.priority === "High").length;
  const completionPct = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;

  const filteredTasks = useMemo(() => {
    if (filter === "Active") return tasks.filter((t) => !t.done);
    if (filter === "Completed") return tasks.filter((t) => t.done);
    if (filter === "High") return tasks.filter((t) => t.priority === "High");
    return tasks;
  }, [tasks, filter]);

  const filterCounts = {
    All: tasks.length,
    Active: activeCount,
    Completed: done,
    High: tasks.filter((t) => t.priority === "High").length,
  };

  const ringRadius = 38;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (completionPct / 100) * ringCirc;

  return (
    <div className="prod-page">
      <main className="prod-main">
        {/* ================= HEADER (Clean, Zero Duplicate Timer) ================= */}
        <header className="prod-header">
          <div className="prod-header-left">
            <div className="prod-title-row">
              <h1 className="prod-title">Focus &amp; Flow Studio</h1>
              <span className="prod-pillar-badge ls-mono">
                <Zap size={13} aria-hidden="true" />
                <span>Feeds Focus Score</span>
              </span>
              {saving && (
                <span className="prod-saving-pill" role="status" aria-live="polite">
                  <Sparkles size={12} aria-hidden="true" />
                  <span>Saving…</span>
                </span>
              )}
            </div>
            <p className="prod-sub">
              50m deep work sprints &amp; priority task execution without hustle burnout.
            </p>
          </div>
        </header>

        <ErrorBanner message={error} />

        {/* ================= TOP BENTO: MOMENTUM RING + SINGLE SPRINT TIMER ================= */}
        <section className="prod-bento-top" aria-label="Productivity overview">
          <article className="prod-card prod-progress-card ls-stagger-item">
            <div className="prod-ring-wrap">
              <svg className="prod-ring-svg" viewBox="0 0 96 96" aria-hidden="true">
                <circle className="prod-ring-bg" cx="48" cy="48" r={ringRadius} />
                <circle
                  className="prod-ring-fg"
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="prod-ring-center">
                <span className="prod-ring-pct ls-mono ls-tabular">{completionPct}%</span>
                <span className="prod-ring-label">Done</span>
              </div>
            </div>

            <div className="prod-stats-col">
              <div className="prod-stats-head">
                <h2 className="prod-card-title">Daily Task Momentum</h2>
                <span className="prod-count-pill ls-mono ls-tabular">
                  {done}/{tasks.length} done
                </span>
              </div>

              <div className="prod-bar-track" aria-hidden="true">
                <div className="prod-bar-fill" style={{ width: `${completionPct}%` }} />
              </div>

              <div className="prod-mini-metrics">
                <div className="prod-mini-stat">
                  <span className="prod-mini-label">Remaining</span>
                  <strong className="ls-mono ls-tabular">{activeCount}</strong>
                </div>
                <div className="prod-mini-stat">
                  <span className="prod-mini-label">
                    <Flame size={12} aria-hidden="true" /> High Priority
                  </span>
                  <strong className="ls-mono ls-tabular">{highOpenCount}</strong>
                </div>
                <div className="prod-mini-stat">
                  <span className="prod-mini-label">Sprints Today</span>
                  <strong className="ls-mono ls-tabular">{completedSprints}</strong>
                </div>
              </div>
            </div>
          </article>

          <article className="prod-card prod-timer-card ls-stagger-item">
            <div className="prod-timer-head">
              <span className="prod-timer-label">
                <Timer size={15} aria-hidden="true" />
                <span>Deep Work Timer</span>
              </span>
              <div className="prod-timer-modes" role="group" aria-label="Timer presets">
                {TIMER_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`prod-mode-chip ${timerMode === m.id ? "is-active" : ""}`}
                    onClick={() => selectMode(m)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="prod-timer-display ls-mono ls-tabular" aria-live="off">
              {formattedTime}
            </div>

            <div className="prod-timer-actions">
              <button
                type="button"
                className="ls-btn ls-btn-primary prod-timer-btn"
                onClick={() => setRunning((r) => !r)}
              >
                {running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
                <span>{running ? "Pause Sprint" : "Start Sprint"}</span>
              </button>
              <button
                type="button"
                className="ls-btn ls-btn-secondary prod-timer-reset"
                onClick={resetTimer}
                aria-label="Reset focus timer"
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
            </div>
          </article>
        </section>

        {/* ================= TASK WORKSPACE ================= */}
        <section className="prod-card prod-tasks-card">
          <div className="prod-tasks-header">
            <h2 className="prod-section-title">Sprint Tasks &amp; To-Dos</h2>

            <div className="prod-filters" role="group" aria-label="Filter tasks">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`prod-filter-pill ${filter === f ? "is-active" : ""}`}
                  onClick={() => setFilter(f)}
                >
                  <span>{f}</span>
                  <span className="prod-filter-count ls-mono ls-tabular">
                    {filterCounts[f]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <form className="prod-add-form" onSubmit={add}>
            <input
              className="prod-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add a task and press Enter..."
              maxLength={120}
              aria-label="New task"
            />
            <select
              className="prod-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              aria-label="Priority"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <button className="ls-btn ls-btn-primary prod-add-btn" type="submit">
              <Plus size={16} aria-hidden="true" />
              <span>Add Task</span>
            </button>
          </form>

          {loading ? (
            <Loader label="Loading your tasks..." />
          ) : filteredTasks.length === 0 ? (
            <div className="prod-empty">
              <div className="prod-empty-icon">
                <CheckCircle2 size={24} aria-hidden="true" />
              </div>
              <p className="prod-empty-title">
                {tasks.length === 0
                  ? "No tasks yet. Add your first sprint task above."
                  : `No ${filter.toLowerCase()} tasks right now.`}
              </p>
              <p className="prod-empty-sub">
                Break your day into crisp, shippable actions.
              </p>
            </div>
          ) : (
            <ul className="prod-task-list">
              {filteredTasks.map((t) => (
                <li
                  key={t.id}
                  className={`prod-task-row ${t.done ? "is-done" : ""}`}
                >
                  <label className="prod-checkbox-wrap">
                    <input
                      type="checkbox"
                      className="prod-checkbox"
                      checked={!!t.done}
                      onChange={() => toggle(t.id)}
                      aria-label={`Mark "${t.task}" done`}
                    />
                    <span className="prod-task-text">{t.task}</span>
                  </label>

                  <div className="prod-task-right">
                    <span
                      className={`prod-priority-pill is-${t.priority.toLowerCase()}`}
                    >
                      {t.priority}
                    </span>
                    <button
                      type="button"
                      className="prod-delete-btn"
                      onClick={() => remove(t.id)}
                      aria-label={`Delete "${t.task}"`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
