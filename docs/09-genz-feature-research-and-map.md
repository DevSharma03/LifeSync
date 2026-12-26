# 09 — End-to-End Feature Verification & Gen-Z 4-Pillar Feature Map

Created: **2026-12-26**  
Scope:
1. **Verified Current Full-Stack Feature & Signal Map (`v3.0`)** — UI routes, Express API endpoints, MongoDB collections, FastAPI ML/LLM pipelines, and exact 41-feature LightGBM bindings.
2. **Gen-Z Market & Behavioral Research (`2025–2026`)** — why digital-native users retain or churn across health, money, focus, and mental-wellness apps.
3. **New Feature Map Across All 4 Pillars + Cross-Pillar AI** — mapping researched features directly to **Health**, **Finance**, **Productivity**, and **Mind**, including exact bindings to under-utilized `FullProfileInput` ML signals and `TrackerData` schemas.

---

## 1. Architecture & Cascade Flow Overview

```mermaid
flowchart LR
  UI["Mobile-First React PWA (Pastel Pop / Matcha Oat)"]
  API["Express 5 API (:5000)"]
  DB[("MongoDB (users, profiles, trackers, expenses, snapshots)")]
  ML["FastAPI ML (:9000) GMM + Cascaded LightGBM"]
  LLM["FastAPI Aura LLM (:8000) Router + 5 Workers"]

  UI -->|"JWT REST"| API
  API --> DB
  API -->|"41 Strict Features"| ML
  ML -->|"Health -> Mind -> Focus -> Finance -> Life"| API
  UI -->|"JWT + Domain Context"| LLM
```

---

## 2. Verified Current Production Feature Map (`v3.0`)

Every feature listed in the application has been audited end-to-end across `Frontend/src`, `Backend/src`, `Models/`, and `LLM/`:

