/**
 * lib/utils.ts
 * Shared utility functions.
 */
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatScore(score: number | null | undefined): string {
  if (score == null || Number.isNaN(score)) return "N/A";
  return score.toFixed(1);
}

export function scoreColor(score: number | null | undefined): string {
  if (score == null || Number.isNaN(score)) return "text-text-muted";
  if (score >= 8.5) return "text-accent-green";
  if (score >= 7.0) return "text-accent-amber";
  if (score >= 5.0) return "text-orange-400";
  return "text-red-400";
}

export function formatEpisodes(eps: number | null | undefined): string {
  if (eps == null || Number.isNaN(eps)) return "";
  const n = Math.round(eps);
  return `${n} ep${n !== 1 ? "s" : ""}`;
}

export function formatMembers(members: number | null | undefined): string {
  if (members == null || Number.isNaN(members)) return "";
  if (members >= 1_000_000) return `${(members / 1_000_000).toFixed(1)}M`;
  if (members >= 1_000) return `${(members / 1_000).toFixed(0)}K`;
  return String(members);
}

export function truncate(str: string, n: number): string {
  if (!str) return "";
  return str.length > n ? str.slice(0, n) + "…" : str;
}

export function genreShort(genres: string | null | undefined, n = 3): string {
  if (!genres) return "";
  return genres
    .split(",")
    .map((g) => g.trim())
    .filter((g) => g && g.toLowerCase() !== "unknown")
    .slice(0, n)
    .join(" · ");
}

export function avatarInitials(username: string): string {
  return username
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

export function statusColor(status: string | null | undefined): string {
  if (!status) return "text-text-muted";
  const s = status.toLowerCase();
  if (s.includes("airing")) return "text-accent-green";
  if (s.includes("finished")) return "text-text-secondary";
  if (s.includes("upcoming")) return "text-accent-cyan";
  return "text-text-secondary";
}
