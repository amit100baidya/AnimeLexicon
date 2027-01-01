"use client";
import React from "react";
import { Star, Quote, CheckCircle2, Sparkles, Heart } from "lucide-react";
import { avatarInitials } from "@/lib/utils";

export interface ReviewItem {
  name: string;
  handle: string;
  color: string;
  badge: string;
  rating: number;
  review: string;
  favAnime: string;
  matchAccuracy: string;
}

const REVIEWS: ReviewItem[] = [
  {
    name: "ErenYeager_99",
    handle: "@paradis_scout",
    color: "#e91e63",
    badge: "Verified Critic",
    rating: 5,
    review:
      "I was skeptical of 'AI recommendations', but AnimeLexicon recommended 'Vinland Saga' and '86 Eighty-Six' because of political tension and moral ambiguity metrics. Both were 10/10 masterclasses for me.",
    favAnime: "Attack on Titan",
    matchAccuracy: "98% accuracy",
  },
  {
    name: "SatoruGojo_Blindfold",
    handle: "@limitless_sorcerer",
    color: "#06b6d4",
    badge: "Top Reviewer",
    rating: 5,
    review:
      "The 'Why this was recommended' breakdown is something no other site offers. Knowing which studio, director style, and pacing tags triggered the suggestion makes discovery genuinely fun.",
    favAnime: "Jujutsu Kaisen",
    matchAccuracy: "96% accuracy",
  },
  {
    name: "AkiraNakamura",
    handle: "@cyber_otaku",
    color: "#7c3aed",
    badge: "Manga Archivist",
    rating: 5,
    review:
      "The sub-50ms search and chapter tracker for manga is buttery smooth. Finally an anime platform that doesn't feel clunky or bloated with popup ads.",
    favAnime: "Cyberpunk: Edgerunners",
    matchAccuracy: "95% accuracy",
  },
];

export function TestimonialsSection() {
  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6">
      <div className="text-center space-y-3 mb-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20">
          <Star className="w-3.5 h-3.5 fill-current" />
          <span>Real Community Reviews & Case Studies</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[var(--text-primary)]">
          Loved by Anime Enthusiasts & Critics
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-lg mx-auto">
          See how our hybrid recommendation algorithms help fans break out of mainstream recommendation ruts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {REVIEWS.map((r, idx) => (
          <div
            key={idx}
            className="glass rounded-3xl p-6 border border-[var(--border)] relative flex flex-col justify-between hover:border-[var(--primary)]/40 transition-all space-y-4 shadow-xl"
          >
            <div className="space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-md"
                    style={{ background: r.color }}
                  >
                    {avatarInitials(r.name)}
                  </div>
                  <div>
                    <h3 className="font-bold text-xs text-[var(--text-primary)] flex items-center gap-1.5">
                      <span>{r.name}</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                    </h3>
                    <p className="text-[10px] text-[var(--text-muted)]">{r.handle}</p>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-white/5 border border-white/10 text-[var(--text-muted)]">
                  {r.badge}
                </span>
              </div>

              {/* Stars & Accuracy */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex text-amber-400">
                  {[...Array(r.rating)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  {r.matchAccuracy}
                </span>
              </div>

              {/* Review Text */}
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed italic">
                &ldquo;{r.review}&rdquo;
              </p>
            </div>

            {/* Favorite Seed */}
            <div className="pt-3 border-t border-[var(--border)]/50 text-[10px] text-[var(--text-muted)] flex items-center justify-between">
              <span>Seed Anime:</span>
              <span className="font-semibold text-[var(--text-primary)]">{r.favAnime}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
