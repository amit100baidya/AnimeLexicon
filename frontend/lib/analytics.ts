/**
 * lib/analytics.ts
 * GA4 + backend analytics event wrappers.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;

function gtag(...args: unknown[]) {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag(...args);
  }
}

// ── Core event tracker ────────────────────────────────────────────────────────
function trackEvent(eventName: string, params: Record<string, unknown> = {}) {
  gtag("event", eventName, params);

  // Also log to backend for ML feedback signals (non-blocking)
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("aniwatch_token");
    import("./api").then(({ analyticsApi }) => {
      analyticsApi.logEvent(eventName, params, token).catch(() => {});
    });
  }
}

// ── Domain-specific events ────────────────────────────────────────────────────
export function trackSearch(query: string, filters: Record<string, unknown> = {}, results_count: number) {
  trackEvent("search", {
    search_term: query,
    filters: JSON.stringify(filters),
    results_count,
    event_category: "discovery",
  });
}

export function trackAnimeView(anime_id: number, anime_name: string, source: string = "browse") {
  trackEvent("anime_view", {
    anime_id,
    anime_name,
    source,
    event_category: "engagement",
  });
}

export function trackRecommendationClick(
  rec_id: number,
  rec_name: string,
  seed_id: number | null,
  position: number,
  explanation: string | null
) {
  trackEvent("rec_click", {
    rec_anime_id: rec_id,
    rec_anime_name: rec_name,
    seed_anime_id: seed_id,
    list_position: position,
    explanation: explanation || "",
    event_category: "recommendation",
  });
}

export function trackWatchlistAdd(anime_id: number, anime_name: string, source_page: string) {
  trackEvent("watchlist_add", {
    anime_id,
    anime_name,
    source_page,
    event_category: "user_action",
  });
}

export function trackWatchlistRemove(anime_id: number, anime_name: string) {
  trackEvent("watchlist_remove", {
    anime_id,
    anime_name,
    event_category: "user_action",
  });
}

export function trackRating(anime_id: number, anime_name: string, rating: number) {
  trackEvent("rating", {
    anime_id,
    anime_name,
    rating_value: rating,
    event_category: "user_action",
  });
}

export function trackLogin(method: string = "email") {
  gtag("event", "login", { method });
}

export function trackSignup(method: string = "email") {
  gtag("event", "sign_up", { method });
}

export function trackPageView(path: string, title: string) {
  gtag("event", "page_view", {
    page_path: path,
    page_title: title,
  });
}

export function GA4_ID_VALUE() {
  return GA4_ID;
}
