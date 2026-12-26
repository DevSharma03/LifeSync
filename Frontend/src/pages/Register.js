import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, Eye, EyeOff, Play, Sparkles } from "lucide-react";
import api, { startDemo, errorMessage } from "../api/client";
import { ThemeSwitcher } from "../context/ThemeContext";
import ErrorBanner from "../components/ErrorBanner";
import "../styles/Register.css";

import imgSleep from "../assets/mind_sleep.png";
import imgSavings from "../assets/finance_saving.png";
import imgGratitude from "../assets/mind_gratitudeJournaling.png";
import imgExpense from "../assets/finance_expenceTracker.png";

export default function Register() {
  const [name, setName] = useState("");
  const [primaryFocus, setPrimaryFocus] = useState("All 4 Pillars");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const { data } = await api.post("/api/auth/register", { name, email, password });

      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      if (data.user) {
        localStorage.setItem(
          "user",
          JSON.stringify({ ...data.user, primaryFocus })
        );
      }

      navigate("/questions");
    } catch (err) {
      setError(errorMessage(err, "Registration failed"));
    } finally {
      setBusy(false);
    }
  };

  const tryDemo = async () => {
    setError("");
    setBusy(true);
    try {
      await startDemo();
      navigate("/home");
    } catch (err) {
      setError(errorMessage(err, "Demo is unavailable right now"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-container">
      <header className="auth-topbar">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-mark" aria-hidden="true">
            <Activity size={18} strokeWidth={2.2} />
          </span>
          <span className="auth-brand-name">LifeSync</span>
        </Link>

        <div className="auth-topbar-right">
          <ThemeSwitcher compact showLabel={false} />
          <Link to="/" className="ls-btn ls-btn-secondary auth-back-btn">
            Back to Home
          </Link>
        </div>
      </header>

      <main className="auth-stage">
        <div className="auth-split-grid">
          {/* Left Editorial Showcase Card */}
          <section className="auth-showcase-card ls-stagger-item">
            <div className="auth-showcase-copy">
              <span className="ls-badge ls-badge-accent">
                <Sparkles size={12} aria-hidden="true" />
                <span>15-Question Cold Start</span>
              </span>
              <h2 className="auth-showcase-title">
                Your 41-signal life baseline in two minutes.
              </h2>
              <p className="auth-showcase-sub">
                Answer 15 calm questions to unlock personalized Health, Finance, Focus, and Mind
                scores—plus transparent ML explanations.
              </p>
            </div>

            <div className="auth-art-grid" aria-hidden="true">
              <div className="auth-art-tile tile-health">
                <img src={imgSleep} alt="" />
                <span>Health Baseline</span>
              </div>
              <div className="auth-art-tile tile-finance">
                <img src={imgSavings} alt="" />
                <span>Wealth &amp; Runway</span>
              </div>
              <div className="auth-art-tile tile-mind">
                <img src={imgGratitude} alt="" />
                <span>Private Mind Care</span>
              </div>
              <div className="auth-art-tile tile-focus">
                <img src={imgExpense} alt="" />
                <span>Daily Trackers</span>
              </div>
            </div>
          </section>

          {/* Right Form Card */}
          <section className="auth-card ls-stagger-item">
            <div className="auth-mode-tabs" role="navigation" aria-label="Authentication mode">
              <Link to="/login" className="auth-mode-tab">
                Sign In
              </Link>
              <span className="auth-mode-tab is-active" aria-current="page">
                Create Account
              </span>
            </div>

            <div className="auth-header">
              <h1 className="auth-title">Join LifeSync</h1>
              <p className="auth-subtitle">
                Create your account to build your baseline across all four life pillars.
              </p>
            </div>

            <form onSubmit={handleRegister} className="auth-form">
              <div className="auth-form-row-2">
                <div className="auth-field">
                  <label htmlFor="register-name">Full Name</label>
                  <input
                    id="register-name"
                    type="text"
                    placeholder="Maya Rivera"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="register-focus">Primary Focus</label>
                  <select
                    id="register-focus"
                    value={primaryFocus}
                    onChange={(e) => setPrimaryFocus(e.target.value)}
                  >
                    <option>All 4 Pillars</option>
                    <option>Health &amp; Sleep</option>
                    <option>Finance &amp; Savings</option>
                    <option>Mind &amp; Focus</option>
                  </select>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="register-email">Email Address</label>
                <input
                  id="register-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="register-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password (min 8 chars)"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && <ErrorBanner message={error} />}

              <button type="submit" className="ls-btn ls-btn-primary auth-submit" disabled={busy}>
                <span>{busy ? "Creating account…" : "Create LifeSync Account"}</span>
                {!busy && <ArrowRight size={16} aria-hidden="true" />}
              </button>
            </form>

            <div className="auth-divider" aria-hidden="true">
              <span>or test first</span>
            </div>

            <button
              type="button"
              className="ls-btn ls-btn-secondary auth-demo-btn"
              onClick={tryDemo}
              disabled={busy}
            >
              <Play size={14} aria-hidden="true" />
              <span>Try the demo (no sign-up)</span>
            </button>

            <p className="auth-footer">
              Already have an account? <Link to="/login">Sign In</Link> ·{" "}
              <Link to="/privacy">Privacy</Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
