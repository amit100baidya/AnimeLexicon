"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Star, Clock, Tv, Users, BookmarkPlus, BookmarkCheck, Heart,
  Sparkles, ChevronRight, Play, BarChart2
} from "lucide-react";
import { AnimeDetail, RecommendationCard, recommendApi } from "@/lib/api";
import { AnimeCardComponent } from "@/components/ui/AnimeCard";
import { RecommendationExplanation } from "@/components/ui/RecommendationExplanation";
import { formatScore, scoreColor, formatEpisodes, formatMembers, cn } from "@/lib/utils";
import { trackAnimeView, trackWatchlistAdd } from "@/lib/analytics";
import { useAuth } from "@/lib/auth";
import toast from "react-hot-toast";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

interface Props {
  anime: AnimeDetail;
}

export function AnimeDetailClient({ anime }: Props) {
  const { token, user } = useAuth();
  const router = useRouter();
  const [inWatchlist, setInWatchlist] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationCard[]>([]);
  const [recsLoading, setRecsLoading] = useState(true);

  // Track page view
  useEffect(() => {
    trackAnimeView(anime.anime_id, anime.name, "direct");
  }, [anime.anime_id, anime.name]);

  // Load initial watchlist & rating state for signed-in user
  useEffect(() => {
    if (!token) {
      setInWatchlist(false);
      setUserRating(null);
      return;
    }
    let active = true;
    import("@/lib/api").then(({ userApi }) => {
      userApi
        .getWatchlist(token)
        .then((list) => {
          if (active) setInWatchlist(list.some((e) => e.anime_id === anime.anime_id));
        })
        .catch(() => {});
      userApi
        .getRatings(token)
        .then((ratings) => {
          if (!active) return;
          const match = ratings.find((r) => r.anime_id === anime.anime_id);
          setUserRating(match ? match.rating : null);
        })
        .catch(() => {});
    });
    return () => {
      active = false;
    };
  }, [token, anime.anime_id]);

  // Load similar anime recommendations
  useEffect(() => {
    setRecsLoading(true);
    recommendApi.similar({ title: anime.name, n: 12 })
      .then((r) => setRecommendations(r.results))
      .catch(() => setRecommendations(anime.related_anime as RecommendationCard[]))
      .finally(() => setRecsLoading(false));
  }, [anime.name, anime.anime_id]);

  const handleWatchlistToggle = async () => {
    if (!token || !user) {
      toast.error("Sign in to save anime to your synced watchlist!");
      router.push(`/login?next=/anime/${anime.anime_id}`);
      return;
    }
    const newState = !inWatchlist;
    setInWatchlist(newState);
    const { userApi } = await import("@/lib/api");
    if (newState) {
      trackWatchlistAdd(anime.anime_id, anime.name, "detail");
      const yearMatch = anime.aired ? anime.aired.match(/\b(19|20)\d{2}\b/) : null;
      const airedYear = yearMatch ? Number(yearMatch[0]) : null;
      userApi
        .addToWatchlist(
          {
            anime_id: anime.anime_id,
            anime_name: anime.name,
            status: "planned",
            score: anime.score ?? null,
            genres: anime.genres ?? null,
            image_url: anime.image_url ?? null,
            anime_type: anime.type ?? null,
            aired_year: airedYear,
            members_count: anime.members ?? null,
          },
          token
        )
        .then(() => toast.success("Added to your synced watchlist!"))
        .catch(() => {
          setInWatchlist(false);
          toast.error("Failed to save to watchlist");
        });
    } else {
      userApi
        .removeFromWatchlist(anime.anime_id, token)
        .then(() => toast("Removed from list"))
        .catch(() => {
          setInWatchlist(true);
          toast.error("Failed to remove from watchlist");
        });
    }
  };

  const handleRate = async (rating: number) => {
    if (!token || !user) {
      toast.error("Sign in to rate anime!");
      router.push(`/login?next=/anime/${anime.anime_id}`);
      return;
    }
    setUserRating(rating);
    const { userApi, analyticsApi } = await import("@/lib/api");
    try {
      await userApi.rateAnime(anime.anime_id, rating, token, anime.name);
      toast.success(`Rated ${rating}/10!`);
      analyticsApi.logEvent("rating", { anime_id: anime.anime_id, anime_name: anime.name, rating }, token);
    } catch {
      toast.error("Failed to save rating");
    }
  };

  const genres = anime.genre_list?.length ? anime.genre_list : (anime.genres?.split(",").map(g => g.trim()).filter(Boolean) ?? []);

  return (
    <div className="min-h-screen">
      {/* ── Hero backdrop ───────────────────────────────────────────────── */}
      <div className="relative h-[60vh] min-h-[400px] overflow-hidden">
        {anime.image_url ? (
          <>
            <Image src={anime.image_url} alt={anime.name} fill className="object-cover object-top blur-sm scale-105" sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark/70 to-dark/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-dark/80 to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 hero-bg" />
        )}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-dark to-transparent" />
      </div>

      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 -mt-32 md:-mt-48 relative z-10 pb-16 space-y-4">
        {/* Breadcrumb Navigation (#5) */}
        <div className="glass px-4 py-1.5 rounded-2xl border border-white/10 w-fit max-w-full overflow-x-auto backdrop-blur-md">
          <Breadcrumbs
            items={[
              { label: "Explore", href: "/explore" },
              { label: anime.type || "Anime", href: `/explore?type=${anime.type || "TV"}` },
              { label: anime.name },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">

          {/* Left: Poster + actions */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="md:col-span-1"
          >
            {/* Poster */}
            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-card-hover mb-4">
              {anime.image_url ? (
                <Image src={anime.image_url} alt={anime.name} fill className="object-cover" sizes="300px" />
              ) : (
                <div className="absolute inset-0 bg-dark-200 flex items-center justify-center text-6xl">🎌</div>
              )}
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <button
                onClick={handleWatchlistToggle}
                className={cn(
                  "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all",
                  inWatchlist
                    ? "bg-primary-500/20 border border-primary-500 text-primary-400"
                    : "bg-primary-gradient text-white shadow-primary-glow hover:shadow-lg hover:scale-105"
                )}
              >
                {inWatchlist ? <BookmarkCheck size={18} /> : <BookmarkPlus size={18} />}
                {inWatchlist ? "In Your List" : "Add to List"}
              </button>

              {/* Star rating */}
              <div className="glass rounded-xl p-4 border border-dark-border">
                <p className="text-xs text-text-muted mb-2 text-center">Your Rating</p>
                <div className="flex flex-wrap justify-center gap-1">
                  {[1,2,3,4,5,6,7,8,9,10].map((n) => (
                    <button
                      key={n}
                      onClick={() => handleRate(n)}
                      onMouseEnter={() => setHoverRating(n)}
                      onMouseLeave={() => setHoverRating(null)}
                      className={cn(
                        "text-lg transition-all",
                        (hoverRating || userRating || 0) >= n ? "text-accent-amber scale-110" : "text-text-muted"
                      )}
                    >
                      ★
                    </button>
                  ))}
                </div>
                {(hoverRating || userRating) && (
                  <p className="text-center text-xs text-accent-amber mt-1 font-semibold">
                    {hoverRating || userRating}/10
                  </p>
                )}
              </div>
            </div>

            {/* Meta info */}
            <div className="mt-4 glass rounded-2xl border border-dark-border divide-y divide-dark-border text-sm">
              {[
                ["Type", anime.type],
                ["Episodes", anime.episodes ? formatEpisodes(anime.episodes) : null],
                ["Status", anime.status],
                ["Studios", anime.studios],
                ["Source", anime.source],
                ["Rating", anime.rating],
                ["Members", anime.members ? formatMembers(anime.members) : null],
              ].filter(([, v]) => v).map(([label, value]) => (
                <div key={label as string} className="px-4 py-3 flex items-start justify-between gap-2">
                  <span className="text-text-muted shrink-0">{label}</span>
                  <span className="text-text-primary text-right">{value}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right: Details */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="md:col-span-2"
          >
            {/* Title */}
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-text-primary mb-2 leading-tight">
              {anime.name}
            </h1>
            {anime.english_name && anime.english_name !== anime.name && (
              <p className="text-text-muted text-lg mb-3">{anime.english_name}</p>
            )}

            {/* Score + meta */}
            <div className="flex items-center flex-wrap gap-5 mb-6">
              {anime.score && (
                <div className="flex items-center gap-2">
                  <div className={cn("text-3xl font-bold", scoreColor(anime.score))}>{formatScore(anime.score)}</div>
                  <div className="text-left">
                    <div className="flex">{[1,2,3,4,5].map(n => <Star key={n} size={12} fill={anime.score! >= n*2 ? "currentColor" : "none"} className="text-accent-amber" />)}</div>
                    <div className="text-xs text-text-muted">{formatMembers(anime.members)} members</div>
                  </div>
                </div>
              )}
              {anime.premiered && <span className="text-text-secondary text-sm">{anime.premiered}</span>}
            </div>

            {/* Genres */}
            {genres.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {genres.map((g) => (
                  <Link key={g} href={`/search?genre=${encodeURIComponent(g)}`}
                    className="px-3 py-1 rounded-full text-xs font-semibold glass border border-dark-border text-text-secondary hover:text-primary-400 hover:border-primary-500/40 transition-all">
                    {g}
                  </Link>
                ))}
              </div>
            )}

            {/* Synopsis */}
            {anime.synopsis && (
              <div className="mb-6">
                <h2 className="font-semibold text-text-secondary text-sm uppercase tracking-wide mb-3">Synopsis</h2>
                <p className="text-text-secondary leading-relaxed">{anime.synopsis}</p>
              </div>
            )}

            {/* Related anime (franchise seasons, prequels, movies, OVAs, specials) */}
            {anime.related_anime && anime.related_anime.length > 0 && (
              <div className="mb-6">
                <h2 className="font-semibold text-text-secondary text-sm uppercase tracking-wide mb-3">Related</h2>
                <div className="flex gap-3 overflow-x-auto pb-2 scroll-row">
                  {anime.related_anime.slice(0, 12).map((r) => (
                    <div key={r.anime_id} className="w-32 shrink-0">
                      <Link href={`/anime/${r.anime_id}`}>
                        <div className="rounded-xl overflow-hidden group">
                          <div className="relative aspect-[2/3] bg-dark-200">
                            {r.image_url ? (
                              <Image src={r.image_url} alt={r.name} fill className="object-cover group-hover:scale-105 transition-transform" sizes="128px" />
                            ) : (
                              <div className="absolute inset-0 flex items-center justify-center text-2xl">🎌</div>
                            )}
                            {r.relation && (
                              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-black/75 text-white backdrop-blur-sm border border-white/15">
                                {r.relation}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-text-muted mt-1 line-clamp-2 group-hover:text-text-primary transition-colors">{r.name}</p>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* ── Recommendations section ──────────────────────────────────── */}
        <div className="mt-14">
          <div className="flex items-center gap-3 mb-6">
            <Sparkles size={20} className="text-primary-400" />
            <h2 className="font-display text-2xl font-bold gradient-text">Similar Anime</h2>
            <span className="text-text-muted text-sm">AI-powered recommendations</span>
          </div>

          {recsLoading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="aspect-[2/3] shimmer rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="anime-grid">
              {recommendations.map((rec, i) => (
                <div key={rec.anime_id}>
                  <AnimeCardComponent anime={rec} index={i} seedId={anime.anime_id} showExplanation />
                  {i < 3 && <RecommendationExplanation rec={rec} seedName={anime.name} />}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
