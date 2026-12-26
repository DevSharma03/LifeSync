import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Activity,
  CheckCircle2,
  Flame,
  Footprints,
  Route,
  Sparkles,
  X,
} from "lucide-react";
import api from "../api/client";
import useTracker from "../hooks/useTracker";
import "../styles/HealthFitnessTracker.css";

/* ================= DATE & TIME ================= */
const todayKey = () => new Date().toISOString().split("T")[0];

const getTimeSlot = () => {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return "Morning";
  if (h >= 12 && h < 18) return "Afternoon";
  return "Night";
};

/* ================= QUESTIONS (7) ================= */
const MAIN_QUESTIONS = [
  {
    key: "yesterday_activity",
    question: "How active were you yesterday?",
    options: [
      { label: "Very inactive", value: 1 },
      { label: "Light", value: 2 },
      { label: "Moderate", value: 3 },
      { label: "Very active", value: 4 },
    ],
  },
  {
    key: "sedentary_hours",
    question: "How long do you usually sit per day?",
    options: [
      { label: "< 4 hrs", value: 3 },
      { label: "4–6 hrs", value: 5 },
      { label: "6–8 hrs", value: 7 },
      { label: "8+ hrs", value: 9 },
    ],
  },
  {
    key: "planned_exercise",
    question: "How much exercise do you plan today?",
    options: [
      { label: "None", value: 0 },
      { label: "10–20 min", value: 15 },
      { label: "20–40 min", value: 30 },
      { label: "40+ min", value: 50 },
    ],
  },
  {
    key: "energy_level",
    question: "How is your energy level today?",
    options: [
      { label: "Low", value: 1 },
      { label: "Medium", value: 2 },
      { label: "Good", value: 3 },
      { label: "High", value: 4 },
    ],
  },
  {
    key: "confidence",
    question: "How confident do you feel today?",
    options: [
      { label: "Low", value: 1 },
      { label: "Average", value: 2 },
      { label: "Confident", value: 3 },
      { label: "Very confident", value: 4 },
    ],
  },
  {
    key: "work_type",
    question: "What best describes your work today?",
    options: [
      { label: "Desk", value: "desk" },
      { label: "Mixed movement", value: "mixed" },
      { label: "Physically active", value: "active" },
    ],
  },
  {
    key: "energy_check",
    question: "How is your energy right now?",
    options: [
      { label: "Low", value: 1 },
      { label: "Good", value: 3 },
      { label: "High", value: 4 },
    ],
  },
];

