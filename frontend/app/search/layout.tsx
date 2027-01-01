import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Advanced Search & Filtering | AnimeLexicon",
  description: "Search 24,000+ anime titles with instant debounced multi-parameter filters (Genre, Year, Rating, Studio, Status).",
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
