# 04 - Focus Sections and Roadmap

Goal: a **live, free-to-host, resume-ready** LifeSync. Work top to bottom. Each section lists the outcome and the "done" check. Detail for each item is in `02-code-review-findings.md`.

## Phase 0 - Make it safe to publish (1 day)

1. **Repo hygiene** - delete `Backend/Backend` and `Frontend/Frontend`; add `.gitignore` per service; rotate leaked secrets; add `.env.example` files. *Done when:* `git ls-files` shows no secrets or duplicates.
2. **Config via env vars** - replace every hardcoded URL and API key; fix invalid LLM JSON configs. *Done when:* app runs with only `.env` changes.
3. **Monorepo run script** - root `README` plus one command (docker-compose or npm scripts) to start all four services.

## Phase 1 - Make the core promise real (3-5 days)

4. **Persist all tracker data** - `Transaction`, `SleepLog`, `JournalEntry`, `CycleLog`, `HabitLog` collections; remove localStorage as source of truth. *Done when:* refresh and re-login keep everything.
5. **Finance -> score loop** - derive finance features (`total_expense`, `budget_adherence_ratio`, `savings_ratio` ...) from stored transactions, not manual entry.
6. **Score history and trends** - store a score snapshot per day/week; add a trend chart on Home and "what changed" deltas. This is the biggest competitive gap.
7. **Explainable scores** - return top contributing features per domain (feature importances are already in the notebooks / `feature_influence.json`); show "why this score" in `ScoreDetailsModal`. Make inference deterministic per user (seed or cluster mean) and label estimated values.

## Phase 2 - Security and robustness (2-3 days)

8. **Auth hardening** - validation (zod), rate limit on `/auth`, helmet, null-user guard, generic error messages; decide on httpOnly cookie versus localStorage token.
9. **Protect the LLM** - route chat through Express with JWT, per-user rate limit, stateless agent, structured JSON output, merged multi-worker answer.
10. **Safety layer** - disclaimer banner, crisis resources, prompt guardrails on Mind worker.
11. **Remove the cron job** (or make it incremental).

## Phase 3 - Retention and UX (3-4 days)

12. **PWA + mobile polish** - manifest, service worker, installable, responsive check at 375px.
13. **Reminders and streaks** - in-app streak counters plus optional email reminders (free tier of Resend / Brevo) or browser notifications.
14. **Onboarding, empty, loading and error states** everywhere; skeleton loaders (important because free hosts cold-start).
15. **Privacy page, data export (JSON/CSV), delete account.**
16. **Demo mode** - one-click demo user with seeded data so recruiters see value without signing up.

## Phase 4 - Quality signals for reviewers (2 days)

17. **Tests** - supertest auth/profile, pytest for ML, one frontend smoke test; replace the broken `App.test.js`.
18. **CI** - GitHub Actions: lint + test + build on every PR; status badge in README.
19. **API docs** - FastAPI `/docs` already exists; add an OpenAPI or Postman collection for the Express API.
20. **Observability** - basic structured logging, `/health` endpoints, free uptime monitor (UptimeRobot) that also keeps the free hosts warm.

## Phase 5 - Resume polish (1-2 days)

21. README with architecture diagram, screenshots/GIF, live link, demo credentials, ML methodology and honest limitations.
22. 2-minute demo video. 
23. Short blog post / case study (see `06-resume-guide.md`).

## Stretch (only after the above)

- CSV import for bank statements (cheap stand-in for bank sync).
- Google Fit / Apple Health export import.
- Weekly AI-generated summary email.
- Replace pickle models with ONNX for smaller, safer deploys.
- Migrate CRA to Vite.

## Scope guard

Do **not** add more domain pages. The market shows breadth is common; persistence, trends and explainability are what is missing. Cut or hide anything half-built (for example the menstrual tracker if it stays localStorage-only) rather than ship it broken.

---

## Status (2026-12-04)

| # | Item | Status |
|---|------|--------|
| 1 | Repo hygiene (duplicates removed, `.gitignore`, `.env.example` files) | Done. **Still manual:** rotate Mongo password / JWT secret / any real API key. |
| 2 | Config via env vars (backend, frontend, LLM, ML); invalid LLM JSON fixed | Done |
| 3 | One-command run (`docker-compose.yml`, Dockerfiles, root README) | Written, **never run** (no Docker build attempted) |
| 4 | Persist tracker + expense data (`/api/tracker/:key`, `/api/finance/expenses`) | Done. Backend 9/9 tests (stubbed ML). Frontend 5/5 tests + build OK. |
| 5 | Finance -> score loop (`finance.features.js`) | Done. Bills not yet wired (BillsManager unused on Finance page). |

Also done (from Phase 2): helmet, auth rate limit, zod validation, 401 on missing user, cron removed, stateless LLM agent, LLM rate limit and safety prompts, deterministic ML inference, pinned Python deps.

Verified live: ML service `/infer-profile` -> `/predict-scores` returns scores; identical answers give identical output.

Not verified: full stack together with real MongoDB, real Groq/Gemini calls, Docker builds, frontend against live backend.

## Status (2026-12-21)

| # | Item | Status |
|---|------|--------|
| 7 | Explainable scores | Done: ML `/explain-scores`, `GET /api/lifesync/explain`, "Why you got this score" in the score modal |
| 12 | PWA | Done: `public/service-worker.js` (app shell + static cache, never API), verified offline on a production build |
| 13 | Reminders and streaks | Streak counter done. **Not done:** email / push reminders (needs an email provider account) |
| 14 | Loading, empty and error states | Done for the auth flow (pending buttons, cold-start hint), bills empty state, questionnaire errors; `alert()` calls removed |
| 15 | Privacy page, export, delete | Done: `/privacy` |
| 16 | Demo mode | Done: `POST /api/auth/demo`, button on landing and login, accounts purged after 24 h |
| 18 | CI | Removed on request (2026-12-21): no GitHub Actions. Tests run locally, see README |
| 19 | API docs | Done: `Backend/src/openapi.yaml` at `GET /openapi.yaml` |
| 20 | Observability | JSON request logs in production, `/health` reports DB state (503 when down). **Not done:** uptime monitor (external account) |
| 21 | README | Done: architecture, features, tests, limitations, screenshots. Badge `OWNER/REPO` needs filling in |
| 22-23 | Demo video, blog post | Not code: pending |
| Extra | Retake questionnaire, finance context to the AI coach, bills list, a11y labels, LICENSE | Done |
