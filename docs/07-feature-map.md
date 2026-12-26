# 07 - Feature Map (end-to-end audit)

Audit date: 2026-12-04. Feature freeze: no new features. This file is the living map; update the Status column as each fix is verified in the running app (Step 2).

## How it was verified

Real stack, not mocks: ML service (uvicorn :9000) + Express API (:5000) + real MongoDB (mongod 8.2.6 in-memory, :27018) + React dev server (:3000), driven with a browser (Playwright) and a scripted API walk-through. Temp env vars only; `Backend/.env` was not read or changed.

**Not testable here:** the LLM service. Importing `google-generativeai` fails on this machine ("DLL load failed while importing cygrpc: An Application Control policy has blocked this file") and no Groq/Gemini keys exist. Everything chat-related is UNVERIFIED.

Status key: **E2E** = driven through the UI against the real API + DB, result observed. **API** = verified through HTTP only, UI path not driven. **Partial / Not connected / Broken / Unverified**. Unit tests alone are not counted.

## Feature map

| # | Feature | UI | API | Service / job | DB | Output | Status | Evidence |
|---|---------|----|-----|---------------|----|--------|--------|----------|
| 1 | Landing | `/` Landing.js | none | none | none | Button to /login | E2E (static) | Source only; no data |
| 2 | Register | `/register` | `POST /api/auth/register` | zod validate, bcrypt, JWT | `users` | Token in localStorage, redirect `/questions` | **E2E** | UI register -> landed on `/questions`; weak password -> 400 validation |
| 3 | Login | `/login` | `POST /api/auth/login` | bcrypt, JWT | `users` | Token, redirect `/home` | **API** | API login 200 + token. UI login form not driven |
| 4 | Route protection | ProtectedRoute | `protect` middleware | JWT verify | `users` | 401 / redirect | **API** | No token -> 401; user B cannot read A's data. UI redirect only covered by a unit test |
| 5 | Questionnaire (15 Qs) | `/questions` | none until step 6 | none | none (React state) | answers object | **E2E** | Answered 15 questions in UI, reached completion screen |
| 6 | Generate profile | CompletionPage (rendered inside `/questions`) | `POST /api/lifesync/infer-profile` | Express -> ML `/infer-profile` (GMM sampling) -> normalize -> ML `/predict-scores` | `lifesyncprofiles` (41 features + 5 scores) | Scores on Home | **E2E** | UI click -> alert -> `/home` showed Life 56.83, Health 44.7, Finance 54.1; API returned 41 features |
| 7 | Dashboard / Home | `/home` | `GET /api/lifesync/dashboard` | none | `lifesyncprofiles` | 5 score cards, status text | **E2E** (scores) | Screenshot of real scores. **Fake parts:** "+5% this week" hardcoded (Home.js:160), name "LifeSync User" hardcoded (Navbar.js:67) |
| 8 | Score detail modal | Home -> ScoreDetailsModal | none | none | none | Static text per score | Not driven | Not checked |
| 9 | Profile editor | `/profile` | `GET /profile`, `POST /update-profile` | normalize -> ML predict | `lifesyncprofiles` | Edited features, rescored | **Partial / Broken** | Saving overwrote finance-derived features with stale values (`total_expense` 30000 -> 58125 while expenses sum 30000). Invalid input (`steps_count:-5`) -> HTTP 500 `{"success":false}` instead of 400 |
| 10 | Expense tracker | Finance -> Track Expenses | `GET/POST/DELETE /api/finance/expenses` | `finance.features.js` -> ML predict | `expenses`, `lifesyncprofiles` | Expense list, total, new finance score | **E2E** (with defect) | Added in UI, reloaded page, expense persisted and UI total matched DB. **Defect:** see Bug B1 |
| 11 | Income / Budget / Savings / Emergency fund | Finance modals | `GET/PUT /api/tracker/finance` | `finance.features.js` -> ML predict | `trackerdatas` | Finance features + score | **API** | PUT finance returned new finance score (51.79 -> 55.09). UI modals not driven. Modal "Save" button only closes the modal (Finance.js:75); real save is the debounced autosave |
| 12 | Bills manager | none (BillsManager.js unused) | none | `finance.features.js` reads `finance.bills` | none | Never populated | **Not connected** | No import in any page; debt-pressure term for bills always 0 |
| 13 | Finance AI chat | Finance chat panel | direct `POST {LLM_URL}/query` | LLM router + workers | none | Chat reply | **Unverified** | LLM service cannot start on this machine |
| 14 | Hydration tracker | Health page | `POST /update-profile-partial` | ML predict | `lifesyncprofiles` | `water_intake_liters` stored | **Partial** | Stored, but water 0 vs 6 L gave identical Health score (44.79 vs 44.79): zero effect on any score |
| 15 | Fitness tracker | Health modal | `POST /update-profile-partial`, `GET/PUT /tracker/fitness` | ML predict | `lifesyncprofiles`, `trackerdatas` | Steps/calories/distance stored | **API** | steps 500 vs 20000 moved Health 38.33 -> 45.65. UI modal not driven |
| 16 | Sleep tracker | Health modal | `GET/PUT /tracker/sleep` | none | `trackerdatas` | Saved log list | **Partial** | Persists across calls and is user-scoped, but `sleep_hours` in the profile stayed 7.2 after logging: not connected to scores |
| 17 | Menstrual cycle tracker | Health modal | `GET/PUT /tracker/cycle` | none | `trackerdatas` | Saved answers/entries | **API (persist only)** | Persistence works by contract; no score link. UI not driven |
| 18 | Meal planner | Health modal | none | none | none | Local React state | **Not connected** | `useState` only; nothing saved, nothing scored |
| 19 | Mental-health tests | Mind -> MentalHealthTestModal | none | none | none | Percent shown in modal, discarded | **Not connected** | No API call in component; `depression_score`/`anxiety_score` never updated by the test. (Setting `depression_score` 5 vs 95 via API moved Mind 67.96 -> 61.51, so the input matters; UI just never sends it) |
| 20 | Emotional plan / journal | Mind -> EmotionalPlanModal | `GET/PUT /tracker/journal` | none | `trackerdatas` | Saved log + entries | **API (persist only)** | By contract; no score link; UI not driven |
| 21 | Mind AI chat | Mind chat panel | direct `POST {LLM_URL}/query` | LLM | none | Reply | **Unverified** | As #13 |
| 22 | Productivity page | `/productivity` | none | none | none | Hard-coded demo tasks and charts | **Not connected (mock)** | Productivity.js has no state or API calls; checkbox state is not saved. `tasks_completed` 1 vs 60 changed Productivity 61.63 -> 61.79 (negligible) |
| 23 | AI Counselor | `/ai` | direct `POST {LLM_URL}/query` | Router + 5 workers (Groq, Gemini) | none | Chat reply | **Unverified** | Page renders; reply not captured (inconclusive); LLM service cannot run here. No auth on `/query` |
| 24 | Logout | none | none | none | none | none | **Missing** | No logout control anywhere (grep for logout/removeItem found nothing) |
| 25 | Score cron | none | none | removed | none | none | Removed | Deleted in the earlier hardening pass |

