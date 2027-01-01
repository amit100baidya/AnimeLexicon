"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass, Home, Search, Sparkles } from "lucide-react";

export default function NotFound() {
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-xl w-full text-center space-y-8 glass rounded-3xl p-8 sm:p-12 border border-[var(--border)] shadow-2xl relative overflow-hidden">
        {/* Glow ambient background backdrop */}
        <div className="absolute -top-24 -left-24 w-60 h-60 bg-[var(--primary)]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Dimensional Glitch #404</span>
        </div>

        {/* 404 Typography Display */}
        <div>
          <h1 className="text-8xl sm:text-9xl font-extrabold font-display tracking-tight bg-gradient-to-b from-white via-white/80 to-white/20 bg-clip-text text-transparent">
            404
          </h1>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-2 font-display">
            Lost in the Anime Multiverse
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto mt-2 leading-relaxed">
            The anime, manga, or dimension you were looking for doesn&apos;t seem to exist or has been shifted by the Time Variance Authority.
          </p>
        </div>

        {/* Client-side Search Form */}
        <form onSubmit={handleSearch} className="max-w-md mx-auto relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search 24,000+ anime titles..."
            className="w-full px-4 py-3 pl-11 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] transition-all"
          />
          <button
            type="submit"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white font-semibold text-sm shadow-lg shadow-[var(--primary)]/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </Link>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl glass hover:bg-white/10 text-[var(--text-primary)] font-semibold text-sm border border-[var(--border)] hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Compass className="w-4 h-4" />
            Explore Anime
          </Link>
          <Link
            href="/recommendations"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl glass hover:bg-white/10 text-[var(--text-primary)] font-semibold text-sm border border-[var(--border)] hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Sparkles className="w-4 h-4" />
            AI Recommendations
          </Link>
        </div>
      </div>
    </div>
  );
}
