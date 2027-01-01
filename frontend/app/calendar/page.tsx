"use client";
import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar as CalendarIcon,
  Tv,
  BookOpen,
  Clock,
  Star,
  Flame,
  Loader2,
  Play,
  Bell,
  BellRing,
  Search,
  Sparkles,
  Filter,
  CheckCircle2,
  BookmarkPlus,
} from "lucide-react";
import { animeApi } from "@/lib/api";
import toast from "react-hot-toast";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function ReleaseCalendarPage() {
  // Detect current real day of the week
  const todayName = useMemo(() => {
    const dayIdx = (new Date().getDay() + 6) % 7; // Mon=0 .. Sun=6
    return DAYS[dayIdx];
  }, []);

  const [selectedDay, setSelectedDay] = useState(todayName);
  const [scheduleData, setScheduleData] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"all" | "anime" | "manga">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [reminders, setReminders] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("animelexicon_calendar_reminders");
      if (saved) setReminders(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    setLoading(true);
    animeApi
      .getCalendar()
      .then((data) => {
        setScheduleData(data || {});
      })
      .catch((err) => console.error("Calendar fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

  // Calculate total weekly scheduled items
  const totalWeeklyReleases = useMemo(() => {
    return Object.values(scheduleData).reduce((acc, curr) => acc + (curr?.length || 0), 0);
  }, [scheduleData]);

  // Filter items for current selected day
  const rawDayItems = scheduleData[selectedDay] || [];
  const filteredDayItems = useMemo(() => {
    return rawDayItems.filter((item) => {
      const isManga = item.type === "MANGA" || item.type_label?.includes("Manga") || item.type_label?.includes("Manhwa");
      if (filterType === "anime" && isManga) return false;
      if (filterType === "manga" && !isManga) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name?.toLowerCase().includes(q);
        const matchesPlatform = item.platform?.toLowerCase().includes(q);
        const matchesEpisode = item.episode_info?.toLowerCase().includes(q);
        if (!matchesName && !matchesPlatform && !matchesEpisode) return false;
      }
      return true;
    });
  }, [rawDayItems, filterType, searchQuery]);

  const toggleReminder = (id: number | string, title: string, airTime: string) => {
    const key = `${selectedDay}-${id}`;
    const nextState = !reminders[key];
    setReminders((prev) => {
      const updated = { ...prev, [key]: nextState };
      try {
        localStorage.setItem("animelexicon_calendar_reminders", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (nextState) {
      toast.success(`🔔 Reminder set for "${title}" on ${selectedDay} at ${airTime}!`, {
        duration: 3500,
      });
    } else {
      toast("Reminder removed", { icon: "🔕" });
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="glass rounded-3xl border border-[var(--border)] p-6 shadow-xl flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-[var(--primary)] animate-pulse" />
            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              Anime & Manga Release Schedule
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Live weekly broadcast schedule for ongoing TV episodes and weekly manga chapter drops
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span className="px-4 py-2 rounded-2xl glass-strong border border-[var(--primary)]/40 text-xs font-bold text-[var(--primary)] flex items-center gap-1.5 shadow-sm">
            <Sparkles className="w-4 h-4" />
            {totalWeeklyReleases > 0 ? `${totalWeeklyReleases} Weekly Releases Scheduled` : "80+ Weekly Releases Scheduled"}
          </span>
          <span className="px-3 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Live Sync
          </span>
        </div>
      </div>

      {/* Control Bar: Search & Category Filters */}
      <div className="glass rounded-2xl border border-[var(--border)] p-3 flex items-center justify-between flex-wrap gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 flex-wrap bg-[var(--bg-card)] p-1 rounded-xl border border-[var(--border)]">
          <button
            onClick={() => setFilterType("all")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterType === "all"
                ? "bg-[var(--primary)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            All Drops
          </button>
          <button
            onClick={() => setFilterType("anime")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              filterType === "anime"
                ? "bg-[var(--primary)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <Tv className="w-3.5 h-3.5" /> Anime Episodes
          </button>
          <button
            onClick={() => setFilterType("manga")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              filterType === "manga"
                ? "bg-[var(--primary)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Manga Chapters
          </button>
        </div>

        {/* Search inside calendar */}
        <div className="relative flex-1 w-full sm:min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search series or streaming platform..."
            className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl pl-9 pr-4 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)] hover:text-white"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Day Selector Tabs */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 overflow-x-auto">
          {DAYS.map((day) => {
            const count = (scheduleData[day] || []).length;
            const isToday = day === todayName;
            const isSelected = selectedDay === day;

            return (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 relative ${
                  isSelected
                    ? "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-lg shadow-[var(--primary)]/20"
                    : "glass text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--primary)]/30"
                }`}
              >
                <span>{day}</span>
                {isToday && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded-full font-black uppercase tracking-wider ${
                      isSelected ? "bg-white text-[var(--primary)]" : "bg-[var(--primary)] text-white"
                    }`}
                  >
                    TODAY
                  </span>
                )}
                {count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                      isSelected ? "bg-white/20 text-white" : "bg-white/10 text-[var(--primary)]"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="text-xs font-mono text-[var(--text-muted)] shrink-0 hidden md:block">
          Showing <strong className="text-[var(--primary)]">{filteredDayItems.length}</strong> drops on{" "}
          <strong className="text-[var(--text-primary)]">{selectedDay}</strong>
        </div>
      </div>

      {/* Release Items List */}
      {loading ? (
        <div className="py-24 text-center text-xs font-bold text-[var(--primary)] flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
          <span>Synchronizing Weekly Broadcast Calendar...</span>
        </div>
      ) : filteredDayItems.length === 0 ? (
        <div className="text-center py-20 glass rounded-3xl border border-[var(--border)] space-y-3">
          <CalendarIcon className="w-10 h-10 text-[var(--text-muted)] mx-auto opacity-50" />
          <h3 className="font-bold text-sm text-[var(--text-primary)]">
            No releases found matching your filter on {selectedDay}
          </h3>
          <p className="text-xs text-[var(--text-muted)]">Try clearing your search query or switching to All Drops</p>
          {(searchQuery || filterType !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setFilterType("all");
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/40 hover:bg-[var(--primary)] hover:text-white transition-all"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence>
            {filteredDayItems.map((item, idx) => {
              const isManga = item.type === "MANGA" || item.type_label?.includes("Manga");
              const reminderKey = `${selectedDay}-${item.anime_id}`;
              const hasReminder = !!reminders[reminderKey];

              return (
                <motion.div
                  key={`${item.anime_id}-${idx}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.02 }}
                  className="glass rounded-2xl border border-[var(--border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between hover:border-[var(--primary)]/50 transition-all shadow-md gap-4 card-hover-glow group"
                >
                  <div className="flex items-center gap-4 w-full min-w-0 sm:min-w-[240px] flex-1">
                    {/* Poster */}
                    <div className="relative w-14 h-20 rounded-xl overflow-hidden shrink-0 border border-[var(--border)] bg-black/40 shadow-inner">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[var(--primary)]">
                          {isManga ? <BookOpen className="w-5 h-5" /> : <Tv className="w-5 h-5" />}
                        </div>
                      )}
                      <div className="absolute top-1 left-1">
                        <span
                          className={`text-[8px] font-black px-1.5 py-0.5 rounded ${
                            isManga ? "bg-purple-600 text-white" : "bg-[var(--primary)] text-white"
                          }`}
                        >
                          {isManga ? "MANGA" : "ANIME"}
                        </span>
                      </div>
                    </div>

                    {/* Meta Details */}
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30 font-mono">
                          {item.type_label || (isManga ? "Manga Drop" : "Anime Episode")}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/5 text-[var(--text-secondary)] border border-white/10 font-mono">
                          {item.episode_info || "New Drop"}
                        </span>
                        {item.score && (
                          <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-400">
                            <Star className="w-3 h-3 fill-current" /> {item.score}
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-sm text-[var(--text-primary)] line-clamp-1 group-hover:text-[var(--primary)] transition-colors">
                        {item.name}
                      </h3>

                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                        Platform:{" "}
                        <strong className="text-[var(--text-secondary)] font-medium">
                          {item.platform || "Crunchyroll / Global"}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Actions & Air Time */}
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-[var(--text-secondary)] bg-white/5 px-2.5 py-1 rounded-xl border border-white/10 whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>{item.air_time}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => toggleReminder(item.anime_id, item.name, item.air_time)}
                        title={hasReminder ? "Remove reminder" : "Set reminder"}
                        className={`p-1.5 rounded-xl border transition-all ${
                          hasReminder
                            ? "bg-amber-400/20 text-amber-400 border-amber-400/40"
                            : "glass border-[var(--border)] text-[var(--text-secondary)] hover:text-amber-400 hover:border-amber-400/40"
                        }`}
                      >
                        {hasReminder ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                      </button>

                      <Link
                        href={isManga ? `/manga/${item.anime_id}` : `/anime/${item.anime_id}`}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/40 hover:bg-[var(--primary)] hover:text-white transition-all flex items-center gap-1 shadow-sm"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Details
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
