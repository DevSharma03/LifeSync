import os

import jwt
from fastapi import Header, HTTPException


def require_user(authorization: str = Header(default="")) -> str:
    """Accept only a JWT issued by the LifeSync API (same JWT_SECRET, HS256). Returns the user id."""
    secret = os.getenv("JWT_SECRET")
    if not secret:
        raise HTTPException(status_code=503, detail="Auth not configured")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(status_code=401, detail="Not authorized")
    try:
        return str(jwt.decode(token, secret, algorithms=["HS256"])["id"])
    except (jwt.PyJWTError, KeyError):
        raise HTTPException(status_code=401, detail="Invalid token")
