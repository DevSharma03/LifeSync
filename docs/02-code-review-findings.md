# 02 - Code Review Findings

Ranked by severity. Tick the box when fixed. "Blocker" means fix before making the project public.

## Blockers (security / will not run when deployed)

- [ ] **Secrets and git hygiene.** `Backend/.env` exists (Mongo URI, JWT secret) and there is no `.gitignore` in `Backend/`, `LLM/` or `Models/`. LLM `config.json` files hold API-key slots. Before pushing to GitHub: add `.gitignore` files, rotate any key or Mongo password that was ever real, add `.env.example` files, and move LLM keys to environment variables.
- [x] **Invalid LLM config files.** `LLM/Config/Config.json` has `"api_key": Your API Key Here,` (not valid JSON; the service will not start). Fitness worker has `"api_keys": Your API Key Here` (not a list). Finance worker uses a list and picks a key with `random.choice`. Replace with env vars (`GROQ_API_KEY`, `GEMINI_API_KEY`).
- [x] **Hardcoded URLs everywhere.** `http://localhost:5000`, `http://127.0.0.1:8000` in about 12 frontend files; `http://0.0.0.0:9000` in the backend; CORS fixed to `http://localhost:3000`. Move to `REACT_APP_API_URL`, `REACT_APP_LLM_URL`, `ML_URL`, `CORS_ORIGIN`. One axios instance for the frontend.
- [x] **LLM service is unauthenticated** with `allow_origins=["*"]`, and anyone can burn your free API quota. Put it behind the Express API (JWT checked) or add a token check plus rate limit.
- [x] **Shared global conversation state.** `MainAgent.conversation_history` is a single instance attribute overwritten per request. Concurrent users race on it. Make the agent stateless per request.
- [x] **Default CRA test is broken.** `App.test.js` looks for "learn react". CI would fail.

## High

- [x] **Finance data is not persisted.** Expenses, income, budget, savings, bills live only in React state (`Finance.js`). A refresh wipes them, and the finance score cannot reflect them. Persist to the backend (a `Transaction` model) and derive finance features from it.
- [x] **Scattered storage.** Sleep, menstrual, journal and fitness data are in `localStorage` only: no sync across devices, lost on clear, not tied to the user. Move to MongoDB collections.
- [x] **Scores are not explainable or deterministic.** `generate_full_profile` samples a random cluster and adds random noise, so the same 15 answers can give different scores. Seed per user or use the cluster mean, and show "estimated" versus "measured" features in the UI.
- [x] **Training data is synthetic** (`lifesync_synthetic_dataset_20k.csv`, `lifesync_dataset.csv`). Be upfront about it in the README and the notebooks; do not claim clinical validity.
- [x] **Mental-health content without safeguards.** Depression / anxiety / trauma tests and LLM advice need a visible disclaimer ("not medical advice"), crisis resources, and a guard in the LLM prompts for self-harm content.
- [x] **Cron job is wasteful and wrong.** `score.job.js` recomputes every user's score every 20 minutes via the ML service even when features did not change. It will hammer a sleeping free-tier ML service. Remove it (scores are already recomputed on update) or recompute only changed profiles.
- [x] **No input validation.** Register/login accept any body; no email format check, no password rules, no length limits. `updateUserProfile` accepts arbitrary keys (normalizer drops unknown ones, but NaN becomes a stored `NaN`). Add zod or joi.
- [ ] **JWT in `localStorage`** (XSS-exposed) and `protect` does not handle a deleted user (`req.user` becomes `null`, later `req.user._id` throws). Return 401 when the user is null. Consider httpOnly cookies.
- [x] **No security middleware.** Add `helmet`, `express-rate-limit` (strict on `/auth/*`), and body size limits. Error handler returns `err.message` to the client; return a generic message in production.
- [x] **Unpinned ML dependencies.** `Models/requirements.txt` has no versions, but the models are pickles/joblib files that break across scikit-learn or LightGBM versions. Pin the exact versions used for training.

## Medium

- [x] **Duplicate folders** `Backend/Backend/` and `Frontend/Frontend/`. Delete them. Also delete committed `__pycache__` if any appear.
- [x] **Backend `start` script runs `nodemon`** (listed as a runtime dependency). Use `node src/server.js` for start and `nodemon` as a dev script and devDependency.
- [x] **`dotenv.config()` runs after imports in `server.js`.** ES-module imports are hoisted, so modules that read `process.env` at import time may see nothing. Use `import "dotenv/config"` first.
- [ ] **Controllers lack try/catch in places** (`getDashboardData`, `updateUserProfile`). Express 5 forwards rejected promises to the error handler, so it works, but the handler returns 500 with the raw message.
- [ ] **No pagination, indexes or schema for `features`** (`type: Object`). Define a typed schema or at least validate keys.
- [x] **Dead or unused code**: `score.service.js` imports `LifeSyncProfile` and `normalizeFeatureSchema` but does not use them; `genenrateToken.js` (typo, and unused since controllers sign inline); `FeatureCard`, `LifeSyncIntro` may be unused.
- [ ] **Agent response parsing is brittle.** `_extract_nl_response` string-munges the model output. Use structured output / JSON mode, and return only the final merged answer. The chat UI shows only the first worker's reply, so multi-topic questions lose answers.
- [ ] **Mixed LLM providers** (Groq for routing, Gemini for workers) double the key and quota handling. Pick one for the demo.
- [ ] **CRA is deprecated.** `react-scripts` 5 with React 19 works but is unmaintained. Consider Vite (a small migration), and it builds faster on free CI.
- [ ] **Console `print` of full outputs** in `Agent.py`; use `logging`.

## Low / polish

- [ ] Accessibility pass (labels, focus states, contrast, alt text on the 14 large PNGs).
- [ ] Optimize `src/assets` (8 MB of PNGs). Convert to WebP, lazy-load.
- [ ] Add loading, empty and error states on every API call (several `catch` blocks only `console.error`).
- [ ] Currency is hardcoded to Rupees (`₹`); make it a setting.
- [ ] Add ESLint + Prettier config shared across the repo; fix `react-hooks/exhaustive-deps` warnings.
- [x] Add a `LICENSE`.

## Tests currently present

None that work. Needed minimum: backend auth and profile route tests (supertest + mongodb-memory-server), ML `enforce_constraints` / `predict_scores` pytest, one frontend smoke test, GitHub Actions to run them.


## Status note (2026-12-21)
Ticked items are fixed in code (see `07-feature-map.md`). Still open: rotate the secrets that were in `Backend/.env` (manual), JWT in `localStorage` (accepted trade-off, see `06-resume-guide.md`), structured-output parsing in the LLM agent, mixed Groq/Gemini providers, CRA to Vite, image optimisation, currency setting, ESLint/Prettier config, `google-generativeai` deprecation.
