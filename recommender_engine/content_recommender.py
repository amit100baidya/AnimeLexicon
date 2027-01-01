"""
content_recommender.py
======================
Component-Wise Content-Based Recommender.
Computes disentangled similarity across Genres, Themes, Demographics,
Studios, Source, and Synopsis embeddings, combining them with feature-specific weights
and popularity/quality priors.
"""

import pickle
import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from recommender_engine.data_loader import build_categorical_matrix, preprocess_dataset


class ComponentContentRecommender:
    """
    Multi-component content recommender that prevents common genres from dominating
    by weighting metadata components independently.
    """

    def __init__(
        self,
        weights: Optional[Dict[str, float]] = None,
        max_tfidf_features: int = 10_000,
    ):
        # Default component weights summing to 1.0
        self.weights = weights or {
            "genre": 0.30,
            "theme": 0.25,
            "demo": 0.15,
            "studio": 0.10,
            "source": 0.05,
            "synopsis": 0.15,
        }
        self.max_tfidf_features = max_tfidf_features

        self.df: Optional[pd.DataFrame] = None
        self._title_index: Optional[pd.Series] = None
        self.vectorizer: Optional[TfidfVectorizer] = None

        # Feature matrices
        self.genre_mat: Optional[np.ndarray] = None
        self.theme_mat: Optional[np.ndarray] = None
        self.demo_mat: Optional[np.ndarray] = None
        self.studio_mat: Optional[np.ndarray] = None
        self.source_mat: Optional[np.ndarray] = None
        self.synopsis_mat = None  # scipy sparse matrix

        # Vocabularies
        self.vocabularies: Dict[str, List[str]] = {}

    def fit(self, df: pd.DataFrame) -> "ComponentContentRecommender":
        """Build and fit all component feature matrices."""
        print("[ContentRecommender] Preprocessing and building feature matrices...")
        self.df = preprocess_dataset(df)

        # 1. Build categorical matrices
        self.genre_mat, self.vocabularies["genre"] = build_categorical_matrix(self.df, "main_genres")
        self.theme_mat, self.vocabularies["theme"] = build_categorical_matrix(self.df, "themes")
        self.demo_mat, self.vocabularies["demo"] = build_categorical_matrix(self.df, "demographics")
        self.studio_mat, self.vocabularies["studio"] = build_categorical_matrix(self.df, "primary_studio")
        self.source_mat, self.vocabularies["source"] = build_categorical_matrix(self.df, "Source")

        # 2. Synopsis TF-IDF Matrix (Sublinear TF + English stop words)
        print("[ContentRecommender] Fitting Synopsis TF-IDF vectorizer...")
        self.vectorizer = TfidfVectorizer(
            max_features=self.max_tfidf_features,
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True,
        )
        self.synopsis_mat = self.vectorizer.fit_transform(self.df["Synopsis"].fillna(""))

        # Map lower-case titles to dataframe indices
        self._title_index = pd.Series(self.df.index, index=self.df["Name"].str.lower())
        print(f"[ContentRecommender] Fitted successfully on {len(self.df)} anime.")
        return self

    def _get_anime_index(self, title: str) -> int:
        """Resolve title or fuzzy search to index."""
        key = title.lower().strip()
        if key in self._title_index:
            idx = self._title_index[key]
            return int(idx.iloc[0]) if isinstance(idx, pd.Series) else int(idx)

        # Substring fuzzy match
        matches = self._title_index.index[self._title_index.index.str.contains(key, regex=False)]
        if len(matches) > 0:
            best_match = matches[0]
            idx = self._title_index[best_match]
            return int(idx.iloc[0]) if isinstance(idx, pd.Series) else int(idx)

        raise ValueError(f"Anime title '{title}' not found in dataset.")

    def compute_similarity(self, idx: int) -> Tuple[np.ndarray, Dict[str, np.ndarray]]:
        """
        Compute component similarities and weighted combined similarity vector for anime at `idx`.
        """
        # Cosine similarity for each binary vector (row dot matrix / (norm_u * norm_v))
        def _cosine_dense(u_vec: np.ndarray, mat: np.ndarray) -> np.ndarray:
            norm_u = np.linalg.norm(u_vec)
            if norm_u == 0:
                return np.zeros(len(mat), dtype=np.float32)
            norms = np.linalg.norm(mat, axis=1)
            dot = mat @ u_vec
            denom = norm_u * norms
            denom[denom == 0] = 1e-9
            return dot / denom

        sim_genre = _cosine_dense(self.genre_mat[idx], self.genre_mat)
        sim_theme = _cosine_dense(self.theme_mat[idx], self.theme_mat)
        sim_demo = _cosine_dense(self.demo_mat[idx], self.demo_mat)
        sim_studio = _cosine_dense(self.studio_mat[idx], self.studio_mat)
        sim_source = _cosine_dense(self.source_mat[idx], self.source_mat)

        # Synopsis similarity via sparse matrix multiplication
        syn_vec = self.synopsis_mat[idx]
        sim_synopsis = cosine_similarity(syn_vec, self.synopsis_mat).flatten()

        components = {
            "genre": sim_genre,
            "theme": sim_theme,
            "demo": sim_demo,
            "studio": sim_studio,
            "source": sim_source,
            "synopsis": sim_synopsis,
        }

        # Weighted combination
        sim_combined = np.zeros(len(self.df), dtype=np.float32)
        for name, weight in self.weights.items():
            if name in components:
                sim_combined += weight * components[name]

        return sim_combined, components

    def recommend(
        self,
        title: str,
        n: int = 10,
        filter_type: Optional[str] = None,
        min_score: float = 0.0,
        apply_prior: bool = True,
    ) -> pd.DataFrame:
        """
        Return top-N content recommendations for a given anime title.
        """
        idx = self._get_anime_index(title)
        sim_combined, components = self.compute_similarity(idx)

        # Apply popularity and quality prior multiplier if requested
        if apply_prior:
            final_scores = sim_combined * self.df["quality_prior"].values
        else:
            final_scores = sim_combined.copy()

        # Sort indices
        sorted_indices = np.argsort(final_scores)[::-1]
        
        results = []
        for i in sorted_indices:
            if i == idx:
                continue  # Skip self
            
            row = self.df.iloc[i]
            if filter_type and str(row["Type"]).lower() != filter_type.lower():
                continue
            if row["Score"] < min_score:
                continue

            results.append({
                "anime_id": row["anime_id"],
                "Name": row["Name"],
                "Score": row["Score"],
                "Genres": row["Genres"],
                "Type": row["Type"],
                "Studios": row["primary_studio"],
                "Episodes": row["Episodes"],
                "content_score": round(float(final_scores[i]), 4),
                "raw_sim": round(float(sim_combined[i]), 4),
                "sim_genre": round(float(components["genre"][i]), 4),
                "sim_theme": round(float(components["theme"][i]), 4),
                "sim_demo": round(float(components["demo"][i]), 4),
                "sim_studio": round(float(components["studio"][i]), 4),
                "sim_synopsis": round(float(components["synopsis"][i]), 4),
            })

            if len(results) >= n:
                break

        return pd.DataFrame(results)

    def save(self, path: str = "content_model.pkl") -> None:
        """Serialize model to file."""
        with open(path, "wb") as f:
            pickle.dump(self, f)
        print(f"[ContentRecommender] Model saved to '{path}'")

    @classmethod
    def load(cls, path: str = "content_model.pkl") -> "ComponentContentRecommender":
        """Deserialize model from file."""
        with open(path, "rb") as f:
            obj = pickle.load(f)
        print(f"[ContentRecommender] Model loaded from '{path}'")
        return obj


if __name__ == "__main__":
    from recommender_engine.data_loader import load_raw_data
    df = load_raw_data()
    rec = ComponentContentRecommender().fit(df)
    res = rec.recommend("Death Note", n=5)
    print("\n-- Top 5 Content Matches for 'Death Note' --")
    print(res[["Name", "Score", "Genres", "content_score", "sim_theme", "sim_synopsis"]])
