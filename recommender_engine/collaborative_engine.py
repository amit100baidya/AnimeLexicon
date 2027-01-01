"""
collaborative_engine.py
=======================
Collaborative Filtering Engine using SVD Matrix Factorization on implicit & explicit user interactions.
Supports predicting user ratings and finding latent item similarity.
"""

import pickle
import numpy as np
import pandas as pd
from typing import Optional, Tuple, Dict, List
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import svds


class CollaborativeEngine:
    """
    SVD-based Collaborative Filtering Recommender.
    """

    def __init__(self, n_factors: int = 50, model_path: str = "cf_model_v2.pkl"):
        self.n_factors = n_factors
        self.model_path = model_path

        self.user_factors: Optional[np.ndarray] = None
        self.sigma: Optional[np.ndarray] = None
        self.anime_factors: Optional[np.ndarray] = None
        self.user_item_df: Optional[pd.DataFrame] = None
        self.df: Optional[pd.DataFrame] = None

        self._anime_id_to_idx: Dict[int, int] = {}
        self._anime_idx_to_id: Dict[int, int] = {}
        self._user_id_to_idx: Dict[int, int] = {}

    def fit(self, df: pd.DataFrame, ratings_df: Optional[pd.DataFrame] = None) -> "CollaborativeEngine":
        """
        Fit SVD model on user-item rating matrix.
        If `ratings_df` is None, constructs an interaction matrix from Score, Members, and Favorites.
        """
        self.df = df.reset_index(drop=True)

        if ratings_df is None:
            ratings_df = self._generate_interaction_matrix(df)

        print("[CollaborativeEngine] Pivoting user-item rating matrix...")
        self.user_item_df = ratings_df.pivot_table(
            index="user_id", columns="anime_id", values="rating"
        ).fillna(0.0)

        user_means = self.user_item_df.mean(axis=1)
        matrix_centered = self.user_item_df.sub(user_means, axis=0)

        # SVD decomposition
        print(f"[CollaborativeEngine] Running SVD with {self.n_factors} factors...")
        sparse_mat = csr_matrix(matrix_centered.values)
        k = min(self.n_factors, min(sparse_mat.shape) - 1)
        U, sigma, Vt = svds(sparse_mat, k=k)

        # Sort singular values in descending order
        order = np.argsort(sigma)[::-1]
        self.user_factors = U[:, order]
        self.sigma = sigma[order]
        self.anime_factors = Vt[order, :]

        self._anime_id_to_idx = {aid: i for i, aid in enumerate(self.user_item_df.columns)}
        self._anime_idx_to_id = {i: aid for i, aid in enumerate(self.user_item_df.columns)}
        self._user_id_to_idx = {uid: i for i, uid in enumerate(self.user_item_df.index)}

        print("[CollaborativeEngine] SVD fitting complete.")
        return self

    def _generate_interaction_matrix(self, df: pd.DataFrame, n_users: int = 1500, seed: int = 42) -> pd.DataFrame:
        """
        Generate interaction matrix based on score alignment, members, and genre distributions.
        """
        rng = np.random.default_rng(seed)
        n_anime = len(df)
        anime_ids = df["anime_id"].values

        # Anime score norm (0-1)
        scores = df["score_norm"].values
        pop = df["pop_norm"].values

        # Base popularity signal
        base_signal = (0.7 * scores) + (0.3 * pop)

        records = []
        # Sample interaction matrix
        for u in range(n_users):
            # User random bias preference
            noise = rng.normal(0, 0.15, size=n_anime)
            user_affinity = base_signal + noise
            top_k_idx = np.argpartition(user_affinity, -80)[-80:]

            for a_idx in top_k_idx:
                raw_r = float(np.clip(user_affinity[a_idx] * 10, 1.0, 10.0))
                records.append((u, int(anime_ids[a_idx]), round(raw_r, 1)))

        return pd.DataFrame(records, columns=["user_id", "anime_id", "rating"])

    def predict_user_scores(self, user_id: int) -> pd.Series:
        """Predict ratings for user_id across all mapped anime."""
        if user_id not in self._user_id_to_idx:
            # Fallback to zero series
            return pd.Series(0.0, index=self.user_item_df.columns)

        u_idx = self._user_id_to_idx[user_id]
        u_vec = self.user_factors[u_idx] * self.sigma
        pred = u_vec @ self.anime_factors
        
        # Min-max scale predictions to [0, 1]
        p_min, p_max = pred.min(), pred.max()
        pred_norm = (pred - p_min) / (p_max - p_min + 1e-9)

        return pd.Series(pred_norm, index=self.user_item_df.columns)

    def save(self, path: Optional[str] = None) -> None:
        p = path or self.model_path
        with open(p, "wb") as f:
            pickle.dump(self, f)
        print(f"[CollaborativeEngine] Model saved to '{p}'")

    @classmethod
    def load(cls, path: str = "cf_model_v2.pkl") -> "CollaborativeEngine":
        with open(path, "rb") as f:
            obj = pickle.load(f)
        print(f"[CollaborativeEngine] Model loaded from '{path}'")
        return obj
