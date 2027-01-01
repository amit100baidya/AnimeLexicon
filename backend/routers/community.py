"""
backend/routers/community.py
=============================
Community section: reviews, posts, comments, likes.
Uses Supabase when configured, with an in-memory fallback for local dev.
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import Optional, List
import logging
import uuid
from datetime import datetime, timezone

logger = logging.getLogger("animelexicon.community")
router = APIRouter(prefix="/api/community", tags=["community"])
security = HTTPBearer(auto_error=False)

# In-memory dev fallback store
_posts: List[dict] = []
_comments: List[dict] = []
_likes: dict = {}  # post_id -> set of user_ids


class ReviewCreate(BaseModel):
    anime_id: int
    anime_name: str
    rating: float = Field(..., ge=1.0, le=10.0)
    title: str = Field(..., min_length=5, max_length=120)
    body: str = Field(..., min_length=20, max_length=2000)


class PostCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=120)
    body: str = Field(..., min_length=10, max_length=5000)
    tags: List[str] = []


class CommentCreate(BaseModel):
    post_id: str
    body: str = Field(..., min_length=3, max_length=1000)


def _get_supabase():
    from backend.routers.users import _get_supabase as get_sb
    return get_sb()


def _get_user_payload(credentials: Optional[HTTPAuthorizationCredentials]) -> Optional[dict]:
    if not credentials:
        return None
    from backend.routers.users import _decode_token
    return _decode_token(credentials.credentials)


def _require_user(credentials: Optional[HTTPAuthorizationCredentials]) -> dict:
    payload = _get_user_payload(credentials)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Must be logged in")
    return payload


def _normalize_post(row: dict, viewer_id: Optional[str] = None, liked_ids: Optional[set] = None) -> dict:
    profile = row.get("profiles") or {}
    pid = str(row.get("id", ""))
    return {
        "id": pid,
        "user_id": str(row.get("user_id", "")),
        "author_username": profile.get("username") or row.get("author_username") or "Member",
        "author_color": profile.get("avatar_color") or row.get("author_color") or "#e91e63",
        "type": row.get("type", "post"),
        "title": row.get("title", ""),
        "body": row.get("body", ""),
        "anime_id": row.get("anime_id"),
        "anime_name": row.get("anime_name"),
        "rating": float(row["rating"]) if row.get("rating") is not None else None,
        "tags": row.get("tags") or [],
        "like_count": int(row.get("like_count") or 0),
        "comment_count": int(row.get("comment_count") or 0),
        "liked": bool(liked_ids and pid in liked_ids),
        "created_at": str(row.get("created_at", "")),
    }


@router.get("/posts")
def list_posts(
    page: int = 1,
    page_size: int = 20,
    tag: Optional[str] = None,
    post_type: Optional[str] = None,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
):
    viewer = _get_user_payload(credentials)
    viewer_id = viewer.get("sub") if viewer else None
    supabase = _get_supabase()

    if supabase:
        try:
            query = supabase.table("community_posts").select(
                "*, profiles(username, avatar_color)", count="exact"
            )
            if tag:
                query = query.contains("tags", [tag])
            if post_type:
                query = query.eq("type", post_type)
            start = (page - 1) * page_size
            res = query.order("created_at", desc=True).range(start, start + page_size - 1).execute()
            rows = res.data or []
            liked_ids: set = set()
            if viewer_id and rows:
                post_ids = [r["id"] for r in rows]
                likes_res = (
                    supabase.table("likes")
                    .select("post_id")
                    .eq("user_id", viewer_id)
                    .in_("post_id", post_ids)
                    .execute()
                )
                liked_ids = {str(lr["post_id"]) for lr in (likes_res.data or [])}
            return {
                "total": res.count if res.count is not None else len(rows),
                "page": page,
                "results": [_normalize_post(r, viewer_id, liked_ids) for r in rows],
            }
        except Exception as e:
            logger.warning(f"Failed to list community posts from Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to load community posts")

    posts = _posts
    if tag:
        posts = [p for p in posts if tag in p.get("tags", [])]
    if post_type:
        posts = [p for p in posts if p.get("type", "post") == post_type]
    start = (page - 1) * page_size
    sliced = sorted(posts, key=lambda p: p["created_at"], reverse=True)[start : start + page_size]
    liked_ids = {pid for pid, users in _likes.items() if viewer_id and viewer_id in users}
    return {
        "total": len(posts),
        "page": page,
        "results": [_normalize_post(p, viewer_id, liked_ids) for p in sliced],
    }


@router.post("/posts")
def create_post(body: PostCreate, credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    user = _require_user(credentials)
    user_id = user["sub"]
    username = user.get("username") or "Member"
    now_iso = datetime.now(timezone.utc).isoformat()
    supabase = _get_supabase()

    if supabase:
        try:
            row = {
                "user_id": user_id,
                "type": "post",
                "title": body.title.strip(),
                "body": body.body.strip(),
                "tags": body.tags,
            }
            res = supabase.table("community_posts").insert(row).execute()
            created = (res.data or [row])[0]
            created["author_username"] = username
            return _normalize_post(created, user_id, set())
        except Exception as e:
            logger.warning(f"Failed to create community post in Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to create post")

    post = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "author_username": username,
        "author_color": "#e91e63",
        "type": "post",
        "title": body.title.strip(),
        "body": body.body.strip(),
        "tags": body.tags,
        "like_count": 0,
        "comment_count": 0,
        "created_at": now_iso,
    }
    _posts.insert(0, post)
    return _normalize_post(post, user_id, set())


@router.delete("/posts/{post_id}")
def delete_post(post_id: str, credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    user = _require_user(credentials)
    user_id = user["sub"]
    supabase = _get_supabase()

    if supabase:
        try:
            existing = supabase.table("community_posts").select("user_id").eq("id", post_id).execute()
            if not existing.data:
                raise HTTPException(status_code=404, detail="Post not found")
            if str(existing.data[0]["user_id"]) != str(user_id):
                raise HTTPException(status_code=403, detail="Not authorized to delete this post")
            supabase.table("community_posts").delete().eq("id", post_id).eq("user_id", user_id).execute()
            return {"deleted": True}
        except HTTPException:
            raise
        except Exception as e:
            logger.warning(f"Failed to delete community post: {e}")
            raise HTTPException(status_code=500, detail="Failed to delete post")

    idx = next((i for i, p in enumerate(_posts) if p["id"] == post_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail="Post not found")
    if _posts[idx]["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this post")
    _posts.pop(idx)
    _likes.pop(post_id, None)
    return {"deleted": True}


@router.post("/reviews")
def create_review(body: ReviewCreate, credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    user = _require_user(credentials)
    user_id = user["sub"]
    username = user.get("username") or "Member"
    now_iso = datetime.now(timezone.utc).isoformat()
    supabase = _get_supabase()

    if supabase:
        try:
            row = {
                "user_id": user_id,
                "type": "review",
                "anime_id": body.anime_id,
                "anime_name": body.anime_name,
                "rating": body.rating,
                "title": body.title.strip(),
                "body": body.body.strip(),
                "tags": [body.anime_name],
            }
            res = supabase.table("community_posts").insert(row).execute()
            created = (res.data or [row])[0]
            created["author_username"] = username
            return _normalize_post(created, user_id, set())
        except Exception as e:
            logger.warning(f"Failed to create review in Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to create review")

    review = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "author_username": username,
        "author_color": "#e91e63",
        "anime_id": body.anime_id,
        "anime_name": body.anime_name,
        "rating": body.rating,
        "title": body.title.strip(),
        "body": body.body.strip(),
        "like_count": 0,
        "comment_count": 0,
        "created_at": now_iso,
        "type": "review",
        "tags": [body.anime_name],
    }
    _posts.insert(0, review)
    return _normalize_post(review, user_id, set())


@router.get("/reviews/{anime_id}")
def get_anime_reviews(anime_id: int, page: int = 1, page_size: int = 10):
    supabase = _get_supabase()
    if supabase:
        try:
            start = (page - 1) * page_size
            res = (
                supabase.table("community_posts")
                .select("*, profiles(username, avatar_color)", count="exact")
                .eq("type", "review")
                .eq("anime_id", anime_id)
                .order("created_at", desc=True)
                .range(start, start + page_size - 1)
                .execute()
            )
            rows = res.data or []
            return {
                "total": res.count if res.count is not None else len(rows),
                "results": [_normalize_post(r) for r in rows],
            }
        except Exception as e:
            logger.warning(f"Failed to fetch anime reviews from Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to load reviews")

    reviews = [p for p in _posts if p.get("type") == "review" and p.get("anime_id") == anime_id]
    start = (page - 1) * page_size
    sliced = sorted(reviews, key=lambda r: r["created_at"], reverse=True)[start : start + page_size]
    return {"total": len(reviews), "results": [_normalize_post(r) for r in sliced]}


@router.post("/posts/{post_id}/like")
def toggle_like(post_id: str, credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    user = _require_user(credentials)
    user_id = user["sub"]
    supabase = _get_supabase()

    if supabase:
        try:
            post_res = supabase.table("community_posts").select("id, like_count").eq("id", post_id).execute()
            if not post_res.data:
                raise HTTPException(status_code=404, detail="Post not found")

            existing = (
                supabase.table("likes")
                .select("post_id")
                .eq("user_id", user_id)
                .eq("post_id", post_id)
                .execute()
            )
            current_count = int(post_res.data[0].get("like_count") or 0)
            if existing.data:
                supabase.table("likes").delete().eq("user_id", user_id).eq("post_id", post_id).execute()
                new_count = max(0, current_count - 1)
                liked = False
            else:
                supabase.table("likes").insert({"user_id": user_id, "post_id": post_id}).execute()
                new_count = current_count + 1
                liked = True
            supabase.table("community_posts").update({"like_count": new_count}).eq("id", post_id).execute()
            return {"liked": liked, "like_count": new_count}
        except HTTPException:
            raise
        except Exception as e:
            logger.warning(f"Failed to toggle like in Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to toggle like")

    target_post = next((p for p in _posts if p["id"] == post_id), None)
    if not target_post:
        raise HTTPException(status_code=404, detail="Post not found")
    likers = _likes.setdefault(post_id, set())
    if user_id in likers:
        likers.discard(user_id)
        liked = False
    else:
        likers.add(user_id)
        liked = True
    target_post["like_count"] = len(likers)
    return {"liked": liked, "like_count": len(likers)}


@router.post("/comments")
def create_comment(body: CommentCreate, credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    user = _require_user(credentials)
    user_id = user["sub"]
    username = user.get("username") or "Member"
    now_iso = datetime.now(timezone.utc).isoformat()
    supabase = _get_supabase()

    if supabase:
        try:
            post_res = supabase.table("community_posts").select("id, comment_count").eq("id", body.post_id).execute()
            if not post_res.data:
                raise HTTPException(status_code=404, detail="Post not found")
            row = {"post_id": body.post_id, "user_id": user_id, "body": body.body.strip()}
            res = supabase.table("comments").insert(row).execute()
            new_count = int(post_res.data[0].get("comment_count") or 0) + 1
            supabase.table("community_posts").update({"comment_count": new_count}).eq("id", body.post_id).execute()
            created = (res.data or [row])[0]
            return {
                "id": str(created.get("id", "")),
                "post_id": str(created.get("post_id", body.post_id)),
                "user_id": str(user_id),
                "author_username": username,
                "body": created.get("body", body.body.strip()),
                "created_at": str(created.get("created_at", now_iso)),
            }
        except HTTPException:
            raise
        except Exception as e:
            logger.warning(f"Failed to create comment in Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to post comment")

    target_post = next((p for p in _posts if p["id"] == body.post_id), None)
    if not target_post:
        raise HTTPException(status_code=404, detail="Post not found")
    comment = {
        "id": str(uuid.uuid4()),
        "post_id": body.post_id,
        "user_id": user_id,
        "author_username": username,
        "body": body.body.strip(),
        "created_at": now_iso,
    }
    _comments.append(comment)
    target_post["comment_count"] = target_post.get("comment_count", 0) + 1
    return comment


@router.get("/comments/{post_id}")
def get_comments(post_id: str):
    supabase = _get_supabase()
    if supabase:
        try:
            res = (
                supabase.table("comments")
                .select("*, profiles(username, avatar_color)")
                .eq("post_id", post_id)
                .order("created_at", desc=False)
                .execute()
            )
            out = []
            for row in (res.data or []):
                profile = row.get("profiles") or {}
                out.append({
                    "id": str(row.get("id", "")),
                    "post_id": str(row.get("post_id", post_id)),
                    "user_id": str(row.get("user_id", "")),
                    "author_username": profile.get("username") or "Member",
                    "author_color": profile.get("avatar_color") or "#e91e63",
                    "body": row.get("body", ""),
                    "created_at": str(row.get("created_at", "")),
                })
            return out
        except Exception as e:
            logger.warning(f"Failed to fetch comments from Supabase: {e}")
            raise HTTPException(status_code=500, detail="Failed to load comments")

    return [c for c in _comments if c["post_id"] == post_id]
