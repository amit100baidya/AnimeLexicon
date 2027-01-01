"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles, Star, CheckCircle, BookmarkPlus, BookmarkCheck, Search, Filter, RefreshCw, Layers } from "lucide-react";
import toast from "react-hot-toast";
import { recommendApi, userApi, RecommendationCard } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const PRESET_TITLES = [
  "Kaguya-sama: Love Is War",
  "Violet Evergarden",
  "Horimiya",
  "Toradora!",
  "Shingeki no Kyojin",
  "Death Note",
  "Steins;Gate",
  "Frieren: Beyond Journey's End",
  "Fullmetal Alchemist: Brotherhood",
  "Jujutsu Kaisen"
];

const POPULAR_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Shounen",
  "Supernatural"
];

export default function RecommendationsPage() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [activeTab, setActiveTab] = useState<"similar" | "genres">("similar");
  const [seedTitle, setSeedTitle] = useState<string>("Kaguya-sama: Love Is War");
  const [selectedGenres, setSelectedGenres] = useState<string[]>(["Action", "Suspense"]);
  const [recommendations, setRecommendations] = useState<RecommendationCard[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [seedNameUsed, setSeedNameUsed] = useState<string>("");

  useEffect(() => {
    if (!token || !user) {
      setSavedIds(new Set());
      return;
    }
    let active = true;
    userApi
      .getWatchlist(token)
      .then((list) => {
        if (active) setSavedIds(new Set(list.map((w) => w.anime_id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, user]);

  const handleToggleWatchlist = async (item: RecommendationCard) => {
    if (!token || !user) {
      toast.error("Sign in to save anime to your watchlist!");
      router.push("/login?next=/recommendations");
      return;
    }
    const isSaved = savedIds.has(item.anime_id);
    try {
      if (isSaved) {
        await userApi.removeFromWatchlist(item.anime_id, token);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(item.anime_id);
          return next;
        });
        toast(`Removed "${item.name}" from Watchlist`);
      } else {
        await userApi.addToWatchlist(
          {
            anime_id: item.anime_id,
            anime_name: item.name,
            status: "planned",
            score: item.score ?? null,
            genres: item.genres ?? null,
            image_url: item.image_url ?? null,
            anime_type: item.type ?? null,
            members_count: item.members ?? null,
          },
          token
        );
        setSavedIds((prev) => new Set(prev).add(item.anime_id));
        toast.success(`Saved "${item.name}" to your Watchlist!`);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update watchlist");
    }
  };

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      if (activeTab === "similar") {
        if (!seedTitle.trim()) {
          toast.error("Please enter or select an anime title");
          setLoading(false);
          return;
        }
        const data = await recommendApi.similar({ title: seedTitle.trim(), n: 12 });
        setRecommendations(data.results || []);
        setSeedNameUsed(data.seed || seedTitle);
        toast.success(`Found ${data.results?.length || 0} recommendations for "${data.seed || seedTitle}"!`);
      } else {
        if (selectedGenres.length === 0) {
          toast.error("Select at least one genre");
          setLoading(false);
          return;
        }
        const data = await recommendApi.byGenres(selectedGenres, 12);
        setRecommendations(data.results || []);
        setSeedNameUsed(selectedGenres.join(", "));
        toast.success(`Found ${data.results?.length || 0} recommendations for genres!`);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Failed to fetch recommendations from ML engine.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [activeTab]);

  const toggleGenre = (genre: string) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter((g) => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto space-y-6">
      
      {/* Header Banner */}
      <div className="glass rounded-3xl border border-[var(--primary)]/30 p-6 shadow-xl bg-gradient-to-r from-[var(--primary-glow)] via-transparent to-transparent flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[var(--primary)] animate-pulse" />
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              Personalized AI Recommendations
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Powered by Content-Based Vector Similarity (TF-IDF), Collaborative Filtering & Explainable AI (XAI)
          </p>
        </div>

        <div className="px-4 py-2 rounded-2xl glass border border-[var(--border)] text-xs font-bold text-[var(--primary)]">
          🤖 Hybrid CB + CF + XAI
        </div>
      </div>

      {/* Control Panel */}
      <div className="glass rounded-3xl border border-[var(--border)] p-6 space-y-4">
        {/* Tab Buttons */}
        <div className="flex items-center flex-wrap gap-3 border-b border-[var(--border)] pb-4">
          <button
            onClick={() => setActiveTab("similar")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === "similar"
                ? "bg-[var(--primary)] text-white shadow-lg"
                : "glass text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            Title Similarity Engine
          </button>

          <button
            onClick={() => setActiveTab("genres")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === "genres"
                ? "bg-[var(--primary)] text-white shadow-lg"
                : "glass text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Multi-Genre Engine
          </button>
        </div>

        {/* Tab 1: Title Input & Quick Presets */}
        {activeTab === "similar" ? (
          <div className="space-y-3">
            <label className="text-xs font-bold text-[var(--text-secondary)] block">
              Enter or select a seed Anime title:
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={seedTitle}
                onChange={(e) => setSeedTitle(e.target.value)}
                placeholder="e.g. Shingeki no Kyojin, Steins;Gate..."
                className="flex-1 min-w-0 px-4 py-2.5 rounded-xl glass border border-[var(--border)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
              />
              <button
                onClick={fetchRecommendations}
                disabled={loading}
                className="px-6 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Generate
              </button>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Presets:</span>
              {PRESET_TITLES.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setSeedTitle(t);
                    setLoading(true);
                    recommendApi.similar({ title: t, n: 12 }).then((data) => {
                      setRecommendations(data.results || []);
                      setSeedNameUsed(data.seed || t);
                      setLoading(false);
                      toast.success(`Recommendations updated for ${t}`);
                    }).catch(() => setLoading(false));
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all ${
                    seedTitle === t
                      ? "bg-[var(--primary-glow)] border-[var(--primary)] text-[var(--primary)] font-bold"
                      : "glass border-[var(--border)] text-[var(--text-muted)] hover:text-white"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Tab 2: Genre Selector */
          <div className="space-y-3">
            <label className="text-xs font-bold text-[var(--text-secondary)] block">
              Select one or more target genres:
            </label>
            <div className="flex flex-wrap gap-2">
              {POPULAR_GENRES.map((g) => {
                const isSelected = selectedGenres.includes(g);
                return (
                  <button
                    key={g}
                    onClick={() => toggleGenre(g)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      isSelected
                        ? "bg-[var(--primary)] border-[var(--primary)] text-white shadow-md"
                        : "glass border-[var(--border)] text-[var(--text-secondary)] hover:text-white"
                    }`}
                  >
                    {isSelected ? "✓ " : "+ "}
                    {g}
                  </button>
                );
              })}
            </div>
            <div className="pt-2">
              <button
                onClick={fetchRecommendations}
                disabled={loading || selectedGenres.length === 0}
                className="px-6 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Generate Genre Recommendations
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active Context Banner */}
      {seedNameUsed && (
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-2">
          <span>
            Showing top AI suggestions for: <strong className="text-[var(--primary)]">{seedNameUsed}</strong>
          </span>
          <span>{recommendations.length} titles found</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass rounded-3xl p-6 border border-[var(--border)] animate-pulse space-y-3">
              <div className="h-4 bg-white/10 rounded w-1/4"></div>
              <div className="h-6 bg-white/10 rounded w-1/2"></div>
              <div className="h-12 bg-white/10 rounded w-full"></div>
            </div>
          ))}
        </div>
      ) : recommendations.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center text-[var(--text-muted)] space-y-2">
          <Layers className="w-12 h-12 mx-auto text-[var(--primary)] opacity-50" />
          <p className="font-bold text-sm text-[var(--text-primary)]">No recommendations found</p>
          <p className="text-xs">Try picking another seed title or adjusting selected genres.</p>
        </div>
      ) : (
        /* Recommendations Stream */
        <div className="space-y-4">
          {recommendations.map((item, idx) => (
            <motion.div
              key={item.anime_id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="glass rounded-3xl border border-[var(--border)] p-6 hover:border-[var(--primary)]/40 transition-all shadow-md space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex gap-4 items-start">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-16 h-22 object-cover rounded-xl border border-[var(--border)] shrink-0 shadow-md"
                    />
                  )}
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      {item.match_pct && (
                        <span className="px-3 py-0.5 rounded-full text-xs font-extrabold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30">
                          ⚡ {item.match_pct} AI Match
                        </span>
                      )}
                      {item.score && (
                        <span className="flex items-center gap-1 text-xs font-bold text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-400/20">
                          <Star className="w-3.5 h-3.5 fill-current" /> {item.score} / 10
                        </span>
                      )}
                      {item.type && (
                        <span className="text-[11px] font-mono text-[var(--text-muted)] bg-white/5 px-2 py-0.5 rounded-md border border-white/10">
                          {item.type}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display font-extrabold text-lg text-[var(--text-primary)]">{item.name}</h2>
                    <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">{item.genres}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/anime/${item.anime_id}`}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md hover:shadow-lg transition-all"
                  >
                    View Details
                  </Link>
                  <button
                    onClick={() => handleToggleWatchlist(item)}
                    className={`p-2 rounded-xl border transition-all ${
                      savedIds.has(item.anime_id)
                        ? "bg-[var(--primary)] border-[var(--primary)] text-white"
                        : "glass border-[var(--border)] text-[var(--text-secondary)] hover:text-white"
                    }`}
                    title={savedIds.has(item.anime_id) ? "Remove from Watchlist" : "Add to Watchlist"}
                  >
                    {savedIds.has(item.anime_id) ? <BookmarkCheck className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Explainable AI Banner ("Why this was recommended") */}
              {item.explanation && (
                <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--primary)]/20 text-xs text-[var(--text-secondary)] space-y-1">
                  <div className="flex items-center gap-2 font-bold text-[var(--primary)]">
                    <CheckCircle className="w-4 h-4" />
                    <span>Why this was recommended:</span>
                  </div>
                  <p className="text-xs font-medium text-[var(--text-primary)] pl-6">{item.explanation}</p>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