| # | Domain | Feature / Studio | Frontend Component | API Endpoint(s) | Storage (`MongoDB`) | ML / Score Mapping | Status |
|---|--------|------------------|--------------------|-----------------|---------------------|--------------------|--------|
| 1 | **Core** | Editorial Landing, Live Score Playground & **About / Terms & Trust (`#about`)** | `pages/Landing.js` | `POST /api/auth/demo` (for instant demo) | `users`, `lifesyncprofiles`, `trackerdatas`, `expenses`, `scoresnapshots` | Interactive client simulation + live demo seeding (7-day history) | Verified |
| 2 | **Core** | Split-Card Auth (`Sign In` / `Create Account`) | `pages/Login.js`, `pages/Register.js` | `POST /api/auth/login`, `POST /api/auth/register` | `users` | Issues HS256 JWT shared across Express & LLM | Verified |
| 3 | **Core** | 15-Question Cold-Start Check-In | `pages/Questionnaire.js`, `pages/CompletionPage.js` | `POST /api/lifesync/infer-profile` | `lifesyncprofiles`, `scoresnapshots` | 15 latent answers (`UserColdStart`) -> GMM `/infer-profile` -> 41 observable features -> `/predict-scores` | Verified |
| 4 | **Core** | Dashboard, Aura Pulse, Concentric Score Ring & What-If Simulator | `pages/Home.js`, `components/TrendCard.js` | `GET /api/lifesync/dashboard`, `GET /api/lifesync/history?days=30`, `GET /api/lifesync/profile` | `lifesyncprofiles`, `scoresnapshots` | Displays 5 cascaded scores, 7D/14D/30D trajectory, consecutive-day streak, day-over-day deltas | Verified |
| 5 | **Core** | Explainable ML Drivers Modal ("Why this score?") | `components/ScoreDetailsModal.js` | `GET /api/lifesync/explain` | Reads `lifesyncprofiles` | LightGBM feature-swap attribution against healthy reference targets | Verified |
| 6 | **Core** | Profile 41-Signal Editor, Theme Selector, Data Export & Account Deletion | `pages/Profile.js`, `pages/Privacy.js` | `GET /api/lifesync/profile`, `POST /api/lifesync/update-profile-partial`, `GET /api/users/export`, `DELETE /api/users/me` | All user collections | Bounds-clamped & integer-normalized on client + Zod `profilePatchSchema` on server; Finance fields read-only | Verified |
| 7 | **Health** | Sleep Cycle Sanctuary | `pages/Health.js`, `components/SleepCycleTracker.js` | `GET/PUT /api/tracker/sleep` | `trackerdatas` (`key: "sleep"`), `lifesyncprofiles` | `derived.features.js` computes rolling 7-log `sleep_hours` & `sleep_time_variance` -> **Feeds Health Score** | Verified |
| 8 | **Health** | Movement & Fitness (`+500` Quick-Log + Guided Tracker) | `pages/Health.js`, `components/HealthFitnessTracker.js` | `POST /api/lifesync/update-profile-partial`, `GET/PUT /api/tracker/fitness` | `lifesyncprofiles`, `trackerdatas` (`key: "fitness"`) | Clamped updates to `steps_count`, `distance_walked_km`, `calories_burned`, `exercise_days_per_week`, `sedentary_hours` -> **Feeds Health Score** | Verified |
| 9 | **Health** | Daily Hydration Vessel (10 × 0.5L glasses) | `pages/Health.js` | `POST /api/lifesync/update-profile-partial` | `lifesyncprofiles` (`water_intake_liters`) | Persisted in profile; **Saved Only (`0% score penalty`)** | Verified |
| 10 | **Health** | Daily Meal & Micronutrient Planner | `components/HealthDailyMealPlanner.js` | `GET/PUT /api/tracker/meals` | `trackerdatas` (`key: "meals"`) | Persisted per user; **Saved Only (`0% score penalty`)** | Verified |
| 11 | **Health** | Menstrual Cycle & Phase Tracker | `components/MenstrualCycleTracker.js` | `GET/PUT /api/tracker/cycle` | `trackerdatas` (`key: "cycle"`) | Private per-user persistence; **Saved Only (`0% score penalty`)** | Verified |
| 12 | **Finance** | Quick-Log Expense & Expense Tracker Studio | `pages/Finance.js`, `components/FinanceExpenseTracker.js` | `GET/POST/DELETE /api/finance/expenses` | `expenses`, `lifesyncprofiles` | `finance.features.js` derives `total_expense`, `expense_tracking_score`, `budget_adherence_ratio`, `expense_exceeding_ratio` -> **Feeds Finance Score** | Verified |
| 13 | **Finance** | Income, Budget, Savings & Emergency Fund Studios | `pages/Finance.js` (`IncomeManager`, `BudgetPlanner`, `FinanceSavingsPlanner`, `EmergencyFundCalculator`) | `GET/PUT /api/tracker/finance` | `trackerdatas` (`key: "finance"`), `lifesyncprofiles` | `finance.features.js` derives `budget_limit`, `savings_ratio`, `emergency_fund_score`, `debt_pressure_score` -> **Feeds Finance Score** | Verified |
| 14 | **Finance** | Bills & Overdue Reminders (`Mark Paid` / `Mark Unpaid`) | `pages/Finance.js`, `components/BillsManager.js` | `GET/PUT /api/tracker/finance` | `trackerdatas` (`key: "finance"`), `lifesyncprofiles` | Unpaid monthly bills fold directly into `debt_pressure_score` -> **Feeds Finance Score** | Verified |
| 15 | **Finance** | Aura Finance Assistant Drawer | `pages/Finance.js` | `POST {LLM_URL}/query` (`domain: "finance"`) | Stateless JWT-verified LLM call | Summarizes live `finance_context` + `expenses` via `LLM/finance_context.py` into Finance worker prompt | Verified |
| 16 | **Productivity** | Priority Task Queue (`High` / `Medium` / `Low`) + Home Daily Flow | `pages/Productivity.js`, `pages/Home.js` | `GET/PUT /api/tracker/productivity` | `trackerdatas` (`key: "productivity"`), `lifesyncprofiles` | `derived.features.js` computes `tasks_assigned`, `tasks_completed`, `task_completion_ratio`, `priority_task_completion_ratio` -> **Feeds Productivity Score** | Verified |
| 17 | **Productivity** | Deep Work Sprint Timer (`50m` / `25m` / `5m` / `15m`) | `pages/Productivity.js` | Client sprint timer + session counter | Local state | Distraction-free focus cadence paired with priority queue | Verified |
| 18 | **Mind** | Instant 4-7-8 Breath Pacer & Guided Calm Rituals + Gratitude Journal | `pages/Mind.js`, `components/EmotionalPlanModal.js` | `GET/PUT /api/tracker/journal` | `trackerdatas` (`key: "journal"`) | Private server-synced gratitude notes; **Saved Only (`0% score penalty`)** | Verified |
| 19 | **Mind** | Validated Wellness Check-Ins (`PHQ-9`, `GAD-7`, `Stress`, `ACE`) + Sentiment Pulse | `pages/Mind.js`, `components/MentalHealthTestModal.js` | `POST /api/lifesync/update-profile-partial` | `lifesyncprofiles` | Updates `depression_score`, `anxiety_score`, `stress_score`, `childhood_trauma_score` -> **Feeds Mind Score** (`Sentiment` is display-only) | Verified |
| 20 | **AI Coach** | Aura · Multi-Worker AI Life Coach | `pages/ChatBotPage.js` | `POST {LLM_URL}/query` | Stateless JWT-verified LLM call | `LLM/Router.py` dispatches across Health, Fitness, Finance, Mind & General workers | Verified |

