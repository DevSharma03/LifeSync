import React, { useEffect, useState, useCallback } from "react";
import { Activity, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { ThemeSwitcher } from "../context/ThemeContext";
import "../styles/questionnaire.css";
import CompletionPage from "./CompletionPage";

/**
 * IMPORTANT:
 * Keys MUST match FastAPI schema exactly
 */
const questions = [
  // HEALTH (5)
  {
    key: "sleep_quality",
    pillar: "Health",
    pillarColor: "var(--pillar-health)",
    pillarSoft: "var(--pillar-health-soft)",
    question: "How good is your sleep on most days?",
    options: [
      { label: "Very poor", value: 20 },
      { label: "Below average", value: 40 },
      { label: "Good", value: 70 },
      { label: "Excellent", value: 100 },
    ],
  },
  {
    key: "physical_activity_consistency",
    pillar: "Health",
    pillarColor: "var(--pillar-health)",
    pillarSoft: "var(--pillar-health-soft)",
    question: "How regularly do you exercise or stay physically active?",
    options: [
      { label: "Rarely", value: 20 },
      { label: "Sometimes", value: 40 },
      { label: "Regularly", value: 70 },
      { label: "Very consistent", value: 100 },
    ],
  },
  {
    key: "diet_quality",
    pillar: "Health",
    pillarColor: "var(--pillar-health)",
    pillarSoft: "var(--pillar-health-soft)",
    question: "How healthy and balanced is your daily diet?",
    options: [
      { label: "Poor", value: 20 },
      { label: "Average", value: 40 },
      { label: "Healthy", value: 70 },
      { label: "Very clean", value: 100 },
    ],
  },
  {
    key: "daily_energy_level",
    pillar: "Health",
    pillarColor: "var(--pillar-health)",
    pillarSoft: "var(--pillar-health-soft)",
    question: "How energetic do you feel throughout the day?",
    options: [
      { label: "Very low", value: 20 },
      { label: "Low", value: 40 },
      { label: "Good", value: 70 },
      { label: "High", value: 100 },
    ],
  },
  {
    key: "sedentary_level",
    pillar: "Health",
    pillarColor: "var(--pillar-health)",
    pillarSoft: "var(--pillar-health-soft)",
    question: "How much time do you spend sitting or inactive daily?",
    options: [
      { label: "Very active", value: 20 },
      { label: "Moderately active", value: 40 },
      { label: "Mostly sitting", value: 70 },
      { label: "Very sedentary", value: 100 },
    ],
  },

  // MIND & EMOTIONAL (5)
  {
    key: "stress_level",
    pillar: "Mind & Emotional",
    pillarColor: "var(--pillar-mind)",
    pillarSoft: "var(--pillar-mind-soft)",
    question: "How stressed do you usually feel?",
    options: [
      { label: "Very calm", value: 20 },
      { label: "Mild stress", value: 40 },
      { label: "High stress", value: 70 },
      { label: "Extremely stressed", value: 100 },
    ],
  },
  {
    key: "anxiety_level",
    pillar: "Mind & Emotional",
    pillarColor: "var(--pillar-mind)",
    pillarSoft: "var(--pillar-mind-soft)",
    question: "How often do you feel anxious or worried?",
    options: [
      { label: "Rarely", value: 20 },
      { label: "Sometimes", value: 40 },
      { label: "Often", value: 70 },
      { label: "Constantly", value: 100 },
    ],
  },
  {
    key: "mood_stability",
    pillar: "Mind & Emotional",
    pillarColor: "var(--pillar-mind)",
    pillarSoft: "var(--pillar-mind-soft)",
    question: "How stable is your mood day to day?",
    options: [
      { label: "Very unstable", value: 20 },
      { label: "Somewhat unstable", value: 40 },
      { label: "Stable", value: 70 },
      { label: "Very stable", value: 100 },
    ],
  },
  {
    key: "mindfulness_habit",
    pillar: "Mind & Emotional",
    pillarColor: "var(--pillar-mind)",
    pillarSoft: "var(--pillar-mind-soft)",
    question: "How consistent are you with meditation or relaxation practices?",
    options: [
      { label: "Never", value: 20 },
      { label: "Occasionally", value: 40 },
      { label: "Regularly", value: 70 },
      { label: "Daily", value: 100 },
    ],
  },
  {
    key: "social_support",
    pillar: "Mind & Emotional",
    pillarColor: "var(--pillar-mind)",
    pillarSoft: "var(--pillar-mind-soft)",
    question: "How supported do you feel by family or friends?",
    options: [
      { label: "Very unsupported", value: 20 },
      { label: "Some support", value: 40 },
      { label: "Well supported", value: 70 },
      { label: "Very strong support", value: 100 },
    ],
  },

  // PRODUCTIVITY (3)
  {
    key: "focus_ability",
    pillar: "Productivity",
    pillarColor: "var(--pillar-productivity)",
    pillarSoft: "var(--pillar-productivity-soft)",
    question: "How well can you focus on important tasks?",
    options: [
      { label: "Very poor", value: 20 },
      { label: "Low", value: 40 },
      { label: "Good", value: 70 },
      { label: "Excellent", value: 100 },
    ],
  },
  {
    key: "task_completion_reliability",
    pillar: "Productivity",
    pillarColor: "var(--pillar-productivity)",
    pillarSoft: "var(--pillar-productivity-soft)",
    question: "How often do you complete tasks you plan?",
    options: [
      { label: "Rarely", value: 20 },
      { label: "Sometimes", value: 40 },
      { label: "Mostly", value: 70 },
      { label: "Almost always", value: 100 },
    ],
  },
  {
    key: "distraction_level",
    pillar: "Productivity",
    pillarColor: "var(--pillar-productivity)",
    pillarSoft: "var(--pillar-productivity-soft)",
    question: "How easily do distractions pull you away from work?",
    options: [
      { label: "Rarely distracted", value: 20 },
      { label: "Sometimes", value: 40 },
      { label: "Often", value: 70 },
      { label: "Constantly distracted", value: 100 },
    ],
  },

  // FINANCE (2)
  {
    key: "financial_discipline",
    pillar: "Finance",
    pillarColor: "var(--pillar-finance)",
    pillarSoft: "var(--pillar-finance-soft)",
    question: "How well do you manage and track your expenses?",
    options: [
      { label: "Very poor", value: 20 },
      { label: "Somewhat", value: 40 },
      { label: "Good", value: 70 },
      { label: "Excellent", value: 100 },
    ],
  },
  {
    key: "financial_stress",
    pillar: "Finance",
    pillarColor: "var(--pillar-finance)",
    pillarSoft: "var(--pillar-finance-soft)",
    question: "How stressed do you feel about money?",
    options: [
      { label: "Not stressed", value: 20 },
      { label: "Mild stress", value: 40 },
      { label: "High stress", value: 70 },
      { label: "Extreme stress", value: 100 },
    ],
  },
];

const PILLAR_STAGES = [
  { name: "Health", match: "Health", range: [0, 4], tone: "health" },
  { name: "Mind", match: "Mind & Emotional", range: [5, 9], tone: "mind" },
  { name: "Focus", match: "Productivity", range: [10, 12], tone: "productivity" },
  { name: "Finance", match: "Finance", range: [13, 14], tone: "finance" },
];

export default function QuestionsPage() {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState({});
  const [completed, setCompleted] = useState(false);

  const q = questions[current];
  const progress = Math.round(((current + 1) / questions.length) * 100);

  const handleNext = useCallback(() => {
    if (selected === null) return;

    const currentQ = questions[current];
    const nextAnswers = {
      ...answers,
      [currentQ.key]: currentQ.options[selected].value,
    };
    setAnswers(nextAnswers);

    if (current === questions.length - 1) {
      setCompleted(true);
    } else {
      const nextIndex = current + 1;
      const prevSavedVal = nextAnswers[questions[nextIndex].key];
      const prevIdx =
        prevSavedVal !== undefined
          ? questions[nextIndex].options.findIndex((o) => o.value === prevSavedVal)
          : -1;
      setCurrent(nextIndex);
      setSelected(prevIdx >= 0 ? prevIdx : null);
    }
  }, [selected, current, answers]);

  const handleBack = () => {
    if (current === 0) return;
    const prevIndex = current - 1;
    const prevSavedVal = answers[questions[prevIndex].key];
    const prevIdx =
      prevSavedVal !== undefined
        ? questions[prevIndex].options.findIndex((o) => o.value === prevSavedVal)
        : -1;
    setCurrent(prevIndex);
    setSelected(prevIdx >= 0 ? prevIdx : null);
  };

  useEffect(() => {
    if (completed) return;
    const onKeyDown = (e) => {
      if (e.key >= "1" && e.key <= "4") {
        const idx = Number(e.key) - 1;
        if (idx < q.options.length) {
          setSelected(idx);
        }
      } else if (e.key === "Enter" && selected !== null) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [completed, q.options.length, selected, handleNext]);

  if (completed) {
    return <CompletionPage answers={answers} />;
  }

  return (
    <div className="questionnaire-container">
      <header className="q-topbar">
        <div className="q-brand">
          <span className="q-brand-mark" aria-hidden="true">
            <Activity size={17} strokeWidth={2.2} />
          </span>
          <span className="q-brand-name">LifeSync</span>
          <span className="q-brand-pill ls-mono">Check-In</span>
        </div>

        <div className="q-topbar-right">
          <span className="q-step-counter ls-mono ls-tabular">
            {String(current + 1).padStart(2, "0")} / {String(questions.length).padStart(2, "0")}
          </span>
          <ThemeSwitcher compact showLabel={false} />
        </div>
      </header>

      <div className="q-progress-shell">
        <div className="q-pillar-stepper" aria-hidden="true">
          {PILLAR_STAGES.map((stage) => {
            const isCurrent = q.pillar === stage.match;
            const isDone = current > stage.range[1];
            return (
              <span
                key={stage.name}
                className={`q-stage-chip tone-${stage.tone} ${isCurrent ? "is-current" : ""} ${
                  isDone ? "is-done" : ""
                }`}
              >
                {isDone && <Check size={12} />}
                <span>{stage.name}</span>
              </span>
            );
          })}
        </div>

        <div
          className="progress-bar"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="progress-fill"
            style={{ width: `${progress}%`, background: q.pillarColor }}
          />
        </div>
      </div>

      <main className="q-stage">
        <div
          key={q.key}
          className="question-box"
          style={{ "--q-color": q.pillarColor, "--q-soft": q.pillarSoft }}
        >
          <div className="q-box-top">
            <span
              className="q-pillar-badge"
              style={{ background: q.pillarSoft, color: q.pillarColor }}
            >
              {q.pillar}
            </span>
            <span className="q-pct-label ls-mono ls-tabular">{progress}%</span>
          </div>

          <h2>{q.question}</h2>

          <div className="options" role="radiogroup" aria-label={q.question}>
            {q.options.map((option, index) => {
              const isSelected = selected === index;
              return (
                <button
                  key={option.label}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`option-btn ${isSelected ? "selected" : ""}`}
                  onClick={() => setSelected(index)}
                >
                  <span className="option-key ls-mono" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="option-label">{option.label}</span>
                  <span className="option-check" aria-hidden="true">
                    {isSelected && <Check size={16} />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="q-actions">
            <button
              type="button"
              className="ls-btn ls-btn-secondary q-back-btn"
              onClick={handleBack}
              disabled={current === 0}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back</span>
            </button>

            <button
              type="button"
              className="ls-btn ls-btn-primary next-btn"
              onClick={handleNext}
              disabled={selected === null}
            >
              <span>{current === questions.length - 1 ? "Finish Check-In" : "Next"}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          <p className="q-hint">Keyboard tip: Press 1–4 to pick an option, Enter to continue</p>
        </div>
      </main>
    </div>
  );
}