Dead code / duplicates: `/completion` route duplicates the completion step already rendered inside `/questions`; `LifeSyncIntro.js`, `ChartCard.js`, `BillsManager.js` and the top-level `FeatureCard.js`/`ScoreCard.js` are not used by any page; the Expense modal has a duplicated "Expense Tracker" heading.

## User workflow, first input to final result

1. Landing -> Get Started -> Login (new users must find Register through the Login page link).
2. Register -> `/questions` -> 15 answers -> "Generate My LifeSync Profile" -> alert -> `/home`. **Works.**
3. Home shows scores. Domain pages let the user log data. Of those logs, only expenses, finance settings, fitness numbers and the raw Profile editor change scores. Hydration, sleep, mental-health tests, meal plan and productivity change nothing.
4. Returning user: Login -> always `/home`.

### Gaps, dead ends, ordering problems

- **G1. Login always goes to `/home`, even if the questionnaire was never finished.** Evidence: dashboard returns `{"scores":null}` before profile generation, and Home renders `scores?.life_score ?? 0`, i.e. 0s with no prompt to finish. Every "partial update" call returns 404 "Profile not found" in that state.
- **G2. No way to retake the questionnaire and no logout.**
- **G3. Two sources of truth for finance** (Profile editor and Finance page both write the same features; Profile save wins and is stale).
- **G4. Several trackers look functional but have no effect on any score** (hydration, sleep, tests, meal plan, productivity). A user (or an investor) would assume they do.
- **G5. Fake numbers on the main screen** ("+5% this week", hardcoded name). There is no score history, so the weekly claim cannot be true.
- **G6. "Save" buttons in Finance modals just close the modal** (autosave runs in the background), which reads as a broken save.