---

## 3. Gen-Z Behavioral & Market Research (`2025–2026`)

Research across category-defining Gen-Z apps (**Finch**, **How We Feel**, **Structured**, **Oura / RISE**, **Copilot Money**, **Monarch**, and **Cleo**) surfaced five behavioral principles that drive mobile daily active retention:

1. **Under-10-Second Micro-Interactions Over Heavy Forms:** Digital natives abandon spreadsheet-style data entry. High-retention mobile apps rely on 1-tap chips, visual wheels, CSV/wearable quick-imports, and single thumb-reachable numbers.
2. **Biological & Circadian Alignment ("Anti-Burnout Productivity"):** Gen Z treats burnout as a biological signal rather than a moral failure. Pairing daily workload with sleep debt and circadian energy peaks (*Oura / RISE / Structured*) dramatically outperforms rigid to-do lists.
3. **"Loud Budgeting" & Single Safe-to-Spend Clarity:** Punitive red-ink budgets cause avoidance. Gen-Z money tools (*Copilot, Monarch, Cleo*) win with one dynamic **"Safe-to-Spend Today"** number, celebratory **No-Spend Day Streaks**, subscription creep alerts, and shareable milestone cards.
4. **Somatic Regulation & Granular Affect Labeling:** Instead of blank journal pages or clinical jargon, apps like *How We Feel* (Yale Center for Emotional Intelligence) and *Finch* use color-coded emotion wheels (Energy × Pleasantness), 60-second nervous-system resets (physiological sigh), and **non-toxic "Grace Day" streaks** that never punish rest.
5. **High-Leverage Discovery in LifeSync's Own ML Models:** Out of LifeSync's **41 `FullProfileInput` LightGBM signals**, **15 high-signal features** (such as `screen_time_non_work_hours`, `distraction_ratio`, `mood_stability_score`, `breathing_days_per_week`, `meditation_days_per_week`, `planned_task_hours`, `actual_task_hours`, `time_efficiency_ratio`, `daily_energy_level`, `family_support_ratio`, and `friends_support_ratio`) already exist in the trained ML pipeline—meaning new Gen-Z micro-features can unlock real ML score intelligence **without retraining or breaking the 41-feature schema**.

---

## 4. Researched New Feature Map by Pillar

