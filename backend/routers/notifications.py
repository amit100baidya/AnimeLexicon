"""
backend/routers/notifications.py
================================
Endpoints for User Notifications Activity Feed.
Uses Supabase when configured, with an in-memory per-user fallback for dev.
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import List, Optional
import logging

logger = logging.getLogger("animelexicon.notifications")
router = APIRouter(prefix="/api/notifications", tags=["Notifications"])
security = HTTPBearer(auto_error=False)


class NotificationItem(BaseModel):
    id: str
    type: str
    user: str
    text: str
    time: str
    is_read: bool = False


_mem_notifications: dict = {}  # user_id -> list[dict]


def _default_dev_notifications() -> List[dict]:
    return [
        {
            "id": "welcome-1",
            "type": "system",
            "user": "AnimeLexicon",
            "text": "Welcome to AnimeLexicon! Start building your watchlist to unlock personalized picks.",
            "time": "Just now",
            "is_read": False,
        },
    ]


def _get_supabase():
    from backend.routers.users import _get_supabase as get_sb
    return get_sb()


def _require_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> str:
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    from backend.routers.users import _decode_token
    payload = _decode_token(credentials.credentials)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Not authenticated")
    return str(payload["sub"])


@router.get("", response_model=List[NotificationItem])
def get_user_notifications(user_id: str = Depends(_require_user)):
    """Retrieve authenticated user's notifications."""
    supabase = _get_supabase()
    if supabase:
        try:
            res = (
                supabase.table("notifications")
                .select("*")
                .eq("user_id", user_id)
                .order("created_at", desc=True)
                .limit(50)
                .execute()
            )
            return [
                NotificationItem(
                    id=str(row["id"]),
                    type=row.get("type", "system"),
                    user=row.get("actor_username", "AnimeLexicon"),
                    text=row.get("text", ""),
                    time=str(row.get("created_at", "")),
                    is_read=bool(row.get("is_read", False)),
                )
                for row in (res.data or [])
            ]
        except Exception as e:
            logger.warning(f"Failed to load notifications from Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to load notifications")

    items = _mem_notifications.setdefault(user_id, _default_dev_notifications())
    return [NotificationItem(**item) for item in items]


@router.post("/{notif_id}/read")
def mark_notification_read(notif_id: str, user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        try:
            res = (
                supabase.table("notifications")
                .update({"is_read": True})
                .eq("id", notif_id)
                .eq("user_id", user_id)
                .execute()
            )
            if not res.data:
                raise HTTPException(status_code=404, detail="Notification not found")
            return {"success": True}
        except HTTPException:
            raise
        except Exception as e:
            logger.warning(f"Failed to mark notification read: {e}")
            raise HTTPException(status_code=500, detail="Failed to update notification")

    items = _mem_notifications.setdefault(user_id, _default_dev_notifications())
    for item in items:
        if item["id"] == notif_id:
            item["is_read"] = True
            return {"success": True}
    raise HTTPException(status_code=404, detail="Notification not found")


@router.post("/read-all")
def mark_all_notifications_read(user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        try:
            supabase.table("notifications").update({"is_read": True}).eq("user_id", user_id).execute()
            return {"success": True}
        except Exception as e:
            logger.warning(f"Failed to mark all notifications read: {e}")
            raise HTTPException(status_code=500, detail="Failed to update notifications")

    items = _mem_notifications.setdefault(user_id, _default_dev_notifications())
    for item in items:
        item["is_read"] = True
    return {"success": True}
