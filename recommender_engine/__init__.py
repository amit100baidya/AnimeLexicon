"""
recommender_engine
==================
Modular, hybrid, and explainable anime recommendation engine.
"""

from recommender_engine.data_loader import load_raw_data, preprocess_dataset
from recommender_engine.content_recommender import ComponentContentRecommender
from recommender_engine.user_profile_engine import UserProfileEngine
from recommender_engine.collaborative_engine import CollaborativeEngine
from recommender_engine.diversity import compute_mmr_reranking, apply_genre_balancing
from recommender_engine.explainer import generate_explanation, attach_explanations
from recommender_engine.hybrid_pipeline import HybridRecommenderPipeline
from recommender_engine.evaluator import OfflineEvaluator, run_benchmark_comparison

__all__ = [
    "load_raw_data",
    "preprocess_dataset",
    "ComponentContentRecommender",
    "UserProfileEngine",
    "CollaborativeEngine",
    "compute_mmr_reranking",
    "apply_genre_balancing",
    "generate_explanation",
    "attach_explanations",
    "HybridRecommenderPipeline",
    "OfflineEvaluator",
    "run_benchmark_comparison",
]