/* ================= COMPONENT ================= */
export default function HealthFitnessTracker({ token, onClose }) {
  const [profile, setProfile] = useState({});
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState("view");
  const [loading, setLoading] = useState(true);
  const [fit, setFit, { loading: fitLoading }] = useTracker("fitness", {});
  const modeSet = useRef(false);

  // Goals
  const [stepGoal, setStepGoal] = useState(8000);
  const [calGoal, setCalGoal] = useState(300);
  const [editStep, setEditStep] = useState(false);
  const [editCal, setEditCal] = useState(false);

  const today = todayKey();
  const slot = getTimeSlot();

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  /* ================= FETCH PROFILE ================= */
  const fetchProfile = useCallback(async () => {
    if (!token) return setLoading(false);

    try {
      const res = await api.get("/api/lifesync/profile");

      const f = res.data.features || {};
      setProfile(f);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Decide mode once both the profile and the server-side fitness flags are loaded
  useEffect(() => {
    if (loading || fitLoading || modeSet.current) return;
    modeSet.current = true;
    const lastTime = Number(fit.lastTime) || 0;
    const slotDone = fit.slots?.[`${slot}_${today}`];
    if (!fit.mainDone) setMode("main");
    else if (!slotDone && Date.now() - lastTime >= 4 * 60 * 60 * 1000)
      setMode("main");
    else setMode("view");
  }, [loading, fitLoading, fit, slot, today]);

  // Goals live in the saved fitness tracker data (they are not model features, so the profile API would drop them)
  useEffect(() => {
    if (fitLoading) return;
    setStepGoal(fit.stepGoal || 8000);
    setCalGoal(fit.calGoal || 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitLoading]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    setCurrent(0);
    setAnswers({});
    setSelected(null);
  }, [mode]);

  /* ================= NEXT ================= */
  const handleNext = async () => {
    if (selected === null) return;

    const q = MAIN_QUESTIONS[current];
    const updated = { ...answers, [q.key]: q.options[selected].value };
    setAnswers(updated);
    setSelected(null);

    if (current < MAIN_QUESTIONS.length - 1) {
      setCurrent(current + 1);
      return;
    }

    const steps = Math.min(
      50000,
      Math.max(2000, Math.round(4000 + (updated.planned_exercise || 0) * 50))
    );

    const payload = {
      steps_count: steps,
      distance_walked_km: Math.min(100, Number((steps * 0.0008).toFixed(2))),
      calories_burned: Math.min(10000, Math.round(steps * 0.04)),
      ...(Number.isFinite(Number(updated.sedentary_hours))
        ? { sedentary_hours: Math.min(24, Math.max(0, Number(updated.sedentary_hours))) }
        : {}),
    };

    await api.post("/api/lifesync/update-profile-partial", payload);

    setProfile((p) => ({ ...p, ...payload }));
    setFit((f) => ({
      ...f,
      mainDone: true,
      lastTime: Date.now(),
      slots: { [`${slot}_${today}`]: true }, // only today's slots are kept
    }));

    setMode("view");
  };

  /* ================= SAVE GOALS ================= */
  const saveStepGoal = async () => {
    setFit((f) => ({ ...f, stepGoal }));
    setEditStep(false);
  };

  const saveCalGoal = async () => {
    setFit((f) => ({ ...f, calGoal }));
    setEditCal(false);
  };

  if (loading || fitLoading || !token) return null;

  const stepProgress = Math.min(
    Math.round(((profile.steps_count || 0) / stepGoal) * 100),
    100
  );
  const calProgress = Math.min(
    Math.round(((profile.calories_burned || 0) / calGoal) * 100),
    100
  );

  const quizPct = Math.round(((current + 1) / MAIN_QUESTIONS.length) * 100);

  /* ================= RENDER ================= */
  return (
    <div
      className="fitness_overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fitness-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="fitness_modal">
        <div className="fitness_header">
          <div className="fitness_header_left">
            <div className="fitness_icon_tile">
              <Activity size={18} strokeWidth={2.2} />
            </div>
            <div>
              <h3 id="fitness-modal-title">Fitness Tracker</h3>
              <span className="fitness_score_badge">
                <Sparkles size={11} />
                Feeds Health Score
              </span>
            </div>
          </div>
          <button
            type="button"
            className="fitness_icon_close"
            onClick={onClose}
            aria-label="Close Fitness Tracker"
          >
            <X size={18} />
          </button>
        </div>

        {mode === "main" && (
          <div className="fitness_quiz">
            <div className="fitness_progress_meta">
              <span className="ls-tabular">
                Question {current + 1} / {MAIN_QUESTIONS.length}
              </span>
              <span className="ls-mono ls-tabular">{quizPct}%</span>
            </div>
            <div className="fitness_progress compact">
              <div style={{ width: `${quizPct}%` }} />
            </div>

            <div className="fitness_question_box">
              <h2>{MAIN_QUESTIONS[current].question}</h2>
            </div>

            <div className="fitness_options" role="radiogroup">
              {MAIN_QUESTIONS[current].options.map((o, i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={selected === i}
                  className={`fitness_option ${selected === i ? "active" : ""}`}
                  onClick={() => setSelected(i)}
                >
                  <span>{o.label}</span>
                  <span className="fitness_radio_dot" aria-hidden="true" />
                </button>
              ))}
            </div>

            <button
              type="button"
              className="fitness_next"
              onClick={handleNext}
              disabled={selected === null}
            >
              {current === MAIN_QUESTIONS.length - 1 ? "Finish" : "Next"}
            </button>
          </div>
        )}

        {mode === "view" && (
          <div className="fitness_dashboard">
            {/* METRICS */}
            <div className="fitness_cards">
              <div className="fitness_card highlight">
                <div className="fitness_card_top">
                  <span className="card_heading">Steps</span>
                  <Footprints size={16} className="card_icon" />
                </div>
                <span className="card_value ls-mono ls-tabular">
                  {profile.steps_count ?? 0}
                </span>
                <span className="card_unit">steps</span>
              </div>

              <div className="fitness_card">
                <div className="fitness_card_top">
                  <span className="card_heading">Distance</span>
                  <Route size={16} className="card_icon" />
                </div>
                <span className="card_value ls-mono ls-tabular">
                  {profile.distance_walked_km ?? 0}
                </span>
                <span className="card_unit">km</span>
              </div>

              <div className="fitness_card">
                <div className="fitness_card_top">
                  <span className="card_heading">Calories</span>
                  <Flame size={16} className="card_icon" />
                </div>
                <span className="card_value ls-mono ls-tabular">
                  {profile.calories_burned ?? 0}
                </span>
                <span className="card_unit">kcal</span>
              </div>
            </div>

            {/* STEP GOAL */}
            <div className="fitness_goal_card">
              <div className="goal_header">
                <span>Daily Step Goal</span>
                <span className="goal_percent ls-mono ls-tabular">
                  {stepProgress}%
                </span>
              </div>

              <div className="fitness_progress">
                <div style={{ width: `${stepProgress}%` }} />
              </div>

              <div className="fitness_goal_edit">
                {editStep ? (
                  <>
                    <input
                      type="number"
                      value={stepGoal}
                      onChange={(e) => setStepGoal(+e.target.value)}
                      aria-label="Daily step goal"
                    />
                    <button type="button" onClick={saveStepGoal}>
                      Save
                    </button>
                  </>
                ) : (
                  <div className="fitness_goal_row">
                    <span className="fitness_goal_target ls-mono ls-tabular">
                      Target: {stepGoal.toLocaleString()} steps
                    </span>
                    <button type="button" onClick={() => setEditStep(true)}>
                      Edit Goal
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* CALORIE GOAL */}
            <div className="fitness_goal_card">
              <div className="goal_header">
                <span>Daily Calorie Goal</span>
                <span className="goal_percent ls-mono ls-tabular">
                  {calProgress}%
                </span>
              </div>

              <div className="fitness_progress">
                <div style={{ width: `${calProgress}%` }} />
              </div>

              <div className="fitness_goal_edit">
                {editCal ? (
                  <>
                    <input
                      type="number"
                      value={calGoal}
                      onChange={(e) => setCalGoal(+e.target.value)}
                      aria-label="Daily calorie goal"
                    />
                    <button type="button" onClick={saveCalGoal}>
                      Save
                    </button>
                  </>
                ) : (
                  <div className="fitness_goal_row">
                    <span className="fitness_goal_target ls-mono ls-tabular">
                      Target: {calGoal} kcal
                    </span>
                    <button type="button" onClick={() => setEditCal(true)}>
                      Edit Goal
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* STATUS */}
            <div className="fitness_status">
              <CheckCircle2 size={20} className="status_icon" />
              <div>
                <strong>{slot} check-in completed</strong>
                <p>Come back later for the next activity update.</p>
              </div>
            </div>
          </div>
        )}

        <div className="fitness_footer">
          {mode === "view" && (
            <button
              type="button"
              className="ls-btn ls-btn-secondary"
              onClick={() => setMode("main")}
            >
              Log New Activity
            </button>
          )}
          <button type="button" className="fitness_close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
