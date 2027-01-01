import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Explore Anime & Manga Catalog | AnimeLexicon",
  description: "Browse 24,000+ anime titles by trending status, top-rated scores, seasonal releases, and otaku genres.",
};

export default function ExploreLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
