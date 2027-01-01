"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpen, Star, Flame, BookmarkPlus, BookmarkCheck, Layers, Filter, Loader2, Search, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { mangaApi, MangaDetail } from "@/lib/api";

const MANGA_LIST_STORAGE_KEY = "animelexicon_manga_reading_list";

export default function MangaPage() {
  const [filter, setFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [mangaList, setMangaList] = useState<MangaDetail[]>([]);
  const [savedMangaIds, setSavedMangaIds] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(63065);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(MANGA_LIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedMangaIds(new Set(parsed.map(Number)));
      }
    } catch {}
  }, []);

  const toggleMangaBookmark = (manga: MangaDetail) => {
    setSavedMangaIds((prev) => {
      const next = new Set(prev);
      const isRemoving = next.has(manga.id);
      if (isRemoving) {
        next.delete(manga.id);
        toast(`Removed "${manga.title}" from local reading list`);
      } else {
        next.add(manga.id);
        toast.success(`Saved "${manga.title}" locally on this browser`);
      }
      try {
        localStorage.setItem(MANGA_LIST_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {}
      return next;
    });
  };

  const fetchManga = async (pageNum: number, isLoadMore = false) => {
    if (isLoadMore) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await mangaApi.getAll({
        q: searchQuery,
        type: filter,
        page: pageNum,
        page_size: 24,
      });

      setTotalCount(res.total || 63065);
      if (isLoadMore) {
        setMangaList((prev) => [...prev, ...(res.results || [])]);
      } else {
        setMangaList(res.results || []);
      }
      setHasMore(pageNum < (res.total_pages || 2627));
    } catch {
      if (!isLoadMore) {
        setMangaList([
          {
            id: 43806,
            title: "Chainsaw Man",
            type: "Manga",
            author: "Tatsuki Fujimoto",
            publisher: "Shueisha",
            score: 9.8,
            chapters: 167,
            volumes: 17,
            status: "Publishing",
            genres: "Action, Dark Fantasy, Horror",
            anime_adaptation: "Chainsaw Man Anime (MAPPA)",
            synopsis: "Denji is a young man trapped in poverty, paying off his deceased father's debt by hunting devils with Pochita.",
            image_url: "https://media.kitsu.app/manga/poster_images/54823/medium.jpg",
            chapters_list: [],
          },
          {
            id: 11,
            title: "Berserk",
            type: "Manga",
            author: "Kentaro Miura",
            publisher: "Hakusensha",
            score: 9.9,
            chapters: 376,
            volumes: 42,
            status: "Publishing",
            genres: "Dark Fantasy, Action, Military",
            anime_adaptation: "Berserk (1997 / 2016)",
            synopsis: "Guts, a former mercenary known as the 'Black Swordsman', seeks revenge against Griffith.",
            image_url: "https://media.kitsu.app/manga/poster_images/11/medium.jpg",
            chapters_list: [],
          },
        ]);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchManga(1, false);
  }, [filter, searchQuery]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchManga(nextPage, true);
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto space-y-6">
      
      {/* Header Banner */}
      <div className="glass rounded-3xl border border-[var(--border)] p-6 shadow-xl flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[var(--primary)]" />
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              Manga & Light Novel Catalog
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Browse {totalCount ? totalCount.toLocaleString() : "7,000+"} manga, manhwa, and light novel series with chapter indexing
          </p>
        </div>

        {/* Live Search Input */}
        <div className="relative flex-1 max-w-md w-full sm:min-w-[260px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Manga, Manhwa, Light Novels..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl glass border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--primary)] outline-none transition-all"
          />
        </div>
      </div>

      {/* Filter Tabs & Counter */}
      <div className="flex items-center justify-between gap-4 overflow-x-auto pb-2 border-b border-[var(--border)] flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto">
          <Filter className="w-4 h-4 text-[var(--text-muted)] shrink-0 mr-1" />
          {["All", "Manga", "Manhwa", "Light Novels"].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                filter === cat
                  ? "bg-[var(--primary)] text-white font-bold shadow-sm"
                  : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="text-xs font-mono text-[var(--text-muted)] shrink-0">
          Showing <strong className="text-[var(--primary)]">{mangaList.length}</strong> of <strong className="text-[var(--text-primary)]">{totalCount.toLocaleString()}</strong> series
        </div>
      </div>

      {/* Manga Cards Grid */}
      {loading ? (
        <div className="py-20 text-center text-xs font-bold text-[var(--primary)] flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading Manga Catalog...
        </div>
      ) : mangaList.length === 0 ? (
        <div className="text-center py-20 glass rounded-3xl border border-[var(--border)]">
          <BookOpen className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-3" />
          <h3 className="font-bold text-base text-[var(--text-primary)]">No manga titles found</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">Try broadening your search term</p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {mangaList.map((manga, idx) => (
              <motion.div
                key={`${manga.id}-${idx}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (idx % 24) * 0.02 }}
                className="glass rounded-3xl border border-[var(--border)] p-6 hover:border-[var(--primary)]/40 transition-all shadow-md space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex gap-4 items-start">
                      {manga.image_url ? (
                        <img
                          src={manga.image_url}
                          alt={manga.title}
                          className="w-20 h-28 object-cover rounded-xl border border-[var(--border)] shrink-0 shadow"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-20 h-28 rounded-xl bg-gradient-to-tr from-purple-900/40 via-pink-900/30 to-cyan-900/30 border border-[var(--border)] shrink-0 flex items-center justify-center text-xs font-bold text-purple-400">
                          📖 {manga.type}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30">
                            📖 {manga.type}
                          </span>
                          <span className="flex items-center gap-1 text-xs font-bold text-amber-400">
                            <Star className="w-3.5 h-3.5 fill-current" /> {manga.score} / 10
                          </span>
                        </div>
                        <h2 className="font-display font-bold text-lg text-[var(--text-primary)] line-clamp-1">{manga.title}</h2>
                        <p className="text-xs text-[var(--text-muted)] font-medium">by {manga.author} • {manga.chapters} Chapters</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/manga/${manga.id}`}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md hover:shadow-lg transition-all"
                      >
                        Read & Chapters
                      </Link>
                      <button
                        onClick={() => toggleMangaBookmark(manga)}
                        className={`p-2 rounded-xl border transition-all ${
                          savedMangaIds.has(manga.id)
                            ? "bg-[var(--primary)] border-[var(--primary)] text-white"
                            : "glass border-[var(--border)] text-[var(--text-secondary)] hover:text-white"
                        }`}
                        title={savedMangaIds.has(manga.id) ? "Remove from local reading list" : "Save to local reading list"}
                      >
                        {savedMangaIds.has(manga.id) ? <BookmarkCheck className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Anime Adaptation Link Box */}
                  <div className="p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] text-xs text-[var(--text-secondary)] flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-purple-400">🎬 Anime Adaptation:</span>
                    <span className="text-xs font-semibold text-[var(--text-primary)] line-clamp-1">{manga.anime_adaptation}</span>
                  </div>

                  <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-3">{manga.synopsis}</p>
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
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading more manga...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Load More Manga ({mangaList.length} of {totalCount.toLocaleString()})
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
                    fetchManga(p, false);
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
                    fetchManga(p, false);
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


