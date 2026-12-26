import React, { useState, useEffect, useRef } from "react";
import { CalendarHeart, X } from "lucide-react";
import useTracker from "../hooks/useTracker";
import Loader from "./Loader";
import ErrorBanner from "./ErrorBanner";
import Disclaimer from "./Disclaimer";
import "../styles/MenstrualCycleTracker.css";

/* ================= CONFIG ================= */
const MAX_CYCLES = 4;

/* ================= QUESTIONS ================= */
const ONBOARD_QUESTIONS = [
  {
    key: "typicalCycle",
    question: "How long is your cycle usually?",
    options: [
      { label: "21–24 days", value: 23 },
      { label: "25–28 days", value: 28 },
      { label: "29–32 days", value: 30 },
      { label: "33–35 days", value: 34 },
      { label: "Not sure", value: 28 },
    ],
  },
  {
    key: "periodLength",
    question: "How many days does your period usually last?",
    options: [
      { label: "3–4 days", value: 4 },
      { label: "5–6 days", value: 5 },
      { label: "7+ days", value: 7 },
    ],
  },
  {
    key: "regularity",
    question: "How regular is your cycle?",
    options: [
      { label: "Very regular", value: "regular" },
      { label: "Sometimes irregular", value: "mixed" },
      { label: "Often irregular", value: "irregular" },
    ],
  },
];

/* ================= HELPERS ================= */
const daysBetween = (a, b) =>
  Math.round(
    (new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24)
  );

/* ================= COMPONENT ================= */
export default function MenstrualCycleTracker({ onClose }) {
  const [stored, setStored, { loading, error }] = useTracker("cycle", {});

  const [mode, setMode] = useState("onboard");
  const [qIndex, setQIndex] = useState(0);
  const [localAnswers, setLocalAnswers] = useState(null);
  const answers = localAnswers || stored.onboarding || {};
  const entries = stored.entries || [];
  const modeInit = useRef(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dateError, setDateError] = useState("");

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Pick onboarding vs tracking once the saved profile has loaded
  useEffect(() => {
    if (loading || modeInit.current) return;
    modeInit.current = true;
    if (stored.onboarding) setMode("track");
  }, [loading, stored]);

  /* ================= PERSIST ================= */
  const saveProfile = (data) => setStored(data);

  /* ================= ONBOARD FLOW ================= */
  const handleAnswer = (value) => {
    const updated = {
      ...answers,
      [ONBOARD_QUESTIONS[qIndex].key]: value,
    };

    setLocalAnswers(updated);

    if (qIndex < ONBOARD_QUESTIONS.length - 1) {
      setQIndex(qIndex + 1);
    } else {
      saveProfile({ onboarding: updated, entries: [] });
      setMode("track");
    }
  };

  /* ================= SAVE PERIOD ================= */
  const savePeriod = () => {
    if (!startDate || !endDate) return;
    if (new Date(endDate) < new Date(startDate)) {
      setDateError("End date must be on or after the start date.");
      return;
    }
    setDateError("");

    const periodDuration = daysBetween(startDate, endDate) + 1;
    const updated = [...entries, { startDate, endDate, periodDuration }].slice(
      -MAX_CYCLES
    );

    saveProfile({ onboarding: answers, entries: updated });

    setStartDate("");
    setEndDate("");
  };

  /* ================= DERIVED DATA ================= */
  const cycleLengths = [];
  for (let i = 1; i < entries.length; i++) {
    cycleLengths.push(
      daysBetween(entries[i - 1].startDate, entries[i].startDate)
    );
  }

  const avgCycle =
    cycleLengths.length > 0
      ? (cycleLengths.reduce((a, b) => a + b, 0) / cycleLengths.length).toFixed(
          1
        )
      : answers.typicalCycle;

  const avgPeriod =
    entries.length > 0
      ? (
          entries.reduce((a, b) => a + b.periodDuration, 0) / entries.length
        ).toFixed(1)
      : answers.periodLength;

  const last = cycleLengths.at(-1);
  const prev = cycleLengths.at(-2);

  const trend =
    last && prev
      ? last > prev
        ? "Cycle length increasing"
        : last < prev
        ? "Cycle length decreasing"
        : "Cycle length stable"
      : "Not enough data yet";

  /* ================= RENDER ================= */
  return (
    <div
      className="menstrual_overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cycle-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="menstrual_modal">
        {/* HEADER */}
        <div className="menstrual_header">
          <div className="menstrual_header_left">
            <div className="menstrual_icon_tile">
              <CalendarHeart size={18} strokeWidth={2.2} />
            </div>
            <div>
              <h3 id="cycle-modal-title">Menstrual Cycle Tracker</h3>
              <span className="menstrual_saved_pill">
                Saved only (not scored)
              </span>
            </div>
          </div>
          <button
            type="button"
            className="menstrual_close_btn"
            onClick={onClose}
            aria-label="Close Menstrual Cycle Tracker"
          >
            <X size={18} />
          </button>
        </div>

        <ErrorBanner message={error || dateError} />
        <Disclaimer compact />
        {loading && <Loader label="Loading cycle data..." />}

        {/* ================= ONBOARDING ================= */}
        {!loading && mode === "onboard" && (
          <div className="menstrual_onboard">
            <div className="menstrual_step_meta ls-tabular">
              Step {qIndex + 1} of {ONBOARD_QUESTIONS.length}
            </div>
            <div className="menstrual_question">
              <h4>{ONBOARD_QUESTIONS[qIndex].question}</h4>
            </div>

            <div className="menstrual_options">
              {ONBOARD_QUESTIONS[qIndex].options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  className="menstrual_option"
                  onClick={() => handleAnswer(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= TRACKING ================= */}
        {!loading && mode === "track" && (
          <>
            <div className="menstrual_form modern">
              <div className="menstrual_field">
                <label htmlFor="cycle-start">Period Start Date</label>
                <input
                  id="cycle-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setDateError("");
                  }}
                />
              </div>

              <div className="menstrual_field">
                <label htmlFor="cycle-end">Period End Date</label>
                <input
                  id="cycle-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setDateError("");
                  }}
                />
              </div>

              <button
                type="button"
                className="menstrual_save"
                onClick={savePeriod}
                disabled={!startDate || !endDate}
              >
                Save Period
              </button>
            </div>

            <div className="menstrual_insights_cards">
              <span
                className={`menstrual_badge ${
                  cycleLengths.length < 2 ? "bad" : "good"
                }`}
              >
                {cycleLengths.length < 2
                  ? "Estimated (baseline)"
                  : "Based on actual cycles"}
              </span>

              <div className="insight_card">
                <strong>Average Cycle</strong>
                <span className="ls-mono ls-tabular">{avgCycle} days</span>
              </div>

              <div className="insight_card">
                <strong>Average Period</strong>
                <span className="ls-mono ls-tabular">{avgPeriod} days</span>
              </div>

              <div className="insight_card">
                <strong>Trend</strong>
                <span>{trend}</span>
              </div>
            </div>

            {entries.length > 0 && (
              <div className="menstrual_history">
                <h4>Recent Logged Periods</h4>
                <div className="menstrual_history_list">
                  {entries.map((entry, idx) => (
                    <div key={idx} className="menstrual_history_row">
                      <span className="ls-tabular">
                        {entry.startDate} → {entry.endDate}
                      </span>
                      <strong className="ls-mono ls-tabular">
                        {entry.periodDuration}d
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cycleLengths.length === 0 && (
              <div className="menstrual_empty">
                Your cycle length will be calculated once your next period
                starts.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
