/**
 * lib/api.ts
 * AnimeLexicon API Client
 * Calls the FastAPI backend first (NEXT_PUBLIC_API_URL) and falls back cleanly
 * to Kitsu REST / local storage when running frontend-only (e.g., Vercel without backend).
 */

const RAW_API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/$/, "");
const LOCAL_BACKEND_RE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i;

function getApiBase(): string {
  if (!RAW_API_BASE) return "";
  if (typeof window !== "undefined") {
    const isRemoteHost = !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
    // Never probe a visitor's localhost from a deployed HTTPS site (avoids Chrome Local Network Access prompt)
    if (isRemoteHost && LOCAL_BACKEND_RE.test(RAW_API_BASE)) {
      return "";
    }
  } else if (process.env.NODE_ENV === "production" && LOCAL_BACKEND_RE.test(RAW_API_BASE)) {
    return "";
  }
  return RAW_API_BASE;
}

class ApiHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null; timeoutMs?: number } = {}
): Promise<T | null> {
  const apiBase = getApiBase();
  if (!apiBase) return null;
  const { token, timeoutMs = 4500, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${apiBase}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.detail) detail = String(errJson.detail);
      } catch {}
      throw new ApiHttpError(res.status, detail);
    }
    return (await res.json()) as T;
  } catch (err) {
    // Re-throw explicit HTTP errors (400/401/404/etc.) so callers handle them accurately
    if (err instanceof ApiHttpError) throw err;
    // Network/timeout/CORS error (backend offline on Vercel-only deployment) -> trigger fallback
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ── Types ─────────────────────────────────────────────────────────────────────
export interface AnimeCard {
  anime_id: number;
  name: string;
  score: number | null;
  genres: string | null;
  genre_list: string[];
  type: string | null;
  episodes: number | null;
  status: string | null;
  image_url: string | null;
  banner_url?: string | null;
  members: number | null;
  studios?: string | null;
  relation?: string | null;
}

export interface RecommendationCard extends AnimeCard {
  match_pct: string | null;
  explanation: string | null;
  hybrid_score: number | null;
}

export interface AnimeDetail extends AnimeCard {
  synopsis: string | null;
  aired: string | null;
  premiered: string | null;
  rank: number | null;
  scored_by: number | null;
  source: string | null;
  rating: string | null;
  producers: string | null;
  english_name: string | null;
  other_name: string | null;
  duration_min: number | null;
  related_anime: AnimeCard[];
}

export interface HomeSections {
  hero: AnimeDetail | null;
  trending: AnimeCard[];
  popular: AnimeCard[];
  airing: AnimeCard[];
  hidden_gems: AnimeCard[];
  action: AnimeCard[];
  romance: AnimeCard[];
  mystery: AnimeCard[];
  psychological: AnimeCard[];
  sci_fi: AnimeCard[];
}

export interface SearchResult {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  results: AnimeCard[];
}

export interface SimilarResult {
  seed: string;
  results: RecommendationCard[];
  count: number;
}

export interface UserProfile {
  id: string;
  email?: string;
  username: string;
  avatar_color: string;
}

export interface Token {
  access_token: string;
  token_type: string;
  user_id: string;
  username: string;
}

import { getSupabase, isSupabaseConfigured } from "./supabase";

export interface WatchlistEntry {
  anime_id: number;
  anime_name: string;
  status: "watching" | "completed" | "planned";
  score?: number | null;
  genres?: string | null;
  image_url?: string | null;
  anime_type?: string | null;
  aired_year?: number | null;
  members_count?: number | null;
}

export interface AchievementItem {
  key: string;
  title: string;
  description: string;
  icon: string;
  tier: "common" | "rare" | "epic" | "legendary" | "mythic";
  category: string;
  target_value: number;
  points: number;
  is_hidden: boolean;
  unlocked: boolean;
  unlocked_at: string | null;
  current_progress: number;
  unlock_count: number;
  total_users: number;
  rarity_pct: number;
}

export interface MangaDetail {
  id: number;
  title: string;
  type: string;
  author: string;
  publisher: string;
  score: number;
  chapters: number;
  volumes: number;
  status: string;
  genres: string;
  anime_adaptation: string;
  synopsis: string;
  image_url?: string | null;
  chapters_list: { num: number; title: string; date: string; read: boolean }[];
}

export interface MangaCatalogResponse {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  results: MangaDetail[];
}

// ── Built-in Seed Dataset (High-Res Curated Fallback) ──────────────────────────
const CURATED_ANIME_SEEDS: AnimeCard[] = [
  {
    anime_id: 7442,
    name: "Attack on Titan",
    score: 8.9,
    genres: "Action, Dark Fantasy, Drama",
    genre_list: ["Action", "Dark Fantasy", "Drama"],
    type: "TV",
    episodes: 25,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/7442/large.jpg",
    members: 3500000,
    studios: "WIT Studio",
  },
  {
    anime_id: 45857,
    name: "Jujutsu Kaisen Season 2",
    score: 8.8,
    genres: "Action, Supernatural, Fantasy",
    genre_list: ["Action", "Supernatural", "Fantasy"],
    type: "TV",
    episodes: 23,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/45857/poster_image/large-1ebb56f346edda6bcde9cdffa9b89316.jpeg",
    members: 2200000,
    studios: "MAPPA",
  },
  {
    anime_id: 43248,
    name: "Cyberpunk: Edgerunners",
    score: 8.6,
    genres: "Action, Sci-Fi, Psychological",
    genre_list: ["Action", "Sci-Fi", "Psychological"],
    type: "ONA",
    episodes: 10,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/43248/poster_image/large-a9fe312b804fd8067d13c5ca4bef3ae6.jpeg",
    members: 1450000,
    studios: "Trigger",
  },
  {
    anime_id: 46474,
    name: "Frieren: Beyond Journey's End",
    score: 9.3,
    genres: "Adventure, Drama, Fantasy",
    genre_list: ["Adventure", "Drama", "Fantasy"],
    type: "TV",
    episodes: 28,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/46474/poster_image/large-ec9b98dd5fbf8f92532d1edb45f9e882.jpeg",
    members: 1800000,
    studios: "Madhouse",
  },
  {
    anime_id: 3936,
    name: "Fullmetal Alchemist: Brotherhood",
    score: 9.1,
    genres: "Action, Adventure, Fantasy",
    genre_list: ["Action", "Adventure", "Fantasy"],
    type: "TV",
    episodes: 64,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/3936/large.jpg",
    members: 3100000,
    studios: "Bones",
  },
  {
    anime_id: 12,
    name: "One Piece",
    score: 8.7,
    genres: "Action, Adventure, Comedy, Fantasy",
    genre_list: ["Action", "Adventure", "Comedy", "Fantasy"],
    type: "TV",
    episodes: 1100,
    status: "Currently Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/12/large.jpg",
    members: 2900000,
    studios: "Toei Animation",
  },
  {
    anime_id: 6448,
    name: "Hunter x Hunter (2011)",
    score: 9.0,
    genres: "Action, Adventure, Fantasy",
    genre_list: ["Action", "Adventure", "Fantasy"],
    type: "TV",
    episodes: 148,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/6448/large.jpg",
    members: 2600000,
    studios: "Madhouse",
  },
  {
    anime_id: 1376,
    name: "Death Note",
    score: 8.6,
    genres: "Psychological, Mystery, Supernatural, Thriller",
    genre_list: ["Psychological", "Mystery", "Supernatural", "Thriller"],
    type: "TV",
    episodes: 37,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/1376/large.jpg",
    members: 3700000,
    studios: "Madhouse",
  },
  {
    anime_id: 41370,
    name: "Demon Slayer: Kimetsu no Yaiba",
    score: 8.5,
    genres: "Action, Fantasy, Supernatural",
    genre_list: ["Action", "Fantasy", "Supernatural"],
    type: "TV",
    episodes: 26,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/41370/large.jpg",
    members: 2800000,
    studios: "ufotable",
  },
  {
    anime_id: 5646,
    name: "Steins;Gate",
    score: 9.1,
    genres: "Sci-Fi, Psychological, Thriller",
    genre_list: ["Sci-Fi", "Psychological", "Thriller"],
    type: "TV",
    episodes: 24,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/5646/large.jpg",
    members: 2400000,
    studios: "White Fox",
  },
  {
    anime_id: 43806,
    name: "Chainsaw Man",
    score: 8.5,
    genres: "Action, Dark Fantasy, Supernatural",
    genre_list: ["Action", "Dark Fantasy", "Supernatural"],
    type: "TV",
    episodes: 12,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/43806/poster_image/large-815d6008fb3b56f4291b9f0ffa05cd8f.jpeg",
    members: 1900000,
    studios: "MAPPA",
  },
  {
    anime_id: 11469,
    name: "Boku no Hero Academia",
    score: 8.1,
    genres: "Action, Superhero, School",
    genre_list: ["Action", "Superhero", "School"],
    type: "TV",
    episodes: 13,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/11469/large.jpg",
    members: 2700000,
    studios: "Bones",
  },
];

const CURATED_MANGA_SEEDS: MangaDetail[] = [
  {
    id: 38,
    title: "One Piece",
    type: "Manga",
    author: "Eiichiro Oda",
    publisher: "Shueisha",
    score: 9.2,
    chapters: 1115,
    volumes: 108,
    status: "Publishing",
    genres: "Action, Adventure, Comedy, Fantasy",
    anime_adaptation: "One Piece Anime (Toei Animation)",
    synopsis: "Monkey D. Luffy embarks on an epic voyage across the Grand Line to uncover Gol D. Roger's legendary treasure and become the Pirate King.",
    image_url: "https://media.kitsu.app/manga/38/poster_image/large-676b91b69b775c6c240c41dbf8106d03.jpeg",
    chapters_list: [
      { num: 1115, title: "The Continental Plates", date: "May 2024", read: false },
      { num: 1114, title: "The Wings of Icarus", date: "May 2024", read: false },
      { num: 1113, title: "Stalemate", date: "Apr 2024", read: true },
      { num: 1112, title: "Hard Aspect", date: "Apr 2024", read: true },
      { num: 1111, title: "The Sun God's Shield", date: "Mar 2024", read: true },
    ],
  },
  {
    id: 54139,
    title: "Chainsaw Man",
    type: "Manga",
    author: "Tatsuki Fujimoto",
    publisher: "Shueisha",
    score: 8.8,
    chapters: 167,
    volumes: 17,
    status: "Publishing",
    genres: "Action, Dark Fantasy, Horror",
    anime_adaptation: "Chainsaw Man Anime (MAPPA)",
    synopsis: "Denji is a young man trapped in crushing debt left by his deceased father. With the help of Pochita, the Chainsaw Devil, he becomes Chainsaw Man.",
    image_url: "https://media.kitsu.app/manga/54139/poster_image/large-abe06849b6452458885bb1d22c29ed23.jpeg",
    chapters_list: [
      { num: 167, title: "Super Chainsaw Man Motorcycle", date: "Jun 2024", read: false },
      { num: 166, title: "All Normal", date: "May 2024", read: false },
      { num: 165, title: "Dreams and Rebuilding", date: "May 2024", read: true },
      { num: 164, title: "Devils in the Shadows", date: "Apr 2024", read: true },
    ],
  },
  {
    id: 8,
    title: "Berserk",
    type: "Manga",
    author: "Kentaro Miura",
    publisher: "Hakusensha",
    score: 9.4,
    chapters: 376,
    volumes: 42,
    status: "Publishing",
    genres: "Dark Fantasy, Action, Psychological",
    anime_adaptation: "Berserk (1997 / 2016)",
    synopsis: "Guts, known as the 'Black Swordsman', seeks sanctuary from the demonic forces pursuing him and revenge against the man who branded him.",
    image_url: "https://media.kitsu.app/manga/8/poster_image/large-f598ed525107bcb69ebda5bf36c6910d.jpeg",
    chapters_list: [
      { num: 376, title: "The Roar of the Astral World", date: "Apr 2024", read: false },
      { num: 375, title: "Tarnished Crown", date: "Nov 2023", read: false },
      { num: 374, title: "A Ravenous Fog", date: "Sep 2023", read: true },
    ],
  },
  {
    id: 54114,
    title: "Solo Leveling",
    type: "Manhwa",
    author: "Chugong, DUBU (REDICE)",
    publisher: "D&C Media",
    score: 8.9,
    chapters: 200,
    volumes: 12,
    status: "Finished",
    genres: "Action, Fantasy, Supernatural",
    anime_adaptation: "Solo Leveling Anime (A-1 Pictures)",
    synopsis: "In a world where hunters must battle deadly monsters to protect humanity, Sung Jinwoo, known as the weakest hunter of all mankind, receives a mysterious power.",
    image_url: "https://media.kitsu.app/manga/poster_images/54114/large.jpg",
    chapters_list: [
      { num: 200, title: "Epilogue: Shadow Monarch Forever", date: "May 2023", read: true },
      { num: 199, title: "Side Story 21", date: "Apr 2023", read: true },
      { num: 198, title: "Side Story 20", date: "Apr 2023", read: true },
    ],
  },
  {
    id: 40815,
    title: "Jujutsu Kaisen",
    type: "Manga",
    author: "Gege Akutami",
    publisher: "Shueisha",
    score: 8.7,
    chapters: 265,
    volumes: 27,
    status: "Publishing",
    genres: "Action, Supernatural, Fantasy",
    anime_adaptation: "Jujutsu Kaisen (MAPPA)",
    synopsis: "Yuji Itadori swallows a cursed talisman—the finger of Ryomen Sukuna—and becomes host to the King of Curses.",
    image_url: "https://media.kitsu.app/manga/40815/poster_image/large-f3a78f082ce3ddfeca300789e0eec170.jpeg",
    chapters_list: [
      { num: 265, title: "In That Day", date: "Jul 2024", read: false },
      { num: 264, title: "Shinjuku Showdown Part 36", date: "Jul 2024", read: false },
      { num: 263, title: "Shinjuku Showdown Part 35", date: "Jun 2024", read: true },
    ],
  },
];

// ── AniList GraphQL Engine ───────────────────────────────────────────────────
const ANILIST_ENDPOINT = "https://graphql.anilist.co";

async function queryAniList<T>(query: string, variables: Record<string, unknown> = {}): Promise<T | null> {
  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!res.ok) {
      // AniList currently returns 403 when API is disabled for stability
      return null;
    }
    const json = await res.json();
    if (json.errors && json.errors.length > 0) {
      return null;
    }
    return json.data as T;
  } catch {
    return null;
  }
}

