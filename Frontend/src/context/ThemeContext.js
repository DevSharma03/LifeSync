import React, { createContext, useContext, useEffect, useState } from "react";

export const THEMES = [
  {
    id: "pastel-pop",
    name: "Pastel Pop",
    shortName: "Pastel",
    subtitle: "Warm seashell, peach blush & sage",
    mode: "light",
    bg: "#f8edeb",
    accent: "#fec89a",
  },
  {
    id: "matcha-oat",
    name: "Matcha Oat",
    shortName: "Matcha",
    subtitle: "Oat milk, botanical sage & terracotta",
    mode: "light",
    bg: "#f1efe7",
    accent: "#3f7344",
  },
];

const STORAGE_KEY = "lifesync-theme";
const VALID_IDS = new Set(THEMES.map((t) => t.id));

const defaultContext = {
  theme: "pastel-pop",
  setTheme: () => {},
  themes: THEMES,
  currentTheme: THEMES[0],
};

const ThemeContext = createContext(defaultContext);

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_IDS.has(saved)) return saved;
  } catch {}
  return "pastel-pop";
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  useEffect(() => {
    const metaObj = THEMES.find((t) => t.id === theme) || THEMES[0];
    document.documentElement.setAttribute("data-theme", metaObj.id);
    const metaTag = document.getElementById("theme-color-meta");
    if (metaTag) metaTag.setAttribute("content", metaObj.bg);
    try {
      localStorage.setItem(STORAGE_KEY, metaObj.id);
    } catch {}
  }, [theme]);

  const setTheme = (nextId) => {
    if (VALID_IDS.has(nextId)) {
      setThemeState(nextId);
    }
  };

  const currentTheme = THEMES.find((t) => t.id === theme) || THEMES[0];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES, currentTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeSwitcher({ compact = false, showLabel = true }) {
  const { theme, setTheme, themes } = useTheme();

  return (
    <div className="ls-theme-switcher" role="group" aria-label="Color theme templates">
      {showLabel && <span className="ls-theme-switcher-label">Palette</span>}
      <div className={`ls-theme-grid ${compact ? "compact" : ""}`}>
        {themes.map((t) => {
          const isActive = theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              className={`ls-theme-chip ${compact ? "compact-chip" : "full-chip"} ${
                isActive ? "active" : ""
              }`}
              aria-pressed={isActive}
              title={`${t.name} — ${t.subtitle}`}
            >
              <span
                className="ls-theme-swatch"
                style={{ backgroundColor: t.bg }}
                aria-hidden="true"
              >
                <span
                  className="ls-theme-swatch-dot"
                  style={{ backgroundColor: t.accent }}
                />
              </span>
              {compact ? (
                <span className="ls-theme-chip-short">{t.shortName}</span>
              ) : (
                <span className="ls-theme-chip-copy">
                  <strong>{t.name}</strong>
                  <small>{t.subtitle}</small>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