```mermaid
flowchart TD
  subgraph Health["1. Health & Biometrics"]
    H1["H1: Circadian Sunlight & Caffeine Cutoff"]
    H2["H2: Apple Health / Wearable JSON-CSV Sync"]
    H3["H3: Protein-Fiber Micro-Plate -> diet_ratio Toggle"]
    H4["H4: Cycle-Phase & Rest-Mode Readiness"]
  end

  subgraph Finance["2. Finance Hub"]
    F1["F1: Safe-to-Spend Today Pill"]
    F2["F2: No-Spend Streaks & 24h Impulse Vault"]
    F3["F3: Subscription Creep Radar"]
    F4["F4: Loud-Budgeting Goal Buckets & UPI/CSV Import"]
  end

  subgraph Productivity["3. Productivity (Focus & Flow)"]
    P1["P1: Energy-Matched Task Queue"]
    P2["P2: Auto-Logged Sprint Hours & Visual Timeline"]
    P3["P3: Built-In Brown-Noise / Lo-Fi Focus Audio"]
    P4["P4: 60s End-of-Day Shutdown Ritual"]
  end

  subgraph Mind["4. Mind & Emotional Care"]
    M1["M1: 2D Emotion Wheel (Energy x Pleasantness)"]
    M2["M2: 60s Somatic Resets -> Auto-Scored Rituals"]
    M3["M3: Doomscroll & Screen-Time Breaker"]
    M4["M4: Social Battery Pulse & Grace-Day Shields"]
  end

  subgraph Cross["Cross-Pillar AI & Retention"]
    X1["X1: Personal Cross-Pillar Correlation Cards"]
    X2["X2: Sunday 'LifeSync Wrapped' Story Recap"]
    X3["X3: Full 4-Pillar Context in Aura Coach"]
  end

  Health --> Cross
  Finance --> Cross
  Productivity --> Cross
  Mind --> Cross
```

### Pillar 1 — Health & Biometrics (`Health.js`)

| ID | Researched Feature | Gen-Z UX & Mobile Mechanics | Exact Backend / ML Mapping | Priority |
|----|--------------------|-----------------------------|----------------------------|----------|
| **H1** | **Circadian Wind-Down & Caffeine Cutoff Card** | 1-tap morning sunlight check-in + personalized caffeine cutoff countdown (8h before target bedtime) and blue-light wind-down nudge. | Improves rolling `sleep_time_variance` & `sleep_hours` via `tracker/sleep`; updates `daily_energy_level` (`[0..100]`). | **P0** |
| **H2** | **Zero-Entry Wearable / Health Export Sync** | Mobile file-sheet import for Apple Health / Google Fit / Oura JSON or CSV summaries (plus manual 1-tap sync preview). | Populates `steps_count`, `distance_walked_km`, `calories_burned`, `sleep_hours`, and `sedentary_hours` in one batch patch. | **P1** |
| **H3** | **Protein, Fiber & Micronutrient Plate Presets** | Upgrades `HealthDailyMealPlanner` with 1-tap Gen-Z plate templates (High-Protein Bowl, Gut-Fiber Plate, Iron+B12 Boost) + opt-in score bridge. | Stored in `tracker/meals`; optional user toggle syncs 7-day plate balance to `diet_ratio` (`[0..100]`) while keeping default **0% penalty**. | **P1** |
| **H4** | **Cycle-Phase & Sick-Day Recovery Mode** | Adapts movement targets gently during menstrual/luteal phases or illness days so users aren't pushed into high-strain workouts when recovering. | Reads private `tracker/cycle` phase locally + updates `illness_days_monthly` (`[0..31]`) with empathetic recovery guidance. | **P2** |

---

### Pillar 2 — Finance Hub (`Finance.js`)

| ID | Researched Feature | Gen-Z UX & Mobile Mechanics | Exact Backend / ML Mapping | Priority |
|----|--------------------|-----------------------------|----------------------------|----------|
| **F1** | **"Safe-to-Spend Today" ("In My Pocket") Hero Pill** | Displays one crystal-clear daily discretionary allowance: `(budget_limit - unpaid_bills - discretionary_spent) / days_left_in_month`. | Computed deterministically from `tracker/finance` + `expenses`; directly guides users to improve `budget_adherence_ratio` and `expense_exceeding_ratio`. | **P0** |
| **F2** | **No-Spend Day Streaks & 24h Impulse Cooldown Vault** | Tap `"Lock No-Spend Day"` for dopamine streak badges, or park a tempting online purchase in a 24h Cooldown Vault showing how much Life/Finance score it protects. | Stored in `tracker/finance.impulseVault` & `noSpendDays`; skipped impulse buys raise `savings_ratio` and `expense_tracking_score`. | **P0** |
| **F3** | **Subscription Creep & Recurring Drain Radar** | Automatically groups recurring monthly bills + repeated merchant expenses into a visual "Monthly Burn Radar" with 1-tap cancel/review flags. | Analyzes `tracker/finance.bills` + `expenses`; trimming unused subscriptions reduces unpaid bill load in `debt_pressure_score`. | **P1** |
| **F4** | **"Loud Budgeting" Goal Buckets & UPI/CSV Import** | Shareable pastel progress cards for Sinking Funds (*Emergency Cushion*, *Solo Trip*, *New Laptop*) + instant bank/UPI CSV auto-categorizer. | Feeds `expenses` bulk endpoint + `tracker/finance` emergency/savings buckets -> updates `emergency_fund_score` & `savings_ratio`. | **P1** |
| **F5** | **Aura Finance Tone Modes (`Supportive` vs `Playful Roast`)** | Cleo-inspired opt-in persona toggle inside Finance AI drawer—grounded strictly in real category totals without shaming by default. | Passes `tone_mode` alongside `LLM/finance_context.py` summary to `Workers/Finance.py`. | **P2** |

