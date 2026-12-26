import logging
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")  # repo-root .env for local runs; real environment variables (Docker, hosts) still win
import time
from collections import defaultdict, deque
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from Agent import MainAgent
from auth import require_user
from finance_context import summarize_finance

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
log = logging.getLogger("agent_api")

app = FastAPI(title="LifeSync Agent API")

RATE_LIMIT = int(os.getenv("RATE_LIMIT_PER_MIN", "20"))
_hits = defaultdict(deque)


# shortcut: in-memory, per-process limiter keyed on client IP; use Redis/gateway when scaling out or behind a proxy.
@app.middleware("http")
async def rate_limit(request: Request, call_next):
    if request.method == "POST":
        ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        q = _hits[ip]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= RATE_LIMIT:
            return JSONResponse({"detail": "Too many requests"}, status_code=429, headers={"Retry-After": "60"})
        q.append(now)
    return await call_next(request)


# Added after rate_limit so CORS wraps it (429s still carry CORS headers).
origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class UserQuery(BaseModel):
    user_query: str = Field(min_length=1, max_length=2000)
    messages: List[dict] = Field(default_factory=list, max_length=20)
    # Sent by the Finance page so the finance worker can answer about the user's own numbers
    finance_context: Optional[dict] = None
    expenses: List[dict] = Field(default_factory=list, max_length=500)


if not os.getenv("JWT_SECRET"):
    raise RuntimeError("JWT_SECRET must be set (same value as the API) to authenticate /query")

agent = MainAgent()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/query", dependencies=[Depends(require_user)])
def query_agent(payload: UserQuery):
    # sync def: agent calls block, so run in FastAPI's threadpool instead of the event loop
    try:
        return {"response": agent.handle_user_query(
                payload.user_query,
                messages=payload.messages,
                finance_summary=summarize_finance(payload.finance_context, payload.expenses),
            )}
    except Exception:
        log.exception("query failed")
        raise HTTPException(status_code=500, detail="Internal server error")

# Run: python -m uvicorn Agent_API:app --host 0.0.0.0 --port ${PORT:-8000}
