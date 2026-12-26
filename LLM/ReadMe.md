# LifeSync LLM service

FastAPI agent: a Groq router picks specialist workers (health, fitness, mind, finance, productivity), each answered by Gemini.

## Environment (repo-root `.env`, see `.env.example`)
| Var | Purpose |
|---|---|
| `GROQ_API_KEY` | required, router |
| `GEMINI_API_KEYS` / `GEMINI_API_KEY` | required, workers; comma-separated list is used randomly per call |
| `ALLOWED_ORIGINS` | CORS, comma-separated, default `http://localhost:3000` |
| `RATE_LIMIT_PER_MIN` | per-IP POST limit, default 20 |
| `PORT` | container port, default 8000 |

The service fails at startup with a clear error if a key is missing. `Config/Config.json` and `Workers/*/config/config.json` hold model names only, no secrets.

## Run
```
pip install -r requirements.txt
python -m uvicorn Agent_API:app --host 0.0.0.0 --port 8000
```

## Endpoints
- `GET /health`
- `POST /query` body `{"user_query": str (<=2000), "messages": [<=20 items]}` -> `{"response": {"route_output": ..., "workers_output": {worker: {"nl_response": ...}}}}`. The service is stateless: the client sends history in `messages`.

Mind and Health prompts include a safety section (not medical advice; crisis -> emergency services/helpline). Shared Gemini code: `Workers/common/gemini_wrapper.py`.