---

### Pillar 3 — Productivity / Focus & Flow (`Productivity.js`)

| ID | Researched Feature | Gen-Z UX & Mobile Mechanics | Exact Backend / ML Mapping | Priority |
|----|--------------------|-----------------------------|----------------------------|----------|
| **P1** | **Circadian Energy-Matched Task Queue** | Quick-tag tasks by energy cost (`Deep Brain`, `Quick Win`, `Low-Battery`) and auto-highlight the best 3 tasks for the user's current energy state. | Pairs `tracker/productivity` task tags with `daily_energy_level` & `sleep_hours` -> boosts `priority_task_completion_ratio` without burnout. | **P0** |
| **P2** | **Sprint-to-Profile Auto-Bridge & Visual Timeline** | Completing a `25m` or `50m` Deep Work Timer sprint automatically logs focused hours against today's planned task estimates in a *Structured*-style timeline. | Unlocks 5 existing ML features in `derived.features.js`: `planned_task_hours`, `actual_task_hours`, `time_efficiency_ratio`, `focus_level`, and `productivity_gap`! | **P0** |
| **P3** | **Web-Audio Brown Noise & Lo-Fi Focus Soundscapes** | Zero-download, offline-ready Web Audio API sound generator (*Warm Brown Noise*, *Soft Rain*, *Binaural 40Hz*) built directly into the Deep Work Timer card. | Pure client Web Audio API (0 MB bundle bloat, works offline in PWA); increases completed sprints -> higher `actual_task_hours` & `focus_level`. | **P1** |
| **P4** | **60-Second End-of-Day Shutdown Ritual** | Evening mobile bottom-sheet that celebrates completed tasks, rolls unfinished items cleanly to tomorrow with zero guilt, and logs tomorrow's top priority. | Snapshots daily `task_completion_ratio` cleanly and prevents stale overdue task buildup in `tasks_assigned`. | **P1** |

---

### Pillar 4 — Mind & Emotional Care (`Mind.js`)

| ID | Researched Feature | Gen-Z UX & Mobile Mechanics | Exact Backend / ML Mapping | Priority |
|----|--------------------|-----------------------------|----------------------------|----------|
| **M1** | **2D Color-Coded Emotion Wheel Check-In** | *How We Feel*-style 5-second tap across 4 pastel quadrants (*Energized & Bright*, *Calm & Grounded*, *Wired & Anxious*, *Tired & Heavy*) + granular feeling word. | Appends timestamped check-in to `tracker/mood_wheel`; derives rolling 7-day `mood_stability_score` (`[0..100]`, active Mind ML signal). | **P0** |
| **M2** | **60s Somatic Nervous-System Resets -> Ritual Signal Bridge** | Adds *Physiological Double-Inhale Sigh* (fastest vagal brake) & *Box Breathing* alongside 4-7-8 pacer, auto-crediting completed sessions. | Unlocks 4 existing Mind ML signals automatically: `breathing_days_per_week`, `breathing_completion_ratio`, `meditation_days_per_week`, `meditation_completion_ratio`! | **P0** |
| **M3** | **Doomscroll & Digital Overload Breaker** | Quick slider/import for non-work screen hours + 1-tap *"Trade 15m scroll for a 90s reset"* micro-challenge. | Directly updates active Mind ML features `screen_time_non_work_hours` (`[0..24]`) and `distraction_ratio` (`[0..100]`). | **P1** |
| **M4** | **Social Battery & Circle Connection Pulse** | Lightweight weekly reflection on energizing vs. draining social time and meaningful check-ins with close friends/family. | Updates active Mind ML signals `friends_support_ratio` (`[0..100]`) and `family_support_ratio` (`[0..100]`) privately. | **P1** |
| **M5** | **Non-Toxic "Grace Day" Streak Shields** | *Finch*-inspired gentle accountability: earns 1 automatic Grace Shield every 5 active days so sick days or rest days never break a user's streak. | Extends `TrendCard.js` / `ScoreSnapshot` streak calculation with compassionate 1-day grace window. | **P1** |

