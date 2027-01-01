# 🎌 AnimeLexicon — AI-Powered Anime & Manga Discovery Platform

![AnimeLexicon Banner](https://img.shields.io/badge/AnimeLexicon-v2.5-e91e63?style=for-the-badge&logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=for-the-badge&logo=fastapi)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js)
![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC?style=for-the-badge&logo=tailwind-css)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase)

AnimeLexicon is a full-stack anime and manga discovery, recommendation, and social community platform powered by a hybrid Machine Learning recommendation engine. It combines **Content-Based Filtering (component-wise metadata + TF-IDF cosine similarity)**, **Collaborative Filtering (SVD)**, and **Popularity/Quality Priors** with an **Explainable AI (XAI)** engine that explains why each title was recommended.

---

## 🏗️ Architecture

```mermaid
graph TD
    subgraph Frontend Layer ["Frontend (Vercel)"]
        NextJS["Next.js 16 App Router (TypeScript + Tailwind CSS v4 + Framer Motion)"]
    end

    subgraph API Layer
        FastAPI["FastAPI Backend (backend/main.py)"]
        Endpoints["REST API (/api/anime, /api/manga, /api/recommend, /api/users, /api/hubs, /api/chat, /api/community)"]
    end

    subgraph Machine Learning Engine
        HybridPipe["HybridRecommenderPipeline (recommender_engine/)"]
        CBModel["Content-Based Model (cb_model.pkl fallback / ComponentContentRecommender)"]
        CFModel["Collaborative Filtering Model (SVD)"]
        Explainer["Explainer Engine (explainer.py)"]
    end

    subgraph Data & Storage Layer
        AnimeData["anime-dataset-2023.csv / processed_anime.csv"]
        Supabase["Supabase / PostgreSQL (Auth, Watchlists, Ratings, Hubs, Analytics)"]
    end

    NextJS -->|NEXT_PUBLIC_API_URL| FastAPI
    NextJS -.->|Fallback when backend unreachable| Kitsu["Kitsu REST API"]
    FastAPI --> Endpoints
    Endpoints --> HybridPipe
    HybridPipe --> CBModel
    HybridPipe --> CFModel
    HybridPipe --> Explainer
    HybridPipe --> AnimeData
    FastAPI -->|Auth & Persistence| Supabase
```

---

## 🚀 Quick Start & Installation

### Prerequisites
- Python 3.10+
- Node.js 20+ & npm

### 1. Backend Setup (FastAPI)
```bash
# Install backend dependencies (includes ML + NLTK)
pip install -r backend/requirements.txt

# Configure environment variables
cp backend/.env.example backend/.env

# (Optional) Build the full hybrid model artifact (hybrid_pipeline_v2.pkl)
python -c "from recommender_engine.hybrid_pipeline import HybridRecommenderPipeline; HybridRecommenderPipeline().fit().save('hybrid_pipeline_v2.pkl')"

# Launch FastAPI backend (runs on http://localhost:8000)
uvicorn backend.main:app --reload --port 8000
```
Interactive API docs: `http://localhost:8000/docs`.

> **Note**: Without `hybrid_pipeline_v2.pkl`, the backend automatically falls back to `cb_model.pkl` (Content-Based Filtering). Without Supabase credentials in `backend/.env`, user/hub/chat/community routes run in development in-memory mode.

### 2. Frontend Setup (Next.js — Deployed on Vercel)
```bash
cd frontend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env.local

# Run dev server (http://localhost:3000)
npm run dev
```

For production on **Vercel**, set `NEXT_PUBLIC_API_URL` (your deployed FastAPI URL), `NEXT_PUBLIC_SITE_URL` (your Vercel domain), and optionally `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_GA4_ID`. If `NEXT_PUBLIC_API_URL` is unset or unreachable, the frontend gracefully falls back to Kitsu REST for browsing and local browser storage for demo state.

---

## 📁 Repository Structure

```text
├── backend/                    # FastAPI Backend
│   ├── main.py                 # Entry point, CORS, lifespan warm-up
│   ├── config.py               # Pydantic settings (enforces SECRET_KEY in prod)
│   ├── requirements.txt        # Backend + ML + NLTK dependencies
│   ├── .env.example            # Backend env template
│   ├── supabase_schema.sql     # PostgreSQL schema & RLS policies
│   ├── models/                 # Pydantic request/response schemas
│   ├── routers/                # anime, manga, recommendations, users, analytics, community, chat, hubs, notifications
│   └── services/               # anime_service.py & recommender_service.py
├── frontend/                   # Next.js 16 Web App (Vercel)
│   ├── .env.example            # Frontend env template
│   ├── app/                    # App Router pages
│   ├── components/             # UI, layout, home, auth, anime detail components
│   └── lib/                    # FastAPI client (+ Kitsu fallback), auth context, theme, utils, analytics
├── recommender_engine/         # Active Hybrid ML Engine
│   ├── data_loader.py          # Preprocessing & multi-hot taxonomy matrices
│   ├── content_recommender.py  # Component-wise content similarity
│   ├── collaborative_engine.py # SVD collaborative filtering
│   ├── user_profile_engine.py  # Per-user preference vectors
│   ├── diversity.py            # MMR re-ranking & genre balancing
│   ├── explainer.py            # Match % & natural-language explanations
│   ├── hybrid_pipeline.py      # Master hybrid orchestration pipeline
│   └── evaluator.py            # Offline Precision/Recall/NDCG/HitRate evaluation
├── data_preprocessing.py       # Generates processed_anime.csv
├── nlp_chat.py                 # Conversational NLP Anime Sensei chatbot
└── anime-dataset-2023.csv      # Raw anime dataset (24,000+ titles)
```

---

## 📜 License
MIT License. Dataset sourced from MyAnimeList.
