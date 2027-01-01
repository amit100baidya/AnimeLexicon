"""
backend/models/anime.py
=======================
Pydantic schemas for anime data structures.
"""
from pydantic import BaseModel, Field
from typing import Optional, List


class AnimeBase(BaseModel):
    anime_id: int
    name: str
    score: Optional[float] = None
    genres: Optional[str] = None
    genre_list: Optional[List[str]] = []
    type: Optional[str] = None
    episodes: Optional[float] = None
    status: Optional[str] = None
    studios: Optional[str] = None
    source: Optional[str] = None
    rating: Optional[str] = None
    members: Optional[int] = None
    popularity: Optional[int] = None
    synopsis: Optional[str] = None
    image_url: Optional[str] = None
    premiered: Optional[str] = None


class AnimeDetail(AnimeBase):
    """Full detail returned on anime/:id"""
    aired: Optional[str] = None
    rank: Optional[int] = None
    scored_by: Optional[int] = None
    english_name: Optional[str] = None
    other_name: Optional[str] = None
    producers: Optional[str] = None
    duration_min: Optional[float] = None
    related_anime: Optional[List[AnimeBase]] = []


class AnimeCard(BaseModel):
    """Lightweight card used in lists and rows."""
    anime_id: int
    name: str
    score: Optional[float] = None
    genres: Optional[str] = None
    genre_list: Optional[List[str]] = []
    type: Optional[str] = None
    episodes: Optional[float] = None
    status: Optional[str] = None
    image_url: Optional[str] = None
    members: Optional[int] = None


class RecommendationCard(AnimeCard):
    """Card enriched with recommendation metadata."""
    match_pct: Optional[str] = None
    explanation: Optional[str] = None
    hybrid_score: Optional[float] = None
    primary_reason: Optional[str] = None


class SearchFilters(BaseModel):
    q: Optional[str] = ""
    genre: Optional[str] = None
    year: Optional[int] = None
    min_rating: float = 0.0
    max_rating: float = 10.0
    status: Optional[str] = None
    type: Optional[str] = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=24, ge=1, le=100)


class HomeSectionsResponse(BaseModel):
    hero: Optional[AnimeDetail] = None
    trending: List[AnimeCard] = []
    popular: List[AnimeCard] = []
    airing: List[AnimeCard] = []
    hidden_gems: List[AnimeCard] = []
    action: List[AnimeCard] = []
    romance: List[AnimeCard] = []
    mystery: List[AnimeCard] = []
    psychological: List[AnimeCard] = []
    sci_fi: List[AnimeCard] = []
