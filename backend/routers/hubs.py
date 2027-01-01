"""
backend/routers/hubs.py
========================
Endpoints for Dedicated Title Hubs, Polls, Chapter/Episode Nested Discussions, and Spoiler Filtering.
"""
from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import List, Optional
import logging
import uuid
from datetime import datetime, timezone

from backend.config import get_settings

logger = logging.getLogger("animelexicon.hubs")
router = APIRouter(prefix="/api/hubs", tags=["Title Hubs"])
security = HTTPBearer(auto_error=False)


def _get_supabase():
    settings = get_settings()
    if settings.supabase_url and settings.supabase_anon_key:
        from supabase import create_client
        return create_client(settings.supabase_url, settings.supabase_service_key or settings.supabase_anon_key)
    return None


def _require_user_payload(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    from backend.routers.users import _decode_token
    payload = _decode_token(credentials.credentials)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Not authenticated")
    return payload

class HubThreadCreate(BaseModel):
    title_id: str
    author: str
    title: str
    text: str
    episode_num: Optional[int] = None
    chapter_num: Optional[int] = None
    is_spoiler: bool = False

class HubThread(BaseModel):
    id: str
    title_id: str
    author: str
    title: str
    text: str
    episode_num: Optional[int] = None
    chapter_num: Optional[int] = None
    is_spoiler: bool
    likes: int
    comment_count: int
    created_at: str

class HubCommentCreate(BaseModel):
    thread_id: str
    parent_id: Optional[str] = None
    author: str
    author_color: str = "#e91e63"
    text: str
    is_spoiler: bool = False
    spoiler_episode: Optional[int] = None
    spoiler_chapter: Optional[int] = None

class HubComment(BaseModel):
    id: str
    thread_id: str
    parent_id: Optional[str] = None
    author: str
    author_color: str
    text: str
    likes: int
    is_spoiler: bool
    spoiler_episode: Optional[int] = None
    spoiler_chapter: Optional[int] = None
    created_at: str

# ── In-Memory Fallback Store ──────────────────────────────────────────────────
_MEM_THREADS: List[dict] = [
    {
        "id": "1",
        "title_id": "1",
        "author": "LeviCaptain",
        "title": "Episode 12 Discussion Thread [SPOILER]",
        "text": "Eren's decision in this episode changed the trajectory of the series forever.",
        "episode_num": 12,
        "chapter_num": None,
        "is_spoiler": True,
        "likes": 156,
        "comment_count": 3,
        "created_at": "1h ago",
    },
    {
        "id": "2",
        "title_id": "1",
        "author": "CyberRonin",
        "title": "Chapter 165 Theory: Origin of Pochita",
        "text": "Foreshadowing in Volume 1 hints at Pochita's true origin...",
        "episode_num": None,
        "chapter_num": 165,
        "is_spoiler": False,
        "likes": 89,
        "comment_count": 0,
        "created_at": "3h ago",
    },
]

_MEM_COMMENTS: List[dict] = [
    {
        "id": "101",
        "thread_id": "1",
        "parent_id": None,
        "author": "GojoSatoru_Real",
        "author_color": "#06b6d4",
        "text": "The soundtrack transition when the colossal titan appeared was 10/10!",
        "likes": 24,
        "is_spoiler": False,
        "spoiler_episode": 1,
        "spoiler_chapter": None,
        "created_at": "15m ago",
    },
    {
        "id": "102",
        "thread_id": "1",
        "parent_id": "101",
        "author": "CyberRonin",
        "author_color": "#7c3aed",
        "text": "@GojoSatoru_Real Absolutely! Hiroyuki Sawano's score elevates every single scene.",
        "likes": 12,
        "is_spoiler": False,
        "spoiler_episode": 1,
        "spoiler_chapter": None,
        "created_at": "10m ago",
    },
    {
        "id": "103",
        "thread_id": "1",
        "parent_id": None,
        "author": "MakimaOfficial",
        "author_color": "#e91e63",
        "text": "Notice how chapter 130 foreshadowed this exact scene 2 years ago.",
        "likes": 19,
        "is_spoiler": True,
        "spoiler_episode": 12,
        "spoiler_chapter": 130,
        "created_at": "5m ago",
    },
]


@router.get("/{title_id}/threads", response_model=List[HubThread])
def get_hub_threads(title_id: str):
    """Retrieve episode/chapter discussion threads for a dedicated title hub."""
    supabase = _get_supabase()
    if supabase:
        try:
            res = supabase.table("hub_threads").select("*").eq("title_id", title_id).order("created_at", desc=True).execute()
            return [
                HubThread(
                    id=str(row["id"]),
                    title_id=row["title_id"],
                    author=row.get("author_username", "Anonymous"),
                    title=row["title"],
                    text=row["text"],
                    episode_num=row.get("episode_num"),
                    chapter_num=row.get("chapter_num"),
                    is_spoiler=row.get("is_spoiler", False),
                    likes=row.get("like_count", 0),
                    comment_count=row.get("comment_count", 0),
                    created_at=str(row.get("created_at", "")),
                )
                for row in (res.data or [])
            ]
        except Exception as e:
            logger.warning(f"Failed to fetch hub threads from Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to load hub threads")

    return [
        HubThread(**t) for t in _MEM_THREADS if t["title_id"] == str(title_id)
    ]


@router.post("/threads", response_model=HubThread)
def create_hub_thread(payload: HubThreadCreate, user_payload: dict = Depends(_require_user_payload)):
    """Create a new discussion thread in a title hub."""
    new_id = str(uuid.uuid4())
    user_id = user_payload["sub"]
    author = user_payload.get("username") or payload.author or "Anonymous"
    now_iso = datetime.now(timezone.utc).isoformat()

    supabase = _get_supabase()
    if supabase:
        try:
            row = {
                "id": new_id,
                "title_id": payload.title_id,
                "user_id": user_id,
                "author_username": author,
                "title": payload.title,
                "text": payload.text,
                "episode_num": payload.episode_num,
                "chapter_num": payload.chapter_num,
                "is_spoiler": payload.is_spoiler,
            }
            supabase.table("hub_threads").insert(row).execute()
            return HubThread(
                id=new_id,
                title_id=payload.title_id,
                author=author,
                title=payload.title,
                text=payload.text,
                episode_num=payload.episode_num,
                chapter_num=payload.chapter_num,
                is_spoiler=payload.is_spoiler,
                likes=0,
                comment_count=0,
                created_at=now_iso,
            )
        except Exception as e:
            logger.warning(f"Failed to create hub thread in Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to create hub thread")

    created = {
        "id": new_id,
        "title_id": payload.title_id,
        "author": author,
        "title": payload.title,
        "text": payload.text,
        "episode_num": payload.episode_num,
        "chapter_num": payload.chapter_num,
        "is_spoiler": payload.is_spoiler,
        "likes": 0,
        "comment_count": 0,
        "created_at": now_iso,
    }
    _MEM_THREADS.insert(0, created)
    return HubThread(**created)


@router.get("/threads/{thread_id}/comments", response_model=List[HubComment])
def get_thread_comments(
    thread_id: str,
    user_watched_ep: Optional[int] = Query(default=None),
    user_read_ch: Optional[int] = Query(default=None),
):
    """
    Retrieve comments for a specific thread.
    Applies progress-aware spoiler masking metadata if user_watched_ep / user_read_ch is provided.
    """
    supabase = _get_supabase()
    comments = []

    if supabase:
        try:
            res = supabase.table("hub_comments").select("*").eq("thread_id", thread_id).order("created_at", desc=False).execute()
            for row in (res.data or []):
                c_ep = row.get("spoiler_episode")
                c_ch = row.get("spoiler_chapter")
                is_sp = row.get("is_spoiler", False)

                # Dynamic progress-aware spoiler calculation
                if user_watched_ep is not None and c_ep is not None and c_ep > user_watched_ep:
                    is_sp = True
                if user_read_ch is not None and c_ch is not None and c_ch > user_read_ch:
                    is_sp = True

                comments.append(
                    HubComment(
                        id=str(row["id"]),
                        thread_id=str(row["thread_id"]),
                        parent_id=str(row["parent_id"]) if row.get("parent_id") else None,
                        author=row.get("author_username", "Anonymous"),
                        author_color=row.get("author_color", "#e91e63"),
                        text=row["text"],
                        likes=row.get("like_count", 0),
                        is_spoiler=is_sp,
                        spoiler_episode=c_ep,
                        spoiler_chapter=c_ch,
                        created_at=str(row.get("created_at", "")),
                    )
                )
            return comments
        except Exception as e:
            logger.warning(f"Failed to fetch hub comments from Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to load thread comments")

    for c in _MEM_COMMENTS:
        if c["thread_id"] == str(thread_id):
            c_ep = c.get("spoiler_episode")
            c_ch = c.get("spoiler_chapter")
            is_sp = c.get("is_spoiler", False)

            if user_watched_ep is not None and c_ep is not None and c_ep > user_watched_ep:
                is_sp = True
            if user_read_ch is not None and c_ch is not None and c_ch > user_read_ch:
                is_sp = True

            c_copy = dict(c)
            c_copy["is_spoiler"] = is_sp
            comments.append(HubComment(**c_copy))

    return comments


@router.post("/threads/{thread_id}/comments", response_model=HubComment)
def post_thread_comment(
    thread_id: str,
    payload: HubCommentCreate,
    user_payload: dict = Depends(_require_user_payload),
):
    """Post a new comment or reply to a thread."""
    new_id = str(uuid.uuid4())
    user_id = user_payload["sub"]
    author = user_payload.get("username") or payload.author or "Anonymous"
    now_iso = datetime.now(timezone.utc).isoformat()

    supabase = _get_supabase()
    if supabase:
        try:
            row = {
                "id": new_id,
                "thread_id": thread_id,
                "parent_id": payload.parent_id,
                "user_id": user_id,
                "author_username": author,
                "author_color": payload.author_color,
                "text": payload.text,
                "is_spoiler": payload.is_spoiler,
                "spoiler_episode": payload.spoiler_episode,
                "spoiler_chapter": payload.spoiler_chapter,
            }
            supabase.table("hub_comments").insert(row).execute()
            return HubComment(
                id=new_id,
                thread_id=thread_id,
                parent_id=payload.parent_id,
                author=author,
                author_color=payload.author_color,
                text=payload.text,
                likes=0,
                is_spoiler=payload.is_spoiler,
                spoiler_episode=payload.spoiler_episode,
                spoiler_chapter=payload.spoiler_chapter,
                created_at=now_iso,
            )
        except Exception as e:
            logger.warning(f"Failed to insert hub comment in Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to post comment")

    created = {
        "id": new_id,
        "thread_id": thread_id,
        "parent_id": payload.parent_id,
        "author": author,
        "author_color": payload.author_color,
        "text": payload.text,
        "likes": 0,
        "is_spoiler": payload.is_spoiler,
        "spoiler_episode": payload.spoiler_episode,
        "spoiler_chapter": payload.spoiler_chapter,
        "created_at": now_iso,
    }
    _MEM_COMMENTS.append(created)

    # Update comment count on matching thread
    for t in _MEM_THREADS:
        if t["id"] == str(thread_id):
            t["comment_count"] = t.get("comment_count", 0) + 1

    return HubComment(**created)

