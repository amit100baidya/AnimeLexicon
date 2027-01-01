"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  BookOpen,
  Calendar as CalendarIcon,
  Sparkles,
  Users,
  Bookmark,
  ListPlus,
  MessageSquare,
  Bell,
  User,
  Flame,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { notificationsApi } from "@/lib/api";

export const SIDEBAR_ITEMS = [
  { href: "/", label: "Home Feed", icon: Home },
  { href: "/explore", label: "Anime Discovery", icon: Compass },
  { href: "/manga", label: "Manga Catalog", icon: BookOpen, badge: "NEW" },
  { href: "/calendar", label: "Release Calendar", icon: CalendarIcon },
  { href: "/recommendations", label: "Recommendations", icon: Sparkles, badge: "AI" },
  { href: "/community", label: "Community", icon: Users },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
  { href: "/lists", label: "My Lists", icon: ListPlus },
  { href: "/chat", label: "Global Chat", icon: MessageSquare, badge: "Live" },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: User },
];

export function Sidebar() {
  const pathname = usePathname();
  const { token } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    notificationsApi
      .getAll(token)
      .then((res) => {
        if (active && res) {
          setUnreadCount(res.filter((n) => !n.is_read).length);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, pathname]);

  return (
    <aside className="hidden lg:flex flex-col w-64 fixed left-0 top-16 bottom-0 z-40 glass-strong border-r border-[var(--border)] p-4 overflow-y-auto">
      {/* Brand Header Badge */}
      <div className="px-3 py-2 mb-2 rounded-xl bg-gradient-to-r from-[var(--primary-glow)] to-transparent border border-[var(--primary)]/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-ping" />
          <span className="text-xs font-extrabold font-display gradient-text">AnimeLexicon v2.5</span>
        </div>
        <span className="text-[10px] font-mono text-[var(--text-muted)]">PRO</span>
      </div>

      {/* Navigation Items */}
      <div className="space-y-1 flex-1">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all group",
                isActive
                  ? "bg-[var(--primary)] text-white shadow-md shadow-[var(--primary-glow)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={cn(
                    "w-4 h-4 transition-transform group-hover:scale-110",
                    isActive ? "text-white" : "text-[var(--text-muted)] group-hover:text-[var(--primary)]"
                  )}
                />
                <span>{item.label}</span>
              </div>

              {item.badge && (
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase font-mono shadow-sm",
                    isActive
                      ? "bg-white text-[var(--primary)]"
                      : item.badge === "Live"
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30"
                  )}
                >
                  {item.badge}
                </span>
              )}

              {item.href === "/notifications" && unreadCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[var(--primary)] text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                  {unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Sidebar Footer Widget: Trending Pick */}
      <div className="pt-4 border-t border-[var(--border)] mt-auto">
        <div className="p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[var(--text-primary)]">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Top Manga Pick
          </div>
          <p className="text-xs font-bold text-[var(--primary)] truncate">Chainsaw Man Chapter 166</p>
          <p className="text-[10px] text-[var(--text-muted)]">9.8 ★ • 165 Chapters</p>
        </div>
      </div>
    </aside>
  );
}
