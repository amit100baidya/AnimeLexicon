"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BookOpen, Star, BookmarkPlus, CheckCircle, Flame, Layers, ArrowLeft, Loader2, Check, Search, CheckCheck, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { mangaApi, MangaDetail } from "@/lib/api";

export default function MangaDetailsPage() {
  const params = useParams();
  const mangaId = Number(params?.id || 1);
  const [manga, setManga] = useState<MangaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [readingStatus, setReadingStatus] = useState("Reading");
  const [chapters, setChapters] = useState<{ num: number; title: string; date: string; read: boolean }[]>([]);
  const [chapterSearch, setChapterSearch] = useState("");
  const [rangeFilter, setRangeFilter] = useState("All");

  useEffect(() => {
    setLoading(true);
    mangaApi
      .getById(mangaId)
      .then((data) => {
        setManga(data);
        let savedRead: number[] = [];
        let savedStatus: string | null = null;
        try {
          const raw = localStorage.getItem(`animelexicon_manga_progress_${mangaId}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.read)) savedRead = parsed.read;
            if (typeof parsed.status === "string") savedStatus = parsed.status;
          }
        } catch {}
        if (savedStatus) setReadingStatus(savedStatus);
        const readSet = new Set(savedRead);
        setChapters(
          (data.chapters_list || []).map((c) => ({
            ...c,
            read: readSet.size > 0 || savedStatus ? readSet.has(c.num) : c.read,
          }))
        );
      })
      .catch((err) => {
        console.error(err);
        toast.error("Failed to load manga details.");
      })
      .finally(() => setLoading(false));
  }, [mangaId]);

  const persistProgress = (nextChapters: { num: number; read: boolean }[], nextStatus: string) => {
    try {
      localStorage.setItem(
        `animelexicon_manga_progress_${mangaId}`,
        JSON.stringify({
          status: nextStatus,
          read: nextChapters.filter((c) => c.read).map((c) => c.num),
        })
      );
    } catch {}
  };

  const toggleChapterRead = (chapterNum: number) => {
    let nextRead = false;
    setChapters((prev) => {
      const next = prev.map((c) => {
        if (c.num === chapterNum) {
          nextRead = !c.read;
          return { ...c, read: nextRead };
        }
        return c;
      });
      persistProgress(next, readingStatus);
      return next;
    });
    toast.success(nextRead ? `Marked Chapter ${chapterNum} as Read` : `Marked Chapter ${chapterNum} as Unread`);
  };

  const markAllRead = (isRead: boolean) => {
    setChapters((prev) => {
      const next = prev.map((c) => ({ ...c, read: isRead }));
      persistProgress(next, readingStatus);
      return next;
    });
    toast.success(isRead ? `Marked all ${chapters.length} chapters as Read!` : `Marked all chapters as Unread.`);
  };

  const markUpToChapter = (chapterNum: number) => {
    setChapters((prev) => {
      const next = prev.map((c) => ({ ...c, read: c.num <= chapterNum ? true : c.read }));
      persistProgress(next, readingStatus);
      return next;
    });
    toast.success(`Marked all chapters up to Chapter ${chapterNum} as Read!`);
  };

  // Chapter range logic
  const ranges = ["All"];
  if (manga?.chapters) {
    const total = manga.chapters;
    for (let i = 1; i <= total; i += 50) {
      const end = Math.min(i + 49, total);
      ranges.push(`${i}-${end}`);
    }
  }

  const filteredChapters = chapters.filter((c) => {
    if (chapterSearch.trim()) {
      const q = chapterSearch.toLowerCase();
      const numMatch = String(c.num) === q || `chapter ${c.num}`.includes(q) || `ch ${c.num}`.includes(q);
      const titleMatch = c.title.toLowerCase().includes(q);
      if (!numMatch && !titleMatch) return false;
    }

    if (rangeFilter !== "All") {
      const [startStr, endStr] = rangeFilter.split("-");
      const start = Number(startStr);
      const end = Number(endStr);
      if (c.num < start || c.num > end) return false;
    }

    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen pt-32 text-center text-[var(--primary)] font-bold text-sm flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading Manga Catalog details...
      </div>
    );
  }

  if (!manga) {
    return (
      <div className="min-h-screen pt-32 text-center text-[var(--text-muted)] space-y-3">
        <p className="font-bold text-base text-[var(--text-primary)]">Manga title not found</p>
        <Link href="/manga" className="text-xs font-bold text-[var(--primary)] hover:underline">
          ← Back to Manga Catalog
        </Link>
      </div>
    );
  }

  const readCount = chapters.filter((c) => c.read).length;

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-screen-xl mx-auto space-y-6">
      <Link href="/manga" className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Manga Catalog
      </Link>

      <div className="glass rounded-3xl border border-[var(--border)] p-6 shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            {manga.image_url && (
              <img
                src={manga.image_url}
                alt={manga.title}
                className="w-28 h-40 object-cover rounded-2xl border border-[var(--border)] shrink-0 shadow-lg"
              />
            )}
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--primary-glow)] text-[var(--primary)] border border-[var(--primary)]/30">
                  📖 {manga.type}
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-current" /> {manga.score} / 10
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)] px-2 py-0.5 rounded-lg bg-white/5 border border-white/10">
                  {manga.status}
                </span>
              </div>
              <h1 className="font-display font-extrabold text-3xl text-[var(--text-primary)]">{manga.title}</h1>
              <p className="text-xs text-[var(--text-muted)]">by {manga.author} • {manga.publisher} ({manga.volumes} Volumes)</p>
              <p className="text-xs font-semibold text-[var(--primary)]">{manga.genres}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <select
              value={readingStatus}
              onChange={(e) => {
                setReadingStatus(e.target.value);
                persistProgress(chapters, e.target.value);
                toast.success(`Updated reading status to ${e.target.value}`);
              }}
              className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] outline-none"
            >
              <option value="Reading">📖 Reading</option>
              <option value="Completed">✅ Completed</option>
              <option value="Plan to Read">🔖 Plan to Read</option>
              <option value="On Hold">⏸️ On Hold</option>
              <option value="Dropped">❌ Dropped</option>
            </select>

            <Link
              href={`/hub/${mangaId}`}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md hover:shadow-lg transition-all"
            >
              Discuss in Hub →
            </Link>
          </div>
        </div>

        {/* Anime-to-Manga Adaptation Relationship Banner */}
        {manga.anime_adaptation && (
          <div className="p-4 rounded-2xl bg-purple-950/20 border border-purple-500/30 text-xs space-y-1">
            <span className="font-bold text-purple-300 flex items-center gap-1.5">
              🎬 Anime-to-Manga Adaptation Map:
            </span>
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">{manga.anime_adaptation}</p>
          </div>
        )}

        <div>
          <h3 className="font-bold text-sm text-[var(--text-primary)] mb-2">Synopsis</h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{manga.synopsis}</p>
        </div>

        {/* Chapter Index Section */}
        <div className="space-y-4 pt-6 border-t border-[var(--border)]">
          
          {/* Chapter Index Header & Batch Actions */}
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="font-bold text-base text-[var(--text-primary)] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[var(--primary)]" />
                Chapter Index ({manga.chapters} Total Chapters)
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Mark completed chapters to track your reading progress
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
                {readCount} / {manga.chapters} Read ({Math.round((readCount / (manga.chapters || 1)) * 100)}%)
              </span>
              <button
                onClick={() => markAllRead(true)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600/80 hover:bg-emerald-600 text-white transition-all inline-flex items-center gap-1.5 shadow-sm"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
              </button>
              <button
                onClick={() => markAllRead(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-[var(--text-muted)] hover:text-white transition-all inline-flex items-center gap-1.5 border border-white/10"
              >
                <XCircle className="w-3.5 h-3.5" /> Reset All
              </button>
            </div>
          </div>

          {/* Chapter Search & Range Filters Bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap bg-[var(--bg-card)] border border-[var(--border)] p-3 rounded-2xl">
            {/* Range Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-xs font-bold text-[var(--text-muted)] shrink-0 mr-1">Range:</span>
              {ranges.map((r) => (
                <button
                  key={r}
                  onClick={() => setRangeFilter(r)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    rangeFilter === r
                      ? "bg-[var(--primary)] text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5"
                  }`}
                >
                  {r === "All" ? `All (${manga.chapters})` : `Ch ${r}`}
                </button>
              ))}
            </div>

            {/* Chapter Search Input */}
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Chapter # or Name..."
                value={chapterSearch}
                onChange={(e) => setChapterSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl glass border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--primary)] transition-all"
              />
            </div>
          </div>

          {/* Chapter List Items */}
          {filteredChapters.length === 0 ? (
            <div className="text-center py-10 glass rounded-2xl border border-[var(--border)] text-xs text-[var(--text-muted)]">
              No chapters match your range or search query.
            </div>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {filteredChapters.map((c) => (
                <div
                  key={c.num}
                  onClick={() => toggleChapterRead(c.num)}
                  className="glass rounded-2xl border border-[var(--border)] p-3.5 flex items-center justify-between hover:bg-[var(--bg-card-hover)] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 text-xs font-mono font-extrabold flex items-center justify-center text-[var(--primary)] shrink-0">
                      #{c.num}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">Chapter {c.num}: {c.title}</p>
                      <span className="text-[10px] text-[var(--text-muted)]">{c.date}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        markUpToChapter(c.num);
                      }}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-white/5 transition-all hidden sm:block"
                      title={`Mark all chapters from 1 to ${c.num} as Read`}
                    >
                      Read up to #{c.num}
                    </button>
                    <button
                      className={`text-[10px] font-bold px-3 py-1 rounded-xl transition-all flex items-center gap-1 shrink-0 ${
                        c.read
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold"
                          : "bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-white border border-[var(--border)]"
                      }`}
                    >
                      {c.read ? <Check className="w-3 h-3 text-emerald-400" /> : null}
                      {c.read ? "Read" : "Mark as Read"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


