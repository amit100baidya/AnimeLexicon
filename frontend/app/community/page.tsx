"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Hash,
  Users,
  MessageSquare,
  Heart,
  Repeat2,
  Share2,
  Bookmark,
  Sparkles,
  Plus,
  Flame,
  Send,
  Loader2,
  Radio,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { communityApi, CommunityPost } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, avatarInitials } from "@/lib/utils";
import toast from "react-hot-toast";

type Channel = {
  id: string;
  name: string;
  desc: string;
  icon: string;
  unread?: boolean;
  memberCount: number;
};

const DISCORD_CHANNELS: Channel[] = [
  { id: "general-otaku", name: "general-otaku", desc: "General anime banter & seasonal talk", icon: "💬", memberCount: 842 },
  { id: "attack-on-titan-spoilers", name: "attack-on-titan-spoilers", desc: "Deep lore, endings & theories", icon: "⚔️", memberCount: 512, unread: true },
  { id: "seasonal-winter-2026", name: "seasonal-winter-2026", desc: "Ongoing anime episode watchparties", icon: "❄️", memberCount: 630 },
  { id: "manga-theories", name: "manga-theories", desc: "Upcoming adaptations & chapter predictions", icon: "📖", memberCount: 390 },
  { id: "recommendation-hub", name: "recommendation-hub", desc: "Ask for anime suggestions & share lists", icon: "✨", memberCount: 975 },
];

type UIPost = {
  id: string;
  user_id?: string;
  user_name: string;
  user_handle: string;
  user_badge: string;
  user_color: string;
  channel: string;
  type: string;
  watch_status: string;
  anime_title: string;
  title: string;
  body: string;
  like_count: number;
  repost_count: number;
  comment_count: number;
  is_liked: boolean;
  created_at: string;
};

const INITIAL_POSTS: UIPost[] = [
  {
    id: "post-1",
    user_name: "LeviCaptain",
    user_handle: "@levi_ackerman",
    user_badge: "⚡ Elite Critic",
    user_color: "#e91e63",
    channel: "attack-on-titan-spoilers",
    type: "hot_take",
    watch_status: "Finished 10/10",
    anime_title: "Attack on Titan: The Final Season",
    title: "The rumbling animation in episode 80 is peak MAPPA craftsmanship",
    body: "Rewatching the rumbling sequence. The blend of CGI colossal titans with hand-drawn devastation is unmatched in modern anime history. Absolute masterpiece of atmospheric tension.",
    like_count: 142,
    repost_count: 38,
    comment_count: 24,
    is_liked: false,
    created_at: "Sample post",
  },
  {
    id: "post-2",
    user_name: "MikasaFan99",
    user_handle: "@mikasa_er3n",
    user_badge: "🎌 Mod",
    user_color: "#7c3aed",
    channel: "general-otaku",
    type: "review",
    watch_status: "Watching Ep 12/24",
    anime_title: "Jujutsu Kaisen Season 2",
    title: "Shibuya Incident arc set a new standard for battle shonen pacing",
    body: "No filler, pure high-stakes storytelling from episode 1 to 18. The choreography and score choice for Gojo vs Disaster Curses gave me chills.",
    like_count: 89,
    repost_count: 14,
    comment_count: 19,
    is_liked: false,
    created_at: "Sample post",
  },
  {
    id: "post-3",
    user_name: "CyberRonin",
    user_handle: "@cyber_ronin",
    user_badge: "🔥 Top Reviewer",
    user_color: "#06b6d4",
    channel: "recommendation-hub",
    type: "recommendation",
    watch_status: "Completed 9.5/10",
    anime_title: "Cyberpunk: Edgerunners",
    title: "If you loved Arcane or Psycho-Pass, watch this immediately!",
    body: "Studio Trigger went all-out with the neon aesthetic, frantic pacing, and emotional punch. 10 episodes of absolute perfection.",
    like_count: 210,
    repost_count: 62,
    comment_count: 45,
    is_liked: false,
    created_at: "Sample post",
  },
];

function mapBackendPost(p: CommunityPost): UIPost {
  const channelTag = p.tags?.find((t) => DISCORD_CHANNELS.some((c) => c.id === t));
  return {
    id: p.id,
    user_id: p.user_id,
    user_name: p.author_username || "Member",
    user_handle: `@${(p.author_username || "member").toLowerCase().replace(/\s+/g, "_")}`,
    user_badge: p.type === "review" ? "⭐ Review" : "⚡ Member",
    user_color: p.author_color || "#e91e63",
    channel: channelTag || "general-otaku",
    type: p.type === "review" ? "review" : "hot_take",
    watch_status: p.rating ? `Rated ${p.rating}/10` : "Community Post",
    anime_title: p.anime_name || p.tags?.find((t) => !DISCORD_CHANNELS.some((c) => c.id === t)) || "",
    title: p.title,
    body: p.body,
    like_count: p.like_count,
    repost_count: 0,
    comment_count: p.comment_count,
    is_liked: p.liked,
    created_at: p.created_at,
  };
}

