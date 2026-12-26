import { useState, useEffect } from "react";
import { AlertCircle, CheckCircle2, ShieldAlert, Sparkles, X } from "lucide-react";
import api from "../api/client";
import "../styles/Mind.css";

/* ================= QUESTION DATA ================= */

function q(key, question, labels) {
  return {
    key,
    question,
    mind_modal_options: labels.map((l, i) => ({
      label: l,
      value: [20, 40, 70, 100][i],
    })),
  };
}

const TESTS = {
  sentiment: {
    title: "Sentiment Analysis",
    invert: true,
    questions: [
      q("mood_balance", "How emotionally balanced did you feel today?", [
        "Very unstable",
        "Slightly unstable",
        "Mostly stable",
        "Very stable",
      ]),
      q("negative_emotions", "How often did negative emotions arise?", [
        "Rarely",
        "Sometimes",
        "Often",
        "Almost always",
      ]),
      q("calmness", "How calm was your mind today?", [
        "Not calm",
        "Slightly calm",
        "Calm",
        "Very calm",
      ]),
      q("reactivity", "How reactive was your mood?", [
        "Very reactive",
        "Reactive",
        "Mild",
        "Stable",
      ]),
      q("optimism", "How optimistic did you feel?", [
        "Hopeless",
        "Neutral",
        "Hopeful",
        "Very optimistic",
      ]),
      q("drain", "How emotionally drained were you?", [
        "Empty",
        "Low",
        "Fine",
        "Energized",
      ]),
      q("control", "How well did you regulate emotions?", [
        "Poor",
        "Average",
        "Good",
        "Excellent",
      ]),
      q("swings", "How frequent were mood swings?", [
        "Constant",
        "Frequent",
        "Occasional",
        "Rare",
      ]),
      q("peace", "How peaceful did your mind feel?", [
        "Disturbed",
        "Unsettled",
        "Peaceful",
        "Very peaceful",
      ]),
      q("stability", "Overall mood stability?", [
        "Very unstable",
        "Mixed",
        "Stable",
        "Very stable",
      ]),
    ],
  },

  depression: {
    title: "Depression Screening (PHQ-9)",
    questions: [
      q("interest", "Loss of interest in activities?", [
        "None",
        "Mild",
        "Significant",
        "Complete",
      ]),
      q("sadness", "Feeling down or hopeless?", [
        "Rarely",
        "Sometimes",
        "Often",
        "Almost always",
      ]),
      q("sleep", "Sleep problems?", [
        "None",
        "Mild",
        "Frequent",
        "Severe",
      ]),
      q("energy", "Low energy levels?", [
        "Energetic",
        "Normal",
        "Low",
        "Exhausted",
      ]),
      q("appetite", "Changes in appetite?", [
        "Normal",
        "Slight change",
        "Reduced",
        "Lost",
      ]),
      q("self_worth", "Feeling worthless?", [
        "Never",
        "Sometimes",
        "Often",
        "Always",
      ]),
      q("focus", "Difficulty concentrating?", [
        "Focused",
        "Mild",
        "Often",
        "Unable",
      ]),
      q("slowness", "Feeling slowed down?", [
        "No",
        "Slight",
        "Often",
        "Constant",
      ]),
      q("hopeless", "Hopeless thoughts?", [
        "None",
        "Rare",
        "Frequent",
        "Constant",
      ]),
      q("burden", "Life feels heavy?", [
        "Light",
        "Manageable",
        "Heavy",
        "Unbearable",
      ]),
    ],
  },

  anxiety: {
    title: "Anxiety Test (GAD-7)",
    questions: [
      q("nervous", "Feeling nervous?", [
        "Calm",
        "Slight",
        "Frequent",
        "Constant",
      ]),
      q("worry_control", "Unable to stop worrying?", [
        "No",
        "Sometimes",
        "Often",
        "Always",
      ]),
      q("excessive", "Worrying too much?", [
        "Rarely",
        "Sometimes",
        "Often",
        "Constant",
      ]),
      q("relax", "Difficulty relaxing?", [
        "Easy",
        "Mild",
        "Hard",
        "Impossible",
      ]),
      q("restless", "Feeling restless?", [
        "Calm",
        "Slight",
        "Often",
        "Constant",
      ]),
      q("irritable", "Easily irritated?", [
        "No",
        "Sometimes",
        "Often",
        "Always",
      ]),
      q("fear", "Fear something bad will happen?", [
        "No",
        "Slight",
        "Often",
        "Constant",
      ]),
      q("physical", "Physical anxiety symptoms?", [
        "None",
        "Mild",
        "Frequent",
        "Severe",
      ]),
      q("sleep", "Anxiety affects sleep?", [
        "No",
        "Slight",
        "Often",
        "Severe",
      ]),
      q("avoid", "Avoid situations due to fear?", [
        "Never",
        "Sometimes",
        "Often",
        "Always",
      ]),
    ],
  },

  stress: {
    title: "Stress & Burnout Assessment",
    questions: [
      q("overwhelmed", "Feeling overwhelmed?", [
        "Relaxed",
        "Busy",
        "Stressed",
        "Burned out",
      ]),
      q("mental", "Mental fatigue?", [
        "Fresh",
        "Mild",
        "Heavy",
        "Exhausted",
      ]),
      q("pressure", "Pressure to perform?", [
        "None",
        "Some",
        "High",
        "Extreme",
      ]),
      q("relax", "Unable to relax?", [
        "Easy",
        "Sometimes",
        "Often",
        "Never",
      ]),
      q("emotional", "Emotionally drained?", [
        "No",
        "Slight",
        "Often",
        "Empty",
      ]),
      q("physical", "Physically tired?", [
        "Energetic",
        "Normal",
        "Tired",
        "Exhausted",
      ]),
      q("burnout", "Feeling burned out?", [
        "No",
        "Mild",
        "Often",
        "Completely",
      ]),
      q("control", "Loss of control?", [
        "In control",
        "Sometimes",
        "Often",
        "None",
      ]),
      q("irritable", "Stress irritability?", [
        "Calm",
        "Sometimes",
        "Often",
        "Always",
      ]),
      q("sleep", "Stress affects sleep?", [
        "No",
        "Slight",
        "Often",
        "Severe",
      ]),
    ],
  },

  trauma: {
    title: "Childhood Trauma (ACE)",
    questions: [
      q("unsafe", "Felt unsafe at home?", [
        "Safe",
        "Rare",
        "Often",
        "Constant",
      ]),
      q("neglect", "Emotionally neglected?", [
        "Never",
        "Sometimes",
        "Often",
        "Always",
      ]),
      q("verbal", "Verbal abuse?", [
        "Never",
        "Rare",
        "Often",
        "Constant",
      ]),
      q("physical", "Physical punishment?", [
        "Never",
        "Rare",
        "Often",
        "Severe",
      ]),
      q("fear", "Lived in fear?", [
        "No",
        "Mild",
        "Often",
        "Constant",
      ]),
      q("support", "Lacked support?", [
        "Supported",
        "Sometimes",
        "Rare",
        "Never",
      ]),
      q("violence", "Witnessed violence?", [
        "No",
        "Rare",
        "Often",
        "Frequent",
      ]),
      q("unwanted", "Felt unwanted?", [
        "Never",
        "Rare",
        "Often",
        "Always",
      ]),
      q("trigger", "Triggered by memories?", [
        "No",
        "Slight",
        "Often",
        "Strong",
      ]),
      q("impact", "Affects adult life?", [
        "No",
        "Mild",
        "Moderate",
        "Severe",
      ]),
    ],
  },
};

