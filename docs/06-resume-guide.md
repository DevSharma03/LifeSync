# 06 - Resume Guide

Keep every claim below true for the shipped code. Re-check numbers before using them.

## One-line pitch
Full-stack life-analytics app: 15 questions become a 41-feature profile and five scores via a clustering model and cascaded gradient-boosted models, kept current by trackers, with trend history, per-score explanations and a multi-agent AI coach.

## Resume bullets (pick 3-4)
- Built a 4-service system (React 19, Express 5 + MongoDB, FastAPI ML service, FastAPI LLM agent) with JWT auth shared across Node and Python services.
- Designed a cold-start pipeline: Gaussian-mixture cluster probabilities generate a 41-feature profile, then cascaded LightGBM models predict Health, Mind, Productivity, Finance and Life scores; inference is deterministic per user.
- Added explainability: one-at-a-time feature swaps on the real model rank the top drivers of each score versus a typical profile.
- Derived finance, sleep and productivity features from stored logs, so each log rescores the user and writes a daily snapshot that powers trend charts and streaks.
- Shipped security and privacy basics: zod validation, rate limiting, helmet, JWT-gated LLM endpoint, per-user data export and account deletion, auto-purged demo accounts.
- Wrote ~47 automated tests across four services; documented the API in OpenAPI 3; made the app an installable PWA.

## Demo script (2 minutes)
1. Landing -> **Try the demo** (no sign-up).
2. Dashboard: life score, 7-day trend, streak.
3. Open a score -> **Why you got this score**.
4. Finance -> add an expense -> back on the dashboard the Finance score moved.
5. Profile -> **Retake questionnaire** (logs kept) or **Download my data**.
6. AI Counsellor: ask "how do I cut my spending?" (needs Groq and Gemini keys).

## Be ready to answer
- *Is the model accurate?* No claim of validity: it is trained on synthetic data and the README says so.
- *Why one-at-a-time swaps for explanations?* Cheap, model-agnostic, easy to read. It ignores interactions; SHAP would be the upgrade.
- *Why JWT in localStorage?* Simplicity; XSS is the trade-off. Upgrade path is httpOnly cookies plus CSRF protection.
- *What would you do next?* Reminder emails, health-data import, replace pickles with ONNX, move CRA to Vite.

## Still manual (not code)
Live URL, demo video, blog post, README badge owner/repo, real screenshots of your deployed instance.
