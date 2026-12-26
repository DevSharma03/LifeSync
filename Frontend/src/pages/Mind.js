import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Brain, Sparkles, Wind, ArrowUpRight } from "lucide-react";
import "../styles/Mind.css";
import MentalHealthTestModal from "../components/MentalHealthTestModal";
import EmotionalPlanModal from "../components/EmotionalPlanModal";

import imgBreathing from "../assets/mind_breathingExercise.png";
import imgMeditation from "../assets/mind_meditation.png";
import imgSleep from "../assets/mind_sleep.png";
import imgGratitude from "../assets/mind_gratitudeJournaling.png";
import imgSentiment from "../assets/mind_sentimentalAnalysis.png";
import imgAnxiety from "../assets/mind_anxiety.png";
import imgBurnout from "../assets/mind_stess&burnout.png";
import imgDepression from "../assets/mind_depression.png";
import imgTrauma from "../assets/mind_childhoodTrauma.png";

const GUIDED_RITUALS = [
  {
    id: "breathing",
    shortLabel: "4-7-8 Breathing",
    title: "Breathing Exercises",
    description: "5-minute paced inhale, hold, and exhale timer with 7-day practice streak.",
    image: imgBreathing,
    tone: "blush",
    badge: "Guided Practice",
    target: "Breathing Exercises",
  },
  {
    id: "meditation",
    shortLabel: "Guided Meditation",
    title: "Meditation",
    description: "5-minute mindful sit with calming prompts to quiet racing thoughts.",
    image: imgMeditation,
    tone: "beige",
    badge: "Guided Practice",
    target: "Meditation",
  },
  {
    id: "sleep",
    shortLabel: "Wind-Down Orb",
    title: "Mood-Based Sleep",
    description: "Low-stimulus ambient breathing orb to decompress before bed.",
    image: imgSleep,
    tone: "sky",
    badge: "Guided Practice",
    target: "Mood-Based Sleep",
  },
  {
    id: "gratitude",
    shortLabel: "Gratitude Journal",
    title: "Gratitude Journaling",
    description: "Server-saved private reflections & mood tags (0% score penalty).",
    image: imgGratitude,
    tone: "papaya",
    badge: "Saved Only · Account Synced",
    target: "Gratitude Journaling",
  },
];

const SCREENING_QUIZZES = [
  {
    id: "sentiment",
    shortLabel: "Daily Sentiment Pulse",
    title: "Sentiment Analysis",
    description: "10 quick prompts to check today's emotional balance without affecting your score.",
    image: imgSentiment,
    tone: "cornsilk",
    badge: "Shown Only · 0% Penalty",
    scored: false,
    target: "sentiment",
  },
  {
    id: "depression",
    shortLabel: "Mood Check (PHQ-9)",
    title: "Depression Screening (PHQ-9)",
    description: "Reflect on mood, energy, and interest levels over recent days.",
    image: imgDepression,
    tone: "alabaster",
    badge: "Feeds Mind Score",
    scored: true,
    target: "depression",
  },
  {
    id: "anxiety",
    shortLabel: "Anxiety Check (GAD-7)",
    title: "Anxiety Test (GAD-7)",
    description: "Assess worry intensity, restlessness, and physical tension patterns.",
    image: imgAnxiety,
    tone: "blush",
    badge: "Feeds Mind Score",
    scored: true,
    target: "anxiety",
  },
  {
    id: "stress",
    shortLabel: "Stress & Burnout",
    title: "Stress & Burnout Assessment",
    description: "Measure mental fatigue, workload pressure, and recovery boundaries.",
    image: imgBurnout,
    tone: "papaya",
    badge: "Feeds Mind Score",
    scored: true,
    target: "stress",
  },
  {
    id: "trauma",
    shortLabel: "Inner Healing (ACE)",
    title: "Childhood Trauma (ACE)",
    description: "Understand how early life experiences shape present emotional load.",
    image: imgTrauma,
    tone: "linen",
    badge: "Feeds Mind Score",
    scored: true,
    target: "trauma",
  },
];

