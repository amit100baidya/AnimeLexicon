"""
diversity.py
============
Diversity Engine enforcing Maximal Marginal Relevance (MMR) re-ranking
and Genre Balancing rules to prevent recommendation echo chambers.
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Set


def compute_mmr_reranking(
    candidates_df: pd.DataFrame,
    feature_matrix: np.ndarray,
    candidate_indices: List[int],
    top_n: int = 10,
    tradeoff_lambda: float = 0.7,
) -> pd.DataFrame:
    """
    Apply Maximal Marginal Relevance (MMR) re-ranking.
    
    Parameters
    ----------
    candidates_df : DataFrame containing candidate items with a 'score' column
    feature_matrix : Precomputed feature matrix (e.g. genre or content matrix)
    candidate_indices : Row indices in `feature_matrix` corresponding to `candidates_df`
    top_n : Number of items to select
    tradeoff_lambda : Weight between relevance (1.0) and diversity (0.0). Default 0.7.
    """
    if candidates_df.empty or len(candidate_indices) == 0:
        return candidates_df

    n_candidates = len(candidate_indices)
    top_n = min(top_n, n_candidates)

    # Sub-matrix for candidates
    cand_mat = feature_matrix[candidate_indices]
    
    # Normalize features for cosine similarity
    norms = np.linalg.norm(cand_mat, axis=1, keepdims=True)
    norms[norms == 0] = 1e-9
    cand_norm_mat = cand_mat / norms

    # Pairwise cosine similarity matrix between candidates
    sim_matrix = cand_norm_mat @ cand_norm_mat.T

    # Extract relevance scores
    rel_scores = candidates_df["hybrid_score"].values if "hybrid_score" in candidates_df.columns else candidates_df["content_score"].values
    
    # Normalize relevance scores to [0, 1]
    r_min, r_max = rel_scores.min(), rel_scores.max()
    rel_norm = (rel_scores - r_min) / (r_max - r_min + 1e-9)

    selected_indices: List[int] = []
    unselected = list(range(n_candidates))

    # Pick top 1 item by pure relevance
    first_idx = int(np.argmax(rel_norm))
    selected_indices.append(first_idx)
    unselected.remove(first_idx)

    # Iterative MMR selection
    while len(selected_indices) < top_n and unselected:
        best_mmr = -np.inf
        best_cand = -1

        for c in unselected:
            # Max similarity to any already selected item
            max_sim = np.max([sim_matrix[c, s] for s in selected_indices])
            mmr_val = (tradeoff_lambda * rel_norm[c]) - ((1.0 - tradeoff_lambda) * max_sim)

            if mmr_val > best_mmr:
                best_mmr = mmr_val
                best_cand = c

        if best_cand != -1:
            selected_indices.append(best_cand)
            unselected.remove(best_cand)
        else:
            break

    return candidates_df.iloc[selected_indices].reset_index(drop=True)


def apply_genre_balancing(
    df: pd.DataFrame,
    max_genre_ratio: float = 0.40,
    top_n: int = 10,
) -> pd.DataFrame:
    """
    Enforce genre diversity by capping the proportion of items that share the exact same primary genre.
    """
    if df.empty:
        return df

    max_allowed = max(1, int(top_n * max_genre_ratio))
    genre_counts: Dict[str, int] = {}
    selected_rows = []

    for _, row in df.iterrows():
        # Identify primary genre
        g_list = row.get("main_genres") or row.get("Genres")
        if isinstance(g_list, list) and g_list:
            primary_g = g_list[0]
        elif isinstance(g_list, str):
            primary_g = g_list.split(",")[0].strip()
        else:
            primary_g = "Other"

        current_count = genre_counts.get(primary_g, 0)
        if current_count < max_allowed:
            selected_rows.append(row)
            genre_counts[primary_g] = current_count + 1

        if len(selected_rows) >= top_n:
            break

    # If balancing filtered out too many items, fill remaining slots from unselected candidates
    if len(selected_rows) < top_n and len(df) > len(selected_rows):
        selected_ids = {r["anime_id"] for r in selected_rows if "anime_id" in r}
        for _, row in df.iterrows():
            aid = row.get("anime_id")
            if aid not in selected_ids:
                selected_rows.append(row)
                if len(selected_rows) >= top_n:
                    break

    return pd.DataFrame(selected_rows).reset_index(drop=True)
