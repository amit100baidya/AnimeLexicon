"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Star, Tv, Plus, Trash2, Search, Loader2, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { userApi, animeApi, WatchlistEntry, AnimeCard } from "@/lib/api";
import toast from "react-hot-toast";

const DEFAULT_WATCHLIST: WatchlistEntry[] = [
  { anime_id: 1, anime_name: "Attack on Titan: The Final Season", status: "watching", score: 10, genres: "Action, Dark Fantasy" },
  { anime_id: 2, anime_name: "Jujutsu Kaisen Season 2", status: "completed", score: 9.5, genres: "Action, Supernatural" },
  { anime_id: 3, anime_name: "Cyberpunk: Edgerunners", status: "completed", score: 9.8, genres: "Sci-Fi, Cyberpunk" },
  { anime_id: 4, anime_name: "Solo Leveling Season 2", status: "planned", score: 9.0, genres: "Action, Fantasy" },
];

export default function WatchlistPage() {
  const { token, user } = useAuth();
  const [filter, setFilter] = useState<string>("all");
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(DEFAULT_WATCHLIST);
  const [loading, setLoading] = useState(false);

  // Quick Add Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AnimeCard[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (token) {
      setLoading(true);
      userApi
        .getWatchlist(token)
        .then((res) => {
          if (res && res.length > 0) {
            setWatchlist(res);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      try {
        const saved = localStorage.getItem("animelexicon_guest_watchlist");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setWatchlist(parsed);
        }
      } catch {}
    }
  }, [token]);

  const persistGuest = (next: WatchlistEntry[]) => {
    if (!token) {
      try {
        localStorage.setItem("animelexicon_guest_watchlist", JSON.stringify(next));
      } catch {}
    }
  };

  const handleSearchAnime = (q: string) => {
    setSearchQuery(q);
    if (q.trim().length > 2) {
      setSearching(true);
      animeApi
        .search({ q: q.trim(), page_size: 5 })
        .then((res) => setSearchResults(res.results || []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    } else {
      setSearchResults([]);
    }
  };

  const handleAddToWatchlist = async (anime: AnimeCard, status: "watching" | "completed" | "planned") => {
    const entry: WatchlistEntry = {
      anime_id: anime.anime_id,
      anime_name: anime.name,
      status: status,
      score: anime.score || 9.0,
      genres: anime.genres || "Action, Fantasy",
      image_url: anime.image_url || undefined,
    };

    if (token) {
      try {
        await userApi.addToWatchlist(entry, token);
        toast.success(`Saved "${anime.name}" to Watchlist!`);
      } catch (err) {
        toast.error("Failed to save to backend API");
      }
    } else {
      toast.success(`Added "${anime.name}" to Watchlist!`);
    }

    setWatchlist((prev) => {
      const next = [entry, ...prev.filter((item) => item.anime_id !== anime.anime_id)];
      persistGuest(next);
      return next;
    });
    setAddModalOpen(false);
    setSearchQuery("");
  };

  const handleStatusChange = async (entry: WatchlistEntry, status: "watching" | "completed" | "planned") => {
    const updated = { ...entry, status };
    if (token) {
      try {
        await userApi.addToWatchlist(updated, token);
      } catch {
        toast.error("Failed to update status");
        return;
      }
    }
    setWatchlist((prev) => {
      const next = prev.map((item) => (item.anime_id === entry.anime_id ? updated : item));
      persistGuest(next);
      return next;
    });
    toast.success(`Moved "${entry.anime_name}" to ${status}`);
  };

  const handleRemove = async (anime_id: number) => {
    if (token) {
      try {
        await userApi.removeFromWatchlist(anime_id, token);
      } catch {}
    }
    setWatchlist((prev) => {
      const next = prev.filter((item) => item.anime_id !== anime_id);
      persistGuest(next);
      return next;
    });
    toast.success("Removed title from Watchlist!");
  };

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
            {user ? `Personalized Watchlist synced for ${user.username}` : "Track watching progress, completed series, and plan-to-watch titles"}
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
          { id: "all", label: "All Titles" },
          { id: "watching", label: "📺 Currently Watching" },
          { id: "completed", label: "✅ Completed" },
          { id: "planned", label: "🔖 Plan to Watch" },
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
          <p className="text-xs text-[var(--text-muted)] mt-1">Click 'Add Anime Title' to start tracking your watch list!</p>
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
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-xs text-[var(--text-primary)] leading-snug">{item.anime_name}</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{item.genres || "Action, Fantasy"}</p>
                </div>
                <button
                  onClick={() => handleRemove(item.anime_id)}
                  className="text-[var(--text-muted)] hover:text-red-400 p-1 transition-colors"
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
                <div className="flex items-center gap-1 font-bold text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-current" /> {item.score || 9.0} / 10
                </div>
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
                  placeholder="Search title (e.g. Naruto, Attack on Titan, Solo Leveling)..."
                  className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl pl-9 pr-4 py-2.5 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>

              {searching && (
                <div className="text-center py-4 text-xs text-[var(--text-muted)] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" /> Searching catalog...
                </div>
              )}

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {searchResults.map((anime) => (
                  <div
                    key={anime.anime_id}
                    className="p-3 rounded-2xl glass border border-[var(--border)] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-xs text-[var(--text-primary)]">{anime.name}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">{anime.genres || "Anime Series"}</p>
                    </div>

                    <div className="flex items-center gap-1.5">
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
                        + Completed
                      </button>
                      <button
                        onClick={() => handleAddToWatchlist(anime, "planned")}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-500 text-white hover:opacity-90 transition-opacity"
                      >
                        + Planned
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
