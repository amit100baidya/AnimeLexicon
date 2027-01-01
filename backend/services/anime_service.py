"""
backend/services/anime_service.py
==================================
Core anime data service — loads the processed dataset and exposes
query methods for the API routers. Runs entirely from the existing
anime-dataset-2023.csv + the existing data_preprocessing.py pipeline.

All ML modules are imported from the PROJECT ROOT (parent of backend/).
"""
import sys
import os

# ── Add project root to sys.path so we can import existing ML modules ──────────
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import numpy as np
import pandas as pd
from functools import lru_cache
from typing import Optional, List, Dict, Any

from data_preprocessing import load_raw_data, preprocess, load_processed, PROCESSED_DATA_PATH


# ─────────────────────────────────────────────────────────────────────────────
@lru_cache(maxsize=1)
def get_dataframe() -> pd.DataFrame:
    """Load the anime DataFrame exactly once and cache forever."""
    if os.path.exists(PROCESSED_DATA_PATH):
        return load_processed()
    return preprocess(load_raw_data())


# ─────────────────────────────────────────────────────────────────────────────
def _safe_float(val: Any) -> Optional[float]:
    if val is None or not pd.notna(val):
        return None
    try:
        f = float(val)
        return None if np.isnan(f) or np.isinf(f) else f
    except (ValueError, TypeError):
        return None


def _safe_int(val: Any) -> Optional[int]:
    f = _safe_float(val)
    return int(f) if f is not None else None


def _safe_str(val: Any) -> Optional[str]:
    if val is None or not pd.notna(val):
        return None
    s = str(val).strip()
    return None if not s or s.lower() in ("nan", "none") else s


def _row_to_card(row: pd.Series) -> Dict[str, Any]:
    """Convert a DataFrame row to an AnimeCard dict."""
    genre_list = row.get("genre_list", [])
    if isinstance(genre_list, str):
        import ast
        try:
            genre_list = ast.literal_eval(genre_list)
        except Exception:
            genre_list = [g.strip() for g in genre_list.split(",") if g.strip()]

    image_url = row.get("Image URL") or row.get("image_url")
    if not isinstance(image_url, str) or not image_url.startswith("http"):
        image_url = None

    return {
        "anime_id": _safe_int(row.get("anime_id")) or 0,
        "name": _safe_str(row.get("Name")) or "",
        "score": _safe_float(row.get("Score")),
        "genres": _safe_str(row.get("Genres")),
        "genre_list": genre_list if isinstance(genre_list, list) else [],
        "type": _safe_str(row.get("Type")),
        "episodes": _safe_float(row.get("Episodes")),
        "status": _safe_str(row.get("Status")),
        "image_url": image_url,
        "members": _safe_int(row.get("Members")),
        "studios": _safe_str(row.get("Studios")),
    }


def _row_to_detail(row: pd.Series) -> Dict[str, Any]:
    """Convert a DataFrame row to an AnimeDetail dict."""
    card = _row_to_card(row)
    synopsis = _safe_str(row.get("Synopsis")) or ""
    if synopsis.upper() == "UNKNOWN":
        synopsis = ""

    card.update({
        "synopsis": synopsis,
        "aired": _safe_str(row.get("Aired")),
        "premiered": _safe_str(row.get("Premiered")),
        "rank": _safe_int(row.get("Rank")),
        "scored_by": _safe_int(row.get("Scored By")),
        "source": _safe_str(row.get("Source")),
        "rating": _safe_str(row.get("Rating")),
        "producers": _safe_str(row.get("Producers")),
        "english_name": _safe_str(row.get("English name")),
        "other_name": _safe_str(row.get("Other name")),
        "duration_min": _safe_float(row.get("Duration_min")),
    })
    return card


