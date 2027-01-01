"use client";
import React, { useEffect, useState } from "react";
import { Bell, Heart, MessageSquare, UserPlus, Layers, CheckCheck, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { notificationsApi, NotificationItem } from "@/lib/api";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

function iconForType(type: string) {
  switch (type) {
    case "like":
      return { Icon: Heart, color: "text-pink-400" };
    case "follow":
      return { Icon: UserPlus, color: "text-sky-400" };
    case "comment":
      return { Icon: MessageSquare, color: "text-purple-400" };
    case "list":
      return { Icon: Layers, color: "text-amber-400" };
    default:
      return { Icon: Sparkles, color: "text-emerald-400" };
  }
}

export default function NotificationsPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      setItems([]);
      return;
    }
    let active = true;
    setLoading(true);
    notificationsApi
      .getAll(token)
      .then((res) => {
        if (!active) return;
        if (res) {
          setItems(res);
        } else {
          // Offline / Vercel-only fallback
          setItems([
            {
              id: "offline-welcome",
              type: "system",
              user: "AnimeLexicon",
              text: "Notifications sync automatically when connected to the FastAPI backend.",
              time: "Info",
              is_read: false,
            },
          ]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleMarkRead = async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    if (token && id !== "offline-welcome") {
      try {
        await notificationsApi.markRead(id, token);
      } catch {}
    }
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (token) {
      try {
        await notificationsApi.markAllRead(token);
      } catch {}
    }
    toast.success("All notifications marked as read");
  };

  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-xl mx-auto space-y-6">
      <div className="glass rounded-3xl border border-[var(--border)] p-6 shadow-xl flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <Bell className="w-6 h-6 text-amber-400" />
          <div>
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              Notifications Activity Center
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
            </p>
          </div>
        </div>

        {items.length > 0 && unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl glass border border-[var(--border)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all"
          >
            <CheckCheck className="w-4 h-4 text-emerald-400" /> Mark all read
          </button>
        )}
      </div>

      {!token ? (
        <div className="glass rounded-3xl border border-[var(--border)] p-12 text-center space-y-2">
          <Bell className="w-10 h-10 text-[var(--text-muted)] mx-auto opacity-60" />
          <p className="text-sm font-bold text-[var(--text-primary)]">Sign in to view your notifications</p>
          <p className="text-xs text-[var(--text-muted)]">Likes, replies, follows, and list updates appear here.</p>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-12 text-xs text-[var(--text-muted)] gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" /> Loading notifications...
        </div>
      ) : items.length === 0 ? (
        <div className="glass rounded-3xl border border-[var(--border)] p-12 text-center space-y-2">
          <Bell className="w-10 h-10 text-[var(--text-muted)] mx-auto opacity-60" />
          <p className="text-sm font-bold text-[var(--text-primary)]">No notifications yet</p>
          <p className="text-xs text-[var(--text-muted)]">When people interact with your posts or lists, you&apos;ll see it here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => {
            const { Icon, color } = iconForType(n.type);
            return (
              <button
                key={n.id}
                onClick={() => handleMarkRead(n.id)}
                className={cn(
                  "w-full text-left glass rounded-2xl border p-4 flex items-center justify-between transition-all shadow-sm",
                  n.is_read
                    ? "border-[var(--border)] opacity-75"
                    : "border-[var(--primary)]/40 bg-[var(--primary-glow)]/10"
                )}
              >
                <div className="flex items-center gap-3.5">
                  <div className={`p-2.5 rounded-xl bg-[var(--bg-card-hover)] ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-primary)]">
                      <span className="font-bold">{n.user}</span> {n.text}
                    </p>
                    <span className="text-[10px] text-[var(--text-muted)]">{n.time}</span>
                  </div>
                </div>
                {!n.is_read && <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