export default function CommunityPage() {
  const { user, token } = useAuth();
  const [activeChannel, setActiveChannel] = useState<string>("general-otaku");
  const [activeTab, setActiveTab] = useState<"all" | "hot_takes" | "reviews" | "voice">("all");
  const [posts, setPosts] = useState<UIPost[]>(INITIAL_POSTS);
  const [backendConnected, setBackendConnected] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [newPostOpen, setNewPostOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newWatchStatus, setNewWatchStatus] = useState("Finished 10/10");
  const [newAnimeTitle, setNewAnimeTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingPosts(true);
    const tag = activeChannel === "general-otaku" ? undefined : activeChannel;
    const postType = activeTab === "reviews" ? "review" : undefined;

    communityApi
      .getPosts(1, 30, tag, postType, token)
      .then((res) => {
        if (!active) return;
        if (res) {
          setBackendConnected(true);
          setPosts(res.results.map(mapBackendPost));
        } else {
          setBackendConnected(false);
          try {
            const saved = localStorage.getItem("animelexicon_community_posts");
            if (saved) {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed) && parsed.length > 0) {
                setPosts(parsed);
                return;
              }
            }
          } catch {}
          setPosts(INITIAL_POSTS);
        }
      })
      .finally(() => {
        if (active) setLoadingPosts(false);
      });

    return () => {
      active = false;
    };
  }, [activeChannel, activeTab, token]);

  const handleLike = async (id: string) => {
    if (backendConnected) {
      if (!token) {
        toast.error("Sign in to like posts!");
        return;
      }
      try {
        const res = await communityApi.toggleLike(id, token);
        if (res) {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === id ? { ...p, is_liked: res.liked, like_count: res.like_count } : p
            )
          );
          return;
        }
      } catch (err: any) {
        toast.error(err?.message || "Failed to update reaction");
        return;
      }
    }

    setPosts((prev) => {
      const next = prev.map((p) =>
        p.id === id
          ? { ...p, is_liked: !p.is_liked, like_count: Math.max(0, p.like_count + (p.is_liked ? -1 : 1)) }
          : p
      );
      try {
        localStorage.setItem("animelexicon_community_posts", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleDeletePost = async (id: string) => {
    if (backendConnected && token) {
      try {
        const ok = await communityApi.deletePost(id, token);
        if (!ok) {
          toast.error("Could not delete post");
          return;
        }
      } catch (err: any) {
        toast.error(err?.message || "Not authorized to delete post");
        return;
      }
    }
    setPosts((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (!backendConnected) {
        try {
          localStorage.setItem("animelexicon_community_posts", JSON.stringify(next));
        } catch {}
      }
      return next;
    });
    toast.success("Post deleted");
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    if (!token || !user) {
      toast.error("Sign in to publish a post!");
      return;
    }

    setIsSubmitting(true);
    try {
      const tags = [activeChannel];
      if (newAnimeTitle.trim()) tags.push(newAnimeTitle.trim());

      if (backendConnected) {
        const created = await communityApi.createPost(
          { title: newTitle.trim(), body: newBody.trim(), tags },
          token
        );
        if (created) {
          setPosts((prev) => [mapBackendPost(created), ...prev]);
          setNewTitle("");
          setNewBody("");
          setNewAnimeTitle("");
          setNewPostOpen(false);
          toast.success(`Posted to #${activeChannel}!`);
          return;
        }
      }

      // Offline / Vercel-only fallback
      const newEntry: UIPost = {
        id: `post-${Date.now()}`,
        user_id: user.id,
        user_name: user.username,
        user_handle: `@${user.username.toLowerCase().replace(/\s+/g, "_")}`,
        user_badge: "⚡ Member",
        user_color: user.avatar_color || "#e91e63",
        channel: activeChannel,
        type: "hot_take",
        watch_status: newWatchStatus,
        anime_title: newAnimeTitle.trim(),
        title: newTitle.trim(),
        body: newBody.trim(),
        like_count: 0,
        repost_count: 0,
        comment_count: 0,
        is_liked: false,
        created_at: "Just now",
      };
      setPosts((prev) => {
        const next = [newEntry, ...prev];
        try {
          localStorage.setItem("animelexicon_community_posts", JSON.stringify(next));
        } catch {}
        return next;
      });
      setNewTitle("");
      setNewBody("");
      setNewAnimeTitle("");
      setNewPostOpen(false);
      toast.success(`Posted to #${activeChannel}! (saved locally)`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to publish post");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredPosts = posts.filter((p) => {
    if (activeChannel !== "general-otaku" && p.channel !== activeChannel) return false;
    if (activeTab === "hot_takes") return p.type === "hot_take";
    if (activeTab === "reviews") return p.type === "review";
    return true;
  });

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)]">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Grid Layout: Discord Sidebar + Twitter Feed + Right Trending Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* ─────────────────────────────────────────────────────────────────────────────
              LEFT SIDEBAR: Discord-style Communities & Voice Rooms
             ───────────────────────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-3 space-y-4">
            
            {/* Guild Header */}
            <div className="glass rounded-2xl border border-[var(--border)] p-4 shadow-md">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center text-white font-bold shadow-md">
                  ⛩️
                </div>
                <div>
                  <h2 className="font-display font-extrabold text-base text-[var(--text-primary)]">
                    AnimeLexicon Guild
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    3.4k Otakus Online
                  </p>
                </div>
              </div>

              {/* Discord Channels List */}
              <div className="space-y-1">
                <div className="px-2 py-1 text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Text Channels
                </div>
                {DISCORD_CHANNELS.map((ch) => (
                  <button
                    key={ch.id}
                    onClick={() => setActiveChannel(ch.id)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all group text-left",
                      activeChannel === ch.id
                        ? "bg-[var(--primary-glow)] text-[var(--text-primary)] border border-[var(--primary)]/40"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Hash className="w-4 h-4 text-[var(--primary)] shrink-0" />
                      <span className="truncate">{ch.name}</span>
                    </div>
                    {ch.unread && (
                      <span className="w-2 h-2 rounded-full bg-[var(--primary)] shadow-sm" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Room Preview */}
            <div className="glass rounded-2xl border border-amber-500/30 p-4 bg-amber-950/10 shadow-md">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <Radio className="w-4 h-4" />
                  Voice Watchparties
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                  Soon
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Live audio rooms and synchronized episode watchparties are planned for a future update.
              </p>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────────────────────
              CENTER FEED: Twitter/X-Style Social Timeline
             ───────────────────────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-6 space-y-4">
            
            {/* Header & Filter Tabs */}
            <div className="glass rounded-2xl border border-[var(--border)] p-4 flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Hash className="w-5 h-5 text-[var(--primary)]" />
                  <h1 className="font-display font-extrabold text-xl text-[var(--text-primary)]">
                    #{activeChannel}
                  </h1>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {DISCORD_CHANNELS.find((c) => c.id === activeChannel)?.desc || "Community Discussions"}
                </p>
              </div>

              <button
                onClick={() => (user ? setNewPostOpen(!newPostOpen) : toast.error("Sign in to post!"))}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
              >
                <Plus className="w-4 h-4" /> Create Post
              </button>
            </div>

            {/* Twitter-style Filter Chips */}
            <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2 overflow-x-auto">
              {[
                { key: "all", label: "🔥 All Posts" },
                { key: "hot_takes", label: "⚡ Hot Takes" },
                { key: "reviews", label: "⭐ Reviews" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap",
                    activeTab === tab.key
                      ? "bg-[var(--primary)] text-white shadow-md"
                      : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Compose New Post Box */}
            <AnimatePresence>
              {newPostOpen && (
                <motion.form
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  onSubmit={handleCreatePost}
                  className="glass rounded-2xl border border-[var(--primary)]/40 p-5 shadow-xl space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--primary)]">New Social Post in #{activeChannel}</span>
                    <button type="button" onClick={() => setNewPostOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                      ✕
                    </button>
                  </div>

                  <input
                    value={newAnimeTitle}
                    onChange={(e) => setNewAnimeTitle(e.target.value)}
                    placeholder="Anime Title (e.g. Attack on Titan, Solo Leveling)..."
                    className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                  />

                  <input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Headline / Main thought..."
                    required
                    className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                  />

                  <textarea
                    value={newBody}
                    onChange={(e) => setNewBody(e.target.value)}
                    placeholder="What's your take on this episode or series? Share your thoughts..."
                    required
                    rows={3}
                    className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none resize-none"
                  />

                  <div className="flex items-center justify-between pt-2">
                    <select
                      value={newWatchStatus}
                      onChange={(e) => setNewWatchStatus(e.target.value)}
                      className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3 py-1.5 text-xs text-[var(--text-secondary)] outline-none"
                    >
                      <option value="Finished 10/10">Finished 10/10</option>
                      <option value="Watching Ep 12/24">Watching Ep 12/24</option>
                      <option value="Plan to Watch">Plan to Watch</option>
                      <option value="Manga Reader">Manga Reader</option>
                    </select>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg disabled:opacity-50 transition-all"
                    >
                      {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Publish Post
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Posts Timeline Stream */}
            <div className="space-y-4">
              {!backendConnected && !loadingPosts && (
                <div className="px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
                  Showing sample/local posts — connect the FastAPI backend for live community sync.
                </div>
              )}
              {loadingPosts && (
                <div className="flex items-center justify-center py-8 text-xs text-[var(--text-muted)] gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" /> Loading posts...
                </div>
              )}
              {!loadingPosts && filteredPosts.length === 0 && (
                <div className="glass rounded-2xl border border-[var(--border)] p-10 text-center text-xs text-[var(--text-muted)]">
                  No posts in #{activeChannel} yet. Start the conversation!
                </div>
              )}
              {filteredPosts.map((post) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass rounded-2xl border border-[var(--border)] p-5 hover:border-[var(--primary)]/40 transition-all shadow-md group"
                >
                  {/* User Info Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-sm"
                        style={{ background: post.user_color }}
                      >
                        {avatarInitials(post.user_name)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-[var(--text-primary)]">{post.user_name}</span>
                          <span className="text-[11px] text-[var(--text-muted)]">{post.user_handle}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30">
                            {post.user_badge}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--text-muted)]">{post.created_at}</span>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-[var(--bg-card-hover)] text-[var(--text-secondary)] border border-[var(--border)]">
                      🏷️ {post.watch_status}
                    </span>
                  </div>

                  {/* Anime Title Badge */}
                  {post.anime_title && (
                    <div className="mb-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                        📺 {post.anime_title}
                      </span>
                    </div>
                  )}

                  {/* Post Content */}
                  <h3 className="font-bold text-sm text-[var(--text-primary)] mb-1.5">{post.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">{post.body}</p>

                  {/* Twitter/X-style Social Action Bar */}
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
                    <button
                      onClick={() => handleLike(post.id)}
                      className={cn(
                        "flex items-center gap-1.5 hover:text-pink-400 transition-colors",
                        post.is_liked && "text-pink-500 font-bold"
                      )}
                    >
                      <Heart className={cn("w-4 h-4", post.is_liked && "fill-current")} />
                      <span>{post.like_count}</span>
                    </button>

                    <button className="flex items-center gap-1.5 hover:text-sky-400 transition-colors">
                      <MessageSquare className="w-4 h-4" />
                      <span>{post.comment_count}</span>
                    </button>

                    <button className="flex items-center gap-1.5 hover:text-emerald-400 transition-colors">
                      <Repeat2 className="w-4 h-4" />
                      <span>{post.repost_count}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {user && post.user_id === user.id && (
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          className="hover:text-red-400 transition-colors"
                          title="Delete post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <button className="hover:text-[var(--text-primary)] transition-colors">
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────────────────────
              RIGHT PANEL: Trending Anime Topics & Top Critics
             ───────────────────────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-3 space-y-4">
            
            {/* Trending Topics */}
            <div className="glass rounded-2xl border border-[var(--border)] p-4 shadow-md">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)] mb-3">
                <Flame className="w-4 h-4 text-amber-400" />
                Trending Anime Topics
              </div>
              <div className="space-y-3">
                {[
                  { tag: "#SoloLevelingS2", posts: "12.4k posts", category: "Seasonal Anime" },
                  { tag: "#DemonSlayerMovie", posts: "8.9k posts", category: "Upcoming Release" },
                  { tag: "#ChainsawManReze", posts: "6.2k posts", category: "Manga Hype" },
                  { tag: "#BleachTYBW", posts: "4.1k posts", category: "Final Arc" },
                ].map((t) => (
                  <div key={t.tag} className="hover:bg-[var(--bg-card-hover)] p-2 rounded-xl transition-colors cursor-pointer">
                    <p className="text-[10px] text-[var(--text-muted)] font-semibold">{t.category}</p>
                    <p className="text-xs font-bold text-[var(--text-primary)]">{t.tag}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{t.posts}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Community Critics */}
            <div className="glass rounded-2xl border border-[var(--border)] p-4 shadow-md">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)] mb-3">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                Top Community Critics
              </div>
              <div className="space-y-2.5">
                {[
                  { name: "ErenYeager_X", role: "Elite Critic", color: "#e91e63" },
                  { name: "GojoSatoru_Real", role: "Top Reviewer", color: "#06b6d4" },
                  { name: "MakimaOfficial", role: "Mod", color: "#7c3aed" },
                ].map((c) => (
                  <div key={c.name} className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border)]">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-[10px] font-bold"
                        style={{ background: c.color }}
                      >
                        {avatarInitials(c.name)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[var(--text-primary)]">{c.name}</p>
                        <p className="text-[10px] text-[var(--text-muted)]">{c.role}</p>
                      </div>
                    </div>
                    <button className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[var(--primary-glow)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition-colors">
                      Follow
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
