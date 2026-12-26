import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  HeartPulse,
  Brain,
  Zap,
  Wallet,
  Palette,
  Save,
  RotateCcw,
  Lock,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import api, { errorMessage } from "../api/client";
import { ThemeSwitcher, useTheme } from "../context/ThemeContext";
import Loader from "../components/Loader";
import ErrorBanner from "../components/ErrorBanner";
import DataPrivacy from "../components/DataPrivacy";
import "../styles/Profile.css";

/**
 * Full editable feature list (aligned 1:1 with Models/schemas.py & Backend profile.validators.js)
 */
const PROFILE_FIELDS = [
  // HEALTH (10)
  { key: "sleep_hours", label: "Sleep Hours (hrs/night)", group: "Health", min: 0, max: 24 },
  { key: "sleep_time_variance", label: "Sleep Time Variance (hrs)", group: "Health", min: 0, max: 10 },
  { key: "exercise_days_per_week", label: "Exercise Days / Week", group: "Health", min: 0, max: 7, int: true },
  { key: "diet_ratio", label: "Diet Quality (%)", group: "Health", min: 0, max: 100 },
  { key: "water_intake_liters", label: "Water Intake (Liters/Day)", group: "Health", min: 0, max: 10 },
  { key: "steps_count", label: "Steps per Day", group: "Health", min: 0, max: 50000, int: true },
  { key: "distance_walked_km", label: "Distance Walked (km/day)", group: "Health", min: 0, max: 100 },
  { key: "calories_burned", label: "Calories Burned (per day)", group: "Health", min: 0, max: 10000 },
  { key: "sedentary_hours", label: "Sedentary Hours / Day", group: "Health", min: 0, max: 24 },
  { key: "illness_days_monthly", label: "Illness Days / Month", group: "Health", min: 0, max: 31, int: true },

  // MIND (13)
  { key: "depression_score", label: "Depression Score", group: "Mind", min: 0, max: 100 },
  { key: "anxiety_score", label: "Anxiety Score", group: "Mind", min: 0, max: 100 },
  { key: "stress_score", label: "Stress Score", group: "Mind", min: 0, max: 100 },
  { key: "childhood_trauma_score", label: "Childhood Trauma Score", group: "Mind", min: 0, max: 100 },
  { key: "mood_stability_score", label: "Mood Stability (%)", group: "Mind", min: 0, max: 100 },
  { key: "meditation_days_per_week", label: "Meditation Days / Week", group: "Mind", min: 0, max: 7, int: true },
  { key: "meditation_completion_ratio", label: "Meditation Completion (%)", group: "Mind", min: 0, max: 100 },
  { key: "breathing_days_per_week", label: "Breathing Exercise Days / Week", group: "Mind", min: 0, max: 7, int: true },
  { key: "breathing_completion_ratio", label: "Breathing Completion (%)", group: "Mind", min: 0, max: 100 },
  { key: "distraction_ratio", label: "Distraction Level (%)", group: "Mind", min: 0, max: 100 },
  { key: "screen_time_non_work_hours", label: "Screen Time (Non-Work hrs/day)", group: "Mind", min: 0, max: 24 },
  { key: "family_support_ratio", label: "Family Support (%)", group: "Mind", min: 0, max: 100 },
  { key: "friends_support_ratio", label: "Friends Support (%)", group: "Mind", min: 0, max: 100 },

  // PRODUCTIVITY (10)
  { key: "tasks_assigned", label: "Tasks Assigned", group: "Productivity", min: 0, max: 200, int: true },
  { key: "tasks_completed", label: "Tasks Completed", group: "Productivity", min: 0, max: 200, int: true },
  { key: "task_completion_ratio", label: "Task Completion (%)", group: "Productivity", min: 0, max: 100 },
  { key: "planned_task_hours", label: "Planned Work Hours / Day", group: "Productivity", min: 0, max: 24 },
  { key: "actual_task_hours", label: "Actual Work Hours / Day", group: "Productivity", min: 0, max: 24 },
  { key: "time_efficiency_ratio", label: "Time Efficiency (%)", group: "Productivity", min: 0, max: 100 },
  { key: "priority_task_completion_ratio", label: "Priority Task Completion (%)", group: "Productivity", min: 0, max: 100 },
  { key: "focus_level", label: "Focus Level (%)", group: "Productivity", min: 0, max: 100 },
  { key: "productivity_gap", label: "Productivity Gap (%)", group: "Productivity", min: 0, max: 100 },
  { key: "daily_energy_level", label: "Daily Energy Level (%)", group: "Productivity", min: 0, max: 100 },

  // FINANCE (8 — Read-only here; derived automatically from Finance Hub)
  { key: "budget_limit", label: "Monthly Budget", group: "Finance", min: 0, max: 1e9 },
  { key: "total_expense", label: "Total Monthly Expense", group: "Finance", min: 0, max: 1e9 },
  { key: "budget_adherence_ratio", label: "Budget Adherence (%)", group: "Finance", min: 0, max: 100 },
  { key: "expense_exceeding_ratio", label: "Expense Exceeding Ratio (%)", group: "Finance", min: 0, max: 100 },
  { key: "expense_tracking_score", label: "Expense Tracking Score (%)", group: "Finance", min: 0, max: 100 },
  { key: "savings_ratio", label: "Savings Ratio (%)", group: "Finance", min: 0, max: 100 },
  { key: "emergency_fund_score", label: "Emergency Fund Score (%)", group: "Finance", min: 0, max: 100 },
  { key: "debt_pressure_score", label: "Debt Pressure Score (%)", group: "Finance", min: 0, max: 100 },
];

