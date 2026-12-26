# 01 - Project Overview

## What it is

LifeSync is a "life dashboard". A user answers a 15-question cold-start questionnaire. An ML model infers a full 41-feature profile and predicts four domain scores (Health, Mind, Productivity, Finance) plus an overall Life score. Domain pages then let the user log data (hydration, fitness, expenses, sleep, mood tests, etc.), and an LLM multi-agent chatbot gives advice per domain.

## Services (4 separate processes)

| Service | Folder | Stack | Default port |
|---------|--------|-------|--------------|
| Frontend | `Frontend/` | React 19, CRA (react-scripts 5), react-router 7, recharts | 3000 |
| API | `Backend/` | Node, Express 5, Mongoose 8, JWT, bcryptjs, node-cron | 5000 |
| ML inference | `Models/` | FastAPI, scikit-learn, LightGBM, joblib | 9000 |
| LLM agent | `LLM/` | FastAPI, Groq (router, llama-3.3-70b), Gemini (workers), Jinja2 prompts | 8000 |

Note: `Backend/Backend/` and `Frontend/Frontend/` are duplicate nested copies of the same code (identical except line endings). Only the outer copies are used.

## Data flow

1. Register / login -> Express issues a 7-day JWT -> stored in `localStorage`.
2. Questionnaire (15 answers) -> `POST /api/lifesync/infer-profile` -> Express calls ML `/infer-profile`.
3. ML: Gaussian-mixture cluster probabilities -> samples a cluster -> generates the other 26 features from cluster stats plus noise -> returns the 41-feature profile.
4. Express normalizes features, calls ML `/predict-scores` (cascaded models: health -> mind -> productivity -> finance -> life), saves to MongoDB `LifeSyncProfile`.
5. Domain pages read and partially update features via `/update-profile-partial`; scores are recomputed.
6. Chatbot: the browser calls the LLM service `/query` directly. The router picks workers (health, fitness, mind, productivity, finance), each worker calls its LLM.

## Where data lives

- MongoDB: users, one profile per user (features + scores).
- Browser `localStorage`: sleep logs, menstrual cycle, emotional journal, fitness flags, token, user.
- React state only (lost on refresh): finance expenses, income, budget, savings, bills.

## Size

About 4,600 lines of frontend JS, around 20 backend files, 5 LLM workers, 5 pickled score models plus a clustering model (39 MB total in `Models/`), 20k-row synthetic training CSVs and two notebooks.
