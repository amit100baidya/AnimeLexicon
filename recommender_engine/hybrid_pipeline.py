"""
hybrid_pipeline.py
==================
Master Hybrid Recommendation Pipeline.
Combines Component Content-Based Similarity, Collaborative Filtering, User Profile Preference Vectors,
Quality/Popularity Priors, Negative Signals, MMR Diversity Re-ranking, and Natural Language Explanations.
"""

import os
import pickle
import numpy as np
import pandas as pd
from typing import Optional, Dict, List

from recommender_engine.data_loader import load_raw_data, preprocess_dataset
from recommender_engine.content_recommender import ComponentContentRecommender
from recommender_engine.user_profile_engine import UserProfileEngine
from recommender_engine.collaborative_engine import CollaborativeEngine
from recommender_engine.diversity import compute_mmr_reranking, apply_genre_balancing
from recommender_engine.explainer import attach_explanations


class HybridRecommenderPipeline:
    """
    Unified Hybrid Recommendation Engine.
    """

    def __init__(
        self,
        alpha_content: float = 0.40,
        beta_cf: float = 0.25,
        gamma_user_pref: float = 0.25,
        delta_prior: float = 0.10,
        model_path: str = "hybrid_pipeline_v2.pkl",
    ):
        self.alpha = alpha_content
        self.beta = beta_cf
        self.gamma = gamma_user_pref
        self.delta = delta_prior
        self.model_path = model_path

        self.df: Optional[pd.DataFrame] = None
        self.cb_engine: Optional[ComponentContentRecommender] = None
        self.cf_engine: Optional[CollaborativeEngine] = None
        self.user_engine: Optional[UserProfileEngine] = None

    def fit(self, df: Optional[pd.DataFrame] = None) -> "HybridRecommenderPipeline":
        """Fit all component sub-models."""
        if df is None:
            df = load_raw_data()

        print("[HybridPipeline] Preprocessing dataset...")
        self.df = preprocess_dataset(df)

        print("[HybridPipeline] Fitting Component Content Recommender...")
        self.cb_engine = ComponentContentRecommender().fit(self.df)

        print("[HybridPipeline] Fitting Collaborative Filtering Engine...")
        self.cf_engine = CollaborativeEngine().fit(self.df)

        self.user_engine = UserProfileEngine()

        print("[HybridPipeline] Master pipeline successfully fitted!")
        return self

    def recommend(
        self,
        title: str,
        n: int = 10,
        user_id: Optional[int] = None,
        filter_type: Optional[str] = None,
        min_score: float = 0.0,
        apply_mmr: bool = True,
        apply_balancing: bool = True,
        tradeoff_lambda: float = 0.75,
    ) -> pd.DataFrame:
        """
        Generate hybrid recommendations for a given seed anime title.
        """
        target_idx = self.cb_engine._get_anime_index(title)
        seed_row = self.df.iloc[target_idx]

        # 1. Content-based similarity across components
        content_sim, _ = self.cb_engine.compute_similarity(target_idx)

        # 2. Collaborative filtering scores (aligned strictly by anime_id)
        if user_id is not None and self.cf_engine is not None:
            cf_series = self.cf_engine.predict_user_scores(user_id)
            cf_pred = (
                self.df["anime_id"]
                .map(cf_series)
                .fillna(0.0)
                .to_numpy(dtype=np.float32)
            )
        else:
            cf_pred = np.zeros(len(self.df), dtype=np.float32)

        # 3. User profile affinity & negative signals
        user_aff = self.user_engine.compute_user_affinity(
            self.df, self.cb_engine.genre_mat, self.cb_engine.theme_mat, self.cb_engine.demo_mat
        )

        # 4. Quality & Popularity prior
        priors = self.df["quality_prior"].values

        # 5. Hybrid combination formula
        hybrid_scores = (
            (self.alpha * content_sim) +
            (self.beta * cf_pred) +
            (self.gamma * user_aff) +
            (self.delta * (priors - 1.0))
        )

        # Candidate selection (top 150)
        top_candidates_idx = np.argsort(hybrid_scores)[::-1]
        
        candidates = []
        cand_indices_in_mat = []
        for i in top_candidates_idx:
            if i == target_idx:
                continue
            
            row = self.df.iloc[i]
            if filter_type and str(row["Type"]).lower() != filter_type.lower():
                continue
            if row["Score"] < min_score:
                continue

            candidates.append({
                "anime_id": row["anime_id"],
                "Name": row["Name"],
                "Score": row["Score"],
                "Genres": row["Genres"],
                "Type": row["Type"],
                "Studios": row["primary_studio"],
                "Episodes": row["Episodes"],
                "main_genres": row["main_genres"],
                "themes": row["themes"],
                "demographics": row["demographics"],
                "primary_studio": row["primary_studio"],
                "hybrid_score": round(float(hybrid_scores[i]), 4),
                "content_sim": round(float(content_sim[i]), 4),
                "user_aff": round(float(user_aff[i]), 4),
            })
            cand_indices_in_mat.append(i)

            if len(candidates) >= 150:
                break

        cand_df = pd.DataFrame(candidates)
        if cand_df.empty:
            return cand_df

        # 6. Diversity Re-ranking (MMR)
        if apply_mmr and self.cb_engine is not None:
            cand_df = compute_mmr_reranking(
                cand_df,
                self.cb_engine.genre_mat,
                cand_indices_in_mat,
                top_n=n * 2,
                tradeoff_lambda=tradeoff_lambda,
            )

        # 7. Genre Balancing
        if apply_balancing:
            cand_df = apply_genre_balancing(cand_df, max_genre_ratio=0.40, top_n=n)
        else:
            cand_df = cand_df.head(n)

        # 8. Attach Match Explanations
        result_df = attach_explanations(seed_row, cand_df)

        return result_df[["anime_id", "Name", "Score", "match_pct", "explanation", "Genres", "Type", "Studios", "Episodes", "hybrid_score"]]

    def save(self, path: Optional[str] = None) -> None:
        p = path or self.model_path
        with open(p, "wb") as f:
            pickle.dump(self, f)
        print(f"[HybridPipeline] Saved model to '{p}'")

    @classmethod
    def load(cls, path: str = "hybrid_pipeline_v2.pkl") -> "HybridRecommenderPipeline":
        with open(path, "rb") as f:
            obj = pickle.load(f)
        print(f"[HybridPipeline] Loaded model from '{path}'")
        return obj
