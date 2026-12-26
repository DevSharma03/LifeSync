import React, { useEffect, useState, useCallback } from "react";
import {
  Activity,
  CalendarHeart,
  Droplets,
  HeartPulse,
  Minus,
  Plus,
  Sparkles,
  Utensils,
  ArrowUpRight,
  Flame,
  Footprints,
} from "lucide-react";
import api from "../api/client";
import "../styles/Health.css";

import HealthDailyMealPlanner from "../components/HealthDailyMealPlanner";
import HealthFitnessTracker from "../components/HealthFitnessTracker";
import MenstrualCycleTracker from "../components/MenstrualCycleTracker";
import SleepCycleTracker from "../components/SleepCycleTracker";
import imgSleep from "../assets/mind_sleep.png";

/* ================= UTIL ================= */
const todayKey = () => new Date().toISOString().split("T")[0];

/* ================= CONSTANTS ================= */
const GLASS_LITERS = 0.5;
const DAILY_GLASS_GOAL = 10;
const STEP_GOAL = 10000;

const HEALTH_TABS = [
  { id: "all", label: "All Studios" },
  { id: "sleep", label: "Sleep" },
  { id: "fitness", label: "Fitness" },
  { id: "hydration", label: "Hydration" },
  { id: "meals", label: "Meals" },
  { id: "cycle", label: "Cycle" },
];

