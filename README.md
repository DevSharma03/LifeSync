# LifeSync

Life-analytics platform: a 15-question questionnaire becomes a 41-feature profile and Health / Mind / Productivity / Finance / Life scores (GMM cold-start + cascaded LightGBM). Persistent trackers keep the scores current, a daily history shows your trend and streak, each score explains its top drivers, and a multi-agent AI coach answers questions (the finance coach sees your own numbers).

**Try it without signing up:** click **Try the demo** on the landing page. It creates a throwaway account with a week of seeded data (deleted after 24 h).

![Dashboard](docs/img/dashboard.png)
![Why this score](docs/img/why-this-score.png)

## Architecture

```
Browser (React 19, PWA) :3000
   |  REST + JWT                      |  chat + JWT (same secret)
   v                                  v
Express API :5000 ---- MongoDB      LLM service :8000 (FastAPI)
   |  /infer-profile                   Groq router -> Gemini workers
   |  /predict-scores                  (health, fitness, mind, productivity, finance)
   |  /explain-scores
   v
ML service :9000 (FastAPI, scikit-learn + LightGBM)
```

| Service | Folder | Stack | Port |
|---------|--------|-------|------|
| Web | `Frontend/` | React 19 (CRA), recharts, service worker | 3000 |
| API | `Backend/` | Express 5, Mongoose 8, zod, JWT | 5000 |
| ML | `Models/` | FastAPI, scikit-learn, LightGBM | 9000 |
| AI coach | `LLM/` | FastAPI, Groq + Gemini | 8000 |

## Features
- Questionnaire -> deterministic profile -> five scores. Retake any time: tracked data is kept and re-applied.
- Finance (income, budget, expenses, savings, emergency fund, bills), sleep, productivity to-dos and mood quizzes feed the scores. Fitness feeds them too. Hydration, cycle, meal plan, journal and the sentiment quiz are saved but not scored (labelled in the UI).
- 30-day score trend, day-over-day change, activity streak.
- "Why you got this score": top 3 features moving each score versus a typical profile (one-at-a-time swap on the real model).
- Data export (JSON) and account deletion. Privacy page at `/privacy`.
- Installable PWA with an offline app shell. API responses are never cached.
- Not medical, mental-health or financial advice: disclaimer on every page, crisis guidance in the Mind and Health prompts.

## Configuration
One file for everything: **`.env` in the repo root** (copy `.env.example`). Backend, LLM, Frontend (`npm start`/`npm run build`) and Docker Compose all read it. Real environment variables win over the file. Fill in at least `JWT_SECRET`; add `GROQ_API_KEY` and `GEMINI_API_KEYS` for the AI coach (without them everything else still works).

## Run with Docker (5 containers: mongo, ml, llm, api, web)
```
cp .env.example .env      # set JWT_SECRET, GROQ_API_KEY, GEMINI_API_KEYS
docker compose up --build
```
Open http://localhost:3000. Compose starts them in order (mongo + ml healthy, then api, then web) and overrides `MONGO_URI` / `ML_URL` with container names. The `llm` container refuses to start without the two LLM keys: leave the `llm` service out (`docker compose up --build mongo ml api web`) to run without the AI coach.

## Run without Docker
Needs Node 20, Python 3.11 (the ML pickles were saved with scikit-learn 1.6.1) and MongoDB. Easiest MongoDB: `docker compose up -d mongo` (then `MONGO_URI=mongodb://localhost:27017/lifesync`, the default). Atlas also works.

```
# 1 ML
cd Models && pip install -r requirements.txt && python -m uvicorn app:app --port 9000
# 2 API
cd Backend && npm install && npm run dev
# 3 AI coach (optional)
cd LLM && pip install -r requirements.txt && python -m uvicorn Agent_API:app --port 8000
# 4 Web
cd Frontend && npm install && npm start
```

## Tests
```
cd Backend  && npm test                                   # node:test + supertest + in-memory MongoDB
cd Frontend && CI=true npm test -- --watchAll=false
cd Models   && pip install -r requirements-dev.txt && python -m pytest tests
cd LLM      && pip install -r requirements.txt pytest && python -m pytest tests
```

## API docs
OpenAPI 3 spec: [`Backend/src/openapi.yaml`](Backend/src/openapi.yaml), served at `GET /openapi.yaml` (paste into https://editor.swagger.io). FastAPI services expose `/docs`.

## Limitations (read before quoting numbers)
- Models are trained on **synthetic** data. Scores are self-reflection estimates, not validated clinically or financially.
- The profile generated from the questionnaire is sampled from learned clusters, so values not asked about are estimates until you log real data.
- "Why this score" swaps one feature at a time and ignores interactions: a guide, not a causal claim.
- The AI coach's answers come from third-party LLMs and can be wrong.

Docs: [`docs/`](docs/README.md). License: MIT.
