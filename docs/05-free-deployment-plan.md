# 05 - Free Deployment Plan

Free-tier limits change often. Verify each provider's pricing page before relying on these numbers. Search results were from community posts and were not all consistent.

## Recommended topology (4 services -> 3 hosts)

| Piece | Host | Notes |
|-------|------|-------|
| React frontend | Vercel or Netlify (static) | Set `REACT_APP_API_URL` at build time. Add a rewrite so client-side routes fall back to `index.html`. |
| Express API | Render free web service (or Railway/Koyeb) | Auto-sleeps after inactivity; first request is slow (cold start). |
| MongoDB | MongoDB Atlas M0 | Free, 512 MB. Allow `0.0.0.0/0` in network access, since free hosts have no fixed IP. |
| ML + LLM | **One** FastAPI service (merge `Models/app.py` and `LLM/Agent_API.py` as routers) on Render or a Hugging Face Space (Docker) | Fewer hosts to keep warm. Check RAM: LightGBM + pandas + sklearn fit in a small container, but confirm the free limit. |
| LLM provider | Groq free tier and/or Gemini free tier | Free quotas are rate limited; add per-user limits and a graceful "try again later" message. |

Vercel is not suitable for the FastAPI services (serverless limits, large model files), so keep Python on Render/HF.

## Before deploying

1. Complete Phase 0 from `04-focus-sections-roadmap.md` (env vars, no secrets, no duplicate folders).
2. Pin `Models/requirements.txt` to the training versions; add a `Dockerfile` for the Python service; keep the 39 MB model files in the repo or Git LFS.
3. Backend: `start` -> `node src/server.js`; read `PORT` from env; CORS origin from `CORS_ORIGIN`.
4. Add `GET /health` on every service.

## Environment variables

Backend: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `ML_URL`, `LLM_URL`.
Python service: `GROQ_API_KEY`, `GEMINI_API_KEY`, `ALLOWED_ORIGINS`.
Frontend (build time): `REACT_APP_API_URL`.

## Known free-tier pitfalls and fixes

| Pitfall | Fix |
|---------|-----|
| Cold starts (30-60 s) make the first login look broken | Skeleton loader plus "waking up the server" message; UptimeRobot ping every 5 min to `/health` (respect provider terms). |
| Chain of cold starts (API -> ML -> LLM) | Merge ML and LLM into one service; call ML lazily. |
| Atlas connection refused | Network access allow-list; use the SRV connection string. |
| CORS errors after deploy | Exact frontend origin in `CORS_ORIGIN` (no trailing slash). |
| Free LLM quota exhausted by strangers | JWT-gated chat, per-user daily cap, caching of repeated prompts. |
| Cron on a sleeping server never runs | Remove the cron job (see roadmap item 11). |
| Pickle load fails on host | Same Python and library versions as training. |

## CI/CD

None for now. Vercel/Netlify and Render can auto-deploy from the GitHub repo.

## Cost watch

Everything above is $0, but do not add a credit card to providers that bill on overage unless there is a spend cap. Atlas M0 and Render free do not auto-upgrade.
