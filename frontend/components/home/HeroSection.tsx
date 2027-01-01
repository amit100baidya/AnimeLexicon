"use client";
import { useRef } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Play, Plus, Star, Clock, Tv } from "lucide-react";
import { AnimeDetail } from "@/lib/api";
import { formatScore, genreShort, formatEpisodes, truncate } from "@/lib/utils";

interface HeroSectionProps {
  hero: AnimeDetail | null;
}

export function HeroSection({ hero }: HeroSectionProps) {
  if (!hero) {
    return (
      <div className="relative min-h-[85vh] hero-bg flex items-center">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="text-6xl animate-float">🎌</div>
            <p className="text-text-muted">Loading featured anime...</p>
          </div>
        </div>
      </div>
    );
  }

  const genres = genreShort(hero.genres, 3);
  const synopsis = truncate(hero.synopsis || "", 200);

  return (
    <section className="relative min-h-[85vh] flex items-end overflow-hidden">
      {/* Background image */}
      {hero.image_url ? (
        <>
          <div className="absolute inset-0">
            <Image
              src={hero.image_url}
              alt={hero.name}
              fill
              className="object-cover object-top"
              priority
              sizes="100vw"
            />
          </div>
          {/* Multi-layer gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-dark via-dark/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark/40 to-transparent" />
        </>
      ) : (
        <div className="absolute inset-0 hero-bg">
          {/* Animated background orbs */}
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-secondary-600/20 rounded-full blur-3xl animate-float" />
          <div className="absolute top-1/2 right-1/4 w-80 h-80 bg-primary-600/15 rounded-full blur-3xl animate-float" style={{ animationDelay: "2s" }} />
          <div className="absolute bottom-1/4 left-1/2 w-48 h-48 bg-accent-cyan/10 rounded-full blur-3xl animate-float" style={{ animationDelay: "4s" }} />
          <div className="absolute inset-0 bg-gradient-to-t from-dark via-transparent to-transparent" />
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 w-full">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-2xl"
        >
          {/* Badge */}
          <div className="flex items-center gap-3 mb-4">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary-gradient text-white shadow-primary-glow">
              ★ FEATURED
            </span>
            {hero.status?.toLowerCase().includes("airing") && (
              <span className="px-3 py-1 rounded-full text-xs font-bold badge-live text-white">
                AIRING NOW
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-4 leading-tight">
            {hero.name}
          </h1>

          {/* Meta */}
          <div className="flex items-center flex-wrap gap-4 mb-5 text-sm">
            {hero.score && (
              <span className="flex items-center gap-1.5 text-accent-amber font-semibold">
                <Star size={16} fill="currentColor" />
                {formatScore(hero.score)} / 10
              </span>
            )}
            {hero.episodes && (
              <span className="flex items-center gap-1.5 text-text-secondary">
                <Clock size={14} />
                {formatEpisodes(hero.episodes)}
              </span>
            )}
            {hero.type && (
              <span className="flex items-center gap-1.5 text-text-secondary">
                <Tv size={14} />
                {hero.type}
              </span>
            )}
            {genres && <span className="text-text-secondary">{genres}</span>}
          </div>

          {/* Synopsis */}
          {synopsis && (
            <p className="text-text-secondary text-base leading-relaxed mb-8 max-w-xl">
              {synopsis}
              {(hero.synopsis?.length || 0) > 200 && "…"}
            </p>
          )}

          {/* CTA Buttons */}
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/anime/${hero.anime_id}`}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold bg-primary-gradient text-white shadow-primary-glow hover:shadow-lg hover:scale-105 transition-all"
            >
              <Play size={18} fill="currentColor" />
              View Details
            </Link>
            <button className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold glass text-text-primary hover:bg-dark-200 transition-all">
              <Plus size={18} />
              Add to List
            </button>
          </div>
        </motion.div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-dark to-transparent" />
    </section>
  );
}
