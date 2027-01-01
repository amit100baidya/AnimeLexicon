"use client";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Send, Radio, Sparkles, Bot, Star, ArrowRight, RefreshCw, BookmarkPlus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { avatarInitials } from "@/lib/utils";
import { chatApi, RecommendationCard } from "@/lib/api";
import toast from "react-hot-toast";

type AssistantMsg = {
  id: string;
  sender: "user" | "ai";
  text: string;
  recommendations?: RecommendationCard[];
  time: string;
};

type GlobalMsg = {
  id: string;
  user: string;
  color: string;
  badge?: string;
  text: string;
  time: string;
};

const INITIAL_AI_MSG: AssistantMsg = {
  id: "welcome",
  sender: "ai",
  text: "Konnichiwa! 🎌 I am your AI Anime Sensei. Ask me for recommendations by genre, mood, episode count, or describe any plot vibe (e.g., \"I want a dark thriller like Death Note\" or \"short romance movie\"). How can I guide you today?",
  time: "Just now",
};

export default function ChatPage() {
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState<"assistant" | "global">("assistant");

  // AI Assistant State
  const [aiMessages, setAiMessages] = useState<AssistantMsg[]>([INITIAL_AI_MSG]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // Global Chat State
  const [globalMessages, setGlobalMessages] = useState<GlobalMsg[]>([
    { id: "1", user: "LeviCaptain", color: "#e91e63", badge: "Mod", text: "Welcome everyone to AnimeLexicon Global Chat! Keep discussions friendly.", time: "16:00" },
    { id: "2", user: "GojoSatoru_Real", color: "#06b6d4", badge: "Critic", text: "Did anyone watch the new Solo Leveling episode today?", time: "16:02" },
  ]);
  const [globalInput, setGlobalInput] = useState("");

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [aiMessages, globalMessages, activeTab]);

  // Load global messages
  useEffect(() => {
    if (activeTab === "global") {
      chatApi.getGlobalMessages()
        .then((msgs) => {
          if (msgs && msgs.length > 0) {
            setGlobalMessages(msgs.map((m) => ({
              id: m.id,
              user: m.user,
              color: m.user_color,
              badge: "Member",
              text: m.text,
              time: m.created_at,
            })));
          }
        })
        .catch(() => {});
    }
  }, [activeTab]);

  // Send message to AI Assistant
  const handleSendAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;

    const userText = aiInput.trim();
    setAiInput("");

    const userMsg: AssistantMsg = {
      id: String(Date.now()),
      sender: "user",
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setAiMessages((prev) => [...prev, userMsg]);
    setAiLoading(true);

    try {
      const res = await chatApi.assistant(userText);
      const aiMsg: AssistantMsg = {
        id: String(Date.now() + 1),
        sender: "ai",
        text: res.reply,
        recommendations: res.recommendations || [],
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setAiMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "AI Assistant had trouble processing your request.");
    } finally {
      setAiLoading(false);
    }
  };

  // Send message to Global Chat
  const handleSendGlobal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalInput.trim()) return;

    const newMsgObj = {
      id: String(Date.now()),
      user: user?.username || "AnimeOtaku",
      user_color: user?.avatar_color || "#e91e63",
      text: globalInput.trim(),
      created_at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setGlobalInput("");
    setGlobalMessages((prev) => [
      ...prev,
      {
        id: newMsgObj.id,
        user: newMsgObj.user,
        color: newMsgObj.user_color,
        badge: "Member",
        text: newMsgObj.text,
        time: newMsgObj.created_at,
      },
    ]);

    try {
      await chatApi.postGlobalMessage({ text: newMsgObj.text }, token);
    } catch {
      // silent
    }
  };

  return (
    <div className="pt-20 pb-24 lg:pb-6 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-xl mx-auto flex flex-col h-[100dvh] overflow-hidden">
      
      {/* Header Banner */}
      <div className="glass rounded-3xl border border-[var(--border)] p-4 shadow-xl flex items-center justify-between mb-4 shrink-0 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center text-white font-bold shadow-md">
            {activeTab === "assistant" ? <Bot className="w-5 h-5" /> : "💬"}
          </div>
          <div>
            <h1 className="font-display font-extrabold text-base text-[var(--text-primary)]">
              {activeTab === "assistant" ? "AI Anime Sensei Assistant" : "Global Otaku Chat Room"}
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              {activeTab === "assistant"
                ? "Conversational discovery using NLP, entity extraction & TF-IDF similarity"
                : "Live community messaging room with anime fans worldwide"}
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 glass p-1 rounded-2xl border border-[var(--border)]">
          <button
            onClick={() => setActiveTab("assistant")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "assistant"
                ? "bg-[var(--primary)] text-white shadow-md"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> AI Sensei
          </button>
          <button
            onClick={() => setActiveTab("global")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "global"
                ? "bg-[var(--primary)] text-white shadow-md"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Radio className="w-3.5 h-3.5" /> Global Room
          </button>
        </div>
      </div>

      {/* Chat Messages Stream */}
      <div className="flex-1 glass rounded-3xl border border-[var(--border)] p-4 overflow-y-auto space-y-4 mb-4 shadow-inner">
        {activeTab === "assistant" ? (
          /* AI Assistant Chat Thread */
          <>
            {aiMessages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.sender === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm ${
                    msg.sender === "user"
                      ? "bg-[var(--secondary)]"
                      : "bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)]"
                  }`}
                >
                  {msg.sender === "user" ? avatarInitials(user?.username || "You") : "🤖"}
                </div>

                <div className={`max-w-2xl space-y-3 ${msg.sender === "user" ? "items-end" : "items-start"}`}>
                  <div
                    className={`p-4 rounded-2xl text-xs leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-[var(--primary)] text-white font-medium rounded-tr-none shadow-md"
                        : "glass border border-[var(--primary)]/20 text-[var(--text-primary)] rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    <span className="text-[9px] opacity-70 block mt-1 text-right">{msg.time}</span>
                  </div>

                  {/* Rendered Anime Recommendation Cards inside AI Thread */}
                  {msg.recommendations && msg.recommendations.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {msg.recommendations.map((rec) => (
                        <div
                          key={rec.anime_id}
                          className="glass p-3 rounded-2xl border border-[var(--border)] hover:border-[var(--primary)]/50 transition-all flex gap-3 items-center shadow-md"
                        >
                          {rec.image_url && (
                            <img
                              src={rec.image_url}
                              alt={rec.name}
                              className="w-12 h-16 object-cover rounded-xl shrink-0 border border-[var(--border)]"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-xs text-[var(--text-primary)] truncate">{rec.name}</h4>
                            <p className="text-[10px] text-[var(--text-muted)] truncate">{rec.genres}</p>
                            <div className="flex items-center gap-2 mt-1">
                              {rec.score && (
                                <span className="text-[10px] font-bold text-amber-400 flex items-center gap-0.5">
                                  <Star className="w-3 h-3 fill-current" /> {rec.score}
                                </span>
                              )}
                              <Link
                                href={`/anime/${rec.anime_id}`}
                                className="text-[10px] font-bold text-[var(--primary)] hover:underline flex items-center gap-0.5 ml-auto"
                              >
                                Details <ArrowRight className="w-2.5 h-2.5" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}

            {aiLoading && (
              <div className="flex items-center gap-2 text-xs text-[var(--primary)] font-bold animate-pulse p-2">
                <RefreshCw className="w-4 h-4 animate-spin" />
                Sensei is thinking & scanning dataset...
              </div>
            )}
          </>
        ) : (
          /* Global Community Chat Thread */
          <>
            {globalMessages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3 p-2.5 rounded-2xl hover:bg-[var(--bg-card-hover)] transition-colors"
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm"
                  style={{ background: msg.color }}
                >
                  {avatarInitials(msg.user)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-bold text-xs text-[var(--text-primary)]">{msg.user}</span>
                    {msg.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30 font-mono">
                        {msg.badge}
                      </span>
                    )}
                    <span className="text-[10px] text-[var(--text-muted)] ml-auto">{msg.time}</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{msg.text}</p>
                </div>
              </motion.div>
            ))}
          </>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Box */}
      {activeTab === "assistant" ? (
        <form onSubmit={handleSendAi} className="flex items-center gap-2 shrink-0">
          <input
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            placeholder="Ask Sensei (e.g. 'dark psychological anime like Death Note')..."
            className="flex-1 min-w-0 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl px-4 py-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiInput.trim()}
            className="px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 shrink-0"
          >
            {aiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Ask
          </button>
        </form>
      ) : (
        <form onSubmit={handleSendGlobal} className="flex items-center gap-2 shrink-0">
          <input
            value={globalInput}
            onChange={(e) => setGlobalInput(e.target.value)}
            placeholder="Send a message to global anime chat..."
            className="flex-1 min-w-0 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl px-4 py-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
          />
          <button
            type="submit"
            disabled={!globalInput.trim()}
            className="px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      )}
    </div>
  );
}

