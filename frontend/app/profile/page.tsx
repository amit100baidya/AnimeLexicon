"use client";
import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Star,
  Bookmark,
  Tv,
  Settings,
  BarChart2,
  Zap,
  CheckCircle,
  Clock,
  Loader2,
  X,
  Trash2,
  Trophy,
  Lock,
  Cloud,
  LogOut,
  Users,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useAuth } from "@/lib/auth";
import { userApi, achievementsApi, WatchlistEntry, AchievementItem } from "@/lib/api";
import { avatarInitials, cn } from "@/lib/utils";
import toast from "react-hot-toast";

const CHART_COLORS = ["#e91e63", "#7c3aed", "#06b6d4", "#f59e0b", "#10b981", "#f97316", "#38bdf8"];
const AVATAR_SWATCHES = ["#e91e63", "#7c3aed", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#3b82f6"];

const TIER_STYLES: Record<string, { label: string; border: string; badge: string; bar: string }> = {
  common: {
    label: "Common",
    border: "border-slate-500/40",
    badge: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    bar: "bg-slate-400",
  },
  rare: {
    label: "Rare",
    border: "border-sky-500/40",
    badge: "bg-sky-500/20 text-sky-300 border-sky-500/40",
    bar: "bg-sky-400",
  },
  epic: {
    label: "Epic",
    border: "border-purple-500/50",
    badge: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    bar: "bg-purple-400",
  },
  legendary: {
    label: "Legendary",
    border: "border-amber-500/60",
    badge: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    bar: "bg-amber-400",
  },
  mythic: {
    label: "Mythic",
    border: "border-rose-500/70",
    badge: "bg-gradient-to-r from-rose-500/30 to-amber-500/30 text-rose-200 border-rose-400/50",
    bar: "bg-gradient-to-r from-rose-500 via-pink-400 to-amber-400",
  },
};

function ProfileContent() {
  const { user, token, isLoading: authLoading, updateUser, logout } = useAuth();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [watchlistFilter, setWatchlistFilter] = useState<string>("all");
  const [tierFilter, setTierFilter] = useState<string>("all");

  const [loading, setLoading] = useState(false);
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [ratings, setRatings] = useState<{ anime_id: number; anime_name?: string | null; rating: number }[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [stats, setStats] = useState({
    watching: 0,
    completed: 0,
    planned: 0,
    favourites: 0,
    ratings_given: 0,
  });

  // Edit Profile Modal
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("#e91e63");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);

  useEffect(() => {
    if (!token || !user) {
      setWatchlist([]);
      setRatings([]);
      setAchievements([]);
      return;
    }

    let active = true;
    setLoading(true);
    Promise.all([
      userApi.getWatchlist(token).catch(() => []),
      userApi.getRatings(token).catch(() => []),
      userApi.getStats(token).catch(() => null),
      achievementsApi.getAll(user.id).catch(() => []),
    ])
      .then(([wl, rt, st, ach]) => {
        if (!active) return;
        setWatchlist(wl);
        setRatings(rt);
        setAchievements(ach);
        if (st) {
          setStats(st);
        } else {
          setStats({
            watching: wl.filter((w) => w.status === "watching").length,
            completed: wl.filter((w) => w.status === "completed").length,
            planned: wl.filter((w) => w.status === "planned").length,
            favourites: 0,
            ratings_given: rt.length,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, user]);

  const genreStatsData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of watchlist) {
      if (!item.genres) continue;
      for (const raw of item.genres.split(",")) {
        const g = raw.trim();
        if (g && g.toLowerCase() !== "unknown") {
          counts[g] = (counts[g] || 0) + 1;
        }
      }
    }
    const entries = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const total = entries.reduce((sum, [, c]) => sum + c, 0) || 1;
    return entries.map(([name, count], idx) => ({
      name,
      value: Math.round((count / total) * 100),
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }));
  }, [watchlist]);

  const meanRating = useMemo(() => {
    if (ratings.length === 0) return null;
    const sum = ratings.reduce((acc, r) => acc + r.rating, 0);
    return (sum / ratings.length).toFixed(1);
  }, [ratings]);

  const totalPoints = useMemo(
    () => achievements.filter((a) => a.unlocked).reduce((acc, a) => acc + a.points, 0),
    [achievements]
  );
  const unlockedCount = useMemo(() => achievements.filter((a) => a.unlocked).length, [achievements]);
  const level = Math.max(1, Math.floor(totalPoints / 100) + 1);
  const topGenre = genreStatsData[0]?.name || "—";

  const ratingById = useMemo(() => {
    const map: Record<number, number> = {};
    for (const r of ratings) map[r.anime_id] = r.rating;
    return map;
  }, [ratings]);

  const watchlistNameById = useMemo(() => {
    const map: Record<number, string> = {};
    for (const w of watchlist) map[w.anime_id] = w.anime_name;
    return map;
  }, [watchlist]);

  const filteredWatchlist = watchlist.filter((item) => {
    if (watchlistFilter === "all") return true;
    return item.status === watchlistFilter;
  });

  const filteredAchievements = achievements.filter((a) => {
    if (tierFilter === "all") return true;
    if (tierFilter === "unlocked") return a.unlocked;
    return a.tier === tierFilter;
  });

  const handleStatusChange = async (entry: WatchlistEntry, status: "watching" | "completed" | "planned") => {
    if (!token || !user) return;
    const updated = { ...entry, status };
    try {
      await userApi.addToWatchlist(updated, token);
      setWatchlist((prev) => {
        const next = prev.map((w) => (w.anime_id === entry.anime_id ? updated : w));
        setStats((s) => ({
          ...s,
          watching: next.filter((w) => w.status === "watching").length,
          completed: next.filter((w) => w.status === "completed").length,
          planned: next.filter((w) => w.status === "planned").length,
        }));
        return next;
      });
      achievementsApi.getAll(user.id).then(setAchievements).catch(() => {});
      toast.success(`Moved "${entry.anime_name}" to ${status}`);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleRemove = async (anime_id: number) => {
    if (!token || !user) return;
    try {
      await userApi.removeFromWatchlist(anime_id, token);
      setWatchlist((prev) => {
        const next = prev.filter((w) => w.anime_id !== anime_id);
        setStats((s) => ({
          ...s,
          watching: next.filter((w) => w.status === "watching").length,
          completed: next.filter((w) => w.status === "completed").length,
          planned: next.filter((w) => w.status === "planned").length,
        }));
        return next;
      });
      achievementsApi.getAll(user.id).then(setAchievements).catch(() => {});
      toast.success("Removed from watchlist");
    } catch {
      toast.error("Failed to remove item");
    }
  };

  const openEditModal = () => {
    if (!token || !user) return;
    setEditName(user.username);
    setEditColor(user.avatar_color || "#e91e63");
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editName.trim()) return;
    setSavingProfile(true);
    try {
      const updated = await userApi.updateProfile(
        { username: editName.trim(), avatar_color: editColor },
        token
      );
      updateUser(updated);
      toast.success("Profile updated!");
      setEditOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const renderAchievementCard = (a: AchievementItem) => {
    const style = TIER_STYLES[a.tier] || TIER_STYLES.common;
    const pct = a.target_value > 0 ? Math.min(100, Math.round((a.current_progress / a.target_value) * 100)) : 0;
    const rarityLabel =
      a.unlock_count === 0
        ? "0% — Be the first!"
        : `${a.unlock_count} ${a.unlock_count === 1 ? "user" : "users"} • ${a.rarity_pct}%`;

    return (
      <div
        key={a.key}
        className={cn(
          "p-4 rounded-2xl border bg-[var(--bg-card)] flex flex-col justify-between gap-3 transition-all",
          a.unlocked ? style.border : "border-[var(--border)] opacity-80"
        )}
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="text-2xl shrink-0">{a.icon}</div>
              <div className="min-w-0">
                <div className="font-bold text-xs text-[var(--text-primary)] truncate">
                  {a.title} {a.unlocked ? "✓" : ""}
                </div>
                <span className={cn("inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border", style.badge)}>
                  {style.label} • {a.points} pts
                </span>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] leading-snug">{a.description}</p>
        </div>

        <div className="space-y-1.5">
          {!a.is_hidden || a.unlocked ? (
            <>
              <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-secondary)]">
                <span>
                  {a.current_progress.toLocaleString()} / {a.target_value.toLocaleString()}
                </span>
                <span>{pct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div className={cn("h-full rounded-full transition-all", style.bar)} style={{ width: `${pct}%` }} />
              </div>
            </>
          ) : (
            <div className="text-[10px] font-mono text-[var(--text-muted)]">Secret progress hidden</div>
          )}

          <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border)]/60 text-[10px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" /> {rarityLabel}
            </span>
            {a.unlocked && a.unlocked_at && (
              <span className="text-emerald-400 font-semibold">Unlocked</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen pt-28 flex items-center justify-center text-xs text-[var(--text-muted)] gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" /> Loading profile...
      </div>
    );
  }

  // Strictly account-gated: no fake Guest Explorer preview
  if (!user || !token) {
    return (
      <div className="min-h-screen pt-24 pb-16 px-4 flex items-center justify-center bg-[var(--bg-dark)]">
        <div className="max-w-md w-full glass-strong border border-[var(--border)] rounded-3xl p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-[var(--primary-glow)] border border-[var(--primary)]/40 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-[var(--primary)]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              Sign In to View Your Profile
            </h1>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Access your cloud-synced watchlist, ratings, genre analytics, and rare server-verified achievements across every device.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 text-[11px] text-sky-400">
            <Cloud className="w-4 h-4" /> Synced with Supabase
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/login?next=/profile"
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
            >
              Sign In
            </Link>
            <Link
              href="/login?mode=register&next=/profile"
              className="flex-1 py-3 rounded-xl glass border border-[var(--border)] text-[var(--text-primary)] text-xs font-bold hover:bg-[var(--bg-card-hover)] transition-all"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)]">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* PROFILE HERO BANNER */}
        <div className="relative rounded-3xl overflow-hidden glass border border-[var(--border)] mb-8 shadow-2xl">
          <div className="h-44 sm:h-52 bg-gradient-to-r from-purple-900/60 via-pink-900/40 to-cyan-900/50 relative overflow-hidden">
            <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px]" />
            <div className="absolute -right-10 -bottom-10 w-72 h-72 rounded-full bg-[var(--primary)]/20 blur-3xl animate-pulse" />
            <div className="absolute -left-10 -top-10 w-72 h-72 rounded-full bg-[var(--secondary)]/20 blur-3xl" />
          </div>

          <div className="px-6 sm:px-8 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 relative z-10">
            <div className="flex items-end gap-5">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl p-1 bg-gradient-to-br from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] shadow-2xl shrink-0">
                <div
                  className="w-full h-full rounded-xl flex items-center justify-center text-white font-black text-2xl sm:text-3xl shadow-inner"
                  style={{ background: user.avatar_color || "#e91e63" }}
                >
                  {avatarInitials(user.username)}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[var(--text-primary)]">
                    {user.username}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/40">
                    Lv. {level} • {totalPoints} pts
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {stats.completed} Completed • {stats.watching} Watching • {stats.planned} Planned • {ratings.length} Rated • {unlockedCount}/{achievements.length} Badges
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={openEditModal}
                className="flex items-center gap-2 px-4 py-2 rounded-xl glass border border-[var(--border)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-all"
              >
                <Settings className="w-4 h-4" /> Edit Profile
              </button>
              <button
                onClick={() => logout()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass border border-[var(--border)] text-xs font-bold text-red-400 hover:bg-red-500/10 transition-all"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS (clean single icons — no duplicate emoji!) */}
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3 mb-8 overflow-x-auto">
          {[
            { id: "overview", label: "Taste Analytics", icon: <BarChart2 className="w-4 h-4" /> },
            { id: "watchlist", label: `My Watchlist (${watchlist.length})`, icon: <Bookmark className="w-4 h-4" /> },
            { id: "ratings", label: `My Ratings (${ratings.length})`, icon: <Star className="w-4 h-4" /> },
            { id: "achievements", label: `Achievements (${unlockedCount}/${achievements.length})`, icon: <Trophy className="w-4 h-4" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                activeTab === tab.id
                  ? "bg-[var(--primary)] text-white shadow-md"
                  : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12 text-xs text-[var(--text-muted)] gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" /> Syncing profile data...
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {!loading && activeTab === "overview" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Watching", val: String(stats.watching), icon: <Tv className="w-4 h-4 text-sky-400" /> },
                { label: "Completed", val: String(stats.completed), icon: <CheckCircle className="w-4 h-4 text-emerald-400" /> },
                { label: "Mean Rating", val: meanRating ? `${meanRating} / 10` : "—", icon: <Star className="w-4 h-4 text-amber-400" /> },
                { label: "Top Genre", val: topGenre, icon: <Zap className="w-4 h-4 text-pink-400" /> },
              ].map((m) => (
                <div key={m.label} className="glass rounded-2xl border border-[var(--border)] p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] mb-1">
                    {m.icon}
                    {m.label}
                  </div>
                  <div className="font-display font-extrabold text-xl text-[var(--text-primary)]">{m.val}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 glass rounded-3xl border border-[var(--border)] p-6 shadow-md">
                <h3 className="font-display font-bold text-base text-[var(--text-primary)] mb-1">
                  Anime Genre Preferences
                </h3>
                <p className="text-xs text-[var(--text-muted)] mb-4">
                  Computed live from your synced watchlist
                </p>

                {genreStatsData.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center text-xs text-[var(--text-muted)] space-y-2">
                    <Clock className="w-8 h-8 opacity-60" />
                    <p>Add anime to your watchlist to see your live genre breakdown.</p>
                    <Link href="/explore" className="text-[var(--primary)] font-bold hover:underline">
                      Explore Catalog →
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={genreStatsData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {genreStatsData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "var(--bg-card)",
                              borderColor: "var(--border)",
                              borderRadius: "12px",
                              color: "var(--text-primary)",
                              fontSize: "12px",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
                      {genreStatsData.map((g) => (
                        <div key={g.name} className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ background: g.color }} />
                          <span>{g.name} ({g.value}%)</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="lg:col-span-6 glass rounded-3xl border border-[var(--border)] p-6 shadow-md space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
                      Achievements Showcase
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {unlockedCount} / {achievements.length} unlocked • {totalPoints} pts
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab("achievements")}
                    className="text-xs font-bold text-[var(--primary)] hover:underline"
                  >
                    View all →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {achievements.slice(0, 4).map(renderAchievementCard)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: WATCHLIST */}
        {!loading && activeTab === "watchlist" && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { id: "all", label: "All Titles" },
                { id: "watching", label: "Watching" },
                { id: "completed", label: "Completed" },
                { id: "planned", label: "Plan to Watch" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setWatchlistFilter(f.id)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all",
                    watchlistFilter === f.id
                      ? "bg-[var(--primary)] text-white shadow-sm"
                      : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredWatchlist.length === 0 ? (
              <div className="glass rounded-3xl border border-[var(--border)] p-12 text-center space-y-2">
                <p className="text-sm font-bold text-[var(--text-primary)]">No titles in this list yet</p>
                <Link href="/watchlist" className="text-xs font-bold text-[var(--primary)] hover:underline">
                  Add anime from Watchlist →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredWatchlist.map((item) => (
                  <div
                    key={item.anime_id}
                    className="glass rounded-2xl border border-[var(--border)] p-4 flex items-center justify-between gap-4 hover:border-[var(--primary)]/40 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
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
                        <Link
                          href={`/anime/${item.anime_id}`}
                          className="font-bold text-xs text-[var(--text-primary)] hover:text-[var(--primary)] truncate block"
                        >
                          {item.anime_name}
                        </Link>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">{item.genres || "Anime"}</p>
                        {ratingById[item.anime_id] != null && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-amber-400">
                            <Star className="w-3 h-3 fill-current" /> Your rating: {ratingById[item.anime_id]}/10
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          handleStatusChange(item, e.target.value as "watching" | "completed" | "planned")
                        }
                        className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-[var(--bg-card-hover)] text-[var(--text-primary)] border border-[var(--border)] outline-none"
                      >
                        <option value="watching">Watching</option>
                        <option value="completed">Completed</option>
                        <option value="planned">Planned</option>
                      </select>
                      <button
                        onClick={() => handleRemove(item.anime_id)}
                        className="text-[var(--text-muted)] hover:text-red-400 transition-colors"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: RATINGS */}
        {!loading && activeTab === "ratings" && (
          <div className="glass rounded-3xl border border-[var(--border)] p-6 space-y-4">
            <h3 className="font-bold text-sm text-[var(--text-primary)]">Your Anime Ratings</h3>
            {ratings.length === 0 ? (
              <div className="text-center py-8 text-xs text-[var(--text-muted)] space-y-2">
                <p>You haven&apos;t rated any anime yet.</p>
                <Link href="/explore" className="text-[var(--primary)] font-bold hover:underline">
                  Browse anime to rate →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {ratings.map((r) => (
                  <div
                    key={r.anime_id}
                    className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] flex items-center justify-between"
                  >
                    <Link
                      href={`/anime/${r.anime_id}`}
                      className="font-bold text-xs text-[var(--text-primary)] hover:text-[var(--primary)]"
                    >
                      {r.anime_name || watchlistNameById[r.anime_id] || `Anime #${r.anime_id}`}
                    </Link>
                    <span className="flex items-center gap-1 text-xs font-bold text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-current" /> {r.rating}/10
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ACHIEVEMENTS (WITH LIVE RARITY) */}
        {!loading && activeTab === "achievements" && (
          <div className="space-y-6">
            <div className="glass rounded-3xl border border-[var(--border)] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--text-primary)]">
                  Achievements &amp; Rarity
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Completion counts only marked &quot;Completed&quot; shows. Rarity is calculated live across all AnimeLexicon members.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold">
                <span className="px-3 py-1.5 rounded-xl bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/40">
                  Lv. {level} • {totalPoints} pts
                </span>
                <span className="px-3 py-1.5 rounded-xl glass border border-[var(--border)] text-[var(--text-primary)]">
                  {unlockedCount} / {achievements.length} Unlocked
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {[
                { id: "all", label: "All" },
                { id: "unlocked", label: "Unlocked" },
                { id: "common", label: "Common" },
                { id: "rare", label: "Rare" },
                { id: "epic", label: "Epic" },
                { id: "legendary", label: "Legendary" },
                { id: "mythic", label: "Mythic" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTierFilter(t.id)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all",
                    tierFilter === t.id
                      ? "bg-[var(--primary)] text-white shadow-sm"
                      : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {filteredAchievements.length === 0 ? (
              <div className="glass rounded-3xl border border-[var(--border)] p-12 text-center text-xs text-[var(--text-muted)]">
                No achievements match this filter yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAchievements.map(renderAchievementCard)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleSaveProfile}
            className="glass-strong rounded-3xl border border-[var(--border)] p-6 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 className="font-display font-bold text-base text-[var(--text-primary)]">Edit Profile</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">Username</label>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                minLength={2}
                maxLength={32}
                required
                className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-secondary)] mb-2">Avatar Color</label>
              <div className="flex gap-2 flex-wrap">
                {AVATAR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setEditColor(hex)}
                    className={cn(
                      "w-8 h-8 rounded-xl border-2 transition-transform",
                      editColor === hex ? "border-white scale-110" : "border-transparent"
                    )}
                    style={{ background: hex }}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 rounded-xl glass text-xs font-bold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-24 pb-16 flex items-center justify-center text-xs text-[var(--text-muted)]">
          Loading profile...
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
