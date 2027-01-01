"""
backend/routers/manga.py
=========================
Endpoints for Manga, Manhwa, and Light Novel discovery & chapter tracking
Powered by the dataset + curated chapter indexes
"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import math

from backend.services.anime_service import get_dataframe

router = APIRouter(prefix="/api/manga", tags=["Manga"])

class ChapterInfo(BaseModel):
    num: int
    title: str
    date: str
    read: bool = False

class MangaItem(BaseModel):
    id: int
    title: str
    type: str
    author: str
    publisher: str = "Shueisha"
    score: float
    chapters: int
    volumes: int = 12
    status: str
    genres: str
    anime_adaptation: str
    synopsis: str
    image_url: Optional[str] = None
    chapters_list: List[ChapterInfo] = []

def build_full_chapters_list(total_chapters: int, custom_titles: Optional[Dict[int, str]] = None) -> List[Dict[str, Any]]:
    """Generate all chapters from total_chapters down to Chapter 1."""
    custom_titles = custom_titles or {}
    chapters = []
    for c in range(total_chapters, 0, -1):
        title = custom_titles.get(c, f"Chapter {c}")
        chapters.append({
            "num": c,
            "title": title,
            "date": "Indexed",
            "read": False,
        })
    return chapters

MANGA_DATABASE: List[MangaItem] = [
    MangaItem(
        id=900001,
        title="Chainsaw Man",
        type="Manga",
        author="Tatsuki Fujimoto",
        publisher="Shueisha (Weekly Shonen Jump)",
        score=9.8,
        chapters=165,
        volumes=17,
        status="Publishing",
        genres="Action, Dark Fantasy, Horror",
        anime_adaptation="Anime Season 1 adapts Ch 1-38. Reze Arc Movie adapts Ch 39-52.",
        synopsis="Denji is a young man trapped in poverty, paying off his deceased father's debt by hunting devils with Pochita.",
        image_url="https://cdn.myanimelist.net/images/manga/3/216464.jpg",
        chapters_list=[
            ChapterInfo(**c) for c in build_full_chapters_list(
                165,
                {
                    165: "The Chainsaw Heart",
                    164: "Devil's Bargain",
                    163: "Blood and Fire",
                    52: "End of Reze Arc",
                    38: "End of Katana Man Arc",
                    1: "Dog and Chainsaw",
                }
            )
        ],
    ),
    MangaItem(
        id=900002,
        title="Berserk",
        type="Manga",
        author="Kentaro Miura",
        publisher="Hakusensha (Young Animal)",
        score=9.9,
        chapters=375,
        volumes=42,
        status="Publishing",
        genres="Dark Fantasy, Action, Military",
        anime_adaptation="Golden Age Arc adapted in 1997 anime & Movie Trilogy. Conviction Arc adapted in 2016.",
        synopsis="Guts, a former mercenary known as the 'Black Swordsman', seeks revenge against his former commander Griffith.",
        image_url="https://cdn.myanimelist.net/images/manga/1/157897.jpg",
        chapters_list=[
            ChapterInfo(**c) for c in build_full_chapters_list(
                375,
                {
                    375: "Falcon of the Light",
                    374: "Eclipse Memories",
                    1: "The Black Swordsman",
                }
            )
        ],
    ),
    MangaItem(
        id=900003,
        title="Solo Leveling (Manhwa)",
        type="Manhwa",
        author="Chugong, DUBU",
        publisher="D&C Media (KakaoPage)",
        score=9.7,
        chapters=200,
        volumes=14,
        status="Finished",
        genres="Action, Fantasy, Supernatural",
        anime_adaptation="Anime Season 1 (A-1 Pictures) adapts Chapters 1-45. Season 2 adapts Monarch War.",
        synopsis="In a world where dimensional gates open with monsters, E-rank hunter Sung Jinwoo discovers a mysterious system.",
        image_url="https://cdn.myanimelist.net/images/manga/3/222295.jpg",
        chapters_list=[
            ChapterInfo(**c) for c in build_full_chapters_list(
                200,
                {
                    200: "Shadow Monarch Supreme",
                    199: "Ruler's Authority",
                    1: "The E-Rank Hunter",
                }
            )
        ],
    ),
    MangaItem(
        id=900004,
        title="Jujutsu Kaisen",
        type="Manga",
        author="Gege Akutami",
        publisher="Shueisha (Weekly Shonen Jump)",
        score=9.5,
        chapters=271,
        volumes=28,
        status="Finished",
        genres="Action, Supernatural, School",
        anime_adaptation="Season 1 & Jujutsu Kaisen 0 Movie adapt Ch 1-63. Season 2 adapts Hidden Inventory & Shibuya Incident.",
        synopsis="Yuji Itadori swallows a cursed object to save a friend and becomes the host of Sukuna.",
        image_url="https://cdn.myanimelist.net/images/manga/3/210341.jpg",
        chapters_list=[
            ChapterInfo(**c) for c in build_full_chapters_list(
                271,
                {
                    271: "Shinjuku Showdown Epilogue",
                    270: "Unrestricted Hollow Purple",
                    1: "Ryomen Sukuna",
                }
            )
        ],
    ),
]


def _df_row_to_manga(row) -> Dict[str, Any]:
    from backend.services.anime_service import _safe_float, _safe_int, _safe_str

    score = _safe_float(row.get("Score")) or 0.0
    episodes = _safe_float(row.get("Episodes"))
    chapters = int(episodes) * 4 if episodes and episodes > 0 else 0

    source = str(row.get("Source", "Manga"))
    m_type = "Manga"
    if "light novel" in source.lower() or "novel" in source.lower():
        m_type = "Light Novel"
    elif "web" in source.lower():
        m_type = "Manhwa"

    synopsis = _safe_str(row.get("Synopsis")) or f"{row.get('Name')} — source adaptation indexed in AnimeLexicon."
    if synopsis.upper() == "UNKNOWN":
        synopsis = f"{row.get('Name')} — source adaptation indexed in AnimeLexicon."

    img = row.get("Image URL") or row.get("image_url")
    if not isinstance(img, str) or not img.startswith("http"):
        img = None

    anime_id = _safe_int(row.get("anime_id")) or 0

    return {
        "id": anime_id,
        "title": str(row.get("Name", "")),
        "type": m_type,
        "author": "See source entry",
        "publisher": _safe_str(row.get("Studios")) or "Unknown",
        "score": round(score, 2),
        "chapters": chapters,
        "volumes": max(1, chapters // 10) if chapters > 0 else 0,
        "status": _safe_str(row.get("Status")) or "Unknown",
        "genres": _safe_str(row.get("Genres")) or "",
        "anime_adaptation": f"Anime adaptation available (ID: #{anime_id})",
        "synopsis": synopsis,
        "image_url": img,
        "chapters_list": build_full_chapters_list(chapters) if chapters > 0 else [],
    }


@router.get("")
def get_manga_catalog(
    q: Optional[str] = Query(default=None),
    manga_type: Optional[str] = Query(default=None, alias="type"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=24, ge=1, le=100),
):
    """Retrieve full paginated Manga, Manhwa, and Light Novel catalog (7,000+ items)."""
    df = get_dataframe()

    # Filter by Manga / Light novel / Web manga / Novel sources
    source_mask = df["Source"].astype(str).str.lower().str.contains("manga|novel", na=False)
    filtered = df[source_mask].copy()

    # Filter by type tab if requested
    if manga_type and manga_type.lower() != "all":
        mt = manga_type.lower()
        if "manhwa" in mt or "web" in mt:
            filtered = filtered[filtered["Source"].astype(str).str.lower().str.contains("web manga|manhwa", na=False)]
        elif "light" in mt or "novel" in mt:
            filtered = filtered[filtered["Source"].astype(str).str.lower().str.contains("novel", na=False)]
        elif "manga" in mt:
            filtered = filtered[filtered["Source"].astype(str).str.lower() == "manga"]

    # Search query (literal match to prevent regex errors)
    if q and q.strip():
        q_lower = q.lower().strip()
        filtered = filtered[filtered["Name"].astype(str).str.lower().str.contains(q_lower, na=False, regex=False)]

    total = len(filtered)
    filtered = filtered.sort_values("Score", ascending=False, na_position="last")

    is_unfiltered = not q and (not manga_type or manga_type.lower() == "all")
    include_curated = page == 1 and is_unfiltered
    curated_items = [m.model_dump() for m in MANGA_DATABASE] if include_curated else []
    dataset_page_size = max(0, page_size - len(curated_items))

    if include_curated:
        start = 0
    elif is_unfiltered:
        start = max(0, (page - 1) * page_size - len(MANGA_DATABASE))
    else:
        start = (page - 1) * page_size
    page_df = filtered.iloc[start : start + dataset_page_size]

    curated_ids = {m.id for m in MANGA_DATABASE}
    results = curated_items + [_df_row_to_manga(r) for _, r in page_df.iterrows() if int(r.get("anime_id", 0)) not in curated_ids]
    adjusted_total = total + (len(MANGA_DATABASE) if is_unfiltered else 0)

    return {
        "total": adjusted_total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, math.ceil(adjusted_total / page_size)),
        "results": results,
    }


@router.get("/{manga_id}")
def get_manga_by_id(manga_id: int):
    """Retrieve detailed information for a specific manga/manhwa/light novel by ID."""
    # Check curated list first
    for item in MANGA_DATABASE:
        if item.id == manga_id:
            return item.model_dump()

    df = get_dataframe()
    rows = df[df["anime_id"] == manga_id]
    if rows.empty:
        # Fallback search by index
        if 0 <= manga_id < len(df):
            rows = df.iloc[[manga_id]]
    if rows.empty:
        raise HTTPException(status_code=404, detail=f"Manga #{manga_id} not found")

    return _df_row_to_manga(rows.iloc[0])



