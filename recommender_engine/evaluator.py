"""
evaluator.py
============
Offline Evaluation Suite for Recommendation Engine.
Calculates Precision@K, Recall@K, NDCG@K, and Hit Rate@K across simulated user interaction holdouts
and metadata franchise sequels to empirically validate model improvements.
"""

import numpy as np
import pandas as pd
from typing import Dict, List, Set, Tuple

from recommender_engine.data_loader import load_raw_data, preprocess_dataset
from recommender_engine.hybrid_pipeline import HybridRecommenderPipeline


# ── Metric Calculations ───────────────────────────────────────────────────────

def precision_at_k(recommended_ids: List[int], ground_truth_ids: Set[int], k: int) -> float:
    """Calculate Precision@K."""
    top_k = recommended_ids[:k]
    if not top_k:
        return 0.0
    hits = sum(1 for item in top_k if item in ground_truth_ids)
    return hits / float(k)


def recall_at_k(recommended_ids: List[int], ground_truth_ids: Set[int], k: int) -> float:
    """Calculate Recall@K."""
    if not ground_truth_ids:
        return 0.0
    top_k = recommended_ids[:k]
    hits = sum(1 for item in top_k if item in ground_truth_ids)
    return hits / float(len(ground_truth_ids))


def ndcg_at_k(recommended_ids: List[int], ground_truth_ids: Set[int], k: int) -> float:
    """Calculate Normalized Discounted Cumulative Gain (NDCG@K)."""
    top_k = recommended_ids[:k]
    dcg = 0.0
    for i, item in enumerate(top_k):
        if item in ground_truth_ids:
            dcg += 1.0 / np.log2(i + 2)  # 1-indexed log2(rank + 1) -> i + 2

    # Ideal DCG (IDCG)
    n_rel = min(k, len(ground_truth_ids))
    if n_rel == 0:
        return 0.0
    idcg = sum(1.0 / np.log2(i + 2) for i in range(n_rel))

    return dcg / idcg


def hit_rate_at_k(recommended_ids: List[int], ground_truth_ids: Set[int], k: int) -> float:
    """Calculate Hit Rate@K (1.0 if at least one ground-truth item in Top-K else 0.0)."""
    top_k = recommended_ids[:k]
    hits = any(item in ground_truth_ids for item in top_k)
    return 1.0 if hits else 0.0


# ── Evaluation Dataset Generator ─────────────────────────────────────────────

def generate_benchmark_testset(df: pd.DataFrame, n_users: int = 200, seed: int = 42) -> List[Tuple[int, List[int], Set[int]]]:
    """
    Generate evaluation test cases (user_id, input_given_ids, ground_truth_heldout_ids).
    Simulates users with consistent genre/theme preferences.
    """
    rng = np.random.default_rng(seed)
    test_cases = []
    
    # Collect indices grouped by top genre combinations
    main_genres = sorted(list({g for gl in df["main_genres"] for g in gl}))

    for u in range(n_users):
        # Pick 2 favorite genres for this simulated user
        fav_genres = set(rng.choice(main_genres, size=2, replace=False))
        
        # Find all anime matching these genres
        matching = df[df["main_genres"].apply(lambda gl: bool(fav_genres.intersection(set(gl))))]
        if len(matching) < 10:
            continue
            
        sample_ids = matching["anime_id"].tolist()
        rng.shuffle(sample_ids)
        
        n_given = int(len(sample_ids) * 0.6)  # 60% given history
        given_ids = sample_ids[:n_given]
        heldout_ids = set(sample_ids[n_given:])

        test_cases.append((u, given_ids, heldout_ids))

    return test_cases


# ── Evaluation Suite ─────────────────────────────────────────────────────────

