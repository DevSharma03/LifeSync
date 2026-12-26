import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, Eye, EyeOff, Play, Sparkles } from "lucide-react";
import api, { startDemo, errorMessage } from "../api/client";
import { ThemeSwitcher } from "../context/ThemeContext";
import ErrorBanner from "../components/ErrorBanner";
import "../styles/Login.css";

import imgSleep from "../assets/mind_sleep.png";
import imgSavings from "../assets/finance_saving.png";
import imgBreathing from "../assets/mind_breathingExercise.png";
import imgBudget from "../assets/finance_budgetplanner.png";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const { data } = await api.post("/api/auth/login", { email, password });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/home");
    } catch (err) {
      setError(errorMessage(err, "Login failed"));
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
          {/* Left Editorial Showcase Card (from zip AuthScreen) */}
          <section className="auth-showcase-card ls-stagger-item">
            <div className="auth-showcase-copy">
              <span className="ls-badge ls-badge-papaya">
                <Sparkles size={12} aria-hidden="true" />
                <span>Personal Life-OS</span>
              </span>
              <h2 className="auth-showcase-title">
                Track what actually moves your life score.
              </h2>
              <p className="auth-showcase-sub">
                Sync sleep, cashflow, deep work, and private mind rituals in under 60 seconds.
              </p>
            </div>

            <div className="auth-art-grid" aria-hidden="true">
              <div className="auth-art-tile tile-health">
                <img src={imgSleep} alt="" />
                <span>Sleep &amp; Health</span>
              </div>
              <div className="auth-art-tile tile-finance">
                <img src={imgSavings} alt="" />
                <span>Savings &amp; Cashflow</span>
              </div>
              <div className="auth-art-tile tile-mind">
                <img src={imgBreathing} alt="" />
                <span>Mind Rituals</span>
              </div>
              <div className="auth-art-tile tile-focus">
                <img src={imgBudget} alt="" />
                <span>Smart Budgets</span>
              </div>
            </div>
          </section>

          {/* Right Form Card */}
          <section className="auth-card ls-stagger-item">
            <div className="auth-mode-tabs" role="navigation" aria-label="Authentication mode">
              <span className="auth-mode-tab is-active" aria-current="page">
                Sign In
              </span>
              <Link to="/register" className="auth-mode-tab">
                Create Account
              </Link>
            </div>

            <div className="auth-header">
              <h1 className="auth-title">Welcome Back</h1>
              <p className="auth-subtitle">
                Sign in to your LifeSync workspace and check today&apos;s balance.
              </p>
            </div>

            <form onSubmit={handleLogin} className="auth-form">
              <div className="auth-field">
                <label htmlFor="login-email">Email Address</label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="login-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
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
                <span>{busy ? "Signing in…" : "Sign In to LifeSync"}</span>
                {!busy && <ArrowRight size={16} aria-hidden="true" />}
              </button>

              {busy && (
                <small className="auth-wake-note">
                  The server may take up to a minute to wake up on free hosting.
                </small>
              )}
            </form>

            <div className="auth-divider" aria-hidden="true">
              <span>or explore instantly</span>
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
              New here? <Link to="/register">Create Account</Link> ·{" "}
              <Link to="/privacy">Privacy</Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