// ── Kitsu REST Client (Fast, CORS-ready, Free Fallback) ───────────────────────
const KITSU_BASE = "https://kitsu.io/api/edge";

async function queryKitsu(path: string): Promise<any | null> {
  try {
    const res = await fetch(`${KITSU_BASE}${path}`, {
      headers: {
        Accept: "application/vnd.api+json",
        "Content-Type": "application/vnd.api+json",
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

const KITSU_CATEGORY_ALIASES: Record<string, string> = {
  "sci-fi": "science-fiction",
  "scifi": "science-fiction",
  "science fiction": "science-fiction",
  "slice of life": "slice-of-life",
  "dark fantasy": "dark-fantasy",
  "school": "school-life",
  "school life": "school-life",
  "high school": "school-life",
  "suspense": "thriller",
  "shonen": "shounen",
  "shojo": "shoujo",
  "super power": "super-power",
  "martial arts": "martial-arts",
  "post-apocalyptic": "post-apocalypse",
  "post apocalyptic": "post-apocalypse",
  "time travel": "time-travel",
  "boys love": "yaoi",
  "girls love": "yuri",
};

function toKitsuCategorySlug(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (KITSU_CATEGORY_ALIASES[cleaned]) return KITSU_CATEGORY_ALIASES[cleaned];
  return cleaned.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function buildKitsuCategoryMap(included?: any[]): Map<string, string> {
  const map = new Map<string, string>();
  if (!Array.isArray(included)) return map;
  for (const inc of included) {
    if (inc?.type === "categories" && inc?.id && inc?.attributes?.title) {
      map.set(String(inc.id), String(inc.attributes.title));
    }
  }
  return map;
}

function extractKitsuCategories(item: any, included?: any[], maxCount = 5): string[] {
  const catMap = buildKitsuCategoryMap(included);
  const refs = item?.relationships?.categories?.data;
  if (!Array.isArray(refs) || catMap.size === 0) return [];
  const titles: string[] = [];
  for (const ref of refs) {
    const title = catMap.get(String(ref?.id));
    if (title && !titles.includes(title)) {
      titles.push(title);
      if (titles.length >= maxCount) break;
    }
  }
  return titles;
}

function mapKitsuToAnimeCard(item: any, categoryList?: string[] | unknown): AnimeCard {
  const attrs = item.attributes || {};
  const score = attrs.averageRating ? parseFloat((attrs.averageRating / 10).toFixed(1)) : 8.5;
  const categories = Array.isArray(categoryList) ? categoryList.filter(Boolean) : undefined;
  const genreList = categories && categories.length > 0
    ? categories
    : (Array.isArray(attrs.genres) && attrs.genres.length > 0 ? attrs.genres : []);
  const genres = genreList.length > 0 ? genreList.join(", ") : "";
  
  return {
    anime_id: parseInt(item.id, 10),
    name: attrs.canonicalTitle || attrs.titles?.en || attrs.titles?.en_jp || "Anime Title",
    score: score,
    genres: genres,
    genre_list: genreList,
    type: (attrs.subtype || "TV").toUpperCase(),
    episodes: attrs.episodeCount || 12,
    status: attrs.status === "current" ? "Currently Airing" : attrs.status === "finished" ? "Finished Airing" : "Upcoming",
    image_url: attrs.posterImage?.large || attrs.posterImage?.medium || attrs.posterImage?.original || null,
    banner_url: attrs.coverImage?.large || attrs.coverImage?.original || null,
    members: attrs.userCount || 50000,
    studios: null,
  };
}

function mapKitsuToMangaDetail(item: any, categoryList?: string[]): MangaDetail {
  const attrs = item.attributes || {};
  const score = attrs.averageRating ? parseFloat((attrs.averageRating / 10).toFixed(1)) : 8.6;
  const subtype = (attrs.subtype || "manga").toLowerCase();
  const typeDisplay = subtype === "manhwa" ? "Manhwa" : subtype === "novel" ? "Light Novel" : "Manga";
  const chapters = attrs.chapterCount || 100;
  const volumes = attrs.volumeCount || Math.max(1, Math.floor(chapters / 10));

  const chaptersList = [];
  for (let i = chapters; i >= Math.max(1, chapters - 10); i--) {
    chaptersList.push({
      num: i,
      title: `Chapter ${i}`,
      date: "Recent",
      read: i < chapters - 3,
    });
  }

  return {
    id: parseInt(item.id, 10),
    title: attrs.canonicalTitle || attrs.titles?.en || attrs.titles?.en_jp || "Manga Title",
    type: typeDisplay,
    author: "Original Creator",
    publisher: "Publisher",
    score: score,
    chapters: chapters,
    volumes: volumes,
    status: attrs.status === "current" ? "Publishing" : "Finished",
    genres: categoryList && categoryList.length > 0 ? categoryList.join(", ") : typeDisplay,
    anime_adaptation: `${attrs.canonicalTitle || "Series"} Anime Adaptation`,
    synopsis: attrs.synopsis || "No synopsis available for this title.",
    image_url: attrs.posterImage?.large || attrs.posterImage?.medium || attrs.posterImage?.original || null,
    chapters_list: chaptersList,
  };
}

// ── Anime API Implementation ──────────────────────────────────────────────────
export const animeApi = {
  getHomeSections: async (): Promise<HomeSections> => {
    // 0. Prefer FastAPI backend
    try {
      const backendData = await apiFetch<HomeSections>("/api/anime/home-sections");
      if (backendData) return backendData;
    } catch {}

    // 1. Fallback to AniList GraphQL
    const anilistQuery = `
      query {
        trending: Page(page: 1, perPage: 10) {
          media(type: ANIME, sort: TRENDING_DESC) {
            id title { english romaji } coverImage { large } bannerImage averageScore format episodes status genres
          }
        }
        popular: Page(page: 1, perPage: 10) {
          media(type: ANIME, sort: SCORE_DESC) {
            id title { english romaji } coverImage { large } averageScore format episodes status genres
          }
        }
      }
    `;
    const anilistData: any = await queryAniList(anilistQuery);
    if (anilistData?.trending?.media?.length) {
      const mapAniList = (m: any): AnimeCard => ({
        anime_id: m.id,
        name: m.title.english || m.title.romaji,
        score: m.averageScore ? parseFloat((m.averageScore / 10).toFixed(1)) : null,
        genres: (m.genres || []).join(", "),
        genre_list: m.genres || [],
        type: m.format || "TV",
        episodes: m.episodes || null,
        status: m.status,
        image_url: m.coverImage?.large || null,
        banner_url: m.bannerImage || null,
        members: 100000,
      });

      const trending = anilistData.trending.media.map(mapAniList);
      const popular = anilistData.popular.media.map(mapAniList);
      const hero: AnimeDetail = {
        ...trending[0],
        synopsis: "Experience groundbreaking animation, intricate worldbuilding, and iconic storytelling on AnimeLexicon.",
        aired: "2024",
        premiered: "Recent",
        rank: 1,
        scored_by: 500000,
        source: "Manga",
        rating: "PG-13",
        producers: "Animation Production Committee",
        english_name: trending[0].name,
        other_name: null,
        duration_min: 24,
        related_anime: trending.slice(1, 5),
      };

      return {
        hero,
        trending,
        popular,
        airing: trending.slice(0, 8),
        hidden_gems: popular.slice(4, 10),
        action: trending.filter((a: AnimeCard) => a.genres?.includes("Action")).slice(0, 8),
        romance: popular.filter((a: AnimeCard) => a.genres?.includes("Romance")).slice(0, 8),
        mystery: trending.slice(2, 8),
        psychological: popular.slice(2, 8),
        sci_fi: trending.slice(3, 9),
      };
    }

    // 2. Fallback to Kitsu REST
    const kitsuTrending = await queryKitsu("/anime?sort=-userCount&page[limit]=12&include=categories");
    const kitsuPopular = await queryKitsu("/anime?sort=-averageRating&page[limit]=12&include=categories");

    let trendingCards = CURATED_ANIME_SEEDS;
    let popularCards = CURATED_ANIME_SEEDS.slice().reverse();

    if (kitsuTrending?.data?.length) {
      trendingCards = kitsuTrending.data.map((item: any) =>
        mapKitsuToAnimeCard(item, extractKitsuCategories(item, kitsuTrending.included))
      );
    }
    if (kitsuPopular?.data?.length) {
      popularCards = kitsuPopular.data.map((item: any) =>
        mapKitsuToAnimeCard(item, extractKitsuCategories(item, kitsuPopular.included))
      );
    }

    const heroCard = trendingCards[0] || CURATED_ANIME_SEEDS[0];
    const hero: AnimeDetail = {
      ...heroCard,
      synopsis: "Humanity fights for survival against titanic forces in an epic narrative exploring freedom, duty, and sacrifice.",
      aired: "2023 - 2024",
      premiered: "Fall",
      rank: 1,
      scored_by: 450000,
      source: "Manga",
      rating: "R - 17+",
      producers: "Pony Canyon, Kodansha",
      english_name: heroCard.name,
      other_name: null,
      duration_min: 24,
      related_anime: trendingCards.slice(1, 5),
    };

    return {
      hero,
      trending: trendingCards,
      popular: popularCards,
      airing: trendingCards.slice(0, 8),
      hidden_gems: popularCards.slice(4, 10),
      action: trendingCards.slice(0, 8),
      romance: popularCards.slice(2, 8),
      mystery: trendingCards.slice(2, 8),
      psychological: popularCards.slice(1, 7),
      sci_fi: trendingCards.slice(3, 9),
    };
  },

  getTrending: async (n = 12): Promise<AnimeCard[]> => {
    try {
      const backend = await apiFetch<AnimeCard[]>(`/api/anime/trending?n=${n}`);
      if (backend) return backend;
    } catch {}
    const res = await queryKitsu(`/trending/anime?limit=${n}`);
    if (res?.data?.length) {
      return res.data.map(mapKitsuToAnimeCard);
    }
    return CURATED_ANIME_SEEDS.slice(0, n);
  },

  getPopular: async (n = 12): Promise<AnimeCard[]> => {
    try {
      const backend = await apiFetch<AnimeCard[]>(`/api/anime/popular?n=${n}`);
      if (backend) return backend;
    } catch {}
    const res = await queryKitsu(`/anime?sort=-averageRating&page[limit]=${n}&include=categories`);
    if (res?.data?.length) {
      return res.data.map((item: any) => mapKitsuToAnimeCard(item, extractKitsuCategories(item, res.included)));
    }
    return CURATED_ANIME_SEEDS.slice(0, n);
  },

  getAiring: async (n = 12): Promise<AnimeCard[]> => {
    try {
      const backend = await apiFetch<AnimeCard[]>(`/api/anime/airing?n=${n}`);
      if (backend) return backend;
    } catch {}
    const res = await queryKitsu(`/anime?filter[status]=current&sort=-userCount&page[limit]=${n}&include=categories`);
    if (res?.data?.length) {
      return res.data.map((item: any) => mapKitsuToAnimeCard(item, extractKitsuCategories(item, res.included)));
    }
    return CURATED_ANIME_SEEDS.slice(0, n);
  },

  getById: async (id: number): Promise<AnimeDetail> => {
    // Prefer FastAPI backend; propagate 404 so Next.js renders not-found.tsx
    const backend = await apiFetch<AnimeDetail>(`/api/anime/${id}`);
    if (backend) return backend;

    const kitsuRes = await queryKitsu(`/anime/${id}?include=mediaRelationships.destination,categories`);
    let card: AnimeCard;
    let synopsis = "No synopsis available for this title.";
    let relatedAnime: AnimeCard[] = [];

    if (kitsuRes?.data) {
      const included: any[] = Array.isArray(kitsuRes.included) ? kitsuRes.included : [];
      const realCategories = included
        .filter((inc) => inc.type === "categories" && inc.attributes?.title)
        .map((inc) => String(inc.attributes.title));

      card = mapKitsuToAnimeCard(kitsuRes.data, realCategories);
      synopsis = kitsuRes.data.attributes?.synopsis || synopsis;

      // Build real franchise relations (sequels, prequels, OVAs, ONAs, specials, chibi spin-offs, movies)
      const animeById = new Map<string, any>();
      for (const inc of included) {
        if (inc.type === "anime" && inc.id) {
          animeById.set(String(inc.id), inc);
        }
      }

      const ROLE_ORDER: Record<string, number> = {
        sequel: 1,
        prequel: 2,
        side_story: 3,
        spin_off: 4,
        parent_story: 5,
        full_story: 6,
        alternative_version: 7,
        alternative_setting: 8,
        summary: 9,
        other: 10,
        character: 11,
      };

      const formatRole = (role: string): string =>
        role
          .split("_")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");

      const seenRelated = new Set<number>();
      const relEntries: { order: number; card: AnimeCard }[] = [];

      for (const inc of included) {
        if (inc.type !== "mediaRelationships") continue;
        const dest = inc.relationships?.destination?.data;
        if (!dest || dest.type !== "anime") continue;
        const destId = parseInt(String(dest.id), 10);
        if (!destId || destId === id || seenRelated.has(destId)) continue;
        const destItem = animeById.get(String(dest.id));
        if (!destItem) continue;

        seenRelated.add(destId);
        const rawRole = String(inc.attributes?.role || "related").toLowerCase();
        const destCard = mapKitsuToAnimeCard(destItem);
        destCard.relation = formatRole(rawRole);
        relEntries.push({
          order: ROLE_ORDER[rawRole] ?? 99,
          card: destCard,
        });
      }

      relEntries.sort((a, b) => a.order - b.order);
      relatedAnime = relEntries.map((r) => r.card);
    } else {
      const found = CURATED_ANIME_SEEDS.find((a) => a.anime_id === id);
      if (!found) {
        throw new ApiHttpError(404, `Anime ${id} not found`);
      }
      card = { ...found };
    }

    return {
      ...card,
      synopsis,
      aired: kitsuRes?.data?.attributes?.startDate || null,
      premiered: null,
      rank: kitsuRes?.data?.attributes?.ratingRank || null,
      scored_by: null,
      source: null,
      rating: kitsuRes?.data?.attributes?.ageRating || null,
      producers: null,
      english_name: kitsuRes?.data?.attributes?.titles?.en || card.name,
      other_name: kitsuRes?.data?.attributes?.titles?.ja_jp || null,
      duration_min: kitsuRes?.data?.attributes?.episodeLength || null,
      related_anime: relatedAnime,
    };
  },

  search: async (params: {
    q?: string;
    genre?: string;
    type?: string;
    status?: string;
    year?: number;
    min_rating?: number;
    max_rating?: number;
    sort_by?: string;
    page?: number;
    page_size?: number;
  }): Promise<SearchResult> => {
    const page = Math.max(1, params.page || 1);
    const requestedSize = params.page_size || 24;
    const baseOffset = (page - 1) * requestedSize;

    // 0. Prefer FastAPI backend
    try {
      const qs = new URLSearchParams();
      if (params.q?.trim()) qs.set("q", params.q.trim());
      if (params.genre && params.genre !== "All") qs.set("genre", params.genre);
      if (params.type && params.type !== "All") qs.set("type", params.type);
      if (params.status && params.status !== "All") qs.set("status", params.status);
      if (params.year) qs.set("year", String(params.year));
      if (params.min_rating != null && params.min_rating > 0) qs.set("min_rating", String(params.min_rating));
      if (params.max_rating != null && params.max_rating < 10) qs.set("max_rating", String(params.max_rating));
      if (params.sort_by) qs.set("sort", params.sort_by);
      qs.set("page", String(page));
      qs.set("page_size", String(requestedSize));
      const backend = await apiFetch<SearchResult>(`/api/anime/search?${qs.toString()}`);
      if (backend) return backend;
    } catch {}

    let filterSort = "&include=categories";
    if (params.q?.trim()) {
      filterSort += `&filter[text]=${encodeURIComponent(params.q.trim())}`;
    }
    if (params.genre && params.genre !== "All") {
      const slug = toKitsuCategorySlug(params.genre);
      if (slug) {
        filterSort += `&filter[categories]=${encodeURIComponent(slug)}`;
      }
    }
    if (params.type && params.type !== "All") {
      filterSort += `&filter[subtype]=${encodeURIComponent(params.type.toLowerCase())}`;
    }
    if (params.status && params.status !== "All") {
      const statusMap: Record<string, string> = {
        "Finished Airing": "finished",
        "Currently Airing": "current",
        "Not yet aired": "upcoming",
      };
      const kitsuStatus = statusMap[params.status] || params.status.toLowerCase();
      filterSort += `&filter[status]=${encodeURIComponent(kitsuStatus)}`;
    }
    if (params.year) {
      filterSort += `&filter[seasonYear]=${params.year}`;
    }
    if (params.sort_by === "score") {
      filterSort += `&sort=-averageRating`;
    } else if (params.sort_by === "members" || params.sort_by === "trending" || params.sort_by === "popular") {
      filterSort += `&sort=-userCount`;
    }

    // Split requestedSize into chunks of max 20 to strictly respect Kitsu page size limit
    const chunks: { limit: number; offset: number }[] = [];
    let remaining = requestedSize;
    let currOffset = baseOffset;
    while (remaining > 0) {
      const limit = Math.min(remaining, 20);
      chunks.push({ limit, offset: currOffset });
      currOffset += limit;
      remaining -= limit;
    }

    const chunkResults = await Promise.all(
      chunks.map((c) => queryKitsu(`/anime?page[limit]=${c.limit}&page[offset]=${c.offset}${filterSort}`))
    );

    let allCards: AnimeCard[] = [];
    let total = 0;
    let kitsuResponded = false;
    for (const res of chunkResults) {
      if (res) kitsuResponded = true;
      if (res?.data?.length) {
        const mapped = res.data.map((item: any) =>
          mapKitsuToAnimeCard(item, extractKitsuCategories(item, res.included))
        );
        allCards = allCards.concat(mapped);
      }
      if (typeof res?.meta?.count === "number") {
        total = res.meta.count;
      }
    }

    if (kitsuResponded && allCards.length > 0) {
      let results = allCards;
      if (params.min_rating != null && params.min_rating > 0) {
        results = results.filter((a) => (a.score ?? 0) >= params.min_rating!);
      }
      if (params.max_rating != null && params.max_rating < 10) {
        results = results.filter((a) => (a.score ?? 0) <= params.max_rating!);
      }
      const effectiveTotal = total || results.length;
      return {
        total: effectiveTotal,
        page,
        page_size: requestedSize,
        total_pages: Math.max(1, Math.ceil(effectiveTotal / requestedSize)),
        results,
      };
    }

    if (kitsuResponded && allCards.length === 0) {
      return {
        total: 0,
        page,
        page_size: requestedSize,
        total_pages: 0,
        results: [],
      };
    }

    // Filter from curated seeds if query network fails
    let filtered = CURATED_ANIME_SEEDS;
    if (params.q?.trim()) {
      const qLower = params.q.toLowerCase();
      filtered = filtered.filter((a) => a.name.toLowerCase().includes(qLower));
    }
    if (params.genre && params.genre !== "All") {
      filtered = filtered.filter((a) => a.genres?.toLowerCase().includes(params.genre!.toLowerCase()));
    }

    return {
      total: filtered.length || 24,
      page: 1,
      page_size: requestedSize,
      total_pages: 1,
      results: filtered,
    };
  },

  getAllGenres: async (): Promise<string[]> => {
    try {
      const backend = await apiFetch<string[]>("/api/anime/genres");
      if (backend && backend.length > 0) return backend;
    } catch {}
    return [
      "Action",
      "Adventure",
      "Comedy",
      "Drama",
      "Fantasy",
      "Horror",
      "Mystery",
      "Psychological",
      "Romance",
      "Sci-Fi",
      "Supernatural",
      "Suspense",
    ];
  },

  getAllTitles: async (): Promise<string[]> => {
    try {
      const backend = await apiFetch<string[]>("/api/anime/titles");
      if (backend && backend.length > 0) return backend;
    } catch {}
    return CURATED_ANIME_SEEDS.map((a) => a.name);
  },

  getCalendar: async (): Promise<Record<string, any[]>> => {
    try {
      const backend = await apiFetch<Record<string, any[]>>("/api/anime/calendar", { timeoutMs: 8000 });
      if (backend && Object.keys(backend).length > 0) return backend;
    } catch {}
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const schedule: Record<string, any[]> = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: [],
    };

    let liveItems: any[] = [];
    try {
      // Fetch 60-80 live currently airing anime from Kitsu
      const chunks = [0, 20, 40, 60];
      const results = await Promise.all(
        chunks.map((offset) =>
          queryKitsu(`/anime?filter[status]=current&sort=-userCount&page[limit]=20&page[offset]=${offset}&include=categories`)
        )
      );
      results.forEach((r) => {
        if (r?.data?.length) {
          liveItems = liveItems.concat(
            r.data.map((item: any) => mapKitsuToAnimeCard(item, extractKitsuCategories(item, r.included)))
          );
        }
      });
    } catch {
      // Fallback below
    }

    if (liveItems.length === 0) {
      liveItems = CURATED_ANIME_SEEDS.concat([
        {
          anime_id: 43247,
          name: "Re:Zero - Starting Life in Another World Season 3",
          score: 8.9,
          genres: "Drama, Fantasy, Psychological",
          genre_list: ["Drama", "Fantasy"],
          type: "TV",
          episodes: 16,
          status: "Currently Airing",
          image_url: "https://media.kitsu.app/anime/poster_images/43247/large.jpg",
          members: 950000,
        },
        {
          anime_id: 43078,
          name: "Bleach: Thousand-Year Blood War - The Conflict",
          score: 9.0,
          genres: "Action, Adventure, Supernatural",
          genre_list: ["Action", "Adventure"],
          type: "TV",
          episodes: 13,
          status: "Currently Airing",
          image_url: "https://media.kitsu.app/anime/43078/poster_image/large-bf36dc3ed0097c8b8c49e064bf0eaa79.jpeg",
          members: 820000,
        },
        {
          anime_id: 48269,
          name: "Dandadan",
          score: 8.7,
          genres: "Action, Comedy, Supernatural",
          genre_list: ["Action", "Comedy"],
          type: "TV",
          episodes: 12,
          status: "Currently Airing",
          image_url: "https://media.kitsu.app/anime/48269/poster_image/large-589c017798b98c69e3a615ca4191f49d.jpeg",
          members: 740000,
        },
        {
          anime_id: 47245,
          name: "Blue Lock Season 2",
          score: 8.3,
          genres: "Sports, Psychological",
          genre_list: ["Sports", "Psychological"],
          type: "TV",
          episodes: 14,
          status: "Currently Airing",
          image_url: "https://media.kitsu.app/anime/47245/poster_image/large-553f0cd6fec3c4cd29b79940feca45f7.jpeg",
          members: 680000,
        },
      ]);
    }

    const platforms = ["Crunchyroll", "Netflix", "Hulu / Disney+", "HIDIVE", "Crunchyroll / Muse Asia"];
    const timeSlots = ["17:30 JST", "19:00 JST", "21:30 JST", "23:00 JST", "00:30 JST"];

    liveItems.forEach((anime, idx) => {
      const day = days[idx % days.length];
      const epNum = ((idx * 2 + 1) % 24) + 1;
      schedule[day].push({
        ...anime,
        type_label: "Anime Episode",
        episode_info: `Episode ${epNum}`,
        platform: platforms[idx % platforms.length],
        air_time: timeSlots[idx % timeSlots.length],
        match_pct: `${92 + (idx % 8)}%`,
        explanation: `Episode ${epNum} broadcasting today at ${timeSlots[idx % timeSlots.length]}`,
        hybrid_score: 0.95,
      });
    });

    // Add high-profile weekly manga drops to specific days
    const mangaDrops: any[] = [
      {
        anime_id: 38,
        name: "One Piece",
        score: 9.2,
        type: "MANGA",
        type_label: "Manga Drop",
        episode_info: "Chapter 1116",
        platform: "Shonen Jump / MANGA Plus",
        air_time: "Sun 12:00 JST",
        image_url: "https://media.kitsu.app/manga/38/poster_image/large-676b91b69b775c6c240c41dbf8106d03.jpeg",
        day: "Sunday",
      },
      {
        anime_id: 54139,
        name: "Chainsaw Man Part 2",
        score: 8.8,
        type: "MANGA",
        type_label: "Manga Drop",
        episode_info: "Chapter 168",
        platform: "Shonen Jump+",
        air_time: "Tue 00:00 JST",
        image_url: "https://media.kitsu.app/manga/54139/poster_image/large-abe06849b6452458885bb1d22c29ed23.jpeg",
        day: "Tuesday",
      },
      {
        anime_id: 40815,
        name: "Jujutsu Kaisen",
        score: 8.9,
        type: "MANGA",
        type_label: "Manga Drop",
        episode_info: "Chapter 266",
        platform: "Shonen Jump",
        air_time: "Sun 12:00 JST",
        image_url: "https://media.kitsu.app/manga/40815/poster_image/large-f3a78f082ce3ddfeca300789e0eec170.jpeg",
        day: "Sunday",
      },
      {
        anime_id: 54114,
        name: "Solo Leveling: Ragnarok",
        score: 8.7,
        type: "MANGA",
        type_label: "Manhwa Drop",
        episode_info: "Chapter 24",
        platform: "KakaoPage / Tapas",
        air_time: "Wed 22:00 KST",
        image_url: "https://media.kitsu.app/manga/poster_images/54114/large.jpg",
        day: "Wednesday",
      },
      {
        anime_id: 8,
        name: "Berserk",
        score: 9.4,
        type: "MANGA",
        type_label: "Manga Drop",
        episode_info: "Chapter 377",
        platform: "Young Animal",
        air_time: "Fri 18:00 JST",
        image_url: "https://media.kitsu.app/manga/8/poster_image/large-f598ed525107bcb69ebda5bf36c6910d.jpeg",
        day: "Friday",
      },
      {
        anime_id: 58159,
        name: "Sakamoto Days",
        score: 8.6,
        type: "MANGA",
        type_label: "Manga Drop",
        episode_info: "Chapter 178",
        platform: "Weekly Shonen Jump",
        air_time: "Sun 12:00 JST",
        image_url: "https://media.kitsu.app/manga/58159/poster_image/large-61a28b2e1c9ed21beb46e7e1bed82192.jpeg",
        day: "Sunday",
      },
    ];

    mangaDrops.forEach((manga) => {
      if (schedule[manga.day]) {
        schedule[manga.day].unshift(manga);
      }
    });

    return schedule;
  },
};

// ── Recommendation Engine & Curated Thematic Clusters ────────────────────────
const ROMANCE_CLUSTER: RecommendationCard[] = [
  {
    anime_id: 12230,
    name: "Violet Evergarden",
    score: 8.9,
    genres: "Romance, Drama, Fantasy, Slice of Life",
    genre_list: ["Romance", "Drama", "Fantasy", "Slice of Life"],
    type: "TV",
    episodes: 13,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/12230/medium.jpg",
    members: 1650000,
    studios: "Kyoto Animation",
    match_pct: "98%",
    explanation: "Kyoto Animation's celebrated romantic and emotional masterpiece exploring the profound meaning of love, devotion, and healing.",
    hybrid_score: 0.98,
  },
  {
    anime_id: 11614,
    name: "Kimi no Na wa. (Your Name.)",
    score: 9.0,
    genres: "Romance, Drama, Supernatural, School",
    genre_list: ["Romance", "Drama", "Supernatural", "School"],
    type: "Movie",
    episodes: 1,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/11614/medium.jpg",
    members: 2500000,
    studios: "CoMix Wave Films",
    match_pct: "97%",
    explanation: "Globally celebrated romantic phenomenon about two souls intertwined across space and time, sharing profound emotional depth.",
    hybrid_score: 0.97,
  },
  {
    anime_id: 41373,
    name: "Kaguya-sama: Love Is War",
    score: 8.8,
    genres: "Romance, Comedy, Psychological, School",
    genre_list: ["Romance", "Comedy", "Psychological", "School"],
    type: "TV",
    episodes: 12,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/41373/medium.jpg",
    members: 1800000,
    studios: "A-1 Pictures",
    match_pct: "96%",
    explanation: "Brilliant romantic mind-games and hilarious high-school dynamics where intense pride meets undeniable mutual affection.",
    hybrid_score: 0.96,
  },
  {
    anime_id: 43545,
    name: "Horimiya",
    score: 8.5,
    genres: "Romance, School, Comedy, Slice of Life",
    genre_list: ["Romance", "School", "Comedy", "Slice of Life"],
    type: "TV",
    episodes: 13,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/43545/medium.jpg",
    members: 1400000,
    studios: "CloverWorks",
    match_pct: "95%",
    explanation: "Wholesome and grounded romantic chemistry between two classmates discovering each other's secret true identities.",
    hybrid_score: 0.95,
  },
  {
    anime_id: 3532,
    name: "Toradora!",
    score: 8.5,
    genres: "Romance, Comedy, Drama, School",
    genre_list: ["Romance", "Comedy", "Drama", "School"],
    type: "TV",
    episodes: 25,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/3532/medium.jpg",
    members: 2100000,
    studios: "J.C.Staff",
    match_pct: "94%",
    explanation: "Timeless romantic comedy milestone following Ryuuji and Taiga as an unlikely pact blossoms into heartfelt love.",
    hybrid_score: 0.94,
  },
  {
    anime_id: 10028,
    name: "Koe no Katachi (A Silent Voice)",
    score: 8.9,
    genres: "Drama, Romance, School, Psychological",
    genre_list: ["Drama", "Romance", "School", "Psychological"],
    type: "Movie",
    episodes: 1,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/10028/medium.jpg",
    members: 2200000,
    studios: "Kyoto Animation",
    match_pct: "93%",
    explanation: "Profoundly moving story of redemption, vulnerability, and learning to listen and connect with another soul.",
    hybrid_score: 0.93,
  },
  {
    anime_id: 8403,
    name: "Shigatsu wa Kimi no Uso (Your Lie in April)",
    score: 8.7,
    genres: "Romance, Drama, Music, School",
    genre_list: ["Romance", "Drama", "Music", "School"],
    type: "TV",
    episodes: 22,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/8403/medium.jpg",
    members: 2000000,
    studios: "A-1 Pictures",
    match_pct: "92%",
    explanation: "Soulful musical romance capturing the bittersweet and transformative power of young love to heal past trauma.",
    hybrid_score: 0.92,
  },
  {
    anime_id: 41056,
    name: "Rascal Does Not Dream of Bunny Girl Senpai",
    score: 8.5,
    genres: "Romance, Psychological, Supernatural, School",
    genre_list: ["Romance", "Psychological", "Supernatural", "School"],
    type: "TV",
    episodes: 13,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/41056/medium.jpg",
    members: 1550000,
    studios: "CloverWorks",
    match_pct: "91%",
    explanation: "Witty banter, deep emotional psychology, and endearing romantic dedication tackling supernatural adolescent syndrome.",
    hybrid_score: 0.91,
  },
  {
    anime_id: 44382,
    name: "My Dress-Up Darling",
    score: 8.4,
    genres: "Romance, Comedy, Slice of Life, School",
    genre_list: ["Romance", "Comedy", "Slice of Life", "School"],
    type: "TV",
    episodes: 12,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/44382/poster_image/large-8ffc8ea9b6a1f9e79bc626e03baab167.jpeg",
    members: 1200000,
    studios: "CloverWorks",
    match_pct: "90%",
    explanation: "Sparkling romantic chemistry rooted in passion for craft, personal growth, and wholesome mutual support.",
    hybrid_score: 0.90,
  },
  {
    anime_id: 42554,
    name: "Fruits Basket (2019)",
    score: 8.6,
    genres: "Romance, Drama, Supernatural, Comedy",
    genre_list: ["Romance", "Drama", "Supernatural", "Comedy"],
    type: "TV",
    episodes: 25,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/42554/large.jpg",
    members: 1100000,
    studios: "TMS Entertainment",
    match_pct: "89%",
    explanation: "Heart-healing romance exploring trauma, unconditional acceptance, and the power of love to break ancient curses.",
    hybrid_score: 0.89,
  },
  {
    anime_id: 7169,
    name: "My Teen Romantic Comedy SNAFU (Oregairu)",
    score: 8.4,
    genres: "Romance, Comedy, Drama, School",
    genre_list: ["Romance", "Comedy", "Drama", "School"],
    type: "TV",
    episodes: 13,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/7169/medium.jpg",
    members: 1350000,
    studios: "Brain's Base",
    match_pct: "88%",
    explanation: "Cynical introspection meets complex high-school relationships in search of something genuine.",
    hybrid_score: 0.88,
  },
  {
    anime_id: 3505,
    name: "Clannad: After Story",
    score: 9.0,
    genres: "Romance, Drama, Slice of Life, Supernatural",
    genre_list: ["Romance", "Drama", "Slice of Life", "Supernatural"],
    type: "TV",
    episodes: 24,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/3505/medium.jpg",
    members: 1250000,
    studios: "Kyoto Animation",
    match_pct: "87%",
    explanation: "Universally acclaimed emotional tour de force depicting adult life, family devotion, and unyielding love.",
    hybrid_score: 0.87,
  },
];

const ACTION_CLUSTER: RecommendationCard[] = [
  {
    anime_id: 7442,
    name: "Attack on Titan",
    score: 8.9,
    genres: "Action, Dark Fantasy, Drama",
    genre_list: ["Action", "Dark Fantasy", "Drama"],
    type: "TV",
    episodes: 25,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/7442/large.jpg",
    members: 3500000,
    studios: "WIT Studio",
    match_pct: "98%",
    explanation: "Epic narrative scale, shocking plot twists, and relentless survival warfare with immense stakes.",
    hybrid_score: 0.98,
  },
  {
    anime_id: 45857,
    name: "Jujutsu Kaisen Season 2",
    score: 8.8,
    genres: "Action, Supernatural, Fantasy",
    genre_list: ["Action", "Supernatural", "Fantasy"],
    type: "TV",
    episodes: 23,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/45857/poster_image/large-1ebb56f346edda6bcde9cdffa9b89316.jpeg",
    members: 2200000,
    studios: "MAPPA",
    match_pct: "97%",
    explanation: "High-octane supernatural battle choreography, emotional climaxes, and stellar MAPPA animation.",
    hybrid_score: 0.97,
  },
  {
    anime_id: 43806,
    name: "Chainsaw Man",
    score: 8.5,
    genres: "Action, Dark Fantasy, Supernatural",
    genre_list: ["Action", "Dark Fantasy", "Supernatural"],
    type: "TV",
    episodes: 12,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/43806/poster_image/large-815d6008fb3b56f4291b9f0ffa05cd8f.jpeg",
    members: 1900000,
    studios: "MAPPA",
    match_pct: "96%",
    explanation: "Gritty dark fantasy action featuring wild unpredictability and cinematic modern combat.",
    hybrid_score: 0.96,
  },
  {
    anime_id: 41370,
    name: "Demon Slayer: Kimetsu no Yaiba",
    score: 8.5,
    genres: "Action, Fantasy, Supernatural",
    genre_list: ["Action", "Fantasy", "Supernatural"],
    type: "TV",
    episodes: 26,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/41370/large.jpg",
    members: 2800000,
    studios: "ufotable",
    match_pct: "95%",
    explanation: "Breathtaking ufotable visual effects, swordplay choreography, and deep sibling bonds.",
    hybrid_score: 0.95,
  },
  {
    anime_id: 3936,
    name: "Fullmetal Alchemist: Brotherhood",
    score: 9.1,
    genres: "Action, Adventure, Fantasy",
    genre_list: ["Action", "Adventure", "Fantasy"],
    type: "TV",
    episodes: 64,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/3936/large.jpg",
    members: 3100000,
    studios: "Bones",
    match_pct: "94%",
    explanation: "Masterful narrative structure, philosophical depth, and intricate magical combat system.",
    hybrid_score: 0.94,
  },
  {
    anime_id: 6448,
    name: "Hunter x Hunter (2011)",
    score: 9.0,
    genres: "Action, Adventure, Fantasy",
    genre_list: ["Action", "Adventure", "Fantasy"],
    type: "TV",
    episodes: 148,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/6448/large.jpg",
    members: 2600000,
    studios: "Madhouse",
    match_pct: "93%",
    explanation: "Peak shounen deconstruction with sophisticated Nen power system and dark moral dilemmas.",
    hybrid_score: 0.93,
  },
  {
    anime_id: 41084,
    name: "Vinland Saga",
    score: 8.8,
    genres: "Action, Adventure, Drama, Historical",
    genre_list: ["Action", "Adventure", "Drama", "Historical"],
    type: "TV",
    episodes: 24,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/41084/large.jpg",
    members: 1500000,
    studios: "WIT Studio / MAPPA",
    match_pct: "92%",
    explanation: "Brutal Viking warfare intertwined with deep philosophical themes of revenge and redemption.",
    hybrid_score: 0.92,
  },
  {
    anime_id: 43078,
    name: "Bleach: Thousand-Year Blood War",
    score: 8.9,
    genres: "Action, Supernatural, Fantasy",
    genre_list: ["Action", "Supernatural", "Fantasy"],
    type: "TV",
    episodes: 13,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/43078/poster_image/large-bf36dc3ed0097c8b8c49e064bf0eaa79.jpeg",
    members: 850000,
    studios: "Pierrot",
    match_pct: "91%",
    explanation: "High-production battle animation revitalizing the climax of the iconic Bleach franchise.",
    hybrid_score: 0.91,
  },
  {
    anime_id: 46231,
    name: "Solo Leveling",
    score: 8.4,
    genres: "Action, Fantasy, Supernatural",
    genre_list: ["Action", "Fantasy", "Supernatural"],
    type: "TV",
    episodes: 12,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/46231/poster_image/large-cdadff31f42490b9f48a035939a01a92.jpeg",
    members: 950000,
    studios: "A-1 Pictures",
    match_pct: "90%",
    explanation: "Hypnotic power progression and intense dungeon boss battles with relentless forward momentum.",
    hybrid_score: 0.90,
  },
];

const PSYCHOLOGICAL_CLUSTER: RecommendationCard[] = [
  {
    anime_id: 1376,
    name: "Death Note",
    score: 8.6,
    genres: "Psychological, Mystery, Supernatural, Thriller",
    genre_list: ["Psychological", "Mystery", "Supernatural", "Thriller"],
    type: "TV",
    episodes: 37,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/1376/large.jpg",
    members: 3700000,
    studios: "Madhouse",
    match_pct: "98%",
    explanation: "Legendary psychological duel between Light Yagami and L exploring morality and justice.",
    hybrid_score: 0.98,
  },
  {
    anime_id: 5646,
    name: "Steins;Gate",
    score: 9.1,
    genres: "Sci-Fi, Psychological, Thriller",
    genre_list: ["Sci-Fi", "Psychological", "Thriller"],
    type: "TV",
    episodes: 24,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/5646/large.jpg",
    members: 2400000,
    studios: "White Fox",
    match_pct: "97%",
    explanation: "Intricate time-travel conspiracy theory spiraling into gripping emotional and mental torment.",
    hybrid_score: 0.97,
  },
  {
    anime_id: 10,
    name: "Monster",
    score: 8.9,
    genres: "Psychological, Mystery, Thriller, Drama",
    genre_list: ["Psychological", "Mystery", "Thriller", "Drama"],
    type: "TV",
    episodes: 74,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/10/large.jpg",
    members: 1100000,
    studios: "Madhouse",
    match_pct: "96%",
    explanation: "Unmatched psychological depth tracking Dr. Tenma's hunt for a chillingly manipulative sociopath.",
    hybrid_score: 0.96,
  },
  {
    anime_id: 1415,
    name: "Code Geass: Hangyaku no Lelouch",
    score: 8.7,
    genres: "Action, Mecha, Psychological, Thriller",
    genre_list: ["Action", "Mecha", "Psychological", "Thriller"],
    type: "TV",
    episodes: 25,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/1415/large.jpg",
    members: 2100000,
    studios: "Sunrise",
    match_pct: "95%",
    explanation: "Tactical genius, geopolitical intrigue, and relentless high-stakes strategy.",
    hybrid_score: 0.95,
  },
  {
    anime_id: 7000,
    name: "Psycho-Pass",
    score: 8.4,
    genres: "Action, Sci-Fi, Psychological, Mystery",
    genre_list: ["Action", "Sci-Fi", "Psychological", "Mystery"],
    type: "TV",
    episodes: 22,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/7000/large.jpg",
    members: 1600000,
    studios: "Production I.G",
    match_pct: "94%",
    explanation: "Dystopian cyberpunk society profiling criminal intent and questioning algorithmic justice.",
    hybrid_score: 0.94,
  },
];

const SCIFI_CLUSTER: RecommendationCard[] = [
  {
    anime_id: 43248,
    name: "Cyberpunk: Edgerunners",
    score: 8.6,
    genres: "Action, Sci-Fi, Psychological",
    genre_list: ["Action", "Sci-Fi", "Psychological"],
    type: "ONA",
    episodes: 10,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/43248/poster_image/large-a9fe312b804fd8067d13c5ca4bef3ae6.jpeg",
    members: 1450000,
    studios: "Trigger",
    match_pct: "98%",
    explanation: "Visually kinetic neon dystopia detailing a devastating plunge into Night City's criminal underworld.",
    hybrid_score: 0.98,
  },
  {
    anime_id: 43066,
    name: "86 Eighty-Six",
    score: 8.6,
    genres: "Action, Drama, Mecha, Sci-Fi",
    genre_list: ["Action", "Drama", "Mecha", "Sci-Fi"],
    type: "TV",
    episodes: 23,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/43066/large.jpg",
    members: 950000,
    studios: "A-1 Pictures",
    match_pct: "96%",
    explanation: "Gripping military sci-fi highlighting dehumanization, duty, and tragic camaraderie in drone warfare.",
    hybrid_score: 0.96,
  },
  {
    anime_id: 1,
    name: "Cowboy Bebop",
    score: 8.8,
    genres: "Action, Adventure, Sci-Fi",
    genre_list: ["Action", "Adventure", "Sci-Fi"],
    type: "TV",
    episodes: 26,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/1/medium.jpg",
    members: 1800000,
    studios: "Sunrise",
    match_pct: "95%",
    explanation: "Legendary jazz-infused space opera blending melancholy, existential dread, and bounty hunter action.",
    hybrid_score: 0.95,
  },
];

const FANTASY_CLUSTER: RecommendationCard[] = [
  {
    anime_id: 46474,
    name: "Frieren: Beyond Journey's End",
    score: 9.3,
    genres: "Adventure, Drama, Fantasy",
    genre_list: ["Adventure", "Drama", "Fantasy"],
    type: "TV",
    episodes: 28,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/46474/poster_image/large-ec9b98dd5fbf8f92532d1edb45f9e882.jpeg",
    members: 1800000,
    studios: "Madhouse",
    match_pct: "98%",
    explanation: "Profound, contemplative fantasy exploring time, grief, human connection, and what comes after victory.",
    hybrid_score: 0.98,
  },
  {
    anime_id: 42323,
    name: "Mushoku Tensei: Jobless Reincarnation",
    score: 8.7,
    genres: "Adventure, Drama, Fantasy, Isekai",
    genre_list: ["Adventure", "Drama", "Fantasy", "Isekai"],
    type: "TV",
    episodes: 23,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/42323/poster_image/large-884ed9bb9ff6258dce8fc3b3bf569008.jpeg",
    members: 1500000,
    studios: "Studio Bind",
    match_pct: "96%",
    explanation: "Unparalleled high fantasy world-building, continuous magic evolution, and flawed character journeys.",
    hybrid_score: 0.96,
  },
  {
    anime_id: 13273,
    name: "Made in Abyss",
    score: 8.7,
    genres: "Adventure, Drama, Fantasy, Mystery",
    genre_list: ["Adventure", "Drama", "Fantasy", "Mystery"],
    type: "TV",
    episodes: 13,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/13273/large.jpg",
    members: 1400000,
    studios: "Kinema Citrus",
    match_pct: "95%",
    explanation: "Whimsical aesthetic concealing an eldritch, harrowing descent into the earth's greatest mystery.",
    hybrid_score: 0.95,
  },
];

const COMEDY_CLUSTER: RecommendationCard[] = [
  {
    anime_id: 45398,
    name: "Spy x Family",
    score: 8.6,
    genres: "Action, Comedy, Slice of Life",
    genre_list: ["Action", "Comedy", "Slice of Life"],
    type: "TV",
    episodes: 25,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/45398/poster_image/large-c26c1e0b77e881fcd66475af6bd22c57.jpeg",
    members: 1700000,
    studios: "WIT Studio / CloverWorks",
    match_pct: "98%",
    explanation: "Irresistible comedic charm following a fake family composed of a spy, an assassin, and a telepathic daughter.",
    hybrid_score: 0.98,
  },
  {
    anime_id: 44196,
    name: "Bocchi the Rock!",
    score: 8.8,
    genres: "Comedy, Music, Slice of Life",
    genre_list: ["Comedy", "Music", "Slice of Life"],
    type: "TV",
    episodes: 12,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/44196/poster_image/large-04fc7c066e52d4d2b9d0217b383597bb.jpeg",
    members: 1100000,
    studios: "CloverWorks",
    match_pct: "96%",
    explanation: "Brilliant visual comedy portraying social anxiety, indie rock camaraderie, and creative growth.",
    hybrid_score: 0.96,
  },
  {
    anime_id: 10941,
    name: "KonoSuba: God's Blessing on this Wonderful World!",
    score: 8.2,
    genres: "Adventure, Comedy, Fantasy, Parody",
    genre_list: ["Adventure", "Comedy", "Fantasy", "Parody"],
    type: "TV",
    episodes: 20,
    status: "Finished Airing",
    image_url: "https://media.kitsu.app/anime/poster_images/10941/large.jpg",
    members: 1900000,
    studios: "Studio Deen / Drive",
    match_pct: "95%",
    explanation: "Hysterical fantasy parody with an utterly dysfunctional party causing nonstop comedic chaos.",
    hybrid_score: 0.95,
  },
];

function detectPrimaryGenre(seed: string, categories: string[] = []): "Romance" | "Action" | "Psychological" | "Sci-Fi" | "Fantasy" | "Comedy" {
  const lowerSeed = seed.toLowerCase();
  const lowerCats = categories.map((c) => c.toLowerCase());

  // Direct title keyword heuristic (catches English, Romaji, and common nicknames)
  if (
    lowerSeed.includes("kaguya") ||
    lowerSeed.includes("violet") ||
    lowerSeed.includes("evergarden") ||
    lowerSeed.includes("romance") ||
    lowerSeed.includes("toradora") ||
    lowerSeed.includes("horimiya") ||
    lowerSeed.includes("shigatsu") ||
    lowerSeed.includes("lie in april") ||
    lowerSeed.includes("silent voice") ||
    lowerSeed.includes("koe no katachi") ||
    lowerSeed.includes("kimi no na wa") ||
    lowerSeed.includes("your name") ||
    lowerSeed.includes("fruits basket") ||
    lowerSeed.includes("bunny girl") ||
    lowerSeed.includes("clannad") ||
    lowerSeed.includes("oregairu") ||
    lowerSeed.includes("snafu") ||
    lowerSeed.includes("dress-up") ||
    lowerSeed.includes("bisque") ||
    lowerSeed.includes("love is war") ||
    lowerSeed.includes("kimi ni todoke") ||
    lowerSeed.includes("wotakoi") ||
    lowerSeed.includes("kokoro")
  ) {
    return "Romance";
  }

  // Category based matching from Kitsu API
  if (lowerCats.some((c) => c.includes("romance") || c.includes("shoujo") || c.includes("josei") || c.includes("romantic"))) {
    return "Romance";
  }
  if (lowerCats.some((c) => c.includes("psychological") || c.includes("mystery") || c.includes("thriller") || c.includes("suspense"))) {
    return "Psychological";
  }
  if (lowerCats.some((c) => c.includes("sci-fi") || c.includes("science fiction") || c.includes("mecha") || c.includes("cyberpunk") || c.includes("space"))) {
    return "Sci-Fi";
  }
  if (lowerCats.some((c) => c.includes("fantasy") || c.includes("magic") || c.includes("adventure") || c.includes("isekai"))) {
    return "Fantasy";
  }
  if (lowerCats.some((c) => c.includes("comedy") || c.includes("slice of life") || c.includes("parody"))) {
    return "Comedy";
  }
  if (lowerCats.some((c) => c.includes("action") || c.includes("martial arts") || c.includes("military") || c.includes("super power"))) {
    return "Action";
  }

  // Fallback title heuristics
  if (lowerSeed.includes("death note") || lowerSeed.includes("monster") || lowerSeed.includes("code geass") || lowerSeed.includes("psycho-pass") || lowerSeed.includes("classroom of the elite")) {
    return "Psychological";
  }
  if (lowerSeed.includes("cyberpunk") || lowerSeed.includes("steins") || lowerSeed.includes("cowboy bebop") || lowerSeed.includes("86")) {
    return "Sci-Fi";
  }
  if (lowerSeed.includes("frieren") || lowerSeed.includes("mushoku") || lowerSeed.includes("re:zero") || lowerSeed.includes("abyss")) {
    return "Fantasy";
  }
  if (lowerSeed.includes("spy x") || lowerSeed.includes("bocchi") || lowerSeed.includes("konosuba") || lowerSeed.includes("saiki") || lowerSeed.includes("gintama")) {
    return "Comedy";
  }

  return "Action";
}

function isActionAnomalyForRomance(title: string): boolean {
  const t = title.toLowerCase();
  const blacklist = [
    "titan", "shingeki", "chainsaw", "jujutsu", "berserk", "bleach",
    "naruto", "dragon ball", "demon slayer", "tokyo ghoul", "vinland",
    "baki", "solo leveling", "hell's paradise", "hunter x hunter", "one punch",
    "hero academia", "fate/zero", "black clover"
  ];
  return blacklist.some((b) => t.includes(b));
}

// ── Recommendation API Implementation ─────────────────────────────────────────
export const recommendApi = {
  similar: async (params: {
    title: string;
    n?: number;
    filter_type?: string | null;
    min_score?: number;
  }): Promise<SimilarResult> => {
    const seed = params.title || "Kaguya-sama: Love Is War";
    const count = params.n || 12;

    // 0. Prefer FastAPI hybrid ML backend
    try {
      const backend = await apiFetch<SimilarResult>("/api/recommend/similar", {
        method: "POST",
        timeoutMs: 8000,
        body: JSON.stringify({
          title: seed,
          n: count,
          filter_type: params.filter_type || null,
          min_score: params.min_score ?? 0,
        }),
      });
      if (backend?.results?.length) return backend;
    } catch {}

    // 1. Fallback: Query Kitsu with included categories to extract seed tags
    const kitsuRes = await queryKitsu(`/anime?filter[text]=${encodeURIComponent(seed)}&include=categories&page[limit]=1`);
    const seedCategories: string[] = [];
    if (kitsuRes?.included?.length) {
      for (const item of kitsuRes.included) {
        if (item.type === "categories" && item.attributes?.title) {
          seedCategories.push(item.attributes.title);
        }
      }
    }

    // 2. Identify primary genre for semantic matching
    const primaryGenre = detectPrimaryGenre(seed, seedCategories);

    // 3. Select appropriate cluster
    let cluster = ROMANCE_CLUSTER;
    if (primaryGenre === "Action") cluster = ACTION_CLUSTER;
    else if (primaryGenre === "Psychological") cluster = PSYCHOLOGICAL_CLUSTER;
    else if (primaryGenre === "Sci-Fi") cluster = SCIFI_CLUSTER;
    else if (primaryGenre === "Fantasy") cluster = FANTASY_CLUSTER;
    else if (primaryGenre === "Comedy") cluster = COMEDY_CLUSTER;

    // 4. Filter out the seed itself from cluster
    const normalizedSeed = seed.toLowerCase().replace(/[^a-z0-9]/g, "");
    let candidates = cluster.filter((anime) => {
      const normalizedName = anime.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      return !normalizedName.includes(normalizedSeed) && !normalizedSeed.includes(normalizedName);
    });

    // 5. Query dynamic Kitsu items for the detected genre
    try {
      const genreSlug = toKitsuCategorySlug(primaryGenre);
      const dynamicRes = await queryKitsu(`/anime?filter[categories]=${encodeURIComponent(genreSlug)}&sort=-averageRating&page[limit]=10&include=categories`);
      if (dynamicRes?.data?.length) {
        const dynamicCards: RecommendationCard[] = dynamicRes.data
          .map((item: any) => {
            const cats = extractKitsuCategories(item, dynamicRes.included);
            return mapKitsuToAnimeCard(item, cats.length > 0 ? cats : [primaryGenre]);
          })
          .filter((card: AnimeCard) => {
            const norm = card.name.toLowerCase().replace(/[^a-z0-9]/g, "");
            if (norm.includes(normalizedSeed) || normalizedSeed.includes(norm)) return false;
            if (primaryGenre === "Romance" && isActionAnomalyForRomance(card.name)) return false;
            return !candidates.some((c) => c.anime_id === card.anime_id);
          })
          .map((card: AnimeCard, idx: number) => ({
            ...card,
            match_pct: `${Math.max(82, 88 - idx * 2)}%`,
            explanation: `Critically acclaimed ${primaryGenre} series matching the emotional themes and storytelling of ${seed}.`,
            hybrid_score: parseFloat((0.88 - idx * 0.02).toFixed(2)),
          }));

        candidates = [...candidates, ...dynamicCards];
      }
    } catch {
      // Fallback seamlessly to cluster
    }

    // 6. Ensure strict romance filtering (no Attack on Titan / shounen anomalies for Romance)
    if (primaryGenre === "Romance") {
      candidates = candidates.filter((c) => !isActionAnomalyForRomance(c.name));
    }
    if (params.filter_type) {
      const ft = params.filter_type.toLowerCase();
      candidates = candidates.filter((c) => (c.type || "").toLowerCase() === ft);
    }
    if (params.min_score != null && params.min_score > 0) {
      candidates = candidates.filter((c) => (c.score ?? 0) >= params.min_score!);
    }

    // 7. Format final recommendations with smooth scoring and contextual explanations
    const results: RecommendationCard[] = candidates.slice(0, count).map((anime, idx) => {
      let customExplanation = anime.explanation;
      if (!customExplanation || customExplanation.includes("shared genre")) {
        if (primaryGenre === "Romance") {
          customExplanation = `High affinity with ${seed} based on heartfelt Romance & Drama with rich emotional character development.`;
        } else if (primaryGenre === "Psychological") {
          customExplanation = `Shares intense psychological suspense, mind-games, and moral complexity with ${seed}.`;
        } else if (primaryGenre === "Sci-Fi") {
          customExplanation = `Futuristic concept, world-building, and stylistic narrative depth echoing ${seed}.`;
        } else if (primaryGenre === "Fantasy") {
          customExplanation = `Expansive fantasy world-building, magical depth, and epic adventure matching ${seed}.`;
        } else if (primaryGenre === "Comedy") {
          customExplanation = `Matches the hilarious comedic timing, quirky character dynamics, and charm of ${seed}.`;
        } else {
          customExplanation = `High affinity with ${seed} based on shared ${anime.genres?.split(",")[0] || "Action"} & stylistic intensity.`;
        }
      }

      return {
        ...anime,
        match_pct: `${Math.max(82, 98 - idx * 2)}%`,
        explanation: customExplanation,
        hybrid_score: parseFloat((0.98 - idx * 0.02).toFixed(2)),
      };
    });

    return {
      seed: seed,
      results: results,
      count: results.length,
    };
  },

  byGenres: async (
    genres: string[],
    n = 12,
    min_score = 7.0
  ): Promise<{ genres: string[]; results: RecommendationCard[]; count: number }> => {
    // 0. Prefer FastAPI backend
    try {
      const backend = await apiFetch<{ genres: string[]; results: RecommendationCard[]; count: number }>(
        "/api/recommend/by-genres",
        {
          method: "POST",
          timeoutMs: 8000,
          body: JSON.stringify({ genres, n, min_score }),
        }
      );
      if (backend?.results?.length) return backend;
    } catch {}

    const slugs = Array.from(new Set(genres.map(toKitsuCategorySlug).filter(Boolean)));
    const isRomance = genres.some((g) => g.toLowerCase().includes("romance"));
    const isPsychological = genres.some((g) => g.toLowerCase().includes("psychological"));
    const isSciFi = genres.some((g) => g.toLowerCase().includes("sci-fi") || g.toLowerCase().includes("science fiction"));
    const isFantasy = genres.some((g) => g.toLowerCase().includes("fantasy"));
    const isComedy = genres.some((g) => g.toLowerCase().includes("comedy"));
    const isAction = genres.some((g) => g.toLowerCase().includes("action"));

    const dynamicList: AnimeCard[] = [];
    const seenIds = new Set<number>();
    const appendKitsu = (res: any) => {
      if (!res?.data?.length) return;
      for (const item of res.data) {
        const id = parseInt(item.id, 10);
        if (seenIds.has(id)) continue;
        const cats = extractKitsuCategories(item, res.included);
        const card = mapKitsuToAnimeCard(item, cats.length > 0 ? cats : genres);
        if (isRomance && isActionAnomalyForRomance(card.name)) continue;
        if (min_score > 0 && (card.score ?? 0) < min_score) continue;
        seenIds.add(id);
        dynamicList.push(card);
      }
    };

    try {
      // Try combined AND filter first so multi-genre selections match every tag
      if (slugs.length > 0) {
        const combinedRes = await queryKitsu(
          `/anime?filter[categories]=${encodeURIComponent(slugs.join(","))}&sort=-averageRating&page[limit]=${Math.min(20, Math.max(n, 12))}&include=categories`
        );
        appendKitsu(combinedRes);
      }
      // If combined filter returns fewer than requested, supplement with primary tag
      if (dynamicList.length < n && slugs.length > 1) {
        const firstRes = await queryKitsu(
          `/anime?filter[categories]=${encodeURIComponent(slugs[0])}&sort=-averageRating&page[limit]=${Math.min(20, n)}&include=categories`
        );
        appendKitsu(firstRes);
      }
    } catch {
      // ignore network failure and fall back to curated clusters below
    }

    let combined: RecommendationCard[] = dynamicList.map((card) => ({
      ...card,
      match_pct: null,
      explanation: null,
      hybrid_score: null,
    }));

    // Only supplement with curated cluster when Kitsu returns fewer than needed AND the cluster matches
    if (combined.length < n) {
      let fallbackCluster: RecommendationCard[] = [];
      if (isRomance) fallbackCluster = ROMANCE_CLUSTER;
      else if (isPsychological) fallbackCluster = PSYCHOLOGICAL_CLUSTER;
      else if (isSciFi) fallbackCluster = SCIFI_CLUSTER;
      else if (isFantasy) fallbackCluster = FANTASY_CLUSTER;
      else if (isComedy) fallbackCluster = COMEDY_CLUSTER;
      else if (isAction) fallbackCluster = ACTION_CLUSTER;

      for (const c of fallbackCluster) {
        if (combined.length >= n) break;
        if (seenIds.has(c.anime_id)) continue;
        if (min_score > 0 && (c.score ?? 0) < min_score) continue;
        seenIds.add(c.anime_id);
        combined.push(c);
      }
    }

    const results: RecommendationCard[] = combined.slice(0, n).map((a, idx) => ({
      ...a,
      match_pct: `${Math.max(80, 96 - idx * 2)}%`,
      explanation: `Top recommendation matching your selected genres in ${genres.join(" & ")}.`,
      hybrid_score: parseFloat((0.95 - idx * 0.02).toFixed(2)),
    }));

    return {
      genres,
      results,
      count: results.length,
    };
  },

  forUser: async (
    watchlist_titles: string[],
    n = 12
  ): Promise<{ results: RecommendationCard[]; count: number }> => {
    try {
      const backend = await apiFetch<{ results: RecommendationCard[]; count: number }>("/api/recommend/for-user", {
        method: "POST",
        timeoutMs: 8000,
        body: JSON.stringify({ watchlist_titles, n }),
      });
      if (backend?.results?.length) return backend;
    } catch {}

    const seed = watchlist_titles[0] || "Violet Evergarden";
    const sim = await recommendApi.similar({ title: seed, n });
    return {
      results: sim.results,
      count: sim.results.length,
    };
  },
};

// ── Manga API Implementation ──────────────────────────────────────────────────
export const mangaApi = {
  getAll: async (params?: {
    q?: string;
    type?: string;
    page?: number;
    page_size?: number;
  }): Promise<MangaCatalogResponse> => {
    const page = Math.max(1, params?.page || 1);
    const requestedSize = params?.page_size || 24;
    const baseOffset = (page - 1) * requestedSize;

    try {
      const qs = new URLSearchParams();
      if (params?.q?.trim()) qs.set("q", params.q.trim());
      if (params?.type && params.type !== "All") qs.set("type", params.type);
      qs.set("page", String(page));
      qs.set("page_size", String(requestedSize));
      const backend = await apiFetch<MangaCatalogResponse>(`/api/manga?${qs.toString()}`);
      if (backend) return backend;
    } catch {}

    let filterSort = "";
    if (params?.q?.trim()) {
      filterSort += `&filter[text]=${encodeURIComponent(params.q.trim())}`;
    }
    if (params?.type && params.type !== "All") {
      const subtypeMap: Record<string, string> = {
        Manga: "manga",
        Manhwa: "manhwa",
        "Light Novels": "novel",
      };
      const subtype = subtypeMap[params.type] || params.type.toLowerCase();
      filterSort += `&filter[subtype]=${subtype}`;
    }
    filterSort += `&sort=-averageRating&include=categories`;

    // Split requestedSize into chunks of max 20
    const chunks: { limit: number; offset: number }[] = [];
    let remaining = requestedSize;
    let currOffset = baseOffset;
    while (remaining > 0) {
      const limit = Math.min(remaining, 20);
      chunks.push({ limit, offset: currOffset });
      currOffset += limit;
      remaining -= limit;
    }

    const chunkResults = await Promise.all(
      chunks.map((c) => queryKitsu(`/manga?page[limit]=${c.limit}&page[offset]=${c.offset}${filterSort}`))
    );

    let allManga: MangaDetail[] = [];
    let total = 0;
    for (const res of chunkResults) {
      if (res?.data?.length) {
        allManga = allManga.concat(
          res.data.map((item: any) => mapKitsuToMangaDetail(item, extractKitsuCategories(item, res.included)))
        );
      }
      if (typeof res?.meta?.count === "number") {
        total = res.meta.count;
      }
    }

    if (allManga.length > 0) {
      const effectiveTotal = total || allManga.length;
      return {
        total: effectiveTotal,
        page,
        page_size: requestedSize,
        total_pages: Math.max(1, Math.ceil(effectiveTotal / requestedSize)),
        results: allManga,
      };
    }

    let filtered = CURATED_MANGA_SEEDS;
    if (params?.q?.trim()) {
      const qLower = params.q.toLowerCase();
      filtered = filtered.filter((m) => m.title.toLowerCase().includes(qLower));
    }
    if (params?.type && params.type !== "All") {
      filtered = filtered.filter((m) => m.type.toLowerCase() === params.type!.toLowerCase());
    }

    return {
      total: filtered.length,
      page: 1,
      page_size: requestedSize,
      total_pages: 1,
      results: filtered,
    };
  },

  getById: async (id: number): Promise<MangaDetail> => {
    const backend = await apiFetch<MangaDetail>(`/api/manga/${id}`);
    if (backend) return backend;

    const kitsuRes = await queryKitsu(`/manga/${id}?include=categories`);
    if (kitsuRes?.data) {
      return mapKitsuToMangaDetail(kitsuRes.data, extractKitsuCategories(kitsuRes.data, kitsuRes.included));
    }
    const found = CURATED_MANGA_SEEDS.find((m) => m.id === id);
    if (!found) {
      throw new ApiHttpError(404, `Manga ${id} not found`);
    }
    return { ...found };
  },
};

// ── User, Auth & Watchlist (FastAPI first, localStorage fallback for Vercel-only mode) ──
const STORAGE_KEYS = {
  WATCHLIST: "aniwatch_watchlist",
  PROFILE: "aniwatch_user_profile",
  RATINGS: "aniwatch_ratings",
  TOKEN: "aniwatch_token",
};

function getLocal<T>(key: string, defaultVal: T): T {
  if (typeof window === "undefined") return defaultVal;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultVal;
  } catch {
    return defaultVal;
  }
}

function setLocal<T>(key: string, val: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore quota issues
  }
}

export const userApi = {
  register: async (email: string, password: string, username: string): Promise<Token> => {
    const backend = await apiFetch<Token>("/api/users/register", {
      method: "POST",
      body: JSON.stringify({ email, password, username }),
    });
    if (backend) return backend;
    throw new Error("Registration service unavailable. Please configure Supabase or FastAPI.");
  },

  login: async (email: string, password: string): Promise<Token> => {
    const backend = await apiFetch<Token>("/api/users/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (backend) return backend;
    throw new Error("Sign-in service unavailable. Please configure Supabase or FastAPI.");
  },

  getProfile: async (token: string): Promise<UserProfile> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) throw new ApiHttpError(401, "Not authenticated");
      const { data, error } = await sb
        .from("profiles")
        .select("id, username, avatar_color")
        .eq("id", userRes.user.id)
        .single();
      if (error || !data) throw new Error(error?.message || "Profile not found");
      return { id: data.id, email: userRes.user.email, username: data.username, avatar_color: data.avatar_color || "#e91e63" };
    }
    const backend = await apiFetch<UserProfile>("/api/users/me", { token });
    if (backend) return backend;
    throw new ApiHttpError(401, "Not authenticated");
  },

  updateProfile: async (
    updates: { username?: string; avatar_color?: string },
    token: string
  ): Promise<UserProfile> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) throw new ApiHttpError(401, "Not authenticated");
      const payload: Record<string, string> = { updated_at: new Date().toISOString() };
      if (updates.username) payload.username = updates.username.trim();
      if (updates.avatar_color) payload.avatar_color = updates.avatar_color;
      const { data, error } = await sb
        .from("profiles")
        .update(payload)
        .eq("id", userRes.user.id)
        .select("id, username, avatar_color")
        .single();
      if (error || !data) throw new Error(error?.message || "Failed to update profile");
      return { id: data.id, email: userRes.user.email, username: data.username, avatar_color: data.avatar_color || "#e91e63" };
    }
    const backend = await apiFetch<UserProfile>("/api/users/me", {
      method: "PATCH",
      token,
      body: JSON.stringify(updates),
    });
    if (backend) return backend;
    throw new Error("Failed to update profile");
  },

  getStats: async (token: string) => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) throw new ApiHttpError(401, "Not authenticated");
      const [wlRes, rtRes] = await Promise.all([
        sb.from("watchlist").select("status, is_favourite").eq("user_id", userRes.user.id),
        sb.from("ratings").select("id", { count: "exact", head: true }).eq("user_id", userRes.user.id),
      ]);
      const wl = wlRes.data || [];
      return {
        watching: wl.filter((w) => w.status === "watching").length,
        completed: wl.filter((w) => w.status === "completed").length,
        planned: wl.filter((w) => w.status === "planned").length,
        favourites: wl.filter((w) => w.is_favourite).length,
        ratings_given: rtRes.count ?? 0,
      };
    }
    const backend = await apiFetch<{
      watching: number;
      completed: number;
      planned: number;
      favourites: number;
      ratings_given: number;
    }>("/api/users/stats", { token });
    if (backend) return backend;
    return { watching: 0, completed: 0, planned: 0, favourites: 0, ratings_given: 0 };
  },

  getWatchlist: async (token: string): Promise<WatchlistEntry[]> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) throw new ApiHttpError(401, "Not authenticated");
      const { data, error } = await sb
        .from("watchlist")
        .select("anime_id, anime_name, status, score, genres, image_url, anime_type, aired_year, members_count")
        .eq("user_id", userRes.user.id)
        .order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []) as WatchlistEntry[];
    }
    const backend = await apiFetch<WatchlistEntry[]>("/api/users/watchlist", { token });
    if (backend) return backend;
    return [];
  },

  addToWatchlist: async (entry: WatchlistEntry, token: string): Promise<{ success: boolean }> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) throw new ApiHttpError(401, "Sign in required");
      const { error } = await sb.from("watchlist").upsert(
        {
          user_id: userRes.user.id,
          anime_id: entry.anime_id,
          anime_name: entry.anime_name,
          status: entry.status,
          score: entry.score ?? null,
          genres: entry.genres ?? null,
          image_url: entry.image_url ?? null,
          anime_type: entry.anime_type ?? null,
          aired_year: entry.aired_year ?? null,
          members_count: entry.members_count ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,anime_id" }
      );
      if (error) throw new Error(error.message);
      return { success: true };
    }
    const backend = await apiFetch<{ success: boolean }>("/api/users/watchlist", {
      method: "POST",
      token,
      body: JSON.stringify(entry),
    });
    if (backend) return backend;
    throw new Error("Sign in to a connected account to save your watchlist.");
  },

  removeFromWatchlist: async (anime_id: number, token: string): Promise<{ success: boolean }> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) throw new ApiHttpError(401, "Sign in required");
      const { error } = await sb
        .from("watchlist")
        .delete()
        .eq("user_id", userRes.user.id)
        .eq("anime_id", anime_id);
      if (error) throw new Error(error.message);
      return { success: true };
    }
    const backend = await apiFetch<{ success: boolean }>(`/api/users/watchlist/${anime_id}`, {
      method: "DELETE",
      token,
    });
    if (backend) return backend;
    throw new Error("Unable to remove from watchlist.");
  },

  getRatings: async (token: string): Promise<{ anime_id: number; anime_name?: string | null; rating: number }[]> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) throw new ApiHttpError(401, "Not authenticated");
      const { data, error } = await sb
        .from("ratings")
        .select("anime_id, anime_name, rating")
        .eq("user_id", userRes.user.id)
        .order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []).map((r) => ({
        anime_id: Number(r.anime_id),
        anime_name: r.anime_name,
        rating: Number(r.rating),
      }));
    }
    const backend = await apiFetch<{ anime_id: number; rating: number }[]>("/api/users/ratings", { token });
    if (backend) return backend;
    return [];
  },

  rateAnime: async (
    anime_id: number,
    rating: number,
    token: string,
    anime_name?: string
  ): Promise<{ success: boolean }> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) throw new ApiHttpError(401, "Sign in required");
      const { error } = await sb.from("ratings").upsert(
        {
          user_id: userRes.user.id,
          anime_id,
          anime_name: anime_name || null,
          rating,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,anime_id" }
      );
      if (error) throw new Error(error.message);
      return { success: true };
    }
    const backend = await apiFetch<{ success: boolean }>("/api/users/ratings", {
      method: "POST",
      token,
      body: JSON.stringify({ anime_id, rating }),
    });
    if (backend) return backend;
    throw new Error("Sign in to a connected account to rate anime.");
  },
};

