"use client";
import React, { useState } from "react";
import { MessageSquare, Send, User } from "lucide-react";
import { avatarInitials } from "@/lib/utils";

const CONVERSATIONS = [
  { id: "1", name: "LeviCaptain", role: "Elite Critic", color: "#e91e63", lastMsg: "Did you check the new AOT review?", time: "10m ago" },
  { id: "2", name: "GojoSatoru_Real", role: "Top Reviewer", color: "#06b6d4", lastMsg: "Loved your watchlist recommendations!", time: "1h ago" },
];

const INITIAL_THREADS: Record<string, { id: number; sender: string; text: string; time: string }[]> = {
  "1": [
    { id: 1, sender: "LeviCaptain", text: "Hey! Did you check out the new Attack on Titan review I posted?", time: "10:15 AM" },
    { id: 2, sender: "me", text: "Yes! Great points on the animation score choices.", time: "10:18 AM" },
  ],
  "2": [
    { id: 3, sender: "GojoSatoru_Real", text: "Loved your watchlist recommendations!", time: "1h ago" },
  ],
};

export default function MessagesPage() {
  const [activeConv, setActiveConv] = useState(CONVERSATIONS[0]);
  const [inputMsg, setInputMsg] = useState("");
  const [threads, setThreads] = useState(INITIAL_THREADS);

  const activeThread = threads[activeConv.id] || [];

  const sendDirectMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;

    setThreads((prev) => ({
      ...prev,
      [activeConv.id]: [
        ...(prev[activeConv.id] || []),
        { id: Date.now(), sender: "me", text: inputMsg.trim(), time: "Just now" },
      ],
    }));
    setInputMsg("");
  };

  return (
    <div className="min-h-screen pt-20 pb-24 lg:pb-8 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
      <div className="mb-4 px-4 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 font-semibold">
        Preview Mode — Real-time direct messaging backend is coming soon. Messages stay in this browser session only.
      </div>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 md:h-[calc(100dvh-10rem)]">
        
        {/* Conversation List */}
        <div className="md:col-span-4 glass rounded-3xl border border-[var(--border)] p-4 space-y-3 overflow-y-auto max-h-56 md:max-h-none">
          <h2 className="font-display font-extrabold text-base text-[var(--text-primary)] mb-2">Direct Messages</h2>
          {CONVERSATIONS.map((c) => (
            <div
              key={c.id}
              onClick={() => setActiveConv(c)}
              className={`p-3 rounded-2xl cursor-pointer transition-all flex items-center gap-3 ${
                activeConv.id === c.id
                  ? "bg-[var(--primary-glow)] border border-[var(--primary)]/40"
                  : "bg-[var(--bg-card)] border border-[var(--border)] hover:bg-[var(--bg-card-hover)]"
              }`}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: c.color }}>
                {avatarInitials(c.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-xs text-[var(--text-primary)] truncate">{c.name}</p>
                  <span className="text-[10px] text-[var(--text-muted)]">{c.time}</span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{c.lastMsg}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Chat Thread */}
        <div className="md:col-span-8 glass rounded-3xl border border-[var(--border)] p-4 flex flex-col justify-between min-h-[420px] md:min-h-0">
          <div className="flex items-center gap-3 pb-3 border-b border-[var(--border)]">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold" style={{ background: activeConv.color }}>
              {avatarInitials(activeConv.name)}
            </div>
            <div>
              <h3 className="font-bold text-xs text-[var(--text-primary)]">{activeConv.name}</h3>
              <p className="text-[10px] text-[var(--text-muted)]">{activeConv.role}</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3">
            {activeThread.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === "me" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-md px-4 py-2.5 rounded-2xl text-xs ${
                    msg.sender === "me"
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-primary)]"
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[9px] text-[var(--text-muted)] mt-1">{msg.time}</span>
              </div>
            ))}
          </div>

          <form onSubmit={sendDirectMessage} className="flex items-center gap-2 pt-3 border-t border-[var(--border)]">
            <input
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              placeholder={`Message ${activeConv.name}...`}
              className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-xs text-[var(--text-primary)] outline-none"
            />
            <button type="submit" className="px-4 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-bold">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
