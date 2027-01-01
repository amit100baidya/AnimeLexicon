"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Star, Tv, Plus, Trash2, Search, Loader2, Lock, Cloud } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { userApi, animeApi, WatchlistEntry, AnimeCard } from "@/lib/api";
import toast from "react-hot-toast";

export default function WatchlistPage() {
  const { token, user, isLoading: authLoading } = useAuth();
  const [filter, setFilter] = useState<string>("all");
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [loading, setLoading] = useState(false);

  // Quick Add Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AnimeCard[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!token || !user) {
      setWatchlist([]);
      return;
    }
    let active = true;
    setLoading(true);
    userApi
      .getWatchlist(token)
      .then((res) => {
        if (active) setWatchlist(res || []);
      })
      .catch((err) => {
        if (active) toast.error(err?.message || "Failed to load watchlist");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, user]);

  const handleSearchAnime = (q: string) => {
    setSearchQuery(q);
    if (q.trim().length > 2) {
      setSearching(true);
      animeApi
        .search({ q: q.trim(), page_size: 6 })
        .then((res) => setSearchResults(res.results || []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    } else {
      setSearchResults([]);
    }
  };

  const handleAddToWatchlist = async (anime: AnimeCard, status: "watching" | "completed" | "planned") => {
    if (!token || !user) {
      toast.error("Please sign in to save your watchlist");
      return;
    }

    const entry: WatchlistEntry = {
      anime_id: anime.anime_id,
      anime_name: anime.name,
      status,
      score: anime.score ?? null,
      genres: anime.genres ?? null,
      image_url: anime.image_url ?? null,
      anime_type: anime.type ?? null,
      members_count: anime.members ?? null,
    };

    try {
      await userApi.addToWatchlist(entry, token);
      setWatchlist((prev) => [entry, ...prev.filter((item) => item.anime_id !== anime.anime_id)]);
      toast.success(`Saved "${anime.name}" to ${status}!`);
      setAddModalOpen(false);
      setSearchQuery("");
      setSearchResults([]);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save to watchlist");
    }
  };

  const handleStatusChange = async (entry: WatchlistEntry, status: "watching" | "completed" | "planned") => {
    if (!token || !user) return;
    const updated = { ...entry, status };
    try {
      await userApi.addToWatchlist(updated, token);
      setWatchlist((prev) => prev.map((item) => (item.anime_id === entry.anime_id ? updated : item)));
      toast.success(`Moved "${entry.anime_name}" to ${status}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status");
    }
  };

  const handleRemove = async (anime_id: number) => {
    if (!token || !user) return;
    try {
      await userApi.removeFromWatchlist(anime_id, token);
      setWatchlist((prev) => prev.filter((item) => item.anime_id !== anime_id));
      toast.success("Removed title from Watchlist");
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove title");
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen pt-28 flex items-center justify-center text-xs text-[var(--text-muted)] gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" /> Checking account...
      </div>
    );
  }

  // Strictly account-gated: guests must sign in to build/view a synced watchlist
  if (!user || !token) {
    return (
      <div className="min-h-screen pt-24 pb-16 px-4 flex items-center justify-center bg-[var(--bg-dark)]">
        <div className="max-w-md w-full glass-strong border border-[var(--border)] rounded-3xl p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-[var(--primary-glow)] border border-[var(--primary)]/40 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-[var(--primary)]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              Sign In for Your Watchlist
            </h1>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Your watchlist, ratings, and rare achievements are tied to your AnimeLexicon account so they sync seamlessly across every browser and device.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 text-[11px] text-sky-400">
            <Cloud className="w-4 h-4" /> Powered by Supabase Cloud Sync
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/login?next=/watchlist"
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
            >
              Sign In
            </Link>
            <Link
              href="/login?mode=register&next=/watchlist"
              className="flex-1 py-3 rounded-xl glass border border-[var(--border)] text-[var(--text-primary)] text-xs font-bold hover:bg-[var(--bg-card-hover)] transition-all"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredWatchlist = watchlist.filter((item) => {
    if (filter === "all") return true;
    return item.status === filter;
  });

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="glass rounded-3xl border border-[var(--border)] p-6 shadow-xl flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Bookmark className="w-6 h-6 text-[var(--primary)]" />
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              My Anime Watchlist
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Cloud-synced for <strong className="text-[var(--text-primary)]">{user.username}</strong> • {watchlist.length} total titles
          </p>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
        >
          <Plus className="w-4 h-4" /> Add Anime Title
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[var(--border)]">
        {[
          { id: "all", label: `All (${watchlist.length})` },
          { id: "watching", label: `Watching (${watchlist.filter((w) => w.status === "watching").length})` },
          { id: "completed", label: `Completed (${watchlist.filter((w) => w.status === "completed").length})` },
          { id: "planned", label: `Plan to Watch (${watchlist.filter((w) => w.status === "planned").length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              filter === tab.id
                ? "bg-[var(--primary)] text-white font-bold shadow-sm"
                : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Watchlist Items Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass rounded-2xl p-4 space-y-3">
              <div className="h-4 shimmer rounded-full w-3/4" />
              <div className="h-3 shimmer rounded-full w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredWatchlist.length === 0 ? (
        <div className="text-center py-20 glass rounded-3xl border border-[var(--border)]">
          <Tv className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-3" />
          <h3 className="font-bold text-base text-[var(--text-primary)]">No titles in this section</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">Click &apos;Add Anime Title&apos; to start building your synced watchlist!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWatchlist.map((item) => (
            <motion.div
              key={item.anime_id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass rounded-2xl border border-[var(--border)] p-4 hover:border-[var(--primary)]/40 transition-all shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <Link href={`/anime/${item.anime_id}`} className="flex items-start gap-3 min-w-0 flex-1">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.anime_name}
                      className="w-12 h-16 rounded-xl object-cover shrink-0 border border-[var(--border)]"
                    />
                  ) : (
                    <div className="w-12 h-16 rounded-xl bg-[var(--bg-card-hover)] flex items-center justify-center text-xl shrink-0">
                      🎌
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-bold text-xs text-[var(--text-primary)] hover:text-[var(--primary)] leading-snug line-clamp-2">
                      {item.anime_name}
                    </h3>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5 truncate">
                      {item.genres || "Anime"}
                    </p>
                  </div>
                </Link>
                <button
                  onClick={() => handleRemove(item.anime_id)}
                  className="text-[var(--text-muted)] hover:text-red-400 p-1 transition-colors shrink-0"
                  title="Remove from Watchlist"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--border)] gap-2">
                <select
                  value={item.status}
                  onChange={(e) => handleStatusChange(item, e.target.value as "watching" | "completed" | "planned")}
                  className="bg-[var(--bg-card)] border border-[var(--border)] rounded-lg px-2 py-1 text-[10px] font-bold text-[var(--primary)] uppercase tracking-wider font-mono outline-none"
                >
                  <option value="watching">Watching</option>
                  <option value="completed">Completed</option>
                  <option value="planned">Planned</option>
                </select>
                {item.score != null && (
                  <div className="flex items-center gap-1 font-bold text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" /> {item.score.toFixed(1)}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add Anime Modal */}
      <AnimatePresence>
        {addModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg glass-strong border border-[var(--border)] rounded-3xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-extrabold text-base text-[var(--text-primary)]">
                  Add Anime to Watchlist
                </h3>
                <button onClick={() => setAddModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                  ✕
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => handleSearchAnime(e.target.value)}
                  placeholder="Search title (e.g. Bocchi the Rock, Attack on Titan)..."
                  className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl pl-9 pr-4 py-2.5 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>

              {searching && (
                <div className="text-center py-4 text-xs text-[var(--text-muted)] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" /> Searching catalog...
                </div>
              )}

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {searchResults.map((anime) => (
                  <div
                    key={anime.anime_id}
                    className="p-3 rounded-2xl glass border border-[var(--border)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-[var(--text-primary)] truncate">{anime.name}</p>
                      <p className="text-[10px] text-[var(--text-muted)] truncate">{anime.genres || "Anime Series"}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleAddToWatchlist(anime, "watching")}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[var(--primary)] text-white hover:opacity-90 transition-opacity"
                      >
                        + Watching
                      </button>
                      <button
                        onClick={() => handleAddToWatchlist(anime, "completed")}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500 text-white hover:opacity-90 transition-opacity"
                      >
                        + Done
                      </button>
                      <button
                        onClick={() => handleAddToWatchlist(anime, "planned")}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-500 text-white hover:opacity-90 transition-opacity"
                      >
                        + Plan
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