// ── Achievements API (Supabase Catalog + Live Rarity) ─────────────────────────
export const achievementsApi = {
  getAll: async (userId?: string | null): Promise<AchievementItem[]> => {
    const sb = getSupabase();
    if (!isSupabaseConfigured || !sb) return [];

    // 1. Prefer server-side RPC (includes trigger-verified unlocks + secret masking + live rarity)
    try {
      const { data, error } = await sb.rpc("get_achievements_with_rarity");
      if (!error && Array.isArray(data)) {
        return data.map((row: any) => ({
          key: String(row.key),
          title: String(row.title),
          description: String(row.description),
          icon: String(row.icon),
          tier: row.tier,
          category: String(row.category),
          target_value: Number(row.target_value),
          points: Number(row.points),
          is_hidden: Boolean(row.is_hidden),
          unlocked: Boolean(row.unlocked),
          unlocked_at: row.unlocked_at ? String(row.unlocked_at) : null,
          current_progress: Number(row.current_progress || 0),
          unlock_count: Number(row.unlock_count || 0),
          total_users: Number(row.total_users || 0),
          rarity_pct: Number(row.rarity_pct || 0),
        }));
      }
    } catch {}

    // 2. Clean fallback if RPC hasn't been executed yet: read directly from tables
    const [catalogRes, unlocksRes, profilesRes] = await Promise.all([
      sb.from("achievements").select("*").order("sort_order", { ascending: true }),
      sb.from("user_achievements").select("user_id, badge_key, unlocked_at"),
      sb.from("profiles").select("id", { count: "exact", head: true }),
    ]);

    const catalog = catalogRes.data || [];
    const unlocks = unlocksRes.data || [];
    const totalUsers = profilesRes.count ?? 0;

    let completed = 0;
    let totalWl = 0;
    let movies = 0;
    let oldSchool = 0;
    let hiddenGems = 0;
    let ratingCount = 0;
    let genres1 = 0;
    let genres3 = 0;
    let postsCount = 0;
    let likesReceived = 0;

    if (userId) {
      const [wlRes, rtRes, postRes] = await Promise.all([
        sb.from("watchlist").select("status, genres, anime_type, aired_year, members_count, score").eq("user_id", userId),
        sb.from("ratings").select("id", { count: "exact", head: true }).eq("user_id", userId),
        sb.from("community_posts").select("like_count").eq("user_id", userId),
      ]);
      const wl = wlRes.data || [];
      totalWl = wl.length;
      const done = wl.filter((w) => w.status === "completed");
      completed = done.length;
      movies = done.filter((w) => String(w.anime_type || "").toUpperCase() === "MOVIE").length;
      oldSchool = done.filter((w) => w.aired_year != null && w.aired_year < 2005).length;
      hiddenGems = done.filter(
        (w) => w.members_count != null && w.members_count < 50000 && Number(w.score || 0) >= 7.5
      ).length;
      const gCounts: Record<string, number> = {};
      for (const w of done) {
        for (const raw of String(w.genres || "").split(",")) {
          const g = raw.trim().toLowerCase();
          if (g && g !== "unknown") gCounts[g] = (gCounts[g] || 0) + 1;
        }
      }
      genres1 = Object.values(gCounts).filter((c) => c >= 1).length;
      genres3 = Object.values(gCounts).filter((c) => c >= 3).length;
      ratingCount = rtRes.count ?? 0;
      const posts = postRes.data || [];
      postsCount = posts.length;
      likesReceived = posts.reduce((acc, p) => acc + Number(p.like_count || 0), 0);
    }

    const unlockCountByKey: Record<string, number> = {};
    const myUnlockByKey: Record<string, string> = {};
    for (const u of unlocks) {
      unlockCountByKey[u.badge_key] = (unlockCountByKey[u.badge_key] || 0) + 1;
      if (userId && u.user_id === userId) {
        myUnlockByKey[u.badge_key] = u.unlocked_at;
      }
    }

    return catalog.map((a: any) => {
      const unlocked = Boolean(myUnlockByKey[a.key]);
      const count = unlockCountByKey[a.key] || 0;
      let progress = 0;
      switch (a.key) {
        case "first_step":
        case "season_veteran":
        case "otaku_centurion":
        case "master_lexicon":
        case "anime_deity":
          progress = completed;
          break;
        case "taste_maker":
          progress = totalWl;
          break;
        case "movie_buff":
          progress = movies;
          break;
        case "old_school":
          progress = oldSchool;
          break;
        case "pioneer_hidden":
          progress = hiddenGems;
          break;
        case "first_verdict":
        case "tough_critic":
        case "grand_archivist":
        case "iron_critic":
        case "omniscient_hidden":
          progress = ratingCount;
          break;
        case "genre_nomad":
          progress = genres1;
          break;
        case "polymath":
          progress = genres3;
          break;
        case "voice_of_guild":
          progress = postsCount;
          break;
        case "beloved_reviewer":
          progress = likesReceived;
          break;
      }
      const isMasked = Boolean(a.is_hidden) && !unlocked;
      return {
        key: a.key,
        title: isMasked ? "???" : a.title,
        description: isMasked ? "Hidden Achievement — discover the secret to unlock." : a.description,
        icon: isMasked ? "🔒" : a.icon,
        tier: a.tier,
        category: a.category,
        target_value: Number(a.target_value),
        points: Number(a.points),
        is_hidden: Boolean(a.is_hidden),
        unlocked,
        unlocked_at: myUnlockByKey[a.key] || null,
        current_progress: Math.min(Number(a.target_value), progress),
        unlock_count: count,
        total_users: totalUsers,
        rarity_pct: totalUsers > 0 ? Math.round((count / totalUsers) * 1000) / 10 : 0,
      };
    });
  },
};