---

### Cross-Pillar Intelligence & Aura AI (`Home.js`, `ChatBotPage.js`, `LLM/`)

| ID | Researched Feature | Gen-Z UX & Mobile Mechanics | Exact Backend / ML Mapping | Priority |
|----|--------------------|-----------------------------|----------------------------|----------|
| **X1** | **Personal Cross-Pillar Correlation Insights** | Surfaces plain-English cards on Home showing real multi-domain links (e.g., *"7.5h+ sleep nights align with +22% Focus completion and lower impulse food spend"*). | Computed over `scoresnapshots`, `trackerdatas`, and `expenses` (14–30 day rolling Pearson/bucket delta). | **P0** |
| **X2** | **Sunday "LifeSync Wrapped" Story Cards** | Swipeable 5-card mobile story recap every Sunday in Pastel Pop / Matcha Oat themes, ready to save or share without exposing raw currency amounts. | Aggregates weekly `GET /api/lifesync/history?days=7` deltas, streak count, top driver from `/explain`, and completed rituals. | **P1** |
| **X3** | **Full 4-Pillar Grounded Context in Aura Coach** | Generalizes `LLM/finance_context.py` so Aura Coach (`ChatBotPage.js`) knows the user's real sleep average, task load, Mind score drivers, and Safe-to-Spend number. | Adds sanitized numeric `pillar_context` summary to `LLM/Agent_API.py` & domain workers (`Health.py`, `Mind.py`, `Fitness.py`, `General.py`). | **P0** |

---

## 5. Complete 41-Feature ML Coverage Matrix (Current vs. Unlocked by Roadmap)

This table verifies all **41 strict features** in `Models/schemas.py` (`FullProfileInput`) and shows how the researched feature roadmap activates every single dormant signal:

