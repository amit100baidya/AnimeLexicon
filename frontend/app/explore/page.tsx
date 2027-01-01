"use client";
import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Compass,
  Star,
  Flame,
  TrendingUp,
  Filter,
  Tv,
  BookmarkPlus,
  BookmarkCheck,
  Loader2,
  Sparkles,
} from "lucide-react";
import { animeApi, userApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

type AnimeItem = {
  anime_id: number;
  name: string;
  score?: number | null;
  genres?: string | null;
  type?: string | null;
  episodes?: string | number | null;
  status?: string | null;
  image_url?: string | null;
  members?: number | null;
};

const GENRES_LIST = [
  "All",
  "Action",
  "Adventure",
  "Dark Fantasy",
  "Sci-Fi",
  "Romance",
  "Comedy",
  "Supernatural",
  "Psychological",
];

function ExploreContent() {
  const { user, token } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const genreParam = searchParams.get("genre") || "All";
  const typeParam = searchParams.get("type") || "";
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [activeTab, setActiveTab] = useState<"trending" | "popular" | "top_rated" | "seasonal">("trending");
  const [selectedGenre, setSelectedGenre] = useState(
    GENRES_LIST.includes(genreParam) ? genreParam : genreParam !== "All" ? genreParam : "All"
  );
  const [selectedType, setSelectedType] = useState(typeParam);

  useEffect(() => {
    const g = searchParams.get("genre") || "All";
    const t = searchParams.get("type") || "";
    setSelectedGenre(g);
    setSelectedType(t);
  }, [searchParams]);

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

  const handleToggleWatchlist = async (anime: AnimeItem) => {
    if (!token || !user) {
      toast.error("Sign in to save anime to your watchlist!");
      router.push("/login?next=/explore");
      return;
    }
    const isSaved = savedIds.has(anime.anime_id);
    try {
      if (isSaved) {
        await userApi.removeFromWatchlist(anime.anime_id, token);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(anime.anime_id);
          return next;
        });
        toast(`Removed "${anime.name}" from Watchlist`);
      } else {
        await userApi.addToWatchlist(
          {
            anime_id: anime.anime_id,
            anime_name: anime.name,
            status: "planned",
            score: anime.score ?? null,
            genres: anime.genres ?? null,
            image_url: anime.image_url ?? null,
            anime_type: anime.type ?? null,
            members_count: anime.members ?? null,
          },
          token
        );
        setSavedIds((prev) => new Set(prev).add(anime.anime_id));
        toast.success(`Saved "${anime.name}" to your Watchlist!`);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update watchlist");
    }
  };
  const [animeList, setAnimeList] = useState<AnimeItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(22379);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchAnime = async (pageNum: number, isLoadMore = false) => {
    if (isLoadMore) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    let params: any = { page: pageNum, page_size: 24 };
    if (activeTab === "top_rated") params.sort_by = "score";
    if (activeTab === "popular") params.sort_by = "members";
    if (activeTab === "trending") params.sort_by = "trending";
    if (selectedGenre !== "All") params.genre = selectedGenre;
    if (selectedType) params.type = selectedType;

    try {
      const res = await animeApi.search(params);
      setTotalCount(res.total || 22379);
      if (isLoadMore) {
        setAnimeList((prev) => [...prev, ...(res.results || [])]);
      } else {
        setAnimeList(res.results || []);
      }
      setHasMore(pageNum < (res.total_pages || 933));
    } catch {
      if (!isLoadMore) {
        setAnimeList([
          { anime_id: 7442, name: "Attack on Titan", score: 8.5, genres: "Action, Fantasy", episodes: 25, status: "Finished Airing", image_url: "https://media.kitsu.app/anime/poster_images/7442/large.jpg" },
          { anime_id: 45857, name: "Jujutsu Kaisen Season 2", score: 8.7, genres: "Action, Supernatural", episodes: 23, status: "Finished Airing", image_url: "https://media.kitsu.app/anime/poster_images/45857/large.jpg" },
          { anime_id: 43248, name: "Cyberpunk: Edgerunners", score: 8.6, genres: "Sci-Fi, Action", episodes: 10, status: "Finished Airing", image_url: "https://media.kitsu.app/anime/poster_images/43248/large.jpg" },
        ]);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchAnime(1, false);
  }, [activeTab, selectedGenre, selectedType]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchAnime(nextPage, true);
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto space-y-6">
      
      {/* Header Banner */}
      <div className="glass rounded-3xl border border-[var(--border)] p-6 shadow-xl flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-6 h-6 text-[var(--primary)] animate-spin-slow" />
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              Anime Discovery & Catalog
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Browse {totalCount ? totalCount.toLocaleString() : "24,905"} anime titles across seasonal releases, top rankings, and curated genres
          </p>
        </div>

        {/* Discovery Filter Tabs */}
        <div className="flex items-center flex-wrap gap-1.5 bg-[var(--bg-card)] border border-[var(--border)] p-1 rounded-2xl">
          {[
            { id: "trending", label: "🔥 Trending", icon: Flame },
            { id: "popular", label: "📈 Popular", icon: TrendingUp },
            { id: "top_rated", label: "⭐ Top Rated", icon: Star },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                activeTab === tab.id
                  ? "bg-[var(--primary)] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Genre Filter Chips & Total Counter */}
      <div className="flex items-center justify-between gap-4 overflow-x-auto pb-2 border-b border-[var(--border)] flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto">
          <Filter className="w-4 h-4 text-[var(--text-muted)] shrink-0 mr-1" />
          {GENRES_LIST.map((genre) => (
            <button
              key={genre}
              onClick={() => setSelectedGenre(genre)}
              className={cn(
                "px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all",
                selectedGenre === genre
                  ? "bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/40 font-bold"
                  : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
              )}
            >
              {genre}
            </button>
          ))}
          {selectedGenre !== "All" && !GENRES_LIST.includes(selectedGenre) && (
            <button
              onClick={() => setSelectedGenre("All")}
              className="px-4 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/40"
            >
              {selectedGenre} ×
            </button>
          )}
          {selectedType && (
            <button
              onClick={() => setSelectedType("")}
              className="px-4 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap bg-purple-500/20 text-purple-300 border border-purple-500/40"
            >
              Type: {selectedType} ×
            </button>
          )}
        </div>

        <div className="text-xs font-mono text-[var(--text-muted)] shrink-0">
          Showing <strong className="text-[var(--primary)]">{animeList.length}</strong> of <strong className="text-[var(--text-primary)]">{totalCount.toLocaleString()}</strong> titles
        </div>
      </div>

      {/* Anime Cards Grid */}
      {loading ? (
        <div className="anime-grid">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="glass rounded-2xl border border-[var(--border)] p-3 space-y-3">
              <div className="h-48 shimmer rounded-xl" />
              <div className="h-4 shimmer rounded-full w-3/4" />
              <div className="h-3 shimmer rounded-full w-1/2" />
            </div>
          ))}
        </div>
      ) : animeList.length === 0 ? (
        <div className="text-center py-20 glass rounded-3xl border border-[var(--border)]">
          <Tv className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-3" />
          <h3 className="font-bold text-base text-[var(--text-primary)]">No anime found</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">Try resetting your genre filter</p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="anime-grid">
            {animeList.map((anime, idx) => (
              <motion.div
                key={`${anime.anime_id}-${idx}`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: (idx % 24) * 0.02 }}
                className="glass rounded-2xl border border-[var(--border)] overflow-hidden card-hover-glow group flex flex-col justify-between"
              >
                {/* Anime Image / Poster Box */}
                <div className="relative h-56 bg-gradient-to-t from-black via-black/40 to-transparent overflow-hidden">
                  {anime.image_url ? (
                    <img
                      src={anime.image_url}
                      alt={anime.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
                  <div className="absolute top-2.5 right-2.5 px-2 py-1 rounded-xl glass-strong text-[11px] font-extrabold text-amber-400 border border-amber-400/30 flex items-center gap-1 shadow-md">
                    <Star className="w-3 h-3 fill-current" />
                    {anime.score || 9.2}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/60 text-white backdrop-blur-md border border-white/10">
                      {anime.episodes ? `${anime.episodes} EPS` : "TV Series"}
                    </span>
                  </div>
                </div>

                {/* Card Details */}
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-xs text-[var(--text-primary)] line-clamp-2 leading-snug group-hover:text-[var(--primary)] transition-colors">
                      {anime.name}
                    </h3>
                    <p className="text-[10px] text-[var(--text-muted)] mt-1 line-clamp-1">
                      {anime.genres || anime.type || "Anime"}
                    </p>
                  </div>

                  <div className="pt-2 flex items-center gap-2">
                    <Link
                      href={`/anime/${anime.anime_id}`}
                      className="flex-1 text-center py-1.5 rounded-xl text-[11px] font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30 hover:bg-[var(--primary)] hover:text-white transition-all"
                    >
                      Details
                    </Link>
                    <button
                      onClick={() => handleToggleWatchlist(anime)}
                      className={cn(
                        "p-1.5 rounded-xl border transition-all",
                        savedIds.has(anime.anime_id)
                          ? "bg-[var(--primary)] border-[var(--primary)] text-white"
                          : "glass border-[var(--border)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card-hover)]"
                      )}
                      title={savedIds.has(anime.anime_id) ? "Remove from Watchlist" : "Add to Watchlist"}
                    >
                      {savedIds.has(anime.anime_id) ? <BookmarkCheck className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Load More & Pagination Controls */}
          <div className="pt-6 space-y-4 text-center">
            {hasMore && (
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 inline-flex items-center gap-2"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading more anime...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Load More Anime ({animeList.length} of {totalCount.toLocaleString()})
                  </>
                )}
              </button>
            )}

            <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
              <button
                onClick={() => {
                  if (page > 1) {
                    const p = page - 1;
                    setPage(p);
                    fetchAnime(p, false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                disabled={page <= 1 || loading}
                className="px-3.5 py-1.5 rounded-xl glass border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-white disabled:opacity-30 transition-all"
              >
                ← Previous Page
              </button>

              <span className="text-xs font-mono text-[var(--text-muted)] px-3">
                Page <strong className="text-[var(--primary)]">{page}</strong> of <strong className="text-[var(--text-primary)]">{Math.ceil(totalCount / 24).toLocaleString()}</strong>
              </span>

              <button
                onClick={() => {
                  if (hasMore) {
                    const p = page + 1;
                    setPage(p);
                    fetchAnime(p, false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                disabled={!hasMore || loading}
                className="px-3.5 py-1.5 rounded-xl glass border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-white disabled:opacity-30 transition-all"
              >
                Next Page →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-28 flex items-center justify-center text-xs text-[var(--primary)] font-bold gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading Discovery Catalog...
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}