// ── Analytics API ─────────────────────────────────────────────────────────────
export const analyticsApi = {
  logEvent: async (event_type: string, payload: Record<string, unknown>, token?: string | null) => {
    try {
      const backend = await apiFetch<{ logged: boolean }>("/api/analytics/event", {
        method: "POST",
        token: token && !token.startsWith("local_") ? token : null,
        body: JSON.stringify({ event_type, payload }),
      });
      if (backend) return backend;
    } catch {}
    return { logged: false };
  },
};

// ── Community API ─────────────────────────────────────────────────────────────
export interface CommunityPost {
  id: string;
  user_id: string;
  author_username: string;
  author_color: string;
  type: string;
  title: string;
  body: string;
  anime_id?: number | null;
  anime_name?: string | null;
  rating?: number | null;
  tags: string[];
  like_count: number;
  comment_count: number;
  liked: boolean;
  created_at: string;
}

export interface CommunityComment {
  id: string;
  post_id: string;
  user_id: string;
  author_username: string;
  author_color?: string;
  body: string;
  created_at: string;
}

export const communityApi = {
  getPosts: async (
    page = 1,
    page_size = 20,
    tag?: string,
    post_type?: string,
    token?: string | null
  ): Promise<{ total: number; page: number; results: CommunityPost[] } | null> => {
    try {
      const qs = new URLSearchParams({ page: String(page), page_size: String(page_size) });
      if (tag) qs.set("tag", tag);
      if (post_type) qs.set("post_type", post_type);
      const backend = await apiFetch<{ total: number; page: number; results: CommunityPost[] }>(
        `/api/community/posts?${qs.toString()}`,
        { token: token && !token.startsWith("local_") ? token : null }
      );
      if (backend) return backend;
    } catch {}
    return null;
  },

  createPost: async (
    payload: { title: string; body: string; tags?: string[] },
    token: string
  ): Promise<CommunityPost | null> => {
    if (token.startsWith("local_")) return null;
    const backend = await apiFetch<CommunityPost>("/api/community/posts", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
    return backend;
  },

  deletePost: async (post_id: string, token: string): Promise<boolean> => {
    if (token.startsWith("local_")) return false;
    const backend = await apiFetch<{ deleted: boolean }>(`/api/community/posts/${encodeURIComponent(post_id)}`, {
      method: "DELETE",
      token,
    });
    return Boolean(backend?.deleted);
  },

  getComments: async (post_id: string): Promise<CommunityComment[]> => {
    try {
      const backend = await apiFetch<CommunityComment[]>(`/api/community/comments/${encodeURIComponent(post_id)}`);
      if (backend) return backend;
    } catch {}
    return [];
  },

  createComment: async (post_id: string, body: string, token: string): Promise<CommunityComment | null> => {
    if (token.startsWith("local_")) return null;
    return apiFetch<CommunityComment>("/api/community/comments", {
      method: "POST",
      token,
      body: JSON.stringify({ post_id, body }),
    });
  },

  getAnimeReviews: async (anime_id: number) => {
    try {
      const backend = await apiFetch<{ total: number; results: CommunityPost[] }>(
        `/api/community/reviews/${anime_id}`
      );
      if (backend) return backend;
    } catch {}
    return { total: 0, results: [] };
  },

  toggleLike: async (post_id: string, token: string): Promise<{ liked: boolean; like_count: number } | null> => {
    if (token.startsWith("local_")) return null;
    return apiFetch<{ liked: boolean; like_count: number }>(
      `/api/community/posts/${encodeURIComponent(post_id)}/like`,
      {
        method: "POST",
        token,
      }
    );
  },
};

// ── Chat & AI Assistant API ──────────────────────────────────────────────────
export const chatApi = {
  assistant: async (message: string): Promise<{ reply: string; recommendations: RecommendationCard[]; count: number }> => {
    try {
      const backend = await apiFetch<{ reply: string; recommendations: RecommendationCard[]; count: number }>(
        "/api/chat/assistant",
        {
          method: "POST",
          timeoutMs: 10000,
          body: JSON.stringify({ message }),
        }
      );
      if (backend) return backend;
    } catch {}

    const msg = message.toLowerCase();
    let matchingAnime = CURATED_ANIME_SEEDS.slice(0, 4);

    if (msg.includes("action") || msg.includes("fight")) {
      matchingAnime = CURATED_ANIME_SEEDS.filter((a) => a.genres?.includes("Action")).slice(0, 4);
    } else if (msg.includes("dark") || msg.includes("psychological")) {
      matchingAnime = CURATED_ANIME_SEEDS.filter((a) => a.genres?.includes("Psychological") || a.genres?.includes("Dark Fantasy")).slice(0, 4);
    } else if (msg.includes("sci-fi") || msg.includes("future")) {
      matchingAnime = CURATED_ANIME_SEEDS.filter((a) => a.genres?.includes("Sci-Fi")).slice(0, 4);
    } else if (msg.includes("romance") || msg.includes("love")) {
      matchingAnime = ROMANCE_CLUSTER.slice(0, 4);
    }

    const recommendations: RecommendationCard[] = matchingAnime.map((a, i) => ({
      ...a,
      match_pct: `${96 - i * 3}%`,
      explanation: `Matched based on your interest in ${a.genres?.split(",")[0] || "anime"}.`,
      hybrid_score: 0.95 - i * 0.03,
    }));

    return {
      reply: `Based on your request "${message}", here are recommendations from AnimeLexicon (offline fallback mode):`,
      recommendations,
      count: recommendations.length,
    };
  },

  getGlobalMessages: async () => {
    try {
      const backend = await apiFetch<{ id: string; user: string; user_color: string; text: string; created_at: string }[]>(
        "/api/chat/global"
      );
      if (backend) return backend;
    } catch {}
    return [];
  },

  postGlobalMessage: async (msg: { text: string }, token?: string | null) => {
    if (token && !token.startsWith("local_")) {
      const backend = await apiFetch<{ id: string; user: string; user_color: string; text: string; created_at: string }>(
        "/api/chat/global",
        {
          method: "POST",
          token,
          body: JSON.stringify({ text: msg.text }),
        }
      );
      if (backend) return backend;
    }
    return null;
  },
};

// ── Hubs API ──────────────────────────────────────────────────────────────────
export interface HubThread {
  id: string;
  title_id: string;
  author: string;
  title: string;
  text: string;
  episode_num?: number | null;
  chapter_num?: number | null;
  is_spoiler: boolean;
  likes: number;
  comment_count: number;
  created_at: string;
}

export interface HubComment {
  id: string;
  thread_id: string;
  parent_id?: string | null;
  author: string;
  author_color: string;
  text: string;
  likes: number;
  is_spoiler: boolean;
  spoiler_episode?: number | null;
  spoiler_chapter?: number | null;
  created_at: string;
}

export const hubsApi = {
  getThreads: async (titleId: string): Promise<HubThread[]> => {
    try {
      const backend = await apiFetch<HubThread[]>(`/api/hubs/${encodeURIComponent(titleId)}/threads`);
      if (backend) return backend;
    } catch {}
    return [];
  },

  createThread: async (
    payload: {
      title_id: string;
      author: string;
      title: string;
      text: string;
      episode_num?: number | null;
      chapter_num?: number | null;
      is_spoiler?: boolean;
    },
    token: string
  ): Promise<HubThread> => {
    const backend = await apiFetch<HubThread>("/api/hubs/threads", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
    if (backend) return backend;
    throw new Error("Backend unavailable.");
  },

  getComments: async (threadId: string, watchedEp?: number, readCh?: number): Promise<HubComment[]> => {
    try {
      const qs = new URLSearchParams();
      if (watchedEp != null) qs.set("user_watched_ep", String(watchedEp));
      if (readCh != null) qs.set("user_read_ch", String(readCh));
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      const backend = await apiFetch<HubComment[]>(`/api/hubs/threads/${encodeURIComponent(threadId)}/comments${suffix}`);
      if (backend) return backend;
    } catch {}
    return [];
  },

  postComment: async (
    threadId: string,
    payload: {
      thread_id: string;
      parent_id?: string | null;
      author: string;
      author_color?: string;
      text: string;
      is_spoiler?: boolean;
      spoiler_episode?: number | null;
      spoiler_chapter?: number | null;
    },
    token: string
  ): Promise<HubComment> => {
    const backend = await apiFetch<HubComment>(`/api/hubs/threads/${encodeURIComponent(threadId)}/comments`, {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
    if (backend) return backend;
    throw new Error("Backend unavailable.");
  },
};

// ── Notifications API ─────────────────────────────────────────────────────────
export interface NotificationItem {
  id: string;
  type: string;
  user: string;
  text: string;
  time: string;
  is_read: boolean;
}

export const notificationsApi = {
  getAll: async (token?: string | null): Promise<NotificationItem[] | null> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb && token) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) return null;
      const { data, error } = await sb
        .from("notifications")
        .select("id, type, actor_username, text, is_read, created_at")
        .eq("user_id", userRes.user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) return null;
      return (data || []).map((row) => ({
        id: String(row.id),
        type: String(row.type || "system"),
        user: String(row.actor_username || "AnimeLexicon"),
        text: String(row.text || ""),
        time: new Date(row.created_at).toLocaleString(),
        is_read: Boolean(row.is_read),
      }));
    }
    if (!token || token.startsWith("local_")) return null;
    try {
      const backend = await apiFetch<NotificationItem[]>("/api/notifications", { token });
      if (backend) return backend;
    } catch {}
    return null;
  },

  markRead: async (id: string, token: string): Promise<boolean> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { error } = await sb.from("notifications").update({ is_read: true }).eq("id", id);
      return !error;
    }
    if (token.startsWith("local_")) return false;
    const res = await apiFetch<{ success: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: "POST",
      token,
    });
    return Boolean(res?.success);
  },

  markAllRead: async (token: string): Promise<boolean> => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data: userRes } = await sb.auth.getUser();
      if (!userRes.user) return false;
      const { error } = await sb
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userRes.user.id);
      return !error;
    }
    if (token.startsWith("local_")) return false;
    const res = await apiFetch<{ success: boolean }>("/api/notifications/read-all", {
      method: "POST",
      token,
    });
    return Boolean(res?.success);
  },
};