# ─────────────────────────────────────────────────────────────────────────────
class AnimeService:
    """Stateless query service over the cached DataFrame."""

    def get_hero(self) -> Optional[Dict[str, Any]]:
        df = get_dataframe()
        pool = df[df["Score"] >= 9.0]
        if pool.empty:
            pool = df
        row = pool.nlargest(1, "Members").iloc[0]
        detail = _row_to_detail(row)
        # Related: top-6 by genre overlap
        detail["related_anime"] = self._related_by_genre(row, n=6)
        return detail

    def get_trending(self, n: int = 12) -> List[Dict[str, Any]]:
        df = get_dataframe()
        return [_row_to_card(r) for _, r in df.nlargest(n, "Members").iterrows()]

    def get_popular(self, n: int = 12) -> List[Dict[str, Any]]:
        df = get_dataframe()
        return [_row_to_card(r) for _, r in df.nlargest(n, "Score").iterrows()]

    def get_airing(self, n: int = 12) -> List[Dict[str, Any]]:
        df = get_dataframe()
        airing = df[df["Status"].astype(str).str.lower().str.contains("airing", na=False)]
        if airing.empty:
            airing = df
        return [_row_to_card(r) for _, r in airing.nlargest(n, "Members").iterrows()]

    def get_hidden_gems(self, n: int = 12) -> List[Dict[str, Any]]:
        df = get_dataframe()
        gems = df[
            (df["Score"] >= 7.5) &
            (pd.to_numeric(df["Members"], errors="coerce").fillna(0) < 50_000)
        ]
        if gems.empty:
            return []
        return [_row_to_card(r) for _, r in gems.nlargest(n, "Score").iterrows()]

    def get_by_genre(self, genre: str, n: int = 12) -> List[Dict[str, Any]]:
        df = get_dataframe()
        def _has_genre(gl):
            if isinstance(gl, list):
                return genre.lower() in [g.lower() for g in gl]
            return False
        mask = df["genre_list"].apply(_has_genre)
        sub = df[mask].nlargest(n, "Score")
        return [_row_to_card(r) for _, r in sub.iterrows()]

    def get_by_id(self, anime_id: int) -> Optional[Dict[str, Any]]:
        df = get_dataframe()
        rows = df[df["anime_id"] == anime_id]
        if rows.empty:
            return None
        row = rows.iloc[0]
        detail = _row_to_detail(row)
        detail["related_anime"] = self._related_by_genre(row, n=6)
        return detail

    def search(
        self,
        q: str = "",
        genre: Optional[str] = None,
        year: Optional[int] = None,
        min_rating: float = 0.0,
        max_rating: float = 10.0,
        status: Optional[str] = None,
        anime_type: Optional[str] = None,
        sort_by: Optional[str] = None,
        page: int = 1,
        page_size: int = 24,
    ) -> Dict[str, Any]:
        df = get_dataframe()
        mask = pd.Series([True] * len(df), index=df.index)

        # Text search across Name + Genres + Synopsis (literal match — regex=False avoids 500 on special chars)
        if q and q.strip():
            q_lower = q.lower().strip()
            name_match = df["Name"].astype(str).str.lower().str.contains(q_lower, na=False, regex=False)
            genre_match = df["Genres"].astype(str).str.lower().str.contains(q_lower, na=False, regex=False)
            synopsis_match = df["Synopsis"].astype(str).str.lower().str.contains(q_lower, na=False, regex=False)
            mask = mask & (name_match | genre_match | synopsis_match)

        # Genre filter
        if genre:
            def _has_genre(gl):
                if isinstance(gl, list):
                    return genre.lower() in [g.lower() for g in gl]
                return False
            mask = mask & df["genre_list"].apply(_has_genre)

        # Year filter — check Premiered, fall back to Aired (catches movies/OVAs/ONAs)
        if year:
            yr = str(year)
            prem_match = df["Premiered"].astype(str).str.contains(yr, na=False, regex=False)
            aired_match = df["Aired"].astype(str).str.contains(yr, na=False, regex=False) if "Aired" in df.columns else False
            mask = mask & (prem_match | aired_match)

        # Rating filter (only exclude NaN scores when user narrows the range)
        if min_rating > 0.0 or max_rating < 10.0:
            numeric_scores = pd.to_numeric(df["Score"], errors="coerce")
            mask = mask & (numeric_scores >= min_rating) & (numeric_scores <= max_rating)

        # Status filter
        if status:
            mask = mask & (df["Status"].astype(str).str.lower() == status.lower())

        # Type filter
        if anime_type:
            mask = mask & (df["Type"].astype(str).str.lower() == anime_type.lower())

        filtered = df[mask]
        total = len(filtered)

        sort_col = "Score"
        if sort_by and sort_by.lower() in ("members", "trending", "popular"):
            sort_col = "Members"

        if q and q.strip():
            exact = filtered[filtered["Name"].astype(str).str.lower() == q.lower().strip()]
            rest = filtered[filtered["Name"].astype(str).str.lower() != q.lower().strip()].sort_values(sort_col, ascending=False, na_position="last")
            filtered = pd.concat([exact, rest])
        else:
            filtered = filtered.sort_values(sort_col, ascending=False, na_position="last")

        # Paginate
        start = (page - 1) * page_size
        page_df = filtered.iloc[start : start + page_size]

        return {
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": max(1, (total + page_size - 1) // page_size),
            "results": [_row_to_card(r) for _, r in page_df.iterrows()],
        }

    def get_all_genres(self) -> List[str]:
        df = get_dataframe()
        genres = set()
        for gl in df["genre_list"]:
            if isinstance(gl, list):
                genres.update(gl)
        return sorted(g for g in genres if g and g.lower() != "unknown")

    def get_all_titles(self) -> List[str]:
        df = get_dataframe()
        return sorted(df["Name"].dropna().unique().tolist())

    def _related_by_genre(self, seed_row: pd.Series, n: int = 6) -> List[Dict[str, Any]]:
        df = get_dataframe()
        seed_genres = set(seed_row.get("genre_list", []))
        if isinstance(seed_genres, str):
            seed_genres = set()
        seed_id = int(seed_row.get("anime_id", -1))

        def overlap(gl):
            if isinstance(gl, list):
                return len(set(gl) & seed_genres)
            return 0

        other = df[df["anime_id"] != seed_id].copy()
        other["_overlap"] = other["genre_list"].apply(overlap)
        related = other[other["_overlap"] > 0].nlargest(n, "_overlap")
        return [_row_to_card(r) for _, r in related.iterrows()]


    _calendar_cache: Optional[Dict[str, List[Dict[str, Any]]]] = None
    _calendar_cache_ts: float = 0.0
    _CALENDAR_TTL_SECONDS: float = 6 * 3600  # 6 hours

    def get_calendar(self) -> Dict[str, List[Dict[str, Any]]]:
        """Generate weekly release calendar across all 7 days with TTL caching."""
        import time

        now = time.time()
        if self._calendar_cache is not None and (now - self._calendar_cache_ts) < self._CALENDAR_TTL_SECONDS:
            return self._calendar_cache

        anilist_data = self._fetch_anilist_calendar()
        if anilist_data:
            self._calendar_cache = anilist_data
            self._calendar_cache_ts = now
            return anilist_data

        # Fallback to dataset titles if offline (cache briefly to avoid hammering AniList)
        df = get_dataframe()
        top_titles = df[df["Score"] >= 7.8].nlargest(84, "Members")
        days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        platforms = ["Crunchyroll", "Netflix", "Hulu / Disney+", "HIDIVE", "Muse Asia"]
        times = ["12:00 UTC", "14:30 UTC", "16:00 UTC", "17:30 UTC", "18:00 UTC", "19:30 UTC", "21:00 UTC"]

        schedule: Dict[str, List[Dict[str, Any]]] = {d: [] for d in days}

        for i, (_, row) in enumerate(top_titles.iterrows()):
            day = days[i % 7]
            card = _row_to_card(row)
            card["type_label"] = "Anime Episode"
            card["air_time"] = times[i % len(times)]
            card["platform"] = platforms[i % len(platforms)]
            card["episode_info"] = f"Ep {max(1, (i % 24) + 1)}"
            schedule[day].append(card)

        self._calendar_cache = schedule
        self._calendar_cache_ts = now - (self._CALENDAR_TTL_SECONDS - 300)  # retry in 5 min
        return schedule

    def _fetch_anilist_calendar(self) -> Optional[Dict[str, List[Dict[str, Any]]]]:
        import urllib.request
        import json
        import time

        now = int(time.time())
        week_start = now - (now % 86400) - (86400 * 3)
        week_end = week_start + (7 * 86400)

        query = """
        query ($s: Int, $e: Int, $p: Int) {
          Page(page: $p, perPage: 50) {
            airingSchedules(airingAt_greater: $s, airingAt_lesser: $e, sort: TIME) {
              id
              airingAt
              episode
              media {
                id
                idMal
                title {
                  english
                  romaji
                  userPreferred
                }
                coverImage {
                  extraLarge
                  large
                }
                averageScore
                format
                genres
                studios(isMain: true) {
                  nodes {
                    name
                  }
                }
              }
            }
          }
        }
        """

        days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        schedule: Dict[str, List[Dict[str, Any]]] = {d: [] for d in days}
        seen_by_day: Dict[str, set] = {d: set() for d in days}

        try:
            for page in range(1, 4):
                req = urllib.request.Request(
                    'https://graphql.anilist.co',
                    data=json.dumps({'query': query, 'variables': {'s': week_start, 'e': week_end, 'p': page}}).encode(),
                    headers={'Content-Type': 'application/json', 'User-Agent': 'AnimeLexicon/2.5'}
                )

                with urllib.request.urlopen(req, timeout=5) as resp:
                    data = json.loads(resp.read().decode())
                    schedules = data.get('data', {}).get('Page', {}).get('airingSchedules', [])
                    if not schedules:
                        break

                    for item in schedules:
                        air_timestamp = item.get('airingAt', 0)
                        t_struct = time.gmtime(air_timestamp)
                        day_name = time.strftime('%A', t_struct)
                        time_str = time.strftime('%H:%M UTC', t_struct)
                        
                        media = item.get('media', {})
                        title = media.get('title', {}).get('english') or media.get('title', {}).get('romaji') or media.get('title', {}).get('userPreferred') or "Anime Episode"
                        
                        if day_name in schedule and title not in seen_by_day[day_name]:
                            seen_by_day[day_name].add(title)
                            cover = media.get('coverImage', {}).get('large') or media.get('coverImage', {}).get('extraLarge')
                            
                            score = media.get('averageScore')
                            score_formatted = round(score / 10.0, 1) if score else 8.4
                            
                            studios = media.get('studios', {}).get('nodes', [])
                            studio_name = studios[0].get('name') if studios else "AniList Official"

                            ep_num = item.get('episode', 1)
                            mal_id = media.get('idMal') or media.get('id')

                            schedule_card = {
                                "anime_id": int(mal_id),
                                "name": title,
                                "score": score_formatted,
                                "genres": ", ".join(media.get('genres', [])[:3]),
                                "type_label": "Anime Episode",
                                "air_time": time_str,
                                "platform": studio_name,
                                "episode_info": f"Ep {ep_num}",
                                "image_url": cover,
                                "airingAt": air_timestamp,
                            }
                            schedule[day_name].append(schedule_card)

            # Fill any remaining empty days using dataset top titles
            df = get_dataframe()
            top_titles = df[df["Score"] >= 8.0].nlargest(70, "Members")
            platforms = ["Crunchyroll", "Netflix", "Hulu / Disney+", "HIDIVE", "MangaPlus / Shonen Jump"]
            times = ["14:00 UTC", "16:30 UTC", "18:00 UTC", "19:30 UTC", "21:00 UTC"]

            for i, (_, row) in enumerate(top_titles.iterrows()):
                d = days[i % 7]
                if len(schedule[d]) < 10:
                    card = _row_to_card(row)
                    if card["name"] not in seen_by_day[d]:
                        seen_by_day[d].add(card["name"])
                        card["type_label"] = "Manga Drop" if i % 5 == 0 else "Anime Episode"
                        card["air_time"] = times[i % len(times)]
                        card["platform"] = platforms[i % len(platforms)]
                        card["episode_info"] = f"Ep {max(1, (i % 24) + 1)}" if card["type_label"] == "Anime Episode" else f"Ch {max(10, (i * 3) + 1)}"
                        schedule[d].append(card)

            return schedule
        except Exception as e:
            print(f"[AniList] Calendar fetch error: {e}")
        return None





# Singleton
anime_service = AnimeService()