export default function Health() {
  const token = localStorage.getItem("token");

  const [activeTab, setActiveTab] = useState("all");
  const [syncedJustNow, setSyncedJustNow] = useState(false);

  /* ================= MODALS ================= */
  const [showMealModal, setShowMealModal] = useState(false);
  const [showFitnessModal, setShowFitnessModal] = useState(false);
  const [showMenstrualModal, setShowMenstrualModal] = useState(false);
  const [showSleepModal, setShowSleepModal] = useState(false);

  /* ================= LIVE PROFILE TELEMETRY ================= */
  const [healthScore, setHealthScore] = useState(null);
  const [waterLiters, setWaterLiters] = useState(0);
  const [sleepHours, setSleepHours] = useState(null);
  const [stepsCount, setStepsCount] = useState(0);
  const [caloriesBurned, setCaloriesBurned] = useState(0);
  const [exerciseDays, setExerciseDays] = useState(0);

  const glassesDrank = Math.round(waterLiters / GLASS_LITERS);
  const dailyGoalLiters = DAILY_GLASS_GOAL * GLASS_LITERS;
  const hydrationPct = Math.min(Math.round((waterLiters / dailyGoalLiters) * 100), 100);
  const stepsPct = Math.min(100, Math.round((stepsCount / STEP_GOAL) * 100));

  /* ================= FETCH PROFILE & SCORE ================= */
  const fetchTelemetry = useCallback(async () => {
    if (!token) return;
    try {
      const [profRes, dashRes] = await Promise.all([
        api.get("/api/lifesync/profile"),
        api.get("/api/lifesync/dashboard").catch(() => ({ data: {} })),
      ]);
      const f = profRes.data?.features || {};
      setWaterLiters(Number(f.water_intake_liters) || 0);
      setSleepHours(f.sleep_hours !== undefined ? Number(f.sleep_hours) : null);
      setStepsCount(Math.round(Number(f.steps_count) || 0));
      setCaloriesBurned(Math.round(Number(f.calories_burned) || 0));
      setExerciseDays(Number(f.exercise_days_per_week) || 0);
      if (dashRes.data?.scores?.health_score !== undefined) {
        setHealthScore(Math.round(dashRes.data.scores.health_score));
      }
    } catch (err) {
      console.error("Health telemetry fetch error:", err);
    }
  }, [token]);

  /* ================= DAILY HYDRATION RESET ================= */
  useEffect(() => {
    if (!token) return;
    const today = todayKey();
    const lastReset = localStorage.getItem("hydration_last_reset");
    if (lastReset === today) return;

    const resetHydration = async () => {
      try {
        await api.post("/api/lifesync/update-profile-partial", {
          water_intake_liters: 0,
        });
        setWaterLiters(0);
        localStorage.setItem("hydration_last_reset", today);
      } catch (err) {
        console.error("Hydration reset failed:", err);
      }
    };

    resetHydration();
  }, [token]);

  useEffect(() => {
    fetchTelemetry();
  }, [fetchTelemetry]);

  const handleManualSync = async () => {
    await fetchTelemetry();
    setSyncedJustNow(true);
    window.setTimeout(() => setSyncedJustNow(false), 2400);
  };

  /* ================= UPDATE HYDRATION ================= */
  const updateHydration = async (newGlassCount) => {
    const clamped = Math.max(0, Math.min(DAILY_GLASS_GOAL, newGlassCount));
    const newLiters = Number((clamped * GLASS_LITERS).toFixed(2));
    if (newLiters === waterLiters) return;

    try {
      await api.post("/api/lifesync/update-profile-partial", {
        water_intake_liters: newLiters,
      });
      setWaterLiters(newLiters);
    } catch (err) {
      console.error("Hydration update failed:", err);
    }
  };

  /* ================= QUICK ADD STEPS (+500) ================= */
  const quickAddSteps = async (delta = 500) => {
    const nextSteps = Math.max(0, Math.min(50000, Math.round(stepsCount + delta)));
    if (nextSteps === stepsCount) return;
    const nextCalories = Math.min(10000, Math.round(nextSteps * 0.04));
    const nextDistance = Math.min(100, Number((nextSteps * 0.0008).toFixed(2)));
    setStepsCount(nextSteps);
    setCaloriesBurned(nextCalories);
    try {
      await api.post("/api/lifesync/update-profile-partial", {
        steps_count: nextSteps,
        distance_walked_km: nextDistance,
        calories_burned: nextCalories,
      });
      fetchTelemetry();
    } catch (err) {
      console.error("Steps quick update failed:", err);
    }
  };

  const hydrationTip =
    waterLiters === 0
      ? "Start with your first 0.5L glass of water"
      : waterLiters < dailyGoalLiters / 2
      ? "Good start — keep sipping steadily"
      : waterLiters < dailyGoalLiters
      ? `On track · ${(dailyGoalLiters - waterLiters).toFixed(1)}L left to reach goal`
      : "Goal reached — great hydration today!";

  const showSection = (id) => activeTab === "all" || activeTab === id;

  return (
    <div className="health_container">
      <main className="health_main">
        {/* ================= HEADER ================= */}
        <header className="health_header">
          <div className="health_header_row">
            <div>
              <div className="health_title_row">
                <h1 className="health_title">Health &amp; Biometrics</h1>
                {healthScore !== null && (
                  <span className="health_live_score_pill ls-mono ls-tabular">
                    Score {healthScore}
                  </span>
                )}
              </div>
              <p className="health_subtitle">
                Sleep cycles, daily movement, hydration vessel, balanced meals, and cycle patterns.
              </p>
            </div>

            <button
              type="button"
              onClick={handleManualSync}
              className={`ls-btn ${syncedJustNow ? "ls-btn-sage" : "ls-btn-secondary"}`}
            >
              <HeartPulse size={15} aria-hidden="true" />
              <span>{syncedJustNow ? "Synced ✓" : "Refresh"}</span>
            </button>
          </div>

          <nav className="health_tabs" aria-label="Health tracker categories">
            {HEALTH_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`health_tab ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={activeTab === tab.id}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        {/* ================= 5 UNIFIED STUDIO CARDS (ZERO DUPLICATES) ================= */}
        <div className="health_bento_grid">
          {/* 1. SLEEP SANCTUARY & CYCLE TRACKER */}
          {showSection("sleep") && (
            <article className="health_bento_card health_sleep_card ls-stagger-item">
              <div className="health_sleep_top">
                <div className="health_sleep_copy">
                  <span className="health_score_badge feeds">
                    <Sparkles size={12} />
                    <span>Feeds Health Score</span>
                  </span>
                  <h2 className="health_card_title" style={{ marginTop: "0.35rem" }}>
                    Sleep Cycle Sanctuary
                  </h2>
                  <div className="health_bio_hero_val ls-tabular">
                    {sleepHours !== null ? `${sleepHours.toFixed(1)} hrs` : "7.5 hrs"}
                  </div>
                  <p className="health_card_desc">
                    Nightly baseline · Log sleep &amp; wake times to track weekly bedtime regularity.
                  </p>
                </div>

                <div className="health_bio_art">
                  <img src={imgSleep} alt="Sleep Sanctuary" />
                </div>
              </div>

              <div className="health_card_footer">
                <button
                  type="button"
                  className="ls-btn ls-btn-primary"
                  onClick={() => setShowSleepModal(true)}
                >
                  <span>Log Sleep &amp; Wake Cycle</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </article>
          )}

          {/* 2. MOVEMENT & DAILY FITNESS */}
          {showSection("fitness") && (
            <article className="health_bento_card ls-stagger-item">
              <div className="health_card_head">
                <div className="health_icon_tile">
                  <Activity size={20} strokeWidth={2} />
                </div>
                <div className="health_head_pills">
                  <button
                    type="button"
                    onClick={() => quickAddSteps(500)}
                    className="health_quick_chip"
                  >
                    +500 steps
                  </button>
                  <span className="health_score_badge feeds">
                    <Sparkles size={12} />
                    Feeds Health Score
                  </span>
                </div>
              </div>

              <div className="health_card_body">
                <h2 className="health_card_title">Movement &amp; Fitness</h2>
                <div className="health_fitness_live_row">
                  <div className="health_fit_stat">
                    <span className="health_metric_label">
                      <Footprints size={13} /> Steps Today
                    </span>
                    <strong className="health_metric_val ls-tabular">
                      {stepsCount.toLocaleString()}
                    </strong>
                  </div>
                  <div className="health_fit_stat">
                    <span className="health_metric_label">
                      <Flame size={13} /> Active Burn
                    </span>
                    <strong className="health_metric_val ls-tabular">
                      {caloriesBurned.toLocaleString()} kcal · {exerciseDays}d/wk
                    </strong>
                  </div>
                </div>
                <div className="health_mini_bar">
                  <div style={{ width: `${stepsPct}%` }} />
                </div>
                <span className="health_metric_foot ls-mono ls-tabular">
                  {stepsPct}% of 10,000 daily step target
                </span>
              </div>

              <div className="health_card_footer">
                <button
                  type="button"
                  className="ls-btn ls-btn-primary"
                  onClick={() => setShowFitnessModal(true)}
                >
                  <span>Open Fitness Check-In</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </article>
          )}

          {/* 3. INTERACTIVE HYDRATION VESSEL */}
          {showSection("hydration") && (
            <section
              className="health_bento_card health_hydration_card ls-stagger-item"
              aria-label="Hydration tracker"
            >
              <div className="health_hydration_left">
                <div className="health_card_head">
                  <div className="health_icon_tile hydration">
                    <Droplets size={20} strokeWidth={2} />
                  </div>
                  <span className="health_score_badge saved">
                    Saved only (not scored)
                  </span>
                </div>

                <h2 className="health_card_title">Daily Hydration Vessel</h2>
                <p className="health_card_desc">
                  Saved to your profile for daily habit tracking without penalizing your score.
                </p>

                <div className="health_hydration_controls">
                  <button
                    type="button"
                    className="health_step_btn"
                    onClick={() => updateHydration(glassesDrank - 1)}
                    disabled={glassesDrank <= 0}
                    aria-label="Remove 1 glass of water"
                  >
                    <Minus size={16} />
                  </button>

                  <div className="health_hydration_readout">
                    <span className="health_hydration_value ls-mono ls-tabular">
                      {waterLiters.toFixed(1)} L
                    </span>
                    <span className="health_hydration_goal ls-tabular">
                      / {dailyGoalLiters.toFixed(1)} L ({glassesDrank}/{DAILY_GLASS_GOAL} glasses)
                    </span>
                  </div>

                  <button
                    type="button"
                    className="health_step_btn primary"
                    onClick={() => updateHydration(glassesDrank + 1)}
                    disabled={glassesDrank >= DAILY_GLASS_GOAL}
                    aria-label="Add 1 glass of water"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <div className="health_glass_grid" role="group" aria-label="Water glasses">
                  {[...Array(DAILY_GLASS_GOAL)].map((_, i) => {
                    const filled = i < glassesDrank;
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`health_glass ${filled ? "filled" : ""}`}
                        onClick={() => updateHydration(i + 1)}
                        aria-label={`Log ${i + 1} glass${i ? "es" : ""} of water`}
                        aria-pressed={filled}
                      >
                        <Droplets size={16} strokeWidth={2.2} />
                      </button>
                    );
                  })}
                </div>

                <p className="health_hydration_tip">{hydrationTip}</p>
              </div>

              <div className="health_hydration_right">
                <div className="health_water_vessel" aria-hidden="true">
                  <div
                    className="health_water_fill"
                    style={{ height: `${hydrationPct}%` }}
                  />
                  <div className="health_water_pct ls-mono ls-tabular">
                    {hydrationPct}%
                  </div>
                </div>
                <span className="health_vessel_caption ls-mono ls-tabular">
                  {GLASS_LITERS}L per glass
                </span>
              </div>
            </section>
          )}

          {/* 4. MEAL PLANNER */}
          {showSection("meals") && (
            <article className="health_bento_card ls-stagger-item">
              <div className="health_card_head">
                <div className="health_icon_tile">
                  <Utensils size={20} strokeWidth={2} />
                </div>
                <span className="health_score_badge saved">
                  Saved only (not scored)
                </span>
              </div>

              <div className="health_card_body">
                <h2 className="health_card_title">Daily Meal Planner</h2>
                <p className="health_card_desc">
                  Build a balanced plate and inspect macros, iron, and B12. Saved privately to your
                  account; not part of your score.
                </p>
              </div>

              <div className="health_card_footer">
                <button
                  type="button"
                  className="ls-btn ls-btn-secondary"
                  onClick={() => setShowMealModal(true)}
                >
                  <span>Build Meal Plan</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </article>
          )}

          {/* 5. MENSTRUAL CYCLE */}
          {showSection("cycle") && (
            <article className="health_bento_card ls-stagger-item">
              <div className="health_card_head">
                <div className="health_icon_tile cycle">
                  <CalendarHeart size={20} strokeWidth={2} />
                </div>
                <span className="health_score_badge saved">
                  Saved only (not scored)
                </span>
              </div>

              <div className="health_card_body">
                <h2 className="health_card_title">Menstrual Cycle Overview</h2>
                <p className="health_card_desc">
                  Track period dates, average cycle length, and phase patterns over time. Saved Only
                  with zero score impact.
                </p>
              </div>

              <div className="health_card_footer">
                <button
                  type="button"
                  className="ls-btn ls-btn-secondary"
                  onClick={() => setShowMenstrualModal(true)}
                >
                  <span>Open Cycle Tracker</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </article>
          )}
        </div>

        {/* ================= MODALS ================= */}
        {showMealModal && (
          <HealthDailyMealPlanner onClose={() => setShowMealModal(false)} />
        )}

        {showFitnessModal && (
          <HealthFitnessTracker
            token={token}
            onClose={() => {
              setShowFitnessModal(false);
              fetchTelemetry();
            }}
          />
        )}

        {showMenstrualModal && (
          <MenstrualCycleTracker onClose={() => setShowMenstrualModal(false)} />
        )}

        {showSleepModal && (
          <SleepCycleTracker
            onClose={() => {
              setShowSleepModal(false);
              fetchTelemetry();
            }}
          />
        )}
      </main>
    </div>
  );
}
