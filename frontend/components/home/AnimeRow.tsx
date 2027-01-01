"use client";
import { useRef } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimeCard as AnimeCardType, RecommendationCard } from "@/lib/api";
import { AnimeCardComponent } from "@/components/ui/AnimeCard";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

interface AnimeRowProps {
  title: string;
  emoji?: string;
  anime: (AnimeCardType | RecommendationCard)[];
  isLoading?: boolean;
  seedId?: number | null;
  showExplanations?: boolean;
  accentColor?: "primary" | "secondary" | "cyan";
}

export function AnimeRow({
  title,
  emoji,
  anime,
  isLoading = false,
  seedId = null,
  showExplanations = false,
  accentColor = "primary",
}: AnimeRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: "left" | "right") => {
    if (!rowRef.current) return;
    const by = rowRef.current.clientWidth * 0.75;
    rowRef.current.scrollBy({ left: dir === "left" ? -by : by, behavior: "smooth" });
  };

  const accentClasses = {
    primary: "text-primary-500",
    secondary: "text-secondary-400",
    cyan: "text-accent-cyan",
  };

  if (!isLoading && anime.length === 0) return null;

  return (
    <section className="relative group/row">
      {/* Section header */}
      <div className="flex items-center justify-between mb-5">
        <motion.h2
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="font-display text-xl font-bold text-text-primary flex items-center gap-2"
        >
          {emoji && <span className="text-2xl">{emoji}</span>}
          <span className={cn("gradient-text", accentClasses[accentColor])}>{title}</span>
        </motion.h2>

        {/* Scroll arrows */}
        <div className="flex items-center gap-2 opacity-0 group-hover/row:opacity-100 transition-opacity">
          <button
            onClick={() => scroll("left")}
            className="p-1.5 rounded-lg glass text-text-secondary hover:text-text-primary transition-all"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-1.5 rounded-lg glass text-text-secondary hover:text-text-primary transition-all"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Scroll container */}
      <div
        ref={rowRef}
        className="scroll-row"
      >
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-[160px] sm:w-[180px] lg:w-[200px]">
                <SkeletonCard />
              </div>
            ))
          : anime.slice(0, 12).map((a, i) => (
              <div key={a.anime_id} className="w-[160px] sm:w-[180px] lg:w-[200px]">
                <AnimeCardComponent
                  anime={a}
                  index={i}
                  seedId={seedId}
                  showExplanation={showExplanations}
                />
              </div>
            ))}
      </div>
    </section>
  );
}
