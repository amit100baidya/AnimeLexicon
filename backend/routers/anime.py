"""
backend/routers/anime.py
========================
Anime data endpoints:
  GET /api/anime/trending
  GET /api/anime/popular
  GET /api/anime/airing
  GET /api/anime/genres
  GET /api/anime/titles
  GET /api/anime/search
  GET /api/anime/home-sections
  GET /api/anime/{anime_id}
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional

from backend.services.anime_service import anime_service

router = APIRouter(prefix="/api/anime", tags=["anime"])


@router.get("/trending")
def get_trending(n: int = Query(default=12, le=50)):
    return anime_service.get_trending(n=n)


@router.get("/popular")
def get_popular(n: int = Query(default=12, le=50)):
    return anime_service.get_popular(n=n)


@router.get("/airing")
def get_airing(n: int = Query(default=12, le=50)):
    return anime_service.get_airing(n=n)


@router.get("/genres")
def get_all_genres():
    return anime_service.get_all_genres()


@router.get("/titles")
def get_all_titles():
    return anime_service.get_all_titles()


@router.get("/calendar")
def get_calendar_schedule():
    """Return weekly release calendar across all 7 days with live dataset anime."""
    return anime_service.get_calendar()



@router.get("/home-sections")
def get_home_sections():
    """Return all home page sections in a single request."""
    return {
        "hero": anime_service.get_hero(),
        "trending": anime_service.get_trending(n=12),
        "popular": anime_service.get_popular(n=12),
        "airing": anime_service.get_airing(n=12),
        "hidden_gems": anime_service.get_hidden_gems(n=12),
        "action": anime_service.get_by_genre("Action", n=12),
        "romance": anime_service.get_by_genre("Romance", n=12),
        "mystery": anime_service.get_by_genre("Mystery", n=12),
        "psychological": anime_service.get_by_genre("Psychological", n=12),
        "sci_fi": anime_service.get_by_genre("Sci-Fi", n=12),
    }


@router.get("/search")
def search_anime(
    q: Optional[str] = Query(default="", description="Search query"),
    genre: Optional[str] = Query(default=None),
    year: Optional[int] = Query(default=None, ge=1960, le=2030),
    min_rating: float = Query(default=0.0, ge=0.0, le=10.0),
    max_rating: float = Query(default=10.0, ge=0.0, le=10.0),
    status: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None, alias="type"),
    sort: Optional[str] = Query(default=None, description="score | members | trending | popular"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=24, ge=1, le=100),
):
    return anime_service.search(
        q=q or "",
        genre=genre,
        year=year,
        min_rating=min_rating,
        max_rating=max_rating,
        status=status,
        anime_type=type,
        sort_by=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/{anime_id}")
def get_anime_detail(anime_id: int):
    detail = anime_service.get_by_id(anime_id)
    if not detail:
        raise HTTPException(status_code=404, detail=f"Anime {anime_id} not found")
    return detail