const GROUP_META = {
  Health: {
    icon: HeartPulse,
    color: "var(--pillar-health)",
    soft: "var(--pillar-health-soft)",
    subtitle: "Sleep, exercise, hydration and daily physical activity metrics.",
  },
  Mind: {
    icon: Brain,
    color: "var(--pillar-mind)",
    soft: "var(--pillar-mind-soft)",
    subtitle: "Emotional balance, stress resilience, mindfulness and screen habits.",
  },
  Productivity: {
    icon: Zap,
    color: "var(--pillar-productivity)",
    soft: "var(--pillar-productivity-soft)",
    subtitle: "Task completion, focus depth, time efficiency and daily energy.",
  },
  Finance: {
    icon: Wallet,
    color: "var(--pillar-finance)",
    soft: "var(--pillar-finance-soft)",
    subtitle: "Calculated from your Finance Hub. Edit income, budget and expenses there.",
  },
};

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Profile() {
  const [features, setFeatures] = useState({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { currentTheme } = useTheme();
  const user = getStoredUser();

  const fetchProfile = useCallback(async () => {
    setLoadError("");
    try {
      const res = await api.get("/api/lifesync/profile", {
        headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      setFeatures(res.data.features || {});
    } catch (err) {
      console.error("Failed to load profile", err);
      setLoadError("Could not load your profile.");
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleChange = (key, value) => {
    setFeatures((prev) => ({
      ...prev,
      [key]: value === "" ? "" : Number(value),
    }));
  };

  const saveProfile = async () => {
    try {
      setLoading(true);
      setStatus("");

      // Finance values are derived from the Finance Hub; clamp & round editable fields to exact ML bounds
      const editable = {};
      PROFILE_FIELDS.filter((f) => f.group !== "Finance").forEach((f) => {
        const rawVal = features[f.key];
        if (rawVal !== undefined && rawVal !== "" && Number.isFinite(Number(rawVal))) {
          const clamped = Math.min(f.max, Math.max(f.min, Number(rawVal)));
          editable[f.key] = f.int ? Math.round(clamped) : clamped;
        }
      });

      const res = await api.post("/api/lifesync/update-profile-partial", editable);
      if (res.data?.features) {
        setFeatures(res.data.features);
      }
      setStatus("Profile updated and scores recalculated.");
    } catch (err) {
      console.error("Profile update failed", err);
      setStatus(errorMessage(err, "Failed to update profile."));
    } finally {
      setLoading(false);
    }
  };

  const initials = (user?.name || "LS")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="ls-profile-page">
      <div className="ls-profile-container">
        {/* Profile Hero Header */}
        <header className="ls-profile-hero ls-stagger-item">
          <div className="ls-profile-identity">
            <div className="ls-profile-avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="ls-profile-id-text">
              <span className="ls-eyebrow">Profile &amp; Preferences</span>
              <h1 className="ls-profile-title">Edit LifeSync Profile</h1>
              {user?.name && (
                <p className="ls-profile-user-meta">
                  {user.name}
                  {user.email ? ` · ${user.email}` : ""}
                </p>
              )}
            </div>
          </div>

          <Link to="/privacy" className="ls-btn ls-btn-secondary ls-profile-top-save">
            <span>Privacy Policy</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </header>

        {/* Appearance & Palette Bento Card */}
        <section
          className="ls-profile-card ls-appearance-card ls-stagger-item"
          aria-label="Appearance and color palettes"
        >
          <div className="ls-appearance-head">
            <div className="ls-appearance-title-row">
              <div className="ls-appearance-icon" aria-hidden="true">
                <Palette size={20} />
              </div>
              <div>
                <h2 className="ls-card-heading">Appearance &amp; Palette</h2>
                <p className="ls-card-sub">
                  Choose between our two signature light wellness palettes: Pastel Pop and Matcha Oat.
                </p>
              </div>
            </div>
            <span className="ls-badge ls-badge-accent">
              Active: {currentTheme?.name}
            </span>
          </div>

          <div className="ls-appearance-switcher-wrap">
            <ThemeSwitcher showLabel={false} />
          </div>
        </section>

        {fetching && <Loader label="Loading profile..." />}
        <ErrorBanner message={loadError} onRetry={fetchProfile} />

        {/* Profile Feature Groups */}
        {["Health", "Mind", "Productivity", "Finance"].map((group) => {
          const meta = GROUP_META[group];
          const Icon = meta.icon;
          const isFinance = group === "Finance";

          return (
            <section
              key={group}
              className="ls-profile-group ls-stagger-item"
              style={{ "--pillar-color": meta.color, "--pillar-soft": meta.soft }}
            >
              <div className="ls-group-header">
                <div className="ls-group-title-wrap">
                  <div className="ls-group-icon" aria-hidden="true">
                    <Icon size={19} strokeWidth={2.1} />
                  </div>
                  <div>
                    <h2 className="ls-group-title">{group}</h2>
                    <p className="ls-group-sub">{meta.subtitle}</p>
                  </div>
                </div>

                {isFinance && (
                  <Link to="/finance" className="ls-btn ls-btn-secondary ls-finance-link">
                    <Lock size={14} aria-hidden="true" />
                    <span>Edit in Finance</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>

              <div className="profile-grid">
                {PROFILE_FIELDS.filter((f) => f.group === group).map((field) => (
                  <div
                    key={field.key}
                    className={`profile-card ${isFinance ? "profile-card-readonly" : ""}`}
                  >
                    <label htmlFor={`field-${field.key}`}>{field.label}</label>
                    <input
                      id={`field-${field.key}`}
                      type="number"
                      inputMode={field.int ? "numeric" : "decimal"}
                      min={field.min}
                      max={field.max}
                      step={field.int ? 1 : "any"}
                      className="ls-mono ls-tabular"
                      value={features[field.key] ?? ""}
                      disabled={isFinance}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {/* Single Authoritative Save Bar */}
        <div className="ls-save-bar">
          <button
            type="button"
            className="ls-btn ls-btn-primary save-btn"
            onClick={saveProfile}
            disabled={loading}
          >
            <Save size={16} aria-hidden="true" />
            <span>{loading ? "Updating..." : "Save & Recalculate Scores"}</span>
          </button>

          {status && (
            <p className="ls-status-banner" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{status}</span>
            </p>
          )}
        </div>

        {/* Bottom Bento Row: Retake Questionnaire + Data Privacy */}
        <div className="ls-profile-bottom-grid">
          <section className="ls-profile-card ls-retake-card" aria-label="Retake questionnaire">
            <div className="ls-retake-head">
              <div className="ls-retake-icon" aria-hidden="true">
                <RotateCcw size={19} />
              </div>
              <div>
                <h2 className="ls-card-heading">Retake the questionnaire</h2>
                <p className="ls-card-sub">
                  Rebuilds your profile from new answers. Your finance, sleep and task logs are kept
                  and re-applied; edits you made above and mood quiz results are reset.
                </p>
              </div>
            </div>
            <Link to="/questions" className="ls-btn ls-btn-secondary ls-retake-btn">
              <RotateCcw size={15} aria-hidden="true" />
              <span>Retake questionnaire</span>
            </Link>
          </section>

          <DataPrivacy />
        </div>
      </div>
    </div>
  );
}
