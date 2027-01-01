"use client";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Heart, CornerDownRight, X, Send, EyeOff, Eye, ShieldAlert } from "lucide-react";
import { avatarInitials } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import toast from "react-hot-toast";

export interface CommentItem {
  id: number;
  thread_id: number;
  parent_id?: number | null;
  author: string;
  author_color: string;
  text: string;
  likes: number;
  is_spoiler: boolean;
  created_at: string;
}

interface CommentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  threadTitle: string;
  threadId: number;
}

const INITIAL_COMMENTS: CommentItem[] = [
  {
    id: 101,
    thread_id: 1,
    parent_id: null,
    author: "GojoSatoru_Real",
    author_color: "#06b6d4",
    text: "The soundtrack transition when the colossal titan appeared was 10/10!",
    likes: 24,
    is_spoiler: false,
    created_at: "15m ago",
  },
  {
    id: 102,
    thread_id: 1,
    parent_id: 101,
    author: "CyberRonin",
    author_color: "#7c3aed",
    text: "@GojoSatoru_Real Absolutely! Hiroyuki Sawano's score elevates every single scene.",
    likes: 12,
    is_spoiler: false,
    created_at: "10m ago",
  },
  {
    id: 103,
    thread_id: 1,
    parent_id: null,
    author: "MakimaOfficial",
    author_color: "#e91e63",
    text: "Notice how chapter 130 foreshadowed this exact scene 2 years ago in the manga.",
    likes: 19,
    is_spoiler: true,
    created_at: "5m ago",
  },
];

export function CommentDrawer({ isOpen, onClose, threadTitle, threadId }: CommentDrawerProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommentItem[]>(INITIAL_COMMENTS);
  const [likedIds, setLikedIds] = useState<Record<number, boolean>>({});
  const [newText, setNewText] = useState("");
  const [replyingTo, setReplyingTo] = useState<CommentItem | null>(null);
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<number, boolean>>({});

  if (!isOpen) return null;

  const toggleCommentLike = (id: number) => {
    const alreadyLiked = !!likedIds[id];
    setLikedIds((prev) => ({ ...prev, [id]: !alreadyLiked }));
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, likes: Math.max(0, c.likes + (alreadyLiked ? -1 : 1)) } : c))
    );
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;

    const newComment: CommentItem = {
      id: Date.now(),
      thread_id: threadId,
      parent_id: replyingTo ? replyingTo.id : null,
      author: user?.username || "Guest",
      author_color: user?.avatar_color || "#e91e63",
      text: replyingTo ? `@${replyingTo.author} ${newText}` : newText,
      likes: 0,
      is_spoiler: isSpoiler,
      created_at: "Just now",
    };

    setComments([...comments, newComment]);
    setNewText("");
    setReplyingTo(null);
    setIsSpoiler(false);
    toast.success("Comment posted! 💬");
  };

  // Group into Top-level comments and nested replies
  const topLevelComments = comments.filter((c) => !c.parent_id);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm p-4">
        <motion.div
          initial={{ x: 400, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 400, opacity: 0 }}
          className="w-full max-w-lg glass-strong border border-[var(--border)] rounded-3xl p-6 shadow-2xl space-y-4 flex flex-col h-[88vh]"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)] shrink-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[var(--primary)]" />
              <h3 className="font-bold text-xs text-[var(--text-primary)] truncate max-w-xs">{threadTitle}</h3>
            </div>
            <button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Comments List Area */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {topLevelComments.map((parent) => {
              const replies = comments.filter((c) => c.parent_id === parent.id);
              const parentSpoilerRevealed = revealedSpoilers[parent.id];

              return (
                <div key={parent.id} className="space-y-2">
                  {/* Top-Level Comment */}
                  <div className="p-3.5 rounded-2xl glass border border-[var(--border)] space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-xl flex items-center justify-center text-white text-[10px] font-bold"
                          style={{ background: parent.author_color }}
                        >
                          {avatarInitials(parent.author)}
                        </div>
                        <span className="font-bold text-xs text-[var(--text-primary)]">{parent.author}</span>
                        <span className="text-[10px] text-[var(--text-muted)]">{parent.created_at}</span>
                      </div>

                      {parent.is_spoiler && (
                        <button
                          onClick={() =>
                            setRevealedSpoilers({ ...revealedSpoilers, [parent.id]: !parentSpoilerRevealed })
                          }
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1"
                        >
                          {parentSpoilerRevealed ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          {parentSpoilerRevealed ? "Hide Spoiler" : "Show Spoiler"}
                        </button>
                      )}
                    </div>

                    {parent.is_spoiler && !parentSpoilerRevealed ? (
                      <div className="p-2.5 rounded-xl bg-black/60 border border-amber-500/20 text-[11px] text-amber-300 text-center">
                        🛡️ Comment contains spoilers. Click to reveal.
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{parent.text}</p>
                    )}

                    <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-muted)] border-t border-[var(--border)]">
                      <button
                        onClick={() => toggleCommentLike(parent.id)}
                        className="flex items-center gap-1 text-[11px] hover:text-pink-400 transition-colors"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>{parent.likes}</span>
                      </button>

                      <button
                        onClick={() => setReplyingTo(parent)}
                        className="flex items-center gap-1 text-[11px] font-bold text-[var(--primary)] hover:underline"
                      >
                        <CornerDownRight className="w-3.5 h-3.5" /> Reply
                      </button>
                    </div>
                  </div>

                  {/* Level-2 Nested Replies */}
                  {replies.length > 0 && (
                    <div className="pl-6 space-y-2 border-l-2 border-[var(--primary)]/30">
                      {replies.map((reply) => {
                        const replySpoilerRevealed = revealedSpoilers[reply.id];
                        return (
                          <div key={reply.id} className="p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] space-y-1.5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[9px] font-bold"
                                  style={{ background: reply.author_color }}
                                >
                                  {avatarInitials(reply.author)}
                                </div>
                                <span className="font-bold text-xs text-[var(--text-primary)]">{reply.author}</span>
                                <span className="text-[10px] text-[var(--text-muted)]">{reply.created_at}</span>
                              </div>
                            </div>

                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{reply.text}</p>

                            <div className="flex items-center gap-2 pt-1 text-[10px] text-[var(--text-muted)]">
                              <button
                                onClick={() => toggleCommentLike(reply.id)}
                                className="flex items-center gap-1 hover:text-pink-400"
                              >
                                <Heart className="w-3 h-3" /> {reply.likes}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Comment Form */}
          <form onSubmit={handlePostComment} className="pt-3 border-t border-[var(--border)] space-y-2 shrink-0">
            {replyingTo && (
              <div className="flex items-center justify-between text-[11px] bg-[var(--primary-glow)] px-3 py-1 rounded-xl text-[var(--primary)] font-bold">
                <span>Replying to @{replyingTo.author}</span>
                <button type="button" onClick={() => setReplyingTo(null)} className="hover:underline">
                  Cancel
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder={replyingTo ? `Reply to @${replyingTo.author}...` : "Write a comment or theory..."}
                className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <label className="flex items-center gap-1.5 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={isSpoiler}
                  onChange={(e) => setIsSpoiler(e.target.checked)}
                  className="rounded border-[var(--border)] text-[var(--primary)]"
                />
                <span>Tag as Episode/Chapter Spoiler ⚠️</span>
              </label>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
