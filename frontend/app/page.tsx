"use client";
import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  MessageSquare,
  Repeat2,
  Bookmark,
  Share2,
  Plus,
  Flame,
  Star,
  Sparkles,
  Send,
  Loader2,
  Tv,
  CheckCircle2,
  ShieldCheck,
  UserPlus,
  UserCheck,
  Filter,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { avatarInitials, cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { HeroCTA } from "@/components/home/HeroCTA";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { FAQSection } from "@/components/home/FAQSection";

type FeedPost = {
  id: string;
  user_name: string;
  user_handle: string;
  user_avatar_color: string;
  user_badge: string;
  anime_title: string;
  watch_status: string;
  rating?: number;
  title: string;
  body: string;
  like_count: number;
  comment_count: number;
  repost_count: number;
  is_liked: boolean;
  is_bookmarked: boolean;
  created_at: string;
};

const INITIAL_FEED_POSTS: FeedPost[] = [
  {
    id: "feed-1",
    user_name: "LeviCaptain",
    user_handle: "@levi_ackerman",
    user_avatar_color: "#e91e63",
    user_badge: "⚡ Elite Critic",
    anime_title: "Attack on Titan: The Final Season",
    watch_status: "Finished 10/10",
    rating: 10,
    title: "The rumbling sequence remains the pinnacle of modern anime storytelling",
    body: "Rewatching the rumbling sequence. The blend of CGI colossal titans with hand-drawn devastation is unmatched in modern anime history. Absolute masterpiece of atmospheric tension.",
    like_count: 184,
    comment_count: 32,
    repost_count: 45,
    is_liked: false,
    is_bookmarked: false,
    created_at: "10m ago",
  },
  {
    id: "feed-2",
    user_name: "GojoSatoru_Real",
    user_handle: "@limitless_gojo",
    user_avatar_color: "#06b6d4",
    user_badge: "🔥 Top Reviewer",
    anime_title: "Jujutsu Kaisen Season 2",
    watch_status: "Watching Ep 18/24",
    rating: 9.6,
    title: "Shibuya Incident arc set a new standard for battle shonen pacing",
    body: "No filler, pure high-stakes storytelling from episode 1 to 18. The choreography and score choice for Gojo vs Disaster Curses gave me chills.",
    like_count: 142,
    comment_count: 19,
    repost_count: 28,
    is_liked: true,
    is_bookmarked: true,
    created_at: "45m ago",
  },
  {
    id: "feed-3",
    user_name: "CyberRonin",
    user_handle: "@cyber_ronin",
    user_avatar_color: "#7c3aed",
    user_badge: "🎌 Otaku Mod",
    anime_title: "Cyberpunk: Edgerunners",
    watch_status: "Completed 9.8/10",
    rating: 9.8,
    title: "If you loved Arcane or Psycho-Pass, watch this immediately!",
    body: "Studio Trigger went all-out with the neon aesthetic, frantic pacing, and emotional punch. 10 episodes of absolute perfection.",
    like_count: 230,
    comment_count: 64,
    repost_count: 51,
    is_liked: false,
    is_bookmarked: false,
    created_at: "2h ago",
  },
];

const SUGGESTED_USERS = [
  { id: "u1", name: "ErenYeager_X", handle: "@freedom_seeker", role: "Elite Critic", color: "#e91e63", following: false },
  { id: "u2", name: "MakimaOfficial", handle: "@control_devil", role: "Top Reviewer", color: "#7c3aed", following: true },
  { id: "u3", name: "AnyaForger_Star", handle: "@waku_waku", role: "Otaku", color: "#06b6d4", following: false },
];

export default function HomePage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_FEED_POSTS);
  const [suggested, setSuggested] = useState(SUGGESTED_USERS);

  // Post Creator State
  const [composeOpen, setComposeOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newAnimeTitle, setNewAnimeTitle] = useState("");
  const [newRating, setNewRating] = useState(10);
  const [newStatus, setNewStatus] = useState("Finished 10/10");
  const [submitting, setSubmitting] = useState(false);

  const toggleLike = (id: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              is_liked: !p.is_liked,
              like_count: p.is_liked ? p.like_count - 1 : p.like_count + 1,
            }
          : p
      )
    );
    toast.success("Post updated!");
  };

  const toggleBookmark = (id: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, is_bookmarked: !p.is_bookmarked } : p
      )
    );
    toast.success("Bookmark toggled!");
  };

  const toggleFollow = (id: string) => {
    setSuggested((prev) =>
      prev.map((u) => (u.id === id ? { ...u, following: !u.following } : u))
    );
    toast.success("Social follow status updated!");
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;

    setSubmitting(true);
    setTimeout(() => {
      const newPost: FeedPost = {
        id: `feed-${Date.now()}`,
        user_name: user?.username || "AnimeOtaku",
        user_handle: `@${(user?.username || "otaku").toLowerCase()}`,
        user_avatar_color: user?.avatar_color || "#e91e63",
        user_badge: "⚡ Master Critic",
        anime_title: newAnimeTitle || "General Anime Discussion",
        watch_status: newStatus,
        rating: newRating,
        title: newTitle,
        body: newBody,
        like_count: 1,
        comment_count: 0,
        repost_count: 0,
        is_liked: true,
        is_bookmarked: false,
        created_at: "Just now",
      };

      setPosts([newPost, ...posts]);
      setNewTitle("");
      setNewBody("");
      setNewAnimeTitle("");
      setComposeOpen(false);
      setSubmitting(false);
      toast.success("Post published to AnimeLexicon Feed! 🎌");
    }, 400);
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto space-y-12">
      {/* Above The Fold Hero CTA (#2) with SLA Latency Badge (#8) */}
      <HeroCTA />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ─────────────────────────────────────────────────────────────────────────────
            MAIN SOCIAL FEED STREAM (CENTER)
           ───────────────────────────────────────────────────────────────────────────── */}
        <div className="lg:col-span-8 space-y-5">
          
          {/* Header Banner */}
          <div className="glass rounded-3xl border border-[var(--border)] p-6 flex items-center justify-between flex-wrap gap-4 shadow-xl">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[var(--primary)] animate-pulse" />
                <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
                  AnimeLexicon Social Feed
                </h1>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Real-time discussions, episode reviews, and community hot takes
              </p>
            </div>

            <button
              onClick={() => setComposeOpen(!composeOpen)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
            >
              <Plus className="w-4 h-4" /> Share Discussion
            </button>
          </div>

          {/* Post Compose Box */}
          <AnimatePresence>
            {composeOpen && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handleCreatePost}
                className="glass rounded-3xl border border-[var(--primary)]/40 p-5 shadow-2xl space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--primary)]">Create Post</span>
                  <button type="button" onClick={() => setComposeOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={newAnimeTitle}
                    onChange={(e) => setNewAnimeTitle(e.target.value)}
                    placeholder="Anime Tag (e.g. Attack on Titan)..."
                    className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                  />
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs text-[var(--text-secondary)] outline-none"
                  >
                    <option value="Finished 10/10">Finished 10/10</option>
                    <option value="Watching Ep 12/24">Watching Ep 12/24</option>
                    <option value="Plan to Watch">Plan to Watch</option>
                  </select>
                </div>

                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Post Headline / Review Title..."
                  required
                  className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                />

                <textarea
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Share your review, thoughts, or theories..."
                  required
                  rows={3}
                  className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none resize-none"
                />

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--text-muted)] font-medium">Your Score:</span>
                    <select
                      value={newRating}
                      onChange={(e) => setNewRating(Number(e.target.value))}
                      className="bg-[var(--bg-card)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs text-amber-400 font-bold outline-none"
                    >
                      {[10, 9, 8, 7, 6, 5].map((num) => (
                        <option key={num} value={num}>{num} ★</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg disabled:opacity-50 transition-all"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Post Feed
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Social Posts Stream */}
          <div className="space-y-4">
            {posts.map((post) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-3xl border border-[var(--border)] p-6 hover:border-[var(--primary)]/40 transition-all shadow-md"
              >
                {/* User Info Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-md"
                      style={{ background: post.user_avatar_color }}
                    >
                      {avatarInitials(post.user_name)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-[var(--text-primary)]">{post.user_name}</span>
                        <span className="text-[11px] text-[var(--text-muted)]">{post.user_handle}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30">
                          {post.user_badge}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)]">{post.created_at}</span>
                    </div>
                  </div>

                  {post.rating && (
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-xl border border-amber-400/20">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {post.rating}/10
                    </div>
                  )}
                </div>

                {/* Anime Reference Tag */}
                {post.anime_title && (
                  <div className="mb-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                      📺 {post.anime_title} • <span className="text-purple-400">{post.watch_status}</span>
                    </span>
                  </div>
                )}

                {/* Post Content */}
                <h3 className="font-bold text-sm text-[var(--text-primary)] mb-1.5 leading-snug">{post.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">{post.body}</p>

                {/* Engagement Bar */}
                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
                  <button
                    onClick={() => toggleLike(post.id)}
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

                  <button
                    onClick={() => toggleBookmark(post.id)}
                    className={cn(
                      "hover:text-[var(--text-primary)] transition-colors",
                      post.is_bookmarked && "text-amber-400"
                    )}
                  >
                    <Bookmark className={cn("w-4 h-4", post.is_bookmarked && "fill-current")} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

        </div>

        {/* ─────────────────────────────────────────────────────────────────────────────
            RIGHT SIDEBAR: Social Graph & Recommended Otakus to Follow
           ───────────────────────────────────────────────────────────────────────────── */}
        <div className="lg:col-span-4 space-y-5">
          
          {/* Social Graph: Recommended Users to Follow */}
          <div className="glass rounded-3xl border border-[var(--border)] p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                Suggested Critics to Follow
              </div>
            </div>

            <div className="space-y-3">
              {suggested.map((u) => (
                <div key={u.id} className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ background: u.color }}
                    >
                      {avatarInitials(u.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">{u.name}</p>
                      <p className="text-[10px] text-[var(--text-muted)] truncate">{u.role}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleFollow(u.id)}
                    className={cn(
                      "px-3 py-1 rounded-xl text-[10px] font-bold transition-all shrink-0 flex items-center gap-1",
                      u.following
                        ? "bg-[var(--bg-card-hover)] text-[var(--text-secondary)] border border-[var(--border)]"
                        : "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-sm"
                    )}
                  >
                    {u.following ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                    {u.following ? "Following" : "Follow"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick AI Recommendations Banner */}
          <div className="glass rounded-3xl border border-[var(--primary)]/30 p-5 shadow-xl bg-gradient-to-br from-[var(--primary-glow)] to-transparent">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--primary)] mb-2">
              <Sparkles className="w-4 h-4" /> AI Recommendation Radar
            </div>
            <p className="text-xs font-bold text-[var(--text-primary)]">Solo Leveling Season 2</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              "Recommended because you rated Attack on Titan & Jujutsu Kaisen 10/10."
            </p>
            <Link
              href="/recommendations"
              className="inline-block mt-3 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--primary)] text-white shadow-md hover:shadow-lg transition-all"
            >
              Explore AI Recommendations →
            </Link>
          </div>

        </div>

      </div>

      {/* Case Studies & Real Reviews (#6 & #15) */}
      <TestimonialsSection />

      {/* 5 Interactive FAQs (#7) */}
      <FAQSection />
    </div>
  );
}
