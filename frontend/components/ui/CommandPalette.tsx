"use client";
import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Tv,
  Users,
  Sparkles,
  Palette,
  Compass,
  User,
  BookmarkPlus,
  Flame,
  X,
  ArrowRight,
  Command,
} from "lucide-react";
import { useTheme, Theme } from "@/lib/ThemeContext";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const quickNav = [
    { label: "Discover & Find Similar Anime", icon: <Compass className="w-4 h-4 text-sky-400" />, href: "/search" },
    { label: "Community & Discussion Hubs", icon: <Users className="w-4 h-4 text-purple-400" />, href: "/community" },
    { label: "My Profile & Watchlist", icon: <User className="w-4 h-4 text-pink-400" />, href: "/profile" },
    { label: "Top Rated & Trending Titles", icon: <Flame className="w-4 h-4 text-amber-400" />, href: "/search?sort=score" },
  ];

  const themeOptions: { label: string; value: Theme; desc: string; color: string }[] = [
    { label: "Obsidian Dark", value: "obsidian", desc: "Default dark theme with pink & purple glow", color: "bg-pink-500" },
    { label: "Midnight OLED", value: "oled", desc: "True black background for maximum contrast", color: "bg-cyan-400" },
    { label: "Cyberpunk Neon", value: "cyberpunk", desc: "Vibrant neon magenta and yellow highlights", color: "bg-fuchsia-500" },
    { label: "Minimal Slate", value: "slate", desc: "Linear-inspired clean slate interface", color: "bg-sky-400" },
  ];

  const channels = [
    { name: "general-otaku", desc: "General anime banter and seasonal impressions" },
    { name: "attack-on-titan-spoilers", desc: "Deep lore and ending discussions" },
    { name: "seasonal-winter-2026", desc: "Episode ratings & ongoing series" },
    { name: "manga-theories", desc: "Upcoming adaptations and predictions" },
  ];

  const handleSelectNav = (href: string) => {
    router.push(href);
    onClose();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -10 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-2xl glass-strong border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        >
          {/* Search Header Input */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center px-4 py-3.5 border-b border-[var(--border)]">
            <Search className="w-5 h-5 text-[var(--text-muted)] mr-3 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a command, search anime title, or change theme..."
              className="w-full bg-transparent text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
            />
            <div className="flex items-center gap-2">
              <span className="kbd-badge">ESC</span>
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Scrollable Command Body */}
          <div className="overflow-y-auto p-3 space-y-4 text-sm">
            {/* Quick Actions */}
            <div>
              <div className="px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                Quick Navigation
              </div>
              <div className="space-y-1">
                {quickNav.map((item) => (
                  <button
                    key={item.href}
                    onClick={() => handleSelectNav(item.href)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors group text-left"
                  >
                    <div className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-[var(--text-muted)]" />
                  </button>
                ))}
              </div>
            </div>

            {/* Themes Switcher */}
            <div>
              <div className="px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-pink-400" />
                Color Theme ({theme})
              </div>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {themeOptions.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => {
                      setTheme(t.value);
                    }}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                      theme === t.value
                        ? "border-[var(--primary)] bg-[var(--primary-glow)] text-[var(--text-primary)]"
                        : "border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className={`w-3 h-3 rounded-full ${t.color} shrink-0`} />
                    <div className="min-w-0">
                      <div className="font-medium text-xs text-[var(--text-primary)]">{t.label}</div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">{t.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Discord Channels Direct Jump */}
            <div>
              <div className="px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-purple-400" />
                Community Channels
              </div>
              <div className="space-y-1 mt-1">
                {channels.map((ch) => (
                  <button
                    key={ch.name}
                    onClick={() => handleSelectNav(`/community?channel=${ch.name}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--bg-card-hover)] text-left group"
                  >
                    <div>
                      <span className="font-mono text-xs text-[var(--primary)] font-semibold">#{ch.name}</span>
                      <p className="text-xs text-[var(--text-muted)]">{ch.desc}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-[var(--text-muted)]" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Bar */}
          <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--bg-card)] text-xs text-[var(--text-muted)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Command className="w-3.5 h-3.5" />
              <span>AnimeLexicon Command Palette</span>
            </div>
            <div className="flex items-center gap-3">
              <span>Press <kbd className="kbd-badge">↵</kbd> to execute</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
