import { useEffect, useState, useCallback, useMemo } from "react";
import {
  BookHeart,
  CheckCircle2,
  MoonStar,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Wind,
  X,
} from "lucide-react";
import "../styles/Mind.css";
import useTracker from "../hooks/useTracker";
import Loader from "./Loader";
import ErrorBanner from "./ErrorBanner";

const EMPTY_STORE = { log: [], entries: [] };

/* ================= CONSTANTS ================= */

const DURATION = 5 * 60;

const QUOTES = [
  "Breathe in calm, breathe out tension.",
  "Nothing else matters in this moment.",
  "Let your thoughts pass like clouds.",
  "You are safe. You are present.",
  "Peace begins with a single breath.",
];

/* ================= HELPERS ================= */

const todayKey = () => new Date().toISOString().split("T")[0];

/* ================= COMPONENT ================= */

export default function EmotionalPlanModal({ open, plan, onClose }) {
  /* ================= STATE ================= */
  const [secondsLeft, setSecondsLeft] = useState(DURATION);
  const [running, setRunning] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [store, setStore, { loading, error }] = useTracker(
    "journal",
    EMPTY_STORE
  );
  const log = useMemo(() => store.log || [], [store.log]);
  const journalEntries = store.entries || [];

  // Journal state
  const [journalView, setJournalView] = useState("write");
  const [journalTitle, setJournalTitle] = useState("");
  const [journalText, setJournalText] = useState("");
  const [journalMood, setJournalMood] = useState("happy");
  const [saved, setSaved] = useState(false);

  /* ================= LOAD / RESET ================= */

  useEffect(() => {
    if (!open) return;

    setSecondsLeft(DURATION);
    setRunning(false);
    setQuoteIndex(0);

    setJournalView("write");
    setJournalTitle("");
    setJournalText("");
    setJournalMood("happy");
    setSaved(false);
  }, [open, plan]);

  /* ================= ESCAPE KEY ================= */

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  /* ================= TIMER ================= */

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [running, secondsLeft]);

  /* ================= QUOTES ================= */

  useEffect(() => {
    if (!running) return;
    const q = setInterval(
      () => setQuoteIndex((i) => (i + 1) % QUOTES.length),
      6000
    );
    return () => clearInterval(q);
  }, [running]);

  /* ================= COMPLETE SESSION ================= */

  const completeSession = useCallback(() => {
    const today = todayKey();
    const updated = [...log];
    const idx = updated.findIndex((d) => d.date === today);

    if (idx === -1) updated.push({ date: today, [plan]: true });
    else updated[idx] = { ...updated[idx], [plan]: true };

    setStore((s) => ({ ...EMPTY_STORE, ...s, log: updated }));
    setRunning(false);
  }, [log, plan, setStore]);

  useEffect(() => {
    if (secondsLeft === 0 && running) completeSession();
  }, [secondsLeft, running, completeSession]);

  /* ================= GRATITUDE ================= */

  const saveJournal = () => {
    if (!journalText.trim()) return;

    const entry = {
      id: Date.now(),
      title: journalTitle || "Untitled Entry",
      text: journalText,
      mood: journalMood,
      date: new Date().toLocaleDateString(),
    };

    setStore((s) => ({
      ...EMPTY_STORE,
      ...s,
      entries: [entry, ...(s.entries || [])],
    }));

    setJournalTitle("");
    setJournalText("");
    setSaved(true);

    setTimeout(() => {
      setSaved(false);
      setJournalView("history");
    }, 1200);
  };

  const deleteEntry = (id) => {
    setStore((s) => ({
      ...EMPTY_STORE,
      ...s,
      entries: (s.entries || []).filter((e) => e.id !== id),
    }));
  };

  /* ================= DERIVED ================= */

  const last7 = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().split("T")[0];
    return {
      key,
      done: Boolean(log.find((l) => l.date === key && l[plan])),
    };
  });

  const formatTime = () =>
    `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
      secondsLeft % 60
    ).padStart(2, "0")}`;

  if (!open || !plan) return null;

  const isBreathing = plan === "Breathing Exercises";
  const isSleep = plan === "Mood-Based Sleep";
  const isJournal = plan === "Gratitude Journaling";

  /* ================= UI ================= */

  return (
    <div
      className="mind_modal_overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`mind_modal_container ${
          isSleep ? "sleep" : isJournal ? "journal" : "calm"
        }`}
      >
        {/* ===== SLEEP ===== */}
        {isSleep && (
          <>
            <div className="mind_modal_header">
              <div className="mind_modal_title_row">
                <div className="mind_icon_tile small">
                  <MoonStar size={18} />
                </div>
                <h2 id="plan-modal-title">Sleep Ritual</h2>
              </div>
              <button
                type="button"
                className="mind_modal_close_icon"
                onClick={onClose}
                aria-label="Exit Sleep Ritual"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mind_modal_instruction">
              Let go. No effort needed. Just rest.
            </p>
            <div className="sleep_orb" aria-hidden="true" />
            <p className="mind_quote">Close your eyes. Breathe naturally.</p>
            <div className="mind_modal_footer center">
              <button
                type="button"
                className="mind_btn ghost"
                onClick={onClose}
              >
                Exit Sleep
              </button>
            </div>
          </>
        )}

        {/* ===== GRATITUDE JOURNAL ===== */}
        {isJournal && (
          <>
            <div className="mind_modal_header">
              <div className="mind_modal_title_row">
                <div className="mind_icon_tile small">
                  <BookHeart size={18} />
                </div>
                <div>
                  <h2 id="plan-modal-title">Gratitude Journal</h2>
                  <span className="mind_modal_sub">Saved to your account</span>
                </div>
              </div>
              <button
                type="button"
                className="mind_modal_close_icon"
                onClick={onClose}
                aria-label="Close Gratitude Journal"
              >
                <X size={18} />
              </button>
            </div>

            <ErrorBanner message={error} />
            {loading && <Loader label="Loading journal..." />}

            <div className="journal_tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={journalView === "write"}
                className={journalView === "write" ? "active" : ""}
                onClick={() => setJournalView("write")}
              >
                New Entry
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={journalView === "history"}
                className={journalView === "history" ? "active" : ""}
                onClick={() => setJournalView("history")}
              >
                History ({journalEntries.length})
              </button>
            </div>

            {saved ? (
              <div className="journal_saved">
                <CheckCircle2 size={18} />
                <span>Positivity recorded</span>
              </div>
            ) : journalView === "write" ? (
              <div className="journal_form">
                <div className="journal_moods" role="group" aria-label="Select mood">
                  {["happy", "calm", "neutral", "low"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={journalMood === m ? "active" : ""}
                      onClick={() => setJournalMood(m)}
                      aria-pressed={journalMood === m}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <input
                  className="mind_journal_input"
                  placeholder="Entry title"
                  value={journalTitle}
                  onChange={(e) => setJournalTitle(e.target.value)}
                />

                <textarea
                  className="mind_journal_input"
                  placeholder="Today I am grateful for…"
                  value={journalText}
                  onChange={(e) => setJournalText(e.target.value)}
                />

                <div className="mind_modal_footer">
                  <button
                    type="button"
                    className="mind_btn ghost"
                    onClick={onClose}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className="mind_btn primary"
                    onClick={saveJournal}
                    disabled={!journalText.trim()}
                  >
                    Save Entry
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mind_journal_list">
                  {journalEntries.length === 0 && (
                    <p className="mind_journal_empty">No entries yet.</p>
                  )}
                  {journalEntries.map((e) => (
                    <div key={e.id} className="mind_journal_item">
                      <div className="mind_journal_item_body">
                        <div className="mind_journal_item_top">
                          <strong>{e.title}</strong>
                          {e.mood && (
                            <span className="mind_journal_mood_tag">
                              {e.mood}
                            </span>
                          )}
                        </div>
                        <span className="mind_journal_date ls-tabular">
                          {e.date}
                        </span>
                        <p>{e.text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteEntry(e.id)}
                        aria-label={`Delete ${e.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mind_modal_footer">
                  <button
                    type="button"
                    className="mind_btn ghost"
                    onClick={onClose}
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {/* ===== MEDITATION / BREATHING ===== */}
        {(plan === "Meditation" || isBreathing) && (
          <>
            <div className="mind_modal_header">
              <div className="mind_modal_title_row">
                <div className="mind_icon_tile small">
                  {isBreathing ? <Wind size={18} /> : <Sparkles size={18} />}
                </div>
                <h2 id="plan-modal-title">{plan}</h2>
              </div>
              <button
                type="button"
                className="mind_modal_close_icon"
                onClick={onClose}
                aria-label={`Close ${plan}`}
              >
                <X size={18} />
              </button>
            </div>

            <p className="mind_modal_instruction">
              {isBreathing
                ? "Inhale… Hold… Exhale…"
                : "Sit comfortably. Focus on your breath."}
            </p>

            <div
              className={`mind_timer ${isBreathing && running ? "breathing" : ""}`}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="45" className="bg" />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  className="progress"
                  style={{
                    strokeDashoffset: 283 - (283 * secondsLeft) / DURATION,
                  }}
                />
              </svg>
              <span className="ls-mono ls-tabular">{formatTime()}</span>
            </div>

            {running && <p className="mind_quote">{QUOTES[quoteIndex]}</p>}

            <div className="mind_timer_controls">
              {!running ? (
                <button
                  type="button"
                  className="mind_btn primary"
                  onClick={() => setRunning(true)}
                >
                  <Play size={15} />
                  {secondsLeft === DURATION ? "Start" : "Resume"}
                </button>
              ) : (
                <button
                  type="button"
                  className="mind_btn secondary"
                  onClick={() => setRunning(false)}
                >
                  <Pause size={15} />
                  Pause
                </button>
              )}

              {secondsLeft !== DURATION && (
                <button
                  type="button"
                  className="mind_btn ghost"
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft(DURATION);
                  }}
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
              )}
            </div>

            <div className="mind_streak_wrap">
              <span className="mind_streak_label">7-day practice streak</span>
              <div className="mind_streak">
                {last7.map((item) => (
                  <span
                    key={item.key}
                    className={item.done ? "active" : ""}
                    title={item.key}
                  />
                ))}
              </div>
            </div>

            <div className="mind_modal_footer center">
              <button
                type="button"
                className="mind_btn ghost"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