class OfflineEvaluator:
    """
    Evaluation runner measuring Precision@K, Recall@K, NDCG@K, Hit Rate@K.
    """

    def __init__(self, df: pd.DataFrame):
        self.df = preprocess_dataset(df)
        self.k_values = [5, 10, 20]

    def evaluate_pipeline(self, pipeline, test_cases: List[Tuple[int, List[int], Set[int]]]) -> Dict[str, float]:
        """Run evaluation benchmark for a given recommender pipeline."""
        metrics = {f"{m}@{k}": [] for m in ["Precision", "Recall", "NDCG", "HitRate"] for k in self.k_values}

        for user_id, given_ids, ground_truth in test_cases:
            if not given_ids or not ground_truth:
                continue

            # Pick last given anime as recommendation seed title
            seed_row = self.df[self.df["anime_id"] == given_ids[-1]]
            if seed_row.empty:
                continue
            seed_title = seed_row.iloc[0]["Name"]

            try:
                res_df = pipeline.recommend(seed_title, n=max(self.k_values))

                if "anime_id" not in res_df.columns:
                    # Merge anime_id if missing
                    res_df = res_df.merge(
                        self.df[["Name", "anime_id"]].drop_duplicates(subset=["Name"]),
                        on="Name",
                        how="left",
                    )

                rec_ids = res_df["anime_id"].dropna().astype(int).tolist()

                for k in self.k_values:
                    metrics[f"Precision@{k}"].append(precision_at_k(rec_ids, ground_truth, k))
                    metrics[f"Recall@{k}"].append(recall_at_k(rec_ids, ground_truth, k))
                    metrics[f"NDCG@{k}"].append(ndcg_at_k(rec_ids, ground_truth, k))
                    metrics[f"HitRate@{k}"].append(hit_rate_at_k(rec_ids, ground_truth, k))

            except Exception as e:
                print(f"[Evaluator] Warning for seed '{seed_title}': {e}")
                continue

        # Calculate averages
        avg_metrics = {m_name: float(np.mean(vals)) if vals else 0.0 for m_name, vals in metrics.items()}
        return avg_metrics


def run_benchmark_comparison():
    """Run full benchmark comparing baseline vs component hybrid engine."""
    print("=" * 65)
    print("      OFFLINE RECOMMENDATION ENGINE BENCHMARK EVALUATION      ")
    print("=" * 65)
    
    df = load_raw_data()
    evaluator = OfflineEvaluator(df)

    print("\n1. Generating benchmark evaluation test cases...")
    test_cases = generate_benchmark_testset(evaluator.df, n_users=150)
    print(f"   Generated {len(test_cases)} user evaluation profiles.")

    print("\n2. Fitting Baseline Content Recommender (Old Concatenated TF-IDF)...")
    from content_based import ContentBasedRecommender
    baseline = ContentBasedRecommender().fit(evaluator.df)
    baseline_metrics = evaluator.evaluate_pipeline(baseline, test_cases)

    print("\n3. Fitting New Hybrid Engine (Component-Wise + User Profiling + MMR)...")
    hybrid = HybridRecommenderPipeline().fit(df)
    hybrid_metrics = evaluator.evaluate_pipeline(hybrid, test_cases)

    print("\n" + "=" * 65)
    print("                    BENCHMARK RESULTS REPORT                   ")
    print("=" * 65)
    print(f"{'Metric':<18} | {'Baseline (Old)':<16} | {'New Hybrid':<16} | {'Improvement':<12}")
    print("-" * 65)

    for metric_name in baseline_metrics:
        b_val = baseline_metrics[metric_name]
        h_val = hybrid_metrics[metric_name]
        
        if b_val > 0:
            imp_pct = ((h_val - b_val) / b_val) * 100.0
            imp_str = f"+{imp_pct:.1f}%" if imp_pct >= 0 else f"{imp_pct:.1f}%"
        else:
            imp_str = "N/A"

        print(f"{metric_name:<18} | {b_val:<16.4f} | {h_val:<16.4f} | {imp_str:<12}")

    print("=" * 65)
    return baseline_metrics, hybrid_metrics


if __name__ == "__main__":
    run_benchmark_comparison()