## Bugs found (with evidence)

- **B1 (High).** First expense, with no finance settings entered, replaces the ML cold-start finance baseline with zeros (`budget_limit` 41152 -> 0, `savings_ratio` -> 0, `emergency_fund_score` -> 0) and cut Finance from 54.1 to 35.4 (Life 56.83 -> 53.55) from one 30,000 expense. Cause: `refreshFinanceFeatures` writes defaults for unset fields instead of keeping existing values.
- **B2 (High).** Profile editor save overwrites derived finance features with stale values (see #9).
- **B3 (Medium).** `POST /update-profile` with invalid values returns 500 instead of a 400 validation error.
- **B4 (Medium).** `/query` LLM endpoint has no authentication; any caller can use the free-tier quota. CORS and rate limit exist; auth does not.

## Prioritized fix list (awaiting approval)

Rules: fix only what exists, no new features; one item at a time, verify in the running app, then update this map.

1. **B1** Finance baseline overwritten: keep existing feature values for fields the user has not set. (Core promise; visible on first expense.)
2. **G1** Route a logged-in user without a profile to `/questions` (or show a clear prompt) instead of zeros.
3. **B2 / G3** Single source of truth: Profile editor must not overwrite finance features derived from tracked data (make those fields read-only there, or stop sending them).
4. **B3** Validate `update-profile` / `update-profile-partial` input and return 400 with a message.
5. **G5** Remove or label the fake "+5% this week" and show the real user name.
6. **G4** Hide or label as "not scored yet" the trackers that do not affect scores (hydration, sleep, meal planner, mental-health tests, productivity), or wire only the ones that map directly to an existing feature (decision needed: wiring is arguably a new feature, hiding is not).
7. **G2** Add a logout control (clears token, returns to `/login`).
8. **G6** Rename modal "Save" to "Done" (autosave already runs).
9. **B4** Require the JWT on the chat path (proxy through Express) so the LLM quota is protected.
10. Delete confirmed dead code (`/completion` route, unused components, duplicate heading).
11. Re-verify the LLM chat on a machine where `grpc` loads and with real keys (cannot be done here), and re-run the full compose stack.

## Verification log (Step 2)

Each fix was checked in the running app (React dev server + Express + real MongoDB + ML service, browser-driven). Backend tests 11/11, frontend tests 5/5 + production build compiles, ML tests 8/8.

| # | Item | Fixed | Verified in running app |
|---|------|-------|-------------------------|
| 1 | B1 expense wiped finance baseline | `finance.features.js` derives a feature only when its inputs exist; expense features only once the user has logged expenses (delete forces reset to 0) | New user: baseline budget/savings/emergency kept after first expense (`total_expense` 58125 -> 30000, score 51.79 -> 43.91); income-only edit leaves expense baseline (Finance 51.79 -> 59); add 700 -> 700, delete -> 0 |
| 2 | G1 no-profile user saw zeros | Home redirects to `/questions` when dashboard scores are null | User with token and no profile opening `/home` landed on `/questions` |
| 3 | B2/G3 Profile editor clobbered finance | Finance fields read-only on Profile; save sends only editable fields to `/update-profile-partial`; duplicate `/update-profile` route and controller deleted | Edited Sleep to 9 in UI; `total_expense`, budget, savings unchanged; Finance inputs disabled |
| 4 | B3 invalid input gave 500 | zod `profilePatchSchema` (bounds mirror ML schema, ints enforced, unknown keys stripped) | API: -5, "abc", 12.5 steps -> 400; 9000 and unknown key -> 200 |
| 5 | G5 fake numbers | Removed "+5% this week"; Navbar shows real name | Home shows "Flow Tester", no fake text |
| 6 | G4 trackers that do not score | Labelled (hydration, sleep, cycle, meal planner, mood quizzes, Productivity preview). Chosen over wiring because the freeze forbids new features | Text present on Health, Mind, Productivity |
| 7 | G2 no logout | Logout item in sidebar | Click -> token/user cleared, `/home` bounced to `/login`; UI login works |
| 8 | G6 misleading Save | Modal footer is one "Done" button (autosave) | Footer shows only "Done" |
| 9 | B4 chat unauthenticated | `LLM/auth.py` verifies the API's JWT (HS256, shared `JWT_SECRET`); frontend uses a `llm` axios instance with the token; Dockerfile copies `auth.py` | Behind a stub `/query` using the real `auth.py`: none/garbage/forged -> 401, valid -> 200, unset secret -> 503; UI chat sent the authenticated request and rendered the reply |
| 10 | Dead code | Deleted LifeSyncIntro, ChartCard, FeatureCard, ScoreCard (+ their CSS), `/completion` route, duplicate modal heading. `BillsManager` kept (wiring it would be a feature) | Build compiles, tests pass, `/completion` falls back to `/` |
| 11 | Real LLM + Docker | Not done: blocked by environment | See below |

### Extra defects found and fixed during Step 2

- **B5.** Finance page invented sample finances (salary 50000, emergency fund 40000, debt 8000) and the first edit saved them as the user's data. Defaults are now 0. Verified: modal shows 0; entered income persisted.
- **B6.** Step and calorie goals were posted to the profile API and silently dropped. Now stored in the saved fitness tracker data. Verified: set 12000, reload, Daily Step Goal shows 40% (4750/12000).
- **B7.** `LLM/Dockerfile` copies files by name and would have missed `auth.py` (container crash on import). Fixed.
- **B8.** React "key spread" warning in Mind.js quiz cards. Fixed; console clean.

### Round 3 (finalization)

- **Productivity** is now a real to-do list (`useTracker("productivity")`); server derives task_completion_ratio / priority_task_completion_ratio. Verified: 3 tasks, 1 done -> Productivity 70.23 -> 55.93.
- **Sleep** log -> sleep_hours / sleep_time_variance. Verified: 01:00-06:00 -> Health 79.33 -> 49.47.
- **Mood quizzes** (depression/anxiety/stress/trauma) save to profile and move Mind score (depression 100: Mind 73.67 -> 63.86). Sentiment quiz is display only.
- **Bills** wired into Finance page; unpaid bills feed debt_pressure.
- **Meal plan** and fitness goals persist per user (not scored).
- **Chat**: UI now shows every worker reply and sends history as `[{user, response}]`. Verified on `/ai` against the real `Agent_API` pipeline (fake Groq, stubbed Gemini): 401 without token, two worker replies rendered.
- **Tests**: backend 13/13, frontend 8/8, production build compiles.

### Still open (needs the user)

- **Real Groq/Gemini calls.** Not run: no keys, and grpc is blocked on the dev machine. Pipeline, auth and UI verified with fakes only.
- **Docker stack.** Docker Desktop daemon was off; `docker compose config` validates, images never built.
- **Finance chat context.** Frontend sends `finance_context`/`expenses`, but `UserQuery` ignores them, so the LLM never sees them.
- **Unscored by design/model:** hydration (no model effect), cycle tracker, sentiment quiz.
- **Model quirk.** First small expense can lower Finance via expense_tracking_score/total_expense. Model-level, unchanged.
- **Secrets.** Rotate everything in `Backend/.env` before any public deploy.


## Round 4 (2026-12-18): status audit and new work

Baseline re-checked at start: backend 13/13, frontend 8/8. ML pytest could not run on this machine (`joblib` not installed in the local Python; CI installs it).

### Status by area

| Area | State |
|------|-------|
| Auth, validation, rate limit, helmet | Completed |
| Questionnaire -> profile -> scores | Completed |
| Finance (expenses, income, budget, bills) -> score | Completed |
| Sleep, productivity, mood quizzes -> score | Completed |
| Fitness, hydration, cycle, meal plan, journal | Persisted. Only fitness feeds scores; the rest are labelled "not scored" |
| Score history and trend (roadmap #6) | **Completed this round** |
| Data export and delete account (roadmap #15, partial) | **Completed this round** (no privacy page yet) |
| CI (roadmap #18) | Added then removed on request (2026-12-21) |
| Chat / AI Counselor | Under development: verified with fakes only; finance context not sent to LLM |
| Explainable scores (#7) | Pending |
| PWA (#12), reminders/streaks (#13), demo mode (#16) | Pending |
| API docs (#19), logging/uptime (#20), README polish (#21-23) | Pending |
| Docker stack | Written, never built |

### Added this round

- `ScoreSnapshot` model (one per user per UTC day), recorded wherever scores are saved (profile creation, partial update, derived/finance updates). Snapshot failures never block a score update.
- `GET /api/lifesync/history?days=30` -> `{ points, delta }`; Home shows a 30-day Life-score trend and per-domain change vs previous recorded day.
- `GET /api/users/export` (own data only, no password hash) and `DELETE /api/users/me` (requires password; wipes profile, trackers, expenses, history). UI on the Profile page.
- Tests: backend 16/16, frontend 10/10.


## Round 5 (2026-12-21): full-page audit and roadmap completion

Audited against the real stack (in-memory MongoDB, ML service on Python 3.11, Express, React dev server) driven with Playwright. All pages rendered with no console errors or failed requests: Home, Health, Finance, Mind, Productivity, AI Counsellor, Profile, Privacy.

### Page-by-page result

| Page | Result |
|------|--------|
| Productivity | Add 3 tasks, tick one, reload: persisted; Productivity 78.58 -> 58.58 |
| Finance | Income, budget, expense, savings, emergency fund and bills each save, survive reload and rescore (63.35 -> 64.64 -> 55.31 -> 51.88 -> 53.41 across the steps) |
| Health | Fitness, sleep, meal planner, hydration, cycle modals all open |
| Mind | Quiz modal opens (not driven through to a result in this round) |
| Profile | Save, export, delete, **new:** retake questionnaire (finance budget and expenses kept: budget 40000, total_expense 20800) |
| AI Counsellor | UI sends the token and shows an error when the LLM service is down. With the service running and the LLM calls faked: 401 without a token, 200 with, finance data reaches the prompt |
| Demo, streak, explain, PWA | Verified in browser (demo -> 7-day streak; explain modal lists real drivers; service worker caches the shell and serves `/privacy` offline) |

### Defects found and fixed
- **Bills were invisible unless due within 7 days.** A bill whose due day had passed could not be marked paid or removed but still counted as unpaid debt. Now every bill is listed with Overdue / Due in N days / Paid and Mark paid / Mark unpaid.
- Score modal badge was hard-coded "Good". Now follows the score.
- Register showed only "Validation failed". Now shows the first field error.
- `alert()` popups removed (login welcome, profile save, profile generation).
- Unlabelled finance inputs and hydration buttons (screen readers) now have labels.
- Finance chat sent `finance_context` and `expenses` but the LLM service dropped them. Now summarised (numbers and short category names only) into the finance worker prompt.
- `Models/requirements-dev.txt` did not include `requirements.txt`, so a fresh `pip install -r requirements-dev.txt` could not run the ML tests.
- `LLM/Dockerfile` now copies `finance_context.py`.

### Tests
Backend 19/19, frontend 16/16, ML 9/9, LLM 3/3. Production build compiles.

### Still open (needs the user)
- Real Groq and Gemini calls (no keys here).
- Docker images never built (Docker Desktop daemon was off).
- Rotate everything in `Backend/.env`.
- Uptime monitor, email reminders, demo video, blog post.
- `google-generativeai` is deprecated upstream (the LLM service prints a warning at import); migrate to `google-genai` before it stops working.
- Unscored by design: hydration, cycle, sentiment quiz.


## Config and Docker (2026-12-21)
- One root `.env` (+ `.env.example`) replaces `Backend/.env`, `Backend/.env.example`, `Frontend/.env.example`, `LLM/.env.example`. Backend loads it via `Backend/src/env.js`, LLM via `load_dotenv` in `Agent_API.py`, Frontend via `Frontend/scripts/load-env.js` (CRA only reads `Frontend/.env` natively). Backend port variable is now `API_PORT` (`PORT` still honoured, Compose sets it).
- `docker-compose.yml`: mongo, ml, llm, api, web with healthchecks, `service_healthy` ordering, `restart: unless-stopped`, mongo published on 127.0.0.1 only. `docker compose config` validates; images were **not built** (Docker daemon was off).
- GitHub Actions workflow deleted.
