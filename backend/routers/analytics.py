"""
backend/routers/analytics.py
=============================
Analytics event logging endpoint.
Stores events to Supabase (or logs to stdout in dev mode).
These events become feedback signals for improving the ML model.
"""
from fastapi import APIRouter, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, Any, Dict
import logging

logger = logging.getLogger("animelexicon.analytics")
router = APIRouter(prefix="/api/analytics", tags=["analytics"])
security = HTTPBearer(auto_error=False)


class AnalyticsEvent(BaseModel):
    event_type: str  # 'search' | 'anime_view' | 'rec_click' | 'watchlist_add' | 'rating'
    payload: Dict[str, Any] = {}


@router.post("/event")
def log_event(
    event: AnalyticsEvent,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
):
    """Log a user interaction event for analytics and future ML feedback."""
    from backend.config import get_settings
    from backend.routers.users import _decode_token

    # Resolve user_id strictly from authenticated token (do not trust client-supplied user_id)
    resolved_user_id = None
    if credentials:
        payload = _decode_token(credentials.credentials)
        if payload:
            resolved_user_id = payload.get("sub")

    event_data = {
        "event_type": event.event_type,
        "payload": event.payload,
        "user_id": resolved_user_id,
    }

    # Try to store in Supabase
    settings = get_settings()
    if settings.supabase_url and settings.supabase_anon_key:
        try:
            from supabase import create_client
            supabase = create_client(settings.supabase_url, settings.supabase_service_key or settings.supabase_anon_key)
            supabase.table("analytics_events").insert(event_data).execute()
        except Exception as e:
            logger.warning(f"Failed to store analytics event: {e}")
    else:
        # Dev mode: just log it
        logger.info(f"[ANALYTICS] {event.event_type}: {event.payload} (user={resolved_user_id})")

    return {"logged": True}
