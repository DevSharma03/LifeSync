import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  LayoutGrid,
  HeartPulse,
  Wallet,
  Zap,
  Brain,
  Sparkles,
  ChevronRight,
  LogOut,
} from "lucide-react";
import { ThemeSwitcher } from "../context/ThemeContext";
import "../styles/Navbar.css";

const getUserName = () => {
  try {
    return JSON.parse(localStorage.getItem("user"))?.name || "LifeSync User";
  } catch {
    return "LifeSync User";
  }
};

const getInitials = (name) => {
  const parts = String(name || "L")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "L";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const navItems = [
  {
    key: "dashboard",
    label: "Dashboard",
    shortLabel: "Home",
    Icon: LayoutGrid,
    path: "/home",
    tone: "finance",
  },
  {
    key: "health",
    label: "Health & Sleep",
    shortLabel: "Health",
    Icon: HeartPulse,
    path: "/health",
    tone: "health",
  },
  {
    key: "finance",
    label: "Finance Hub",
    shortLabel: "Finance",
    Icon: Wallet,
    path: "/finance",
    tone: "finance",
  },
  {
    key: "productivity",
    label: "Focus Studio",
    shortLabel: "Focus",
    Icon: Zap,
    path: "/productivity",
    tone: "productivity",
  },
  {
    key: "mind",
    label: "Mind Studio",
    shortLabel: "Mind",
    Icon: Brain,
    path: "/mind",
    tone: "mind",
  },
  {
    key: "ai",
    label: "Aura Coach",
    shortLabel: "Coach",
    Icon: Sparkles,
    path: "/ai",
    tone: "finance",
  },
];

const mobileTabKeys = ["dashboard", "health", "finance", "productivity", "mind"];

export default function Navbar({ active = "dashboard" }) {
  const navigate = useNavigate();
  const displayName = getUserName();
  const initials = getInitials(displayName);

  const handleNavigate = (path) => {
    navigate(path);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const mobileTabs = navItems.filter((item) => mobileTabKeys.includes(item.key));

  return (
    <>
      {/* Mobile Sticky Frosted Header (< 960px) */}
      <header className="ls-mobile-topbar">
        <button
          type="button"
          className="ls-brand-btn"
          onClick={() => handleNavigate("/home")}
          aria-label="LifeSync Home"
        >
          <span className="ls-brand-mark" aria-hidden="true">
            <Activity size={16} strokeWidth={2.2} />
          </span>
          <span className="ls-brand-text">LifeSync</span>
        </button>

        <div className="ls-mobile-topbar-actions">
          <div className="ls-mobile-theme-wrap">
            <ThemeSwitcher compact showLabel={false} />
          </div>
          <button
            type="button"
            className={`ls-icon-pill ${active === "ai" ? "active" : ""}`}
            onClick={() => handleNavigate("/ai")}
            aria-label="Aura Coach"
            title="Aura Coach"
          >
            <Sparkles size={16} />
          </button>
          <button
            type="button"
            className={`ls-icon-pill ${active === "profile" ? "active" : ""}`}
            onClick={() => handleNavigate("/profile")}
            aria-label="Profile & Data"
            title={`${displayName} — Profile & Data`}
          >
            <span className="ls-avatar-mini ls-mono">{initials}</span>
          </button>
          <button
            type="button"
            className="ls-icon-pill ls-icon-pill-danger"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </header>

      {/* Desktop Fixed 252px Pastel Sidebar (>= 960px) */}
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="ls-sidebar-top">
          <div className="ls-sidebar-brand-row">
            <button
              type="button"
              className="ls-brand-btn ls-sidebar-brand"
              onClick={() => handleNavigate("/home")}
            >
              <span className="ls-brand-mark" aria-hidden="true">
                <Activity size={18} strokeWidth={2.2} />
              </span>
              <span className="ls-brand-text">LifeSync</span>
            </button>
            <span className="ls-brand-tag ls-mono">v3.0</span>
          </div>

          <button
            type="button"
            className={`profile-section ${active === "profile" ? "is-active" : ""}`}
            onClick={() => handleNavigate("/profile")}
            aria-current={active === "profile" ? "page" : undefined}
          >
            <span className="profile-avatar ls-mono" aria-hidden="true">
              {initials}
            </span>
            <div className="profile-meta">
              <div className="profile-name">{displayName}</div>
              <div className="profile-sub">Profile &amp; Data</div>
            </div>
            <ChevronRight size={15} className="profile-chevron" aria-hidden="true" />
          </button>
        </div>

        <nav className="ls-sidebar-nav" aria-label="Main navigation">
          <ul className="nav-links" role="menu">
            {navItems.map(({ key, label, Icon, path, tone }) => {
              const isActive = active === key;
              return (
                <li key={key} role="none">
                  <button
                    type="button"
                    role="menuitem"
                    aria-current={isActive ? "page" : undefined}
                    className={`nav-item nav-tone-${tone} ${isActive ? "active" : ""}`}
                    onClick={() => handleNavigate(path)}
                  >
                    <Icon size={17} className="icon" aria-hidden="true" />
                    <span className="label">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ls-sidebar-footer">
          <div className="ls-sidebar-theme">
            <span className="ls-sidebar-theme-label">Palette</span>
            <ThemeSwitcher compact showLabel={false} />
          </div>

          <button type="button" className="nav-item nav-logout" onClick={logout}>
            <LogOut size={16} className="icon" aria-hidden="true" />
            <span className="label">Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Frosted Pure-Card Bottom Tab Bar (< 960px) */}
      <nav className="ls-mobile-tabbar" aria-label="Mobile navigation">
        {mobileTabs.map(({ key, shortLabel, Icon, path, tone }) => {
          const isActive = active === key;
          return (
            <button
              key={key}
              type="button"
              aria-current={isActive ? "page" : undefined}
              className={`ls-tab-item ls-tab-tone-${tone} ${isActive ? "active" : ""}`}
              onClick={() => handleNavigate(path)}
            >
              <span className="ls-tab-icon-wrap">
                <Icon size={18} aria-hidden="true" />
              </span>
              <span className="ls-tab-label">{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