export default function MoodDetectionContent() {
  const [activeTest, setActiveTest] = useState(null);
  const [activePlan, setActivePlan] = useState(null);

  /* Instant 1-Tap 4-7-8 Breath Pacer Strip */
  const [breathActive, setBreathActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState("Inhale · 4s");

  useEffect(() => {
    if (!breathActive) return undefined;
    let step = 0;
    const phases = [
      { label: "Inhale · 4s", ms: 4000 },
      { label: "Hold · 7s", ms: 7000 },
      { label: "Exhale · 8s", ms: 8000 },
    ];
    let timeoutId;
    const tick = () => {
      setBreathPhase(phases[step].label);
      const delay = phases[step].ms;
      step = (step + 1) % phases.length;
      timeoutId = window.setTimeout(tick, delay);
    };
    tick();
    return () => window.clearTimeout(timeoutId);
  }, [breathActive]);

  return (
    <div className="mind_container">
      <main className="mind_main">
        {/* ===== Header ===== */}
        <header className="mind_header_bar">
          <div>
            <div className="mind_title_row">
              <h1 className="mind_main_title">Mind &amp; Emotional Care Studio</h1>
              <span className="mind_pillar_badge">
                <Brain size={14} strokeWidth={2.2} />
                <span>9 Illustrated Tools</span>
              </span>
            </div>
            <p className="mind_subtitle">
              Guided calm rituals &amp; server-saved gratitude journaling (0% penalty) alongside
              structured mental wellness screenings.
            </p>
          </div>

          <Link to="/ai" className="ls-btn ls-btn-primary">
            <Sparkles size={15} aria-hidden="true" />
            <span>Talk to Aura Coach</span>
          </Link>
        </header>

        {/* ===== Slim Instant 4-7-8 Breath Pacer Strip (No Modal Needed for Quick Reset) ===== */}
        <section className="mind_quick_pacer ls-stagger-item" aria-label="Quick 4-7-8 breath pacer">
          <div className="mind_pacer_left">
            <div className={`mind_pacer_orb ${breathActive ? "ls-breathing-active" : ""}`}>
              <Wind size={18} />
            </div>
            <div>
              <h2 className="mind_pacer_title">Instant 4-7-8 Nervous System Reset</h2>
              <p className="mind_pacer_sub">
                {breathActive
                  ? "Follow the live rhythm pill on the right — breathe gently through your nose."
                  : "Need a 20-second calm anchor right now? Tap Start Pacer for an inline 4-7-8 guide."}
              </p>
            </div>
          </div>

          <div className="mind_pacer_right">
            {breathActive && (
              <span className="mind_breath_phase ls-mono">{breathPhase}</span>
            )}
            <button
              type="button"
              onClick={() => setBreathActive((b) => !b)}
              className="ls-btn ls-btn-sage"
            >
              {breathActive ? "Stop Pacer" : "Start Pacer"}
            </button>
          </div>
        </section>

        {/* ===== Section 1: 4 Guided Calm Rituals & Gratitude Journal (Each Shown Once!) ===== */}
        <section className="mind_section">
          <div className="mind_section_head_row">
            <div>
              <h2 className="mind_section_title">Guided Calm Rituals &amp; Private Journal</h2>
              <p className="mind_section_note">
                Saved to your account for reflection &amp; streaks — never penalizes your Mind score.
              </p>
            </div>
            <span className="ls-badge ls-badge-blush">4 Ritual Studios</span>
          </div>

          <div className="mind_grid_4">
            {GUIDED_RITUALS.map((mod) => (
              <article key={mod.id} className="mind_ill_card ls-stagger-item">
                <button
                  type="button"
                  className="mind_ill_card_btn"
                  onClick={() => setActivePlan(mod.target)}
                >
                  <div className={`mind_ill_art tone-${mod.tone}`}>
                    <img src={mod.image} alt={mod.title} />
                  </div>
                  <div className="mind_ill_meta">
                    <span className="mind_badge subtle">{mod.badge}</span>
                    <h3 className="mind_ill_title">{mod.shortLabel}</h3>
                    <p className="mind_ill_desc">{mod.description}</p>
                  </div>
                  <span className="mind_card_cta">
                    <span>Open Studio</span>
                    <ArrowUpRight size={14} />
                  </span>
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* ===== Section 2: 5 Emotional & Clinical Check-Ins (Each Shown Once!) ===== */}
        <section className="mind_section">
          <div className="mind_section_head_row">
            <div>
              <h2 className="mind_section_title">Emotional &amp; Wellness Screenings</h2>
              <p className="mind_section_note">
                Daily Sentiment is shown only; PHQ-9, GAD-7, Stress &amp; ACE update your Mind score.
              </p>
            </div>
            <span className="ls-badge">5 Check-Ins</span>
          </div>

          <div className="mind_illustrated_grid">
            {SCREENING_QUIZZES.map((mod) => (
              <article key={mod.id} className="mind_ill_card ls-stagger-item">
                <button
                  type="button"
                  className="mind_ill_card_btn"
                  onClick={() => setActiveTest(mod.target)}
                >
                  <div className={`mind_ill_art tone-${mod.tone}`}>
                    <img src={mod.image} alt={mod.title} />
                  </div>
                  <div className="mind_ill_meta">
                    <span className={`mind_badge ${mod.scored ? "feeds" : "subtle"}`}>
                      {mod.scored && <Sparkles size={11} />}
                      {mod.badge}
                    </span>
                    <h3 className="mind_ill_title">{mod.shortLabel}</h3>
                    <p className="mind_ill_desc">{mod.description}</p>
                  </div>
                  <span className="mind_card_cta">
                    <span>Start Check-In</span>
                    <ArrowUpRight size={14} />
                  </span>
                </button>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* ===== Modals ===== */}
      <EmotionalPlanModal
        open={!!activePlan}
        plan={activePlan}
        onClose={() => setActivePlan(null)}
      />

      <MentalHealthTestModal
        open={!!activeTest}
        testKey={activeTest}
        onClose={() => setActiveTest(null)}
      />
    </div>
  );
}
