"use client";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Filter, X, ChevronDown, SlidersHorizontal } from "lucide-react";
import { animeApi, AnimeCard, SearchResult } from "@/lib/api";
import { AnimeCardComponent } from "@/components/ui/AnimeCard";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { trackSearch } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import useSWR from "swr";

const GENRES = [
  "Action", "Adventure", "Comedy", "Drama", "Fantasy", "Horror",
  "Mystery", "Romance", "Sci-Fi", "Slice of Life", "Sports",
  "Supernatural", "Thriller", "Psychological", "Mecha", "Music",
  "School", "Shounen", "Seinen", "Isekai",
];

const TYPES = ["TV", "Movie", "OVA", "ONA", "Special"];
const STATUSES = ["Finished Airing", "Currently Airing", "Not yet aired"];
const CURRENT_YEAR = new Date().getFullYear();

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [selectedGenre, setSelectedGenre] = useState(searchParams.get("genre") || "");
  const [selectedType, setSelectedType] = useState(searchParams.get("type") || "");
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get("status") || "");
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "");
  const [minRating, setMinRating] = useState(0);
  const [year, setYear] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Sync filters when URL query params change (e.g. clicking Footer/Navbar links)
  useEffect(() => {
    const qParam = searchParams.get("q") || "";
    setQuery(qParam);
    setDebouncedQuery(qParam);
    setSelectedGenre(searchParams.get("genre") || "");
    setSelectedType(searchParams.get("type") || "");
    setSelectedStatus(searchParams.get("status") || "");
    setSortBy(searchParams.get("sort") || "");
    setPage(1);
  }, [searchParams]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  // Build SWR key
  const swrKey = JSON.stringify({
    q: debouncedQuery,
    genre: selectedGenre,
    type: selectedType,
    status: selectedStatus,
    sort_by: sortBy,
    min_rating: minRating,
    year,
    page,
  });

  const { data, isLoading } = useSWR<SearchResult>(
    swrKey,
    async () => {
      const result = await animeApi.search({
        q: debouncedQuery,
        genre: selectedGenre || undefined,
        type: selectedType || undefined,
        status: selectedStatus || undefined,
        sort_by: sortBy || undefined,
        min_rating: minRating,
        year,
        page,
        page_size: 24,
      });
      if (debouncedQuery) {
        trackSearch(debouncedQuery, { genre: selectedGenre, type: selectedType }, result.total);
      }
      return result;
    },
    { revalidateOnFocus: false, keepPreviousData: true }
  );

  const clearFilters = () => {
    setSelectedGenre("");
    setSelectedType("");
    setSelectedStatus("");
    setMinRating(0);
    setYear(undefined);
    setPage(1);
  };

  const hasFilters = selectedGenre || selectedType || selectedStatus || minRating > 0 || year;
  const total = data?.total ?? 0;

  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">

        {/* Search header */}
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold gradient-text mb-2">Discover Anime</h1>
          <p className="text-text-muted">Search through 24,000+ anime titles</p>
        </div>

        {/* Search bar */}
        <div className="flex gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={20} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, genre, synopsis..."
              className="w-full bg-dark-card border border-dark-border rounded-2xl pl-12 pr-12 py-4 text-text-primary placeholder:text-text-muted focus:border-primary-500 transition-colors text-base"
              autoFocus
            />
            {query && (
              <button onClick={() => setQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors">
                <X size={18} />
              </button>
            )}
          </div>
          <button
            onClick={() => setFiltersOpen(!filtersOpen)}
            className={cn(
              "flex items-center gap-2 px-5 py-4 rounded-2xl border font-semibold transition-all",
              filtersOpen || hasFilters
                ? "bg-primary-500/20 border-primary-500 text-primary-400"
                : "glass border-dark-border text-text-secondary hover:text-text-primary"
            )}
          >
            <SlidersHorizontal size={18} />
            <span className="hidden sm:inline">Filters</span>
            {hasFilters && <span className="w-2 h-2 rounded-full bg-primary-500" />}
          </button>
        </div>

        {/* Filters panel */}
        <AnimatePresence>
          {filtersOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="glass rounded-3xl border border-dark-border p-6 mb-6 overflow-hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Genre */}
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wide">Genre</label>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                    {GENRES.map((g) => (
                      <button key={g}
                        onClick={() => { setSelectedGenre(selectedGenre === g ? "" : g); setPage(1); }}
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-medium transition-all",
                          selectedGenre === g
                            ? "bg-primary-500 text-white"
                            : "glass border border-dark-border text-text-muted hover:text-text-primary"
                        )}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Type */}
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wide">Type</label>
                  <div className="flex flex-wrap gap-1.5">
                    {TYPES.map((t) => (
                      <button key={t}
                        onClick={() => { setSelectedType(selectedType === t ? "" : t); setPage(1); }}
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-medium transition-all",
                          selectedType === t
                            ? "bg-secondary-600 text-white"
                            : "glass border border-dark-border text-text-muted hover:text-text-primary"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rating slider */}
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wide">
                    Min Rating: <span className="text-primary-400">{minRating > 0 ? `★ ${minRating}+` : "Any"}</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={9}
                    step={0.5}
                    value={minRating}
                    onChange={(e) => { setMinRating(Number(e.target.value)); setPage(1); }}
                    className="w-full accent-primary-500"
                  />
                  <div className="flex justify-between text-xs text-text-muted mt-1">
                    <span>Any</span><span>★ 9+</span>
                  </div>
                </div>

                {/* Year */}
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wide">Year</label>
                  <select
                    value={year || ""}
                    onChange={(e) => { setYear(e.target.value ? Number(e.target.value) : undefined); setPage(1); }}
                    className="w-full bg-dark-200 border border-dark-border rounded-xl px-3 py-2 text-sm text-text-primary"
                  >
                    <option value="">Any Year</option>
                    {Array.from({ length: 35 }, (_, i) => CURRENT_YEAR - i).map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              {hasFilters && (
                <div className="mt-4 pt-4 border-t border-dark-border flex items-center justify-between">
                  <span className="text-xs text-text-muted">
                    {hasFilters ? "Filters active" : "No filters"}
                  </span>
                  <button onClick={clearFilters}
                    className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">
                    <X size={12} /> Clear all
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results info */}
        {(debouncedQuery || hasFilters) && (
          <div className="flex items-center gap-3 mb-6">
            <p className="text-text-muted text-sm">
              {isLoading ? "Searching..." : `${total.toLocaleString()} result${total !== 1 ? "s" : ""}`}
              {debouncedQuery && <span className="text-text-secondary"> for "<em>{debouncedQuery}</em>"</span>}
            </p>
          </div>
        )}

        {/* Results grid */}
        {!isLoading && data?.results.length === 0 && (
          <div className="text-center py-24">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="font-display text-xl font-semibold text-text-secondary mb-2">No results found</h3>
            <p className="text-text-muted">Try relaxing your filters or using different search terms.</p>
          </div>
        )}

        <div className="anime-grid">
          {isLoading
            ? Array.from({ length: 24 }).map((_, i) => <SkeletonCard key={i} />)
            : data?.results.map((anime, i) => (
                <AnimeCardComponent key={anime.anime_id} anime={anime} index={i} />
              ))
          }
        </div>

        {/* Pagination */}
        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-12">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-5 py-2.5 rounded-xl glass border border-dark-border text-text-secondary disabled:opacity-40 hover:text-text-primary transition-all"
            >
              Previous
            </button>
            <span className="text-text-muted text-sm">
              Page {page} of {data.total_pages}
            </span>
            <button
              onClick={() => setPage(Math.min(data.total_pages, page + 1))}
              disabled={page === data.total_pages}
              className="px-5 py-2.5 rounded-xl glass border border-dark-border text-text-secondary disabled:opacity-40 hover:text-text-primary transition-all"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-24 flex items-center justify-center"><div className="text-text-muted">Loading...</div></div>}>
      <SearchContent />
    </Suspense>
  );
}