// Severity-style tests (higher = worse) map onto the model's Mind features.
// Sentiment is not saved: its answers mix positive and negative wording, so no feature matches.
const FEATURE_BY_TEST = {
  depression: "depression_score",
  anxiety: "anxiety_score",
  stress: "stress_score",
  trauma: "childhood_trauma_score",
};

/* ================= COMPONENT ================= */

export default function MentalHealthTestModal({ open, testKey, onClose }) {
  const test = testKey ? TESTS[testKey] : null;

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [score, setScore] = useState(null);
  const [saveState, setSaveState] = useState(""); // "", "saved", "failed"

  /* Reset when opened */
  useEffect(() => {
    if (open) {
      setIndex(0);
      setAnswers([]);
      setScore(null);
      setSaveState("");
    }
  }, [open, testKey]);

  /* Escape key close */
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !test) return null;

  const feedsScore = Boolean(FEATURE_BY_TEST[testKey]);
  const progressPct = Math.round(((index + 1) / test.questions.length) * 100);

  const answer = (value) => {
    const next = [...answers, value];

    if (index < test.questions.length - 1) {
      setAnswers(next);
      setIndex(index + 1);
    } else {
      const avg = Math.round(next.reduce((a, b) => a + b, 0) / next.length);
      const result = test.invert ? 100 - avg : avg;
      setScore(result);
      const feature = FEATURE_BY_TEST[testKey];
      if (feature) {
        api
          .post("/api/lifesync/update-profile-partial", { [feature]: result })
          .then(() => setSaveState("saved"))
          .catch(() => setSaveState("failed"));
      }
    }
  };

  return (
    <div
      className="mind_modal_overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mind-test-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mind_modal_container">
        <div className="mind_modal_header">
          <div>
            <span
              className={`mind_badge ${feedsScore ? "feeds" : "subtle"}`}
            >
              {feedsScore ? (
                <>
                  <Sparkles size={11} /> Feeds Mind Score
                </>
              ) : (
                "Shown only (not scored)"
              )}
            </span>
            <h3 id="mind-test-title">{test.title}</h3>
          </div>
          <button
            type="button"
            className="mind_modal_close_icon"
            onClick={onClose}
            aria-label="Close screening modal"
          >
            <X size={18} />
          </button>
        </div>

        {score === null ? (
          <>
            <div className="mind_quiz_progress_wrap">
              <div className="mind_quiz_progress_meta">
                <span className="ls-tabular">
                  Question {index + 1} / {test.questions.length}
                </span>
                <span className="ls-mono ls-tabular">{progressPct}%</span>
              </div>
              <div className="mind_quiz_progress_bar">
                <div style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <p className="mind_modal_question">
              {test.questions[index].question}
            </p>

            <div className="mind_modal_options" role="radiogroup">
              {test.questions[index].mind_modal_options.map((o, i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked="false"
                  onClick={() => answer(o.value)}
                >
                  <span className="mind_opt_index ls-mono">{i + 1}</span>
                  <span className="mind_opt_label">{o.label}</span>
                </button>
              ))}
            </div>

            <div className="mind_modal_footer">
              <button
                type="button"
                className="mind_btn ghost"
                onClick={onClose}
              >
                Exit
              </button>
            </div>
          </>
        ) : (
          <div className="mind_result_view">
            <p className="mind_result_label">Your Score</p>
            <div className="mind_modal_score ls-mono ls-tabular">{score}%</div>

            {saveState === "saved" && (
              <div className="mind_save_banner success">
                <CheckCircle2 size={16} />
                <span>Saved. Your Mind score has been updated.</span>
              </div>
            )}

            {saveState === "failed" && (
              <div className="mind_save_banner error">
                <AlertCircle size={16} />
                <span>Could not save this result. Try again later.</span>
              </div>
            )}

            {!feedsScore && (
              <div className="mind_save_banner neutral">
                <span>
                  This result is shown only; it is not added to your score.
                </span>
              </div>
            )}

            <div className="mind_crisis_note">
              <ShieldAlert size={16} className="mind_crisis_icon" />
              <p>
                <strong>Self-reflection only:</strong> This screening is not a
                medical diagnosis. If you are experiencing distress or thoughts
                of self-harm, please reach out to a licensed professional or
                local crisis helpline (call or text <strong>988</strong> in the
                US/Canada, or your local emergency number).
              </p>
            </div>

            <div className="mind_modal_footer center">
              <button
                type="button"
                className="mind_btn primary"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
