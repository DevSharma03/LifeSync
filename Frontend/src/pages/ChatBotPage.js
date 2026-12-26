import React, { useState, useRef, useEffect } from "react";
import { Send, Trash2, ArrowUpRight } from "lucide-react";
import api, { llm, toHistory, extractReply, chatErrorMessage } from "../api/client";
import "../styles/ChatBotPage.css";
import imgAura from "../assets/mind_sentimentalAnalysis.png";

const ALL_SUGGESTED_QUESTIONS = [
  "How can I lift my lowest LifeSync pillar this week?",
  "How can I improve my sleep regularity and recovery?",
  "Give me a 5-minute evening wind-down and 4-7-8 breath routine",
  "Help me build a calm 50/30/20 monthly budget plan",
  "How do I protect deep-work blocks without burning out?",
  "What are smart steps to fund a 3-to-6 month emergency runway?",
  "How can I manage mid-week anxiety and screen fatigue?",
  "What's a realistic 4-day beginner movement routine?",
  "How do I prioritize tasks when everything feels urgent?",
  "Give me 3 gratitude journaling prompts for tonight",
];

const AGENT_DOMAINS = [
  { label: "Health", scoreKey: "health_score", tone: "health" },
  { label: "Finance", scoreKey: "finance_score", tone: "finance" },
  { label: "Focus", scoreKey: "productivity_score", tone: "productivity" },
  { label: "Mind", scoreKey: "mind_score", tone: "mind" },
  { label: "Fitness", scoreKey: null, tone: "health" },
];

const getRandomQuestions = (count = 4) => {
  const shuffled = [...ALL_SUGGESTED_QUESTIONS].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

export default function ChatBotPage() {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hi! I'm Aura, your multi-agent LifeSync Coach. Ask me anything across Health, Fitness, Finance, Focus, or Mind—I route your question to the right specialist worker.",
      timestamp: "Ready",
    },
  ]);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState([]);
  const [scores, setScores] = useState(null);
  const chatBoxRef = useRef(null);

  useEffect(() => {
    setSuggestedQuestions(getRandomQuestions(3));
    api
      .get("/api/lifesync/dashboard")
      .then((r) => r.data?.scores && setScores(r.data.scores))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (overrideText) => {
    const query = (typeof overrideText === "string" ? overrideText : userInput).trim();
    if (!query || loading) return;

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
    const newMessage = { sender: "user", text: query, timestamp: nowLabel };
    const historySnapshot = toHistory(messages);
    setMessages((prev) => [...prev, newMessage]);
    setUserInput("");
    setLoading(true);

    try {
      const { data } = await llm.post("/query", {
        user_query: query,
        messages: historySnapshot,
      });

      const botText = extractReply(data);
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: botText,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          }),
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: chatErrorMessage(error),
          timestamp: "Notice",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const resetChat = () => {
    setMessages([
      {
        sender: "bot",
        text: "Fresh thread ready! What pillar would you like to tune today?",
        timestamp: "Ready",
      },
    ]);
    setSuggestedQuestions(getRandomQuestions(3));
  };

  return (
    <div className="coach-page">
      <div className="coach-shell">
        {/* ================= HEADER (from zip CoachView) ================= */}
        <header className="coach-header">
          <div className="coach-header-main">
            <div className="coach-avatar-hero">
              <img src={imgAura} alt="Aura AI Coach" />
            </div>
            <div className="coach-header-copy">
              <div className="coach-title-row">
                <h1 className="coach-title">Aura · AI Life Coach</h1>
                <span className="coach-context-pill ls-mono">Multi-Agent Router</span>
              </div>
              <p className="coach-subtitle ls-tabular">
                {scores?.life_score !== undefined
                  ? `Overall Life Score ${Math.round(scores.life_score)} · Routed across 5 specialist agents`
                  : "Routed across 5 specialist LifeSync coaching agents"}
              </p>
            </div>
          </div>

          <div className="coach-header-right">
            <div className="coach-agent-strip" aria-label="Multi-agent domains">
              {AGENT_DOMAINS.map((d) => {
                const val = d.scoreKey && scores?.[d.scoreKey];
                return (
                  <span key={d.label} className={`coach-agent-pill is-${d.tone} ls-tabular`}>
                    {d.label}
                    {val !== undefined && val !== null ? ` · ${Math.round(val)}` : ""}
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              className="coach-clear-btn"
              onClick={resetChat}
              title="Clear conversation"
              aria-label="Clear conversation"
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* ================= CHAT CARD (from zip CoachView) ================= */}
        <section className="coach-card">
          <div className="coach-messages" ref={chatBoxRef}>
            {messages.map((msg, idx) => {
              const isUser = msg.sender === "user";
              return (
                <div
                  key={idx}
                  className={`coach-msg-card ${isUser ? "is-user" : "is-bot"}`}
                >
                  {!isUser && (
                    <div className="coach-msg-avatar">
                      <img src={imgAura} alt="Aura" />
                    </div>
                  )}
                  <div className="coach-msg-body">
                    <p className="coach-msg-meta">
                      <strong>{isUser ? "You" : "Aura · LifeSync Coach"}</strong>
                      {msg.timestamp && <span> · {msg.timestamp}</span>}
                    </p>
                    <p className="coach-msg-text">{msg.text}</p>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="coach-msg-card is-bot">
                <div className="coach-msg-avatar">
                  <img src={imgAura} alt="Aura thinking" />
                </div>
                <div className="coach-msg-body">
                  <p className="coach-msg-meta">
                    <strong>Aura · Routing specialist agents…</strong>
                  </p>
                  <div className="coach-typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompt Pills + Pill Composer */}
          <footer className="coach-footer">
            <div className="coach-prompt-pills">
              {suggestedQuestions.map((q, idx) => {
                const tones = ["sage", "papaya", "blush"];
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(q)}
                    className={`coach-prompt-chip tone-${tones[idx % tones.length]}`}
                  >
                    <span>{q}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <form
              className="coach-composer-row"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
            >
              <input
                type="text"
                className="coach-input"
                placeholder="Ask about sleep, cashflow, focus sprints, or stress..."
                aria-label="Message Aura AI Coach"
                value={userInput}
                disabled={loading}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button
                type="submit"
                className="ls-btn ls-btn-primary coach-send-btn"
                disabled={!userInput.trim() || loading}
              >
                <span>Send</span>
                <Send size={14} aria-hidden="true" />
              </button>
            </form>
          </footer>
        </section>
      </div>
    </div>
  );
}
