"""
user_profile_engine.py
======================
Builds dynamic user preference profiles from explicit ratings and implicit interaction events.
Calculates user feature preference vectors (Genres, Themes, Demographics, Studios)
incorporating both positive signals (favourites, high ratings, completed) and negative signals
(dropped, low ratings, skipped recommendations).
"""

import json
import os
import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Set, Tuple

# Interaction signal weight map
SIGNAL_WEIGHTS = {
    "favourite": 1.0,
    "rating_high": 1.0,      # rating 8-10
    "completed": 0.6,
    "watchlist": 0.6,
    "watching": 0.5,
    "plan_to_watch": 0.3,
    "rating_medium": 0.3,    # rating 5-7
    "rating_low": -0.7,      # rating 1-4
    "dropped": -0.8,
    "skipped": -0.4,
}


class UserProfileEngine:
    """
    Manages user interaction state and generates User Preference Vectors.
    """

    def __init__(self, user_id: str = "default_user", profile_file: Optional[str] = None):
        self.user_id = user_id
        safe_id = "".join(c for c in str(user_id) if c.isalnum() or c in ("-", "_")) or "default_user"
        self.profile_file = profile_file or f"user_profile_{safe_id}.json"
        
        # Interaction records: list of dicts {anime_id, event_type, rating, timestamp}
        self.history: List[Dict] = []
        self.seen_anime_ids: Set[int] = set()
        self.negative_anime_ids: Set[int] = set()

        self._load()

    def _load(self) -> None:
        """Load user profile from disk if it exists."""
        if os.path.exists(self.profile_file):
            try:
                with open(self.profile_file, "r") as f:
                    data = json.load(f)
                    self.user_id = data.get("user_id", self.user_id)
                    self.history = data.get("history", [])
                    self.seen_anime_ids = set(data.get("seen_anime_ids", []))
                    self.negative_anime_ids = set(data.get("negative_anime_ids", []))
            except Exception as e:
                print(f"[UserProfile] Error loading profile JSON: {e}")

    def save(self) -> None:
        """Save profile state to disk."""
        data = {
            "user_id": self.user_id,
            "history": self.history,
            "seen_anime_ids": list(self.seen_anime_ids),
            "negative_anime_ids": list(self.negative_anime_ids),
        }
        with open(self.profile_file, "w") as f:
            json.dump(data, f, indent=2)

    def log_interaction(
        self,
        anime_id: int,
        event_type: str,
        rating: Optional[float] = None,
    ) -> None:
        """
        Record a user interaction event.
        `event_type` can be: 'favourite', 'watchlist', 'completed', 'dropped', 'skipped', 'rate'
        """
        anime_id = int(anime_id)
        
        # Determine effective weight
        if event_type == "rate" and rating is not None:
            if rating >= 8:
                weight_key = "rating_high"
            elif rating >= 5:
                weight_key = "rating_medium"
            else:
                weight_key = "rating_low"
        else:
            weight_key = event_type

        weight = SIGNAL_WEIGHTS.get(weight_key, 0.0)

        # Replace prior interaction of the same type/rating for this anime
        if event_type == "rate":
            self.history = [h for h in self.history if not (h.get("anime_id") == anime_id and h.get("event_type") == "rate")]
        else:
            self.history = [h for h in self.history if not (h.get("anime_id") == anime_id and h.get("event_type") == event_type)]

        # Update history
        record = {
            "anime_id": anime_id,
            "event_type": event_type,
            "weight_key": weight_key,
            "weight": weight,
            "rating": rating,
        }
        self.history.append(record)
        self.seen_anime_ids.add(anime_id)

        if weight < 0:
            self.negative_anime_ids.add(anime_id)
        else:
            self.negative_anime_ids.discard(anime_id)

        self.save()

    def build_user_vector(
        self,
        df: pd.DataFrame,
        genre_mat: np.ndarray,
        theme_mat: np.ndarray,
        demo_mat: np.ndarray,
    ) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        """
        Build aggregated User Preference Vectors for Genres, Themes, Demographics.
        Returns normalized (user_genre_vec, user_theme_vec, user_demo_vec).
        """
        anime_id_to_idx = {aid: idx for idx, aid in enumerate(df["anime_id"])}

        u_genre = np.zeros(genre_mat.shape[1], dtype=np.float32)
        u_theme = np.zeros(theme_mat.shape[1], dtype=np.float32)
        u_demo = np.zeros(demo_mat.shape[1], dtype=np.float32)

        for event in self.history:
            aid = event["anime_id"]
            if aid not in anime_id_to_idx:
                continue

            idx = anime_id_to_idx[aid]
            w = event["weight"]

            u_genre += w * genre_mat[idx]
            u_theme += w * theme_mat[idx]
            u_demo += w * demo_mat[idx]

        return u_genre, u_theme, u_demo

    def compute_user_affinity(
        self,
        df: pd.DataFrame,
        genre_mat: np.ndarray,
        theme_mat: np.ndarray,
        demo_mat: np.ndarray,
    ) -> np.ndarray:
        """
        Compute total affinity scores across all items in dataset for this user profile.
        Includes negative penalties for items sharing dropped/disliked features.
        """
        if not self.history:
            return np.zeros(len(df), dtype=np.float32)

        u_genre, u_theme, u_demo = self.build_user_vector(df, genre_mat, theme_mat, demo_mat)

        def _dot_norm(u_vec: np.ndarray, mat: np.ndarray) -> np.ndarray:
            norm = np.linalg.norm(u_vec)
            if norm == 0:
                return np.zeros(len(mat), dtype=np.float32)
            return (mat @ u_vec) / norm

        aff_g = _dot_norm(u_genre, genre_mat)
        aff_t = _dot_norm(u_theme, theme_mat)
        aff_d = _dot_norm(u_demo, demo_mat)

        # Combined user affinity score
        total_aff = (0.45 * aff_g) + (0.35 * aff_t) + (0.20 * aff_d)

        # Heavily penalize items explicitly marked as negative
        anime_id_to_idx = {aid: idx for idx, aid in enumerate(df["anime_id"])}
        for neg_id in self.negative_anime_ids:
            if neg_id in anime_id_to_idx:
                total_aff[anime_id_to_idx[neg_id]] -= 2.0

        return total_aff
