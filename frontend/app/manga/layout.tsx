import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manga, Manhwa & Light Novel Index | AnimeLexicon",
  description: "Discover top manga, track chapter releases, and explore popular manhwa adaptations.",
};

export default function MangaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
