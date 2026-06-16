"""Rate limiter shared across routers.

Uses slowapi's in-memory storage by default. For multi-worker prod, point
RATELIMIT_STORAGE_URI to Redis (e.g. `redis://...`).
"""
import os
from slowapi import Limiter
from slowapi.util import get_remote_address


limiter = Limiter(
    key_func=get_remote_address,
    storage_uri=os.getenv("RATELIMIT_STORAGE_URI", "memory://"),
    default_limits=["120/minute"],  # generous global ceiling
)
