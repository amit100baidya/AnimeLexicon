"""
data_loader.py
==============
Loads raw MAL dataset, cleans numeric/categorical features, parses genres/demographics/themes,
and builds multi-hot feature matrices for component-based similarity calculation.
"""

import os
import re
import ast
import numpy as np
import pandas as pd
from typing import Tuple, List, Dict, Set

_DIR = os.path.dirname(os.path.abspath(__file__))
_PROJECT_ROOT = os.path.abspath(os.path.join(_DIR, ".."))
RAW_DATA_PATH = os.path.join(_PROJECT_ROOT, "anime-dataset-2023.csv")

# Taxonomy breakdown for explicit metadata weighting
MAIN_GENRES = {
    "Action", "Adventure", "Award Winning", "Comedy", "Drama", "Fantasy",
    "Horror", "Mystery", "Romance", "Sci-Fi", "Slice of Life", "Sports",
    "Supernatural", "Suspense", "Thriller", "Ecchi", "Gourmet", "Avant Garde",
    "Boys Love", "Girls Love"
}

DEMOGRAPHICS = {
    "Shounen", "Seinen", "Shoujo", "Josei", "Kids"
}

THEMES = {
    "Psychological", "Isekai", "Mecha", "Music", "School", "Military",
    "Historical", "Samurai", "Super Power", "Martial Arts", "Parody",
    "Space", "Magic", "Vampire", "Demons", "Racing", "Mahou Shoujo",
    "Otaku Culture", "Time Travel", "Workplace", "Idols", "Survival"
}


def load_raw_data(path: str = RAW_DATA_PATH) -> pd.DataFrame:
    """Load raw dataset from CSV."""
    if not os.path.isabs(path):
        path = os.path.join(_PROJECT_ROOT, path)
    if not os.path.exists(path):
        raise FileNotFoundError(f"Raw dataset not found at '{path}'.")
    df = pd.read_csv(path)
    return df


def clean_numeric(val, default=np.nan) -> float:
    """Safely convert strings/'UNKNOWN' to float."""
    if isinstance(val, str) and val.strip().upper() == "UNKNOWN":
        return default
    try:
        return float(val)
    except (ValueError, TypeError):
        return default


def preprocess_dataset(df: pd.DataFrame) -> pd.DataFrame:
    """
    Clean raw dataset and generate engineered feature lists and columns.
    """
    df = df.copy()
    
    # 1. Drop duplicates
    df.drop_duplicates(subset="anime_id", keep="first", inplace=True)
    
    # 2. Text clean
    text_cols = ["Genres", "Synopsis", "Type", "Status", "Source", "Rating", "Studios", "Producers"]
    for c in text_cols:
        if c in df.columns:
            df[c] = df[c].replace({"UNKNOWN": np.nan, "Unknown": np.nan})

    # 3. Numeric clean
    df["Score"] = df["Score"].apply(lambda x: clean_numeric(x, np.nan))
    df["Episodes"] = df["Episodes"].apply(lambda x: clean_numeric(x, np.nan))
    df["Rank"] = df["Rank"].apply(lambda x: clean_numeric(x, np.nan))
    df["Members"] = df["Members"].apply(lambda x: clean_numeric(x, 0.0))
    df["Favorites"] = df["Favorites"].apply(lambda x: clean_numeric(x, 0.0))
    df["Scored By"] = df["Scored By"].apply(lambda x: clean_numeric(x, 0.0))

    # Fill numerical defaults
    df["Score"] = df["Score"].fillna(df["Score"].median())
    df["Episodes"] = df["Episodes"].fillna(df["Episodes"].median())
    df["Rank"] = df["Rank"].fillna(df["Rank"].max() + 1)
    df["Members"] = df["Members"].fillna(0)
    df["Genres"] = df["Genres"].fillna("Unknown")
    df["Synopsis"] = df["Synopsis"].fillna("")
    df["Type"] = df["Type"].fillna("Unknown")
    df["Studios"] = df["Studios"].fillna("Unknown")
    df["Source"] = df["Source"].fillna("Unknown")
    df["Rating"] = df["Rating"].fillna("Unknown")

    # 4. Parse genre_list and split into main_genres, demographics, themes
    def parse_all_tags(raw_genres: str) -> Tuple[List[str], List[str], List[str], List[str]]:
        tokens = [x.strip() for x in str(raw_genres).split(",") if x.strip() and x.strip().lower() != "unknown"]
        main_g = [t for t in tokens if t in MAIN_GENRES]
        demo = [t for t in tokens if t in DEMOGRAPHICS]
        thm = [t for t in tokens if t in THEMES]
        extra = [t for t in tokens if t not in MAIN_GENRES and t not in DEMOGRAPHICS and t not in THEMES]
        return tokens, main_g, demo, thm + extra

    parsed = df["Genres"].apply(parse_all_tags)
    df["genre_list"] = [p[0] for p in parsed]
    df["main_genres"] = [p[1] for p in parsed]
    df["demographics"] = [p[2] for p in parsed]
    df["themes"] = [p[3] for p in parsed]

    # 5. Studio clean
    df["primary_studio"] = df["Studios"].apply(
        lambda s: str(s).split(",")[0].strip() if str(s).strip() and str(s).strip() != "Unknown" else "Unknown"
    )

    # 6. Popularity log score & normalized score
    df["popularity_log"] = np.log1p(df["Members"])
    score_min, score_max = df["Score"].min(), df["Score"].max()
    df["score_norm"] = (df["Score"] - score_min) / (score_max - score_min + 1e-9)

    pop_min, pop_max = df["popularity_log"].min(), df["popularity_log"].max()
    df["pop_norm"] = (df["popularity_log"] - pop_min) / (pop_max - pop_min + 1e-9)

    # 7. Helper combined text_features for legacy baseline TF-IDF model
    df["text_features"] = (
        df["Genres"].fillna("") + " " +
        df["Type"].fillna("") + " " +
        df["Studios"].fillna("") + " " +
        df["Source"].fillna("") + " " +
        df["Rating"].fillna("") + " " +
        df["Synopsis"].fillna("")
    )

    # 8. Quality/Popularity Prior multiplier
    # Prior(B) = 1.0 + 0.15 * score_norm + 0.10 * pop_norm
    df["quality_prior"] = 1.0 + (0.15 * df["score_norm"]) + (0.10 * df["pop_norm"])

    return df.reset_index(drop=True)


def build_categorical_matrix(df: pd.DataFrame, col_name: str) -> Tuple[np.ndarray, List[str]]:
    """Build a multi-hot binary indicator matrix for list columns (or string columns)."""
    vocab_set = set()
    for val in df[col_name]:
        if isinstance(val, list):
            vocab_set.update(val)
        elif isinstance(val, str) and val != "Unknown":
            vocab_set.add(val)

    vocab = sorted(list(vocab_set))
    vocab_map = {item: i for i, item in enumerate(vocab)}

    matrix = np.zeros((len(df), len(vocab)), dtype=np.float32)
    for idx, val in enumerate(df[col_name]):
        if isinstance(val, list):
            for item in val:
                if item in vocab_map:
                    matrix[idx, vocab_map[item]] = 1.0
        elif isinstance(val, str) and val in vocab_map:
            matrix[idx, vocab_map[val]] = 1.0

    return matrix, vocab


if __name__ == "__main__":
    raw = load_raw_data()
    df = preprocess_dataset(raw)
    print(f"Processed {len(df)} anime records.")
    print("Sample processed row:")
    print(df[["Name", "main_genres", "demographics", "themes", "primary_studio", "quality_prior"]].head(3))
