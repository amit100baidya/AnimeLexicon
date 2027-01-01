"""
backend/routers/users.py
=========================
User authentication and profile endpoints.
Uses Supabase Auth + a local profiles table.
Falls back gracefully when Supabase is not configured.
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, List
from datetime import datetime, timedelta, timezone
from functools import lru_cache
import uuid

from backend.models.user import (
    UserRegister, UserLogin, Token, UserProfile,
    WatchlistAdd, WatchlistEntry, RatingCreate, UserStats
)
from backend.config import get_settings

router = APIRouter(prefix="/api/users", tags=["users"])
security = HTTPBearer(auto_error=False)
_pwd_ctx = None


def _get_pwd_ctx():
    global _pwd_ctx
    if _pwd_ctx is None:
        from passlib.context import CryptContext
        _pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
    return _pwd_ctx


# ── In-memory fallback store (when Supabase not configured) ───────────────────
_mem_users: dict = {}       # email → {id, username, password_hash, avatar_color}
_mem_watchlists: dict = {}  # user_id → list[WatchlistEntry]
_mem_ratings: dict = {}     # user_id → {anime_id: rating}
_mem_favourites: dict = {}  # user_id → set[anime_id]


@lru_cache(maxsize=1)
def _get_supabase():
    settings = get_settings()
    if settings.supabase_url and settings.supabase_anon_key:
        from supabase import create_client
        return create_client(settings.supabase_url, settings.supabase_service_key or settings.supabase_anon_key)
    return None


def _create_token(user_id: str, username: str) -> str:
    from jose import jwt
    settings = get_settings()
    payload = {
        "sub": user_id,
        "username": username,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def _decode_token(token: str) -> Optional[dict]:
    try:
        from jose import jwt
        settings = get_settings()
        return jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    except Exception:
        return None


def _get_current_user_id(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> Optional[str]:
    if not credentials:
        return None
    payload = _decode_token(credentials.credentials)
    return payload.get("sub") if payload else None


def _require_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> str:
    user_id = _get_current_user_id(credentials)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user_id


# ─────────────────────────────────────────────────────────────────────────────
@router.post("/register", response_model=Token)
def register(body: UserRegister):
    supabase = _get_supabase()

    if supabase:
        try:
            auth_res = supabase.auth.sign_up({
                "email": body.email,
                "password": body.password,
                "options": {"data": {"username": body.username}},
            })
            if auth_res.user is None:
                raise HTTPException(status_code=400, detail="Registration failed")
            user_id = auth_res.user.id
            supabase.table("profiles").upsert({
                "id": user_id,
                "username": body.username,
                "avatar_color": "#e91e63",
            }).execute()
            token = _create_token(user_id, body.username)
            return Token(access_token=token, user_id=user_id, username=body.username)
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Registration failed: {e}")
    else:
        # In-memory fallback
        if body.email in _mem_users:
            raise HTTPException(status_code=400, detail="Email already registered")
        user_id = str(uuid.uuid4())
        _mem_users[body.email] = {
            "id": user_id,
            "email": body.email,
            "username": body.username,
            "password_hash": _get_pwd_ctx().hash(body.password),
            "avatar_color": "#e91e63",
        }
        token = _create_token(user_id, body.username)
        return Token(access_token=token, user_id=user_id, username=body.username)


@router.post("/login", response_model=Token)
def login(body: UserLogin):
    supabase = _get_supabase()

    if supabase:
        try:
            auth_res = supabase.auth.sign_in_with_password({"email": body.email, "password": body.password})
            if auth_res.user is None:
                raise HTTPException(status_code=401, detail="Invalid credentials")
            user_id = auth_res.user.id
            profile = supabase.table("profiles").select("username").eq("id", user_id).execute()
            username = profile.data[0]["username"] if profile.data else body.email.split("@")[0]
            token = _create_token(user_id, username)
            return Token(access_token=token, user_id=user_id, username=username)
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=401, detail="Invalid credentials")
    else:
        # In-memory fallback
        user = _mem_users.get(body.email)
        if not user or not _get_pwd_ctx().verify(body.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        token = _create_token(user["id"], user["username"])
        return Token(access_token=token, user_id=user["id"], username=user["username"])


@router.get("/me", response_model=UserProfile)
def get_profile(user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        result = supabase.table("profiles").select("*").eq("id", user_id).execute()
        if not result.data:
            raise HTTPException(status_code=404, detail="Profile not found")
        p = result.data[0]
        return UserProfile(id=p["id"], username=p["username"], avatar_color=p.get("avatar_color", "#e91e63"))
    else:
        for email, u in _mem_users.items():
            if u["id"] == user_id:
                return UserProfile(id=user_id, email=u.get("email", email), username=u["username"], avatar_color=u.get("avatar_color", "#e91e63"))
        raise HTTPException(status_code=404, detail="User not found")


from pydantic import BaseModel, Field as PydanticField


class ProfileUpdate(BaseModel):
    username: Optional[str] = PydanticField(default=None, min_length=2, max_length=32)
    avatar_color: Optional[str] = PydanticField(default=None, pattern=r"^#[0-9a-fA-F]{6}$")


@router.patch("/me", response_model=UserProfile)
def update_profile(body: ProfileUpdate, user_id: str = Depends(_require_user)):
    updates = {}
    if body.username is not None:
        updates["username"] = body.username.strip()
    if body.avatar_color is not None:
        updates["avatar_color"] = body.avatar_color
    if not updates:
        return get_profile(user_id)

    supabase = _get_supabase()
    if supabase:
        res = supabase.table("profiles").update(updates).eq("id", user_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Profile not found")
        p = res.data[0]
        return UserProfile(id=p["id"], username=p["username"], avatar_color=p.get("avatar_color", "#e91e63"))
    else:
        for email, u in _mem_users.items():
            if u["id"] == user_id:
                u.update(updates)
                return UserProfile(
                    id=user_id,
                    email=u.get("email", email),
                    username=u["username"],
                    avatar_color=u.get("avatar_color", "#e91e63"),
                )
        raise HTTPException(status_code=404, detail="User not found")


@router.get("/stats", response_model=UserStats)
def get_stats(user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        wl = supabase.table("watchlist").select("status,is_favourite").eq("user_id", user_id).execute()
        ratings = supabase.table("ratings").select("id", count="exact").eq("user_id", user_id).execute()
        wl_data = wl.data or []
        return UserStats(
            watching=sum(1 for w in wl_data if w["status"] == "watching"),
            completed=sum(1 for w in wl_data if w["status"] == "completed"),
            planned=sum(1 for w in wl_data if w["status"] == "planned"),
            favourites=sum(1 for w in wl_data if w.get("is_favourite")),
            ratings_given=ratings.count if ratings.count is not None else len(ratings.data or []),
        )
    else:
        wl = _mem_watchlists.get(user_id, [])
        return UserStats(
            watching=sum(1 for w in wl if w.get("status") == "watching"),
            completed=sum(1 for w in wl if w.get("status") == "completed"),
            planned=sum(1 for w in wl if w.get("status") == "planned"),
            favourites=len(_mem_favourites.get(user_id, set())),
            ratings_given=len(_mem_ratings.get(user_id, {})),
        )


@router.get("/watchlist", response_model=List[WatchlistEntry])
def get_watchlist(user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        result = supabase.table("watchlist").select("*").eq("user_id", user_id).order("added_at", desc=True).execute()
        return [WatchlistEntry(**{k: v for k, v in item.items() if k in WatchlistEntry.model_fields}) for item in (result.data or [])]
    else:
        return _mem_watchlists.get(user_id, [])


@router.post("/watchlist")
def add_to_watchlist(body: WatchlistAdd, user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        supabase.table("watchlist").upsert({
            "user_id": user_id,
            "anime_id": body.anime_id,
            "anime_name": body.anime_name,
            "status": body.status,
            "score": body.score,
            "genres": body.genres,
            "image_url": body.image_url,
        }, on_conflict="user_id,anime_id").execute()
    else:
        wl = _mem_watchlists.setdefault(user_id, [])
        wl = [w for w in wl if w.get("anime_id") != body.anime_id]
        wl.insert(0, body.model_dump())
        _mem_watchlists[user_id] = wl
    return {"success": True}


@router.post("/watchlist/{anime_id}/favourite")
def toggle_favourite(anime_id: int, user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        existing = supabase.table("watchlist").select("is_favourite").eq("user_id", user_id).eq("anime_id", anime_id).execute()
        if not existing.data:
            raise HTTPException(status_code=404, detail="Anime not found in watchlist")
        new_val = not bool(existing.data[0].get("is_favourite"))
        supabase.table("watchlist").update({"is_favourite": new_val}).eq("user_id", user_id).eq("anime_id", anime_id).execute()
        return {"is_favourite": new_val}
    else:
        favs = _mem_favourites.setdefault(user_id, set())
        if anime_id in favs:
            favs.discard(anime_id)
            return {"is_favourite": False}
        favs.add(anime_id)
        return {"is_favourite": True}


@router.delete("/watchlist/{anime_id}")
def remove_from_watchlist(anime_id: int, user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        supabase.table("watchlist").delete().eq("user_id", user_id).eq("anime_id", anime_id).execute()
    else:
        wl = _mem_watchlists.get(user_id, [])
        _mem_watchlists[user_id] = [w for w in wl if w.get("anime_id") != anime_id]
    return {"success": True}


@router.post("/ratings")
def rate_anime(body: RatingCreate, user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        supabase.table("ratings").upsert({
            "user_id": user_id,
            "anime_id": body.anime_id,
            "rating": body.rating,
        }, on_conflict="user_id,anime_id").execute()
    else:
        _mem_ratings.setdefault(user_id, {})[body.anime_id] = body.rating
    return {"success": True}


@router.get("/ratings")
def get_ratings(user_id: str = Depends(_require_user)):
    supabase = _get_supabase()
    if supabase:
        result = supabase.table("ratings").select("*").eq("user_id", user_id).execute()
        return result.data or []
    else:
        return [{"anime_id": k, "rating": v} for k, v in _mem_ratings.get(user_id, {}).items()]
