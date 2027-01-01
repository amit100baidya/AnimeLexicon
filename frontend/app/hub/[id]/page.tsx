"use client";
import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, ShieldAlert, Image, PieChart as PollIcon, Heart, Star, Sparkles, Send, EyeOff, Eye } from "lucide-react";
import { avatarInitials } from "@/lib/utils";
import { CommentDrawer } from "@/components/ui/CommentDrawer";
import { animeApi, hubsApi } from "@/lib/api";
import toast from "react-hot-toast";

export default function TitleHubPage() {
  const params = useParams();
  const hubId = String(params?.id || "1");
  const [hubTitle, setHubTitle] = useState<string>(`Title Hub #${hubId}`);
  const [activeTab, setActiveTab] = useState<"discussions" | "art" | "polls" | "theories">("discussions");
  const [showSpoilers, setShowSpoilers] = useState(false);

  // Comment Drawer State
  const [activeThread, setActiveThread] = useState<{ id: number; title: string } | null>(null);

  const [discussions, setDiscussions] = useState([
    { id: 1, title: "Episode Discussion Thread [SPOILER]", author: "LeviCaptain", isSpoiler: true, text: "Eren's decision in this episode changed everything. The animation score timing was unreal.", replies: 42, likes: 156 },
    { id: 2, title: "Lore Theory & Foreshadowing", author: "CyberRonin", isSpoiler: false, text: "Examining the author's subtle foreshadowing from earlier chapters and episodes...", replies: 18, likes: 89 },
  ]);

  const [polls, setPolls] = useState([
    { id: 1, question: "Which studio produced the best battle animation this year?", options: [{ text: "MAPPA", votes: 420 }, { text: "ufotable", votes: 380 }, { text: "Studio Trigger", votes: 190 }] },
  ]);
  const [votedPollOptions, setVotedPollOptions] = useState<Record<number, string>>({});

  useEffect(() => {
    const numericId = Number(hubId);
    if (!Number.isNaN(numericId) && numericId > 0) {
      animeApi
        .getById(numericId)
        .then((a) => setHubTitle(`${a.name} Hub`))
        .catch(() => {});
    }
    hubsApi
      .getThreads(hubId)
      .then((threads) => {
        if (threads.length > 0) {
          setDiscussions(
            threads.map((t, i) => ({
              id: Number(t.id) || i + 1,
              title: t.title,
              author: t.author,
              isSpoiler: t.is_spoiler,
              text: t.text,
              replies: t.comment_count,
              likes: t.likes,
            }))
          );
        }
      })
      .catch(() => {});
  }, [hubId]);

  const handleVote = (pollId: number, optionText: string) => {
    const prevVote = votedPollOptions[pollId];
    if (prevVote === optionText) return;
    setVotedPollOptions((prev) => ({ ...prev, [pollId]: optionText }));
    setPolls((prev) =>
      prev.map((p) => {
        if (p.id !== pollId) return p;
        return {
          ...p,
          options: p.options.map((opt) => {
            if (opt.text === optionText) return { ...opt, votes: opt.votes + 1 };
            if (opt.text === prevVote) return { ...opt, votes: Math.max(0, opt.votes - 1) };
            return opt;
          }),
        };
      })
    );
    toast.success(`Voted for ${optionText}!`);
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto space-y-6">
      
      {/* Title Hub Hero Banner */}
      <div className="glass rounded-3xl border border-[var(--primary)]/30 p-6 shadow-2xl bg-gradient-to-r from-purple-950/40 via-pink-950/30 to-black flex items-center justify-between flex-wrap gap-4">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/40">
            🏛️ Dedicated Community Hub
          </span>
          <h1 className="font-display font-extrabold text-3xl text-[var(--text-primary)] mt-2">
            {hubTitle}
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Episode discussions, chapter theories, fan art showcase, and community polls
          </p>
        </div>

        {/* Spoiler Shield Toggle Button */}
        <button
          onClick={() => {
            setShowSpoilers(!showSpoilers);
            toast.success(showSpoilers ? "Spoiler Shield Activated 🛡️" : "Spoilers Revealed ⚠️");
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs font-bold transition-all ${
            showSpoilers
              ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
              : "glass text-[var(--text-secondary)] border-[var(--border)]"
          }`}
        >
          {showSpoilers ? <Eye className="w-4 h-4 text-amber-400" /> : <EyeOff className="w-4 h-4" />}
          <span>{showSpoilers ? "Spoilers Shown" : "Hide Spoilers Shield"}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2 overflow-x-auto">
        {[
          { id: "discussions", label: "💬 Episode & Chapter Threads" },
          { id: "art", label: "🎨 Fan Art & Cosplay" },
          { id: "polls", label: "📊 Community Polls" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id
                ? "bg-[var(--primary)] text-white shadow-md"
                : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content 1: Discussions */}
      {activeTab === "discussions" && (
        <div className="space-y-4">
          {discussions.map((disc) => (
            <div key={disc.id} className="glass rounded-3xl border border-[var(--border)] p-5 space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-[var(--text-primary)]">by {disc.author}</span>
                {disc.isSpoiler && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    ⚠️ SPOILER THREAD
                  </span>
                )}
              </div>

              <h3 className="font-bold text-sm text-[var(--text-primary)]">{disc.title}</h3>

              {disc.isSpoiler && !showSpoilers ? (
                <div className="p-4 rounded-2xl bg-black/60 border border-amber-500/30 text-center text-xs text-amber-300">
                  🛡️ Spoiler content hidden. Click 'Show Spoilers' above to reveal.
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{disc.text}</p>
              )}

              <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-muted)] border-t border-[var(--border)]">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-pink-500" /> {disc.likes}</span>
                  <button
                    onClick={() => setActiveThread({ id: disc.id, title: disc.title })}
                    className="flex items-center gap-1 text-[var(--primary)] font-bold hover:underline"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> {disc.replies} Replies & Discussion →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab Content 2: Fan Art */}
      {activeTab === "art" && (
        <div className="glass rounded-3xl border border-[var(--border)] p-10 text-center space-y-2">
          <p className="text-lg font-bold text-[var(--text-primary)]">🎨 Fan Art & Cosplay Gallery — Coming Soon</p>
          <p className="text-xs text-[var(--text-muted)]">
            Image uploads and community moderation are planned for a future release.
          </p>
        </div>
      )}

      {/* Tab Content 3: Polls */}
      {activeTab === "polls" && (
        <div className="space-y-4">
          {polls.map((p) => (
            <div key={p.id} className="glass rounded-3xl border border-[var(--border)] p-5 space-y-3">
              <h3 className="font-bold text-sm text-[var(--text-primary)]">{p.question}</h3>
              <div className="space-y-2">
                {p.options.map((opt) => {
                  const isSelected = votedPollOptions[p.id] === opt.text;
                  return (
                    <button
                      key={opt.text}
                      onClick={() => handleVote(p.id, opt.text)}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl glass border text-xs font-bold text-[var(--text-primary)] transition-all ${
                        isSelected ? "border-[var(--primary)] bg-[var(--primary-glow)]" : "border-[var(--border)] hover:border-[var(--primary)]"
                      }`}
                    >
                      <span>{isSelected ? "✓ " : ""}{opt.text}</span>
                      <span className="text-[10px] font-mono text-[var(--primary)]">{opt.votes} Votes</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Comment Drawer Modal */}
      {activeThread && (
        <CommentDrawer
          isOpen={!!activeThread}
          onClose={() => setActiveThread(null)}
          threadTitle={activeThread.title}
          threadId={activeThread.id}
        />
      )}
    </div>
  );
}
