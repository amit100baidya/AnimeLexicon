"use client";
import { useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Star, BookmarkPlus, BookmarkCheck, Heart, HeartHandshake, Sparkles } from "lucide-react";
import { AnimeCard as AnimeCardType, RecommendationCard } from "@/lib/api";
import { formatScore, scoreColor, genreShort, truncate, cn, formatEpisodes } from "@/lib/utils";
import { trackWatchlistAdd, trackRecommendationClick } from "@/lib/analytics";
import { useAuth } from "@/lib/auth";
import toast from "react-hot-toast";

const PLACEHOLDER_ICONS = ["⚔️", "🌸", "🔥", "🧠", "🌊", "💀", "🤖", "👊", "🗡️", "🌌", "⭐", "🎌"];

interface AnimeCardProps {
  anime: AnimeCardType | RecommendationCard;
  index?: number;
  seedId?: number | null;
  showExplanation?: boolean;
  variant?: "default" | "compact" | "wide";
}

function isRecommendation(a: AnimeCardType | RecommendationCard): a is RecommendationCard {
  return "match_pct" in a && !!a.match_pct;
}

export function AnimeCardComponent({
  anime,
  index = 0,
  seedId = null,
  showExplanation = true,
  variant = "default",
}: AnimeCardProps) {
  const { token, user } = useAuth();
  const router = useRouter();
  const [inWatchlist, setInWatchlist] = useState(false);
  const [inFav, setInFav] = useState(false);
  const [imgError, setImgError] = useState(false);

  const isRec = isRecommendation(anime);
  const placeholderIcon = PLACEHOLDER_ICONS[anime.anime_id % PLACEHOLDER_ICONS.length];

  const handleWatchlistToggle = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!token || !user) {
        toast.error("Sign in to save anime to your watchlist!");
        router.push(`/login?next=/anime/${anime.anime_id}`);
        return;
      }
      const newState = !inWatchlist;
      setInWatchlist(newState);
      const { userApi } = await import("@/lib/api");
      if (newState) {
        trackWatchlistAdd(anime.anime_id, anime.name, "card");
        try {
          await userApi.addToWatchlist(
            {
              anime_id: anime.anime_id,
              anime_name: anime.name,
              status: "planned",
              score: anime.score ?? null,
              genres: anime.genres ?? null,
              image_url: anime.image_url ?? null,
              anime_type: anime.type ?? null,
              members_count: anime.members ?? null,
            },
            token
          );
          toast.success(`Saved "${truncate(anime.name, 25)}" to your Watchlist`);
        } catch (err: any) {
          setInWatchlist(false);
          toast.error(err?.message || "Failed to save to watchlist");
        }
      } else {
        try {
          await userApi.removeFromWatchlist(anime.anime_id, token);
          toast("Removed from list");
        } catch {
          setInWatchlist(true);
          toast.error("Failed to remove from list");
        }
      }
    },
    [token, user, router, inWatchlist, anime]
  );

  const handleRecClick = useCallback(() => {
    if (isRec) {
      trackRecommendationClick(
        anime.anime_id,
        anime.name,
        seedId,
        index,
        (anime as RecommendationCard).explanation
      );
    }
  }, [anime, seedId, index, isRec]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.4) }}
    >
      <Link href={`/anime/${anime.anime_id}`} onClick={handleRecClick}>
        <div className="group relative bg-dark-card rounded-2xl overflow-hidden card-hover-glow border border-dark-border hover:border-primary-500/40 transition-all">
          {/* Poster */}
          <div className="relative aspect-[2/3] overflow-hidden bg-dark-200">
            {anime.image_url && !imgError ? (
              <Image
                src={anime.image_url}
                alt={anime.name ? `${anime.name} anime poster` : "Anime poster"}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-110"
                sizes="(max-width: 640px) 160px, (max-width: 1024px) 180px, 200px"
                onError={() => setImgError(true)}
                loading="lazy"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-4xl bg-gradient-to-b from-dark-300 to-dark-200">
                {placeholderIcon}
              </div>
            )}

            {/* Gradient overlay */}
            <div className="absolute inset-0 card-overlay opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            {/* Quick actions overlay */}
            <div className="absolute inset-0 flex items-end justify-between p-3 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
              <button
                onClick={handleWatchlistToggle}
                className={cn(
                  "p-2 rounded-xl backdrop-blur-sm transition-all",
                  inWatchlist
                    ? "bg-primary-500 text-white"
                    : "bg-dark/80 text-text-secondary hover:bg-primary-500 hover:text-white"
                )}
              >
                {inWatchlist ? <BookmarkCheck size={16} /> : <BookmarkPlus size={16} />}
              </button>
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setInFav(!inFav); }}
                className={cn(
                  "p-2 rounded-xl backdrop-blur-sm transition-all",
                  inFav ? "bg-red-500 text-white" : "bg-dark/80 text-text-secondary hover:bg-red-500 hover:text-white"
                )}
              >
                <Heart size={16} fill={inFav ? "currentColor" : "none"} />
              </button>
            </div>

            {/* Match percentage badge */}
            {isRec && (anime as RecommendationCard).match_pct && (
              <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-xs font-bold bg-primary-gradient text-white shadow-primary-glow">
                <Sparkles size={10} className="inline mr-0.5" />
                {(anime as RecommendationCard).match_pct}
              </div>
            )}

            {/* Airing badge */}
            {anime.status?.toLowerCase().includes("airing") && (
              <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-bold badge-live text-white">
                LIVE
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-3">
            <h3 className="text-sm font-semibold text-text-primary leading-tight mb-1 line-clamp-2">
              {anime.name}
            </h3>

            <div className="flex items-center gap-2 mb-1.5">
              {anime.score && (
                <span className={cn("text-xs font-bold flex items-center gap-0.5", scoreColor(anime.score))}>
                  <Star size={10} fill="currentColor" />
                  {formatScore(anime.score)}
                </span>
              )}
              {anime.episodes && (
                <span className="text-xs text-text-muted">{formatEpisodes(anime.episodes)}</span>
              )}
            </div>

            <p className="text-xs text-text-muted line-clamp-1">
              {genreShort(anime.genres, 2)}
            </p>

            {/* Recommendation explanation */}
            {showExplanation && isRec && (anime as RecommendationCard).explanation && (
              <div className="mt-2 pt-2 border-t border-dark-border">
                <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                  <Sparkles size={9} className="inline mr-1 text-primary-400" />
                  {(anime as RecommendationCard).explanation}
                </p>
              </div>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
