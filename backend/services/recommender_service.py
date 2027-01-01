"""
backend/services/recommender_service.py
========================================
Wraps the existing HybridRecommenderPipeline for the FastAPI backend.
Loads the pipeline once at startup and caches it.

ML modules are imported from the PROJECT ROOT.
"""
import sys
import os
import threading

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import numpy as np
import pandas as pd
from typing import Optional, List, Dict, Any

from backend.services.anime_service import get_dataframe, _safe_float, _safe_int


# ── Lazy-load the ML pipeline (thread-safe, cached) ──────────────────────────
_pipeline_cache = None
_pipeline_lock = threading.Lock()


def get_hybrid_pipeline():
    global _pipeline_cache
    if _pipeline_cache is not None:
        return _pipeline_cache

    with _pipeline_lock:
        if _pipeline_cache is not None:
            return _pipeline_cache
        try:
            pipeline_path = os.path.join(PROJECT_ROOT, "hybrid_pipeline_v2.pkl")
            cb_path = os.path.join(PROJECT_ROOT, "cb_model.pkl")

            if os.path.exists(pipeline_path):
                from recommender_engine.hybrid_pipeline import HybridRecommenderPipeline
                print("[RecService] Loading HybridRecommenderPipeline from cache...")
                _pipeline_cache = HybridRecommenderPipeline.load(pipeline_path)
            elif os.path.exists(cb_path):
                # Fall back to content-based-only model
                from content_based import ContentBasedRecommender
                print("[RecService] Loading ContentBasedRecommender from cache...")
                _pipeline_cache = ("cb_only", ContentBasedRecommender.load(cb_path))
            else:
                print("[RecService] No pre-trained model found — fitting ContentBased from scratch...")
                from content_based import ContentBasedRecommender
                df = get_dataframe()
                cb = ContentBasedRecommender().fit(df)
                _pipeline_cache = ("cb_only", cb)

        except Exception as e:
            print(f"[RecService] Error loading pipeline: {e}")
            _pipeline_cache = None

    return _pipeline_cache


def _safe_merge_image(results: pd.DataFrame, df: pd.DataFrame) -> pd.DataFrame:
    """Merge image URLs into results DataFrame safely without duplicating rows."""
    if results.empty:
        return results
    if "anime_id" in results.columns and "anime_id" in df.columns:
        extra_cols = [c for c in ["Image URL", "image_url"] if c in df.columns and c not in results.columns]
        if not extra_cols:
            return results
        lookup = df[["anime_id"] + extra_cols].drop_duplicates(subset=["anime_id"])
        return results.merge(lookup, on="anime_id", how="left")

    cols_wanted = ["Name"]
    for col in ["Image URL", "image_url", "anime_id"]:
        if col in df.columns and col not in results.columns:
            cols_wanted.append(col)
    if len(cols_wanted) == 1:
        return results
    lookup = df[cols_wanted].drop_duplicates(subset=["Name"])
    return results.merge(lookup, on="Name", how="left")


def _rec_row_to_dict(row: pd.Series, df: pd.DataFrame) -> Dict[str, Any]:
    """Convert a recommendation row to dict with image URL."""
    name = str(row.get("Name", ""))
    anime_row = df[df["Name"] == name]
    image_url = None
    anime_id = int(row.get("anime_id", 0))
    members = None

    if not anime_row.empty:
        ar = anime_row.iloc[0]
        img = ar.get("Image URL") or ar.get("image_url")
        if isinstance(img, str) and img.startswith("http"):
            image_url = img
        anime_id = int(ar.get("anime_id", anime_id))
        try:
            members = int(float(ar.get("Members", 0)))
        except Exception:
            members = None

    genre_list = []
    genres_str = str(row.get("Genres", ""))
    if genres_str and genres_str.lower() != "nan":
        genre_list = [g.strip() for g in genres_str.split(",") if g.strip()]

    score = row.get("Score")
    try:
        score = float(score) if score is not None else None
    except Exception:
        score = None

    episodes = row.get("Episodes")
    try:
        episodes = float(episodes) if episodes is not None else None
    except Exception:
        episodes = None

    return {
        "anime_id": _safe_int(anime_id) or 0,
        "name": name,
        "score": _safe_float(score),
        "genres": genres_str if genres_str.lower() not in ("nan", "") else None,
        "genre_list": genre_list,
        "type": str(row.get("Type", "")) if pd.notna(row.get("Type")) and row.get("Type") else None,
        "episodes": _safe_float(episodes),
        "image_url": image_url,
        "members": _safe_int(members),
        "match_pct": str(row.get("match_pct", "")) if pd.notna(row.get("match_pct")) and row.get("match_pct") else None,
        "explanation": str(row.get("explanation", "")) if pd.notna(row.get("explanation")) and row.get("explanation") else None,
        "hybrid_score": _safe_float(row.get("hybrid_score")),
    }


