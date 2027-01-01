"""
explainer.py
============
Generates match percentages and human-readable explanations for recommendations.
Examines component scores (Genres, Themes, Demographics, Studio, Synopsis)
to formulate clear explanations like:
'92% match — similar to Death Note + psychological thriller (Studio Madhouse)'
"""

from typing import Dict, List, Optional
import pandas as pd


def generate_explanation(
    target_row: pd.Series,
    recommended_row: pd.Series,
    score_val: float,
) -> Dict[str, str]:
    """
    Generate match percentage and clear natural language explanation.
    """
    # 1. Match percentage calculation (scaled to realistic 70%-99%)
    match_pct = int(min(99, max(65, round(score_val * 100))))
    
    # 2. Extract shared features
    target_genres = set(target_row.get("main_genres") or [])
    rec_genres = set(recommended_row.get("main_genres") or [])
    shared_genres = list(target_genres & rec_genres)

    target_themes = set(target_row.get("themes") or [])
    rec_themes = set(recommended_row.get("themes") or [])
    shared_themes = list(target_themes & rec_themes)

    target_demo = set(target_row.get("demographics") or [])
    rec_demo = set(recommended_row.get("demographics") or [])
    shared_demo = list(target_demo & rec_demo)

    same_studio = (
        target_row.get("primary_studio") != "Unknown" and 
        target_row.get("primary_studio") == recommended_row.get("primary_studio")
    )

    # 3. Formulate key driver phrases
    highlights = []
    if shared_themes:
        highlights.append(" + ".join(shared_themes[:2]).lower())
    elif shared_genres:
        highlights.append(" + ".join(shared_genres[:2]).lower())

    if same_studio:
        highlights.append(f"Studio {recommended_row.get('primary_studio')}")
    elif shared_demo:
        highlights.append(f"{shared_demo[0]} demographic")

    if not highlights:
        highlights.append("matching genre profile & high community score")

    driver_text = ", ".join(highlights)
    seed_title = target_row.get("Name", "")
    
    explanation_text = f"{match_pct}% match — similar to {seed_title} ({driver_text})"

    return {
        "match_percentage": f"{match_pct}%",
        "explanation": explanation_text,
        "primary_reason": highlights[0] if highlights else "shared metadata",
    }


def attach_explanations(
    seed_row: pd.Series,
    recommendations_df: pd.DataFrame,
) -> pd.DataFrame:
    """
    Attach match_percentage and explanation columns to recommendations DataFrame.
    """
    if recommendations_df.empty:
        return recommendations_df

    df = recommendations_df.copy()
    match_pcts = []
    explanations = []

    score_col = "hybrid_score" if "hybrid_score" in df.columns else "content_score"

    for _, rec_row in df.iterrows():
        s_val = float(rec_row.get(score_col, 0.8))
        exp_dict = generate_explanation(seed_row, rec_row, s_val)
        match_pcts.append(exp_dict["match_percentage"])
        explanations.append(exp_dict["explanation"])

    df["match_pct"] = match_pcts
    df["explanation"] = explanations
    return df
