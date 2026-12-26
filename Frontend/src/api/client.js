import axios from "axios";

export const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
export const LLM_URL = process.env.REACT_APP_LLM_URL || "http://127.0.0.1:8000";

const api = axios.create({ baseURL: API_URL });
// Chat service: same JWT, checked server-side so strangers cannot spend the LLM quota
export const llm = axios.create({ baseURL: LLM_URL });

export const attachToken = (config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
};

// Chat helpers: the agent expects history as [{user, response}] and may answer with several workers.
export const toHistory = (msgs = []) =>
  msgs
    .map((m, i) => (m.sender === "user" ? { user: m.text, response: msgs[i + 1]?.sender === "bot" ? msgs[i + 1].text : "" } : null))
    .filter(Boolean)
    .slice(-10);

export const extractReply = (data) => {
  const texts = Object.values(data?.response?.workers_output || {}).map((w) => w?.nl_response).filter(Boolean);
  return texts.length ? texts.join("\n\n") : "No response received.";
};

/** Creates a throwaway demo account on the API and stores its session. */
export async function startDemo() {
  const { data } = await api.post("/api/auth/demo");
  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
  return data;
}

/** Human message for a failed API call: says what to check when the server is simply not running. */
export const errorMessage = (err, fallback = "Something went wrong") => {
  if (!err?.response) return `Cannot reach the server at ${API_URL}. Check that the API is running.`;
  const d = err.response.data;
  const first = d?.errors?.[0];
  if (first) return `${first.field}: ${first.message}`;
  if (err.response.status === 429) return d?.message || "Too many requests. Wait a minute and try again.";
  if (err.response.status === 503) return d?.message || "A backend service is unavailable. Is the ML service running?";
  return d?.message || fallback;
};

/** Same for the AI chat service (FastAPI: errors come as { detail }). */
export const chatErrorMessage = (err) => {
  const s = err?.response?.status;
  if (!err?.response) return `⚠️ Cannot reach the AI service at ${LLM_URL}. Start the LLM service (see README step 3).`;
  if (s === 401) return "⚠️ The AI service rejected your session. Its JWT_SECRET must equal the API's. If that is right, log in again.";
  if (s === 429) return "⚠️ Too many questions in a short time. Wait a minute and try again.";
  if (s === 503) return "⚠️ The AI service is not configured (JWT_SECRET missing).";
  return "⚠️ The AI service failed to answer. Check its logs (are GROQ_API_KEY and GEMINI_API_KEYS set?).";
};

export const handleAuthError = (error) => {
  const isAuthCall = /\/auth\//.test(error.config?.url || "");
  if (error.response?.status === 401 && !isAuthCall) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    if (window.location.pathname !== "/login") window.location.assign("/login");
  }
  return Promise.reject(error);
};

[api, llm].forEach((c) => c.interceptors.request.use(attachToken));
// Only the API's 401 means "session expired". The chat service also answers 401 for a mismatched JWT_SECRET, which must not log the user out.
api.interceptors.response.use((r) => r, handleAuthError);

export default api;