# ─────────────────────────────────────────────────────────────────────────────
class RecommenderService:

    def recommend_similar(
        self,
        title: str,
        n: int = 12,
        filter_type: Optional[str] = None,
        min_score: float = 0.0,
        apply_mmr: bool = True,
        apply_balancing: bool = True,
    ) -> List[Dict[str, Any]]:
        """Hybrid recommendations for a seed anime title."""
        df = get_dataframe()
        pipeline = get_hybrid_pipeline()

        # Resolve title aliases (e.g. "Attack on Titan" -> "Shingeki no Kyojin")
        canonical_title = title
        try:
            from nlp_chat import _find_title
            resolved = _find_title(title.lower(), df)
            if resolved:
                canonical_title = resolved
        except Exception:
            pass

        if pipeline is None:
            return self._fallback_by_genre(canonical_title, n, df)

        try:
            if isinstance(pipeline, tuple) and pipeline[0] == "cb_only":
                cb = pipeline[1]
                results = cb.recommend(canonical_title, n=n, filter_type=filter_type)
                results = _safe_merge_image(results, df)
                # Add basic explanation for CB-only mode
                results["match_pct"] = results.get("similarity", pd.Series([0.8] * len(results))).apply(
                    lambda s: f"{min(99, max(65, int((_safe_float(s) or 0.8) * 100)))}%"
                )
                results["explanation"] = results.apply(
                    lambda r: f"Similar genres and style to {canonical_title}", axis=1
                )
            else:
                results = pipeline.recommend(
                    title=canonical_title,
                    n=n,
                    filter_type=filter_type,
                    min_score=min_score,
                    apply_mmr=apply_mmr,
                    apply_balancing=apply_balancing,
                )
                results = _safe_merge_image(results, df)

            return [_rec_row_to_dict(r, df) for _, r in results.iterrows()]

        except ValueError as e:
            raise ValueError(str(e))
        except Exception as e:
            print(f"[RecService] recommend_similar error: {e}")
            return self._fallback_by_genre(title, n, df)

    def recommend_by_genres(
        self,
        genres: List[str],
        n: int = 12,
        min_score: float = 7.0,
    ) -> List[Dict[str, Any]]:
        """Genre-based recommendations (reuses cached model without disk reloads)."""
        df = get_dataframe()
        pipeline = get_hybrid_pipeline()

        try:
            if isinstance(pipeline, tuple) and pipeline[0] == "cb_only":
                cb = pipeline[1]
                results = cb.recommend_by_genres(genres, n=n, min_score=min_score)
                if not results.empty:
                    results = _safe_merge_image(results, df)
                    results["match_pct"] = None
                    results["explanation"] = results["Genres"].apply(
                        lambda g: f"Matches your selected genres: {', '.join(genres[:3])}"
                    )
                    return [_rec_row_to_dict(r, df) for _, r in results.iterrows()]
        except Exception as e:
            print(f"[RecService] recommend_by_genres error: {e}")

        # Fallback: direct DataFrame filtering (match all first, then any)
        genres_lower = [g.lower() for g in genres]
        def _has_all(gl):
            if isinstance(gl, list):
                gl_lower = [g.lower() for g in gl]
                return all(g in gl_lower for g in genres_lower)
            return False
        def _has_any(gl):
            if isinstance(gl, list):
                gl_lower = [g.lower() for g in gl]
                return any(g in gl_lower for g in genres_lower)
            return False
        mask_all = df["genre_list"].apply(_has_all)
        sub = df[mask_all & (pd.to_numeric(df["Score"], errors="coerce") >= min_score)]
        if sub.empty:
            mask_any = df["genre_list"].apply(_has_any)
            sub = df[mask_any & (pd.to_numeric(df["Score"], errors="coerce") >= min_score)]
        sub = sub.nlargest(n, "Score")
        from backend.services.anime_service import _row_to_card
        out = []
        for _, r in sub.iterrows():
            card = _row_to_card(r)
            card["match_pct"] = None
            card["explanation"] = f"Matches your selected genres: {', '.join(genres[:3])}"
            out.append(card)
        return out

    def recommend_for_user(
        self,
        watchlist_titles: List[str],
        n: int = 12,
    ) -> List[Dict[str, Any]]:
        """Personalized recs based on user's watchlist."""
        if not watchlist_titles:
            return []

        df = get_dataframe()
        pipeline = get_hybrid_pipeline()
        seen_names = set(t.lower() for t in watchlist_titles)

        # Use most recent / highest-rated item as seed
        seed = watchlist_titles[0]
        all_recs = []

        try:
            for seed_title in watchlist_titles[:3]:
                try:
                    recs = self.recommend_similar(seed_title, n=n * 2)
                    for r in recs:
                        if r["name"].lower() not in seen_names:
                            all_recs.append(r)
                except Exception:
                    continue

            # Deduplicate by anime_id
            seen_ids = set()
            unique_recs = []
            for r in all_recs:
                if r["anime_id"] not in seen_ids:
                    seen_ids.add(r["anime_id"])
                    unique_recs.append(r)

            return unique_recs[:n]

        except Exception as e:
            print(f"[RecService] recommend_for_user error: {e}")
            return []

    def _fallback_by_genre(self, title: str, n: int, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Simple genre-overlap fallback when pipeline unavailable."""
        rows = df[df["Name"].astype(str).str.lower() == title.lower()]
        if rows.empty:
            rows = df[df["Name"].astype(str).str.lower().str.contains(title.lower(), na=False, regex=False)]
        if rows.empty:
            return []

        seed_row = rows.iloc[0]
        raw_genres = seed_row.get("genre_list", [])
        seed_genres = set(raw_genres) if isinstance(raw_genres, list) else set()
        seed_id = _safe_int(seed_row.get("anime_id")) or -1

        def overlap(gl):
            return len(set(gl) & seed_genres) if isinstance(gl, list) else 0

        other = df[df["anime_id"] != seed_id].copy()
        other["_ov"] = other["genre_list"].apply(overlap)
        top = other[other["_ov"] > 0].nlargest(n, "_ov")

        from backend.services.anime_service import _row_to_card
        return [_row_to_card(r) for _, r in top.iterrows()]


# Singleton
recommender_service = RecommenderService()
