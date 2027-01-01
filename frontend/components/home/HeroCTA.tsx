"use client";
import React from "react";
import Link from "next/link";
import { Sparkles, Bot, Zap, ArrowRight, Star, ShieldCheck, Flame } from "lucide-react";
import { motion } from "framer-motion";

export function HeroCTA() {
  return (
    <div className="relative overflow-hidden rounded-3xl glass border border-[var(--primary)]/20 p-6 sm:p-10 mb-8 bg-gradient-to-br from-[var(--bg-card)] via-[var(--bg-card)] to-[var(--primary-glow)] shadow-2xl">
      {/* Glow effects */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-[var(--primary)]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-3xl space-y-6">
        {/* Response Time & Reliability Promise (#8) */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <Zap className="w-3 h-3 text-emerald-400" />
            &lt; 45ms ML Latency
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            <ShieldCheck className="w-3 h-3" />
            99.9% Uptime SLA
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
            <Flame className="w-3 h-3" />
            24,000+ Titles
          </span>
        </div>

        {/* Catchy Title */}
        <div className="space-y-2">
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[var(--text-primary)] tracking-tight leading-tight">
            Stop Scrolling. Find Your Next Obsession in{" "}
            <span className="bg-gradient-to-r from-[var(--primary)] via-pink-400 to-cyan-400 bg-clip-text text-transparent">
              Seconds
            </span>
            .
          </h1>
          <p className="text-xs sm:text-base text-[var(--text-muted)] max-w-2xl leading-relaxed">
            Powered by Hybrid Machine Learning & Explainable AI. Enter your favorite anime or current mood, and get mathematically calibrated recommendations with transparent match explanations.
          </p>
        </div>

        {/* Primary High-Converting CTAs (#2 Above the Fold) */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/recommendations"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white font-bold text-sm shadow-xl shadow-[var(--primary)]/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Recommendations</span>
            <ArrowRight className="w-4 h-4 ml-0.5" />
          </Link>

          <Link
            href="/chat"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl glass hover:bg-white/10 text-[var(--text-primary)] font-bold text-sm border border-[var(--border)] hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Bot className="w-4 h-4 text-cyan-400" />
            <span>Ask Anime Sensei (AI)</span>
          </Link>

          <Link
            href="/explore"
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl text-[var(--text-muted)] hover:text-[var(--text-primary)] font-semibold text-xs transition-colors"
          >
            <span>Browse 24k Catalog</span>
          </Link>
        </div>

        {/* Community Proof / Mini Testimonials (#15) */}
        <div className="flex items-center gap-4 pt-2 border-t border-[var(--border)]/40 text-xs text-[var(--text-muted)]">
          <div className="flex -space-x-2">
            {["#e91e63", "#7c3aed", "#06b6d4", "#f59e0b"].map((c, i) => (
              <div
                key={i}
                className="w-6 h-6 rounded-full border-2 border-[var(--bg-card)] flex items-center justify-center text-[9px] font-bold text-white shadow-sm"
                style={{ background: c }}
              >
                ★
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3 h-3 fill-amber-400" />
              ))}
            </div>
            <span className="text-[var(--text-secondary)] font-medium">
              4.9/5 from 1,200+ Otaku Taste Ratings
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
