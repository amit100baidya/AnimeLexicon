import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Anime Watchlist & Tracking | AnimeLexicon",
  description: "Track your watching, completed, and plan-to-watch anime list with personal ratings and progress.",
};

export default function WatchlistLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
