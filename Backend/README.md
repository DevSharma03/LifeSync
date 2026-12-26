# LifeSync Backend

Express 5 + Mongoose 8 (ESM). Talks to the ML service (`ML_URL`) for score prediction.

## Run
    cp ../.env.example ../.env   # one shared .env at the repo root; fill in values
    npm install
    npm run dev            # or: npm start
    npm test               # node:test + supertest + mongodb-memory-server (downloads a mongod binary on first run; set SKIP_DB_TESTS=1 to run only pure tests)

## Env
| Var | Default | Purpose |
|---|---|---|
| PORT | 5000 | HTTP port |
| MONGO_URI | - | MongoDB connection string |
| JWT_SECRET | - | JWT signing secret |
| CORS_ORIGIN | http://localhost:3000 | Comma-separated allowed origins |
| ML_URL | http://localhost:9000 | ML service base URL |
| NODE_ENV | - | `production` hides 5xx error details |

## Endpoints
All `/api/*` except `/api/auth/*` need `Authorization: Bearer <jwt>`.

| Method | Path | Notes |
|---|---|---|
| GET | /health | no auth |
| POST | /api/auth/register | `{name(1-80), email, password(>=8)}`; rate limited 20/15min |
| POST | /api/auth/login | `{email, password}` |
| GET | /api/users/me | current user |
| POST | /api/lifesync/infer-profile | cold start, calls ML |
| GET | /api/lifesync/dashboard | latest scores |
| GET | /api/lifesync/profile | stored features |
| POST | /api/lifesync/update-profile | full feature update + rescore |
| POST | /api/lifesync/update-profile-partial | merge + rescore |
| GET | /api/tracker/:key | `{ data \| null, updatedAt }`; keys: sleep, cycle, journal, fitness, finance, mealplan, mindplan (else 400) |
| PUT | /api/tracker/:key | body `{ data }` -> `{ data, updatedAt }` (+ `scores` for `finance`); >200KB -> 413 |
| GET | /api/finance/expenses | `{ expenses: [{id,title,amount,category,date}] }` |
| POST | /api/finance/expenses | `{title?, amount>=0, category, date?}` -> 201 `{ expense, scores }` |
| DELETE | /api/finance/expenses/:id | `{ success: true, scores }` (owner only) |

`scores` is `null` when the user has no profile yet or the ML service is down (writes never fail because of ML).

## Finance -> score loop
`src/services/finance.features.js` derives `budget_limit, total_expense, budget_adherence_ratio, expense_exceeding_ratio, expense_tracking_score, savings_ratio, emergency_fund_score, debt_pressure_score` from this month's expenses plus the `finance` tracker blob (`monthly_income, extra_income, budget_limit, emergency_fund_target, emergency_fund_current, monthly_debt_payment, bills[]`), merges them into the profile, and rescores. Formulas are documented in that file.
