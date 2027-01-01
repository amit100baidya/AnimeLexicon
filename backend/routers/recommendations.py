"""
backend/routers/recommendations.py
====================================
Recommendation endpoints:
  POST /api/recommend/similar
  POST /api/recommend/by-genres
  POST /api/recommend/for-user
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List

from backend.services.recommender_service import recommender_service

router = APIRouter(prefix="/api/recommend", tags=["recommendations"])


class SimilarRequest(BaseModel):
    title: str
    n: int = Field(default=12, ge=1, le=50)
    filter_type: Optional[str] = None
    min_score: float = Field(default=0.0, ge=0.0, le=10.0)
    apply_mmr: bool = True
    apply_balancing: bool = True


class GenreRequest(BaseModel):
    genres: List[str]
    n: int = Field(default=12, ge=1, le=50)
    min_score: float = Field(default=7.0, ge=0.0, le=10.0)


class UserRequest(BaseModel):
    watchlist_titles: List[str]
    n: int = Field(default=12, ge=1, le=50)


@router.post("/similar")
def recommend_similar(req: SimilarRequest):
    """Hybrid recommendations for a given seed anime title."""
    try:
        results = recommender_service.recommend_similar(
            title=req.title,
            n=req.n,
            filter_type=req.filter_type,
            min_score=req.min_score,
            apply_mmr=req.apply_mmr,
            apply_balancing=req.apply_balancing,
        )
        return {"seed": req.title, "results": results, "count": len(results)}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Recommendation error: {str(e)}")


@router.post("/by-genres")
def recommend_by_genres(req: GenreRequest):
    """Genre-based recommendations."""
    if not req.genres:
        raise HTTPException(status_code=400, detail="At least one genre required")
    results = recommender_service.recommend_by_genres(
        genres=req.genres, n=req.n, min_score=req.min_score
    )
    return {"genres": req.genres, "results": results, "count": len(results)}


@router.post("/for-user")
def recommend_for_user(req: UserRequest):
    """Personalized recommendations based on user's watchlist titles."""
    results = recommender_service.recommend_for_user(
        watchlist_titles=req.watchlist_titles, n=req.n
    )
    return {"results": results, "count": len(results)}