| Pillar | ML Feature (`FullProfileInput`) | Bounds | Current Live Source (`v3.0`) | Researched Feature Binding |
|--------|---------------------------------|--------|------------------------------|----------------------------|
| **Health (10)** | `sleep_hours` | `0–24` | `SleepCycleTracker` (`tracker/sleep`) | + **H2** Wearable import |
| | `sleep_time_variance` | `0–10` | `SleepCycleTracker` (`tracker/sleep`) | + **H1** Circadian wind-down consistency |
| | `exercise_days_per_week` | `0–7` int | `HealthFitnessTracker` + Profile | + **H2** Wearable workout days |
| | `diet_ratio` | `0–100` | Cold-start + Profile editor | **H3** Opt-in Micro-Plate balance bridge |
| | `water_intake_liters` | `0–10` | Hydration Vessel (`Health.js`) | Stored (0% penalty contract preserved) |
| | `steps_count` | `0–50000` int | `+500` Quick-Log + `HealthFitnessTracker` | + **H2** Wearable step sync |
| | `distance_walked_km` | `0–100` | Correlated with steps + `HealthFitnessTracker` | + **H2** Wearable distance sync |
| | `calories_burned` | `0–10000` | Correlated with steps + `HealthFitnessTracker` | + **H2** Wearable active calories |
| | `sedentary_hours` | `0–24` | `HealthFitnessTracker` Q2 + Profile | + **H2** Stand-hour inverse derivation |
| | `illness_days_monthly` | `0–31` int | Cold-start + Profile editor | **H4** Sick-Day Recovery Mode toggle |
| **Mind (13)** | `depression_score` | `0–100` | `MentalHealthTestModal` (PHQ-9 style) | Active + crisis helpline guardrails |
| | `anxiety_score` | `0–100` | `MentalHealthTestModal` (GAD-7 style) | Active + **M2** somatic relief prompt |
| | `stress_score` | `0–100` | `MentalHealthTestModal` (Stress check) | Active + **M1/M2** daily regulation |
| | `childhood_trauma_score` | `0–100` | `MentalHealthTestModal` (ACE check) | Active (sensitive opt-in check-in) |
| | `mood_stability_score` | `0–100` | Cold-start + Profile editor | **M1** 2D Emotion Wheel 7-day stability |
| | `meditation_days_per_week` | `0–7` int | Cold-start + Profile editor | **M2** Auto-derived from Mind meditation sessions |
| | `meditation_completion_ratio` | `0–100` | Cold-start + Profile editor | **M2** Completed vs. started meditation timer ratio |
| | `breathing_days_per_week` | `0–7` int | Cold-start + Profile editor | **M2** Auto-derived from 4-7-8 / Sigh / Box sessions |
| | `breathing_completion_ratio` | `0–100` | Cold-start + Profile editor | **M2** Completed breath cycles ratio |
| | `distraction_ratio` | `0–100` | Cold-start + Profile editor | **M3** Doomscroll Breaker & sprint interruptions |
| | `screen_time_non_work_hours` | `0–24` | Cold-start + Profile editor | **M3** Daily non-work screen-time check-in |
| | `family_support_ratio` | `0–100` | Cold-start + Profile editor | **M4** Social Battery & Circle Pulse |
| | `friends_support_ratio` | `0–100` | Cold-start + Profile editor | **M4** Social Battery & Circle Pulse |
| **Productivity (10)** | `tasks_assigned` | `0–200` int | `Productivity.js` & `Home.js` (`tracker/productivity`) | + **P4** Shutdown Ritual clean rollover |
| | `tasks_completed` | `0–200` int | `Productivity.js` & `Home.js` (`tracker/productivity`) | Active |
| | `task_completion_ratio` | `0–100` | `derived.features.js` | Active |
| | `priority_task_completion_ratio` | `0–100` | `derived.features.js` (`High` tasks) | + **P1** Energy-Matched priority surfacing |
| | `planned_task_hours` | `0–24` | Cold-start + Profile editor | **P2** Task time-block estimates sum |
| | `actual_task_hours` | `0–24` | Cold-start + Profile editor | **P2** Completed Deep Work Sprint hours |
| | `time_efficiency_ratio` | `0–100` | Cold-start + Profile editor | **P2** Derived from `planned` vs `actual` sprint hours |
| | `focus_level` | `0–100` | Cold-start + Profile editor | **P2 / P3** Uninterrupted sprint completion rate |
| | `productivity_gap` | `0–100` | Cold-start + Profile editor | **P2** Gap between planned blocks and completed output |
| | `daily_energy_level` | `0–100` | Cold-start + Profile editor | **H1 / P1** Morning energy check-in + sleep recovery |
| **Finance (8)** | `budget_limit` | `>= 0` | `BudgetPlanner` (`tracker/finance`) | + **F1** Safe-to-Spend denominator |
| | `total_expense` | `>= 0` | `expenses` collection (`finance.features.js`) | + **F4** UPI/CSV bulk auto-categorizer |
| | `budget_adherence_ratio` | `0–100` | `finance.features.js` | + **F1 / F2** Safe-to-Spend & No-Spend streaks |
| | `expense_exceeding_ratio` | `0–100` | `finance.features.js` | + **F1 / F2** 24h Impulse Cooldown protection |
| | `expense_tracking_score` | `0–100` | `finance.features.js` | + **F2 / F4** Daily expense & no-spend logging streak |
| | `savings_ratio` | `0–100` | `FinanceSavingsPlanner` + `IncomeManager` | + **F2 / F4** Loud-Budgeting Goal Buckets |
| | `emergency_fund_score` | `0–100` | `EmergencyFundCalculator` (`tracker/finance`) | + **F4** Visual milestone cushions |
| | `debt_pressure_score` | `0–100` | `tracker/finance.debt` + unpaid `BillsManager` | + **F3** Subscription Creep Radar |
