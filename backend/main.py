"""
backend/main.py
===============
AnimeLexicon FastAPI Application
Run: uvicorn backend.main:app --reload --port 8000
"""
import sys
import os
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# ── Logging setup ──────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger("animelexicon")

# ── Add project root to path so ML modules can be imported ────────────────────
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)


# ── Lifespan: warm up ML models on startup ─────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 AnimeLexicon backend starting up...")

    # Pre-load the anime DataFrame (cached, ~1s)
    from backend.services.anime_service import get_dataframe
    df = get_dataframe()
    logger.info(f"✅ Dataset loaded: {len(df):,} anime")

    # Pre-load the recommendation pipeline in background (non-blocking)
    import asyncio
    loop = asyncio.get_running_loop()

    def _warm_pipeline():
        try:
            from backend.services.recommender_service import get_hybrid_pipeline
            p = get_hybrid_pipeline()
            if p is not None:
                logger.info("✅ ML pipeline loaded")
            else:
                logger.warning("⚠️  ML pipeline unavailable — using fallback recommender")
        except Exception as e:
            logger.warning(f"⚠️  ML pipeline warm-up failed: {e}")

    loop.run_in_executor(None, _warm_pipeline)

    logger.info("🎌 AnimeLexicon backend ready!")
    yield
    logger.info("👋 AnimeLexicon backend shutting down...")


# ── FastAPI app ────────────────────────────────────────────────────────────────
app = FastAPI(
    title="AnimeLexicon API",
    description="Anime & Manga discovery, dedicated title hubs, recommendation, and social community platform API.",
    version="2.5.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS ───────────────────────────────────────────────────────────────────────
from backend.config import get_settings
settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:3000",
        "http://localhost:3001",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────────────────
from backend.routers import anime, recommendations, users, analytics, community, chat, notifications, manga, hubs

app.include_router(anime.router)
app.include_router(recommendations.router)
app.include_router(users.router)
app.include_router(analytics.router)
app.include_router(community.router)
app.include_router(chat.router)
app.include_router(notifications.router)
app.include_router(manga.router)
app.include_router(hubs.router)


# ── Health check ───────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "service": "AnimeLexicon API", "version": "2.5.0"}


@app.get("/")
def root():
    return {
        "message": "🎌 AnimeLexicon API",
        "docs": "/docs",
        "version": "2.5.0",
        "endpoints": {
            "anime": "/api/anime",
            "manga": "/api/manga",
            "search": "/api/anime/search",
            "recommend": "/api/recommend",
            "users": "/api/users",
            "analytics": "/api/analytics",
            "community": "/api/community",
            "chat": "/api/chat/global",
            "notifications": "/api/notifications",
            "hubs": "/api/hubs",
        },
    }
