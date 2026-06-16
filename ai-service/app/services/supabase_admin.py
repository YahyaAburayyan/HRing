"""Thin wrapper around Supabase's admin REST API.

`profiles` only stores `id` / `full_name` / `role` — the canonical email lives
in Supabase's auth schema. We hit the admin endpoint instead of duplicating it.

Disabled (returns None) when SUPABASE_SERVICE_ROLE_KEY isn't set, so the rest
of the app still works in environments without it.
"""
import logging
import httpx
from app.config import settings

logger = logging.getLogger(__name__)


def _admin_enabled() -> bool:
    return bool(settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY)


async def get_user_email(user_id: str) -> str | None:
    """Look up a Supabase auth user's email by their UUID.

    Returns None when (a) the admin API isn't configured, (b) the user can't
    be found, or (c) the request fails — callers should treat it as missing
    info, not an error.
    """
    if not _admin_enabled():
        return None
    url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/admin/users/{user_id}"
    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.get(url, headers=headers)
        if r.status_code != 200:
            logger.warning("Supabase admin lookup for %s returned %s", user_id, r.status_code)
            return None
        return r.json().get("email")
    except Exception:
        logger.exception("Supabase admin lookup failed for %s", user_id)
        return None
