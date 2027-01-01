import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Anime & Manga Weekly Release Schedule | AnimeLexicon",
  description: "Track weekly anime episode broadcasts, simulcast drops, and manga chapter release dates.",
};

export default function CalendarLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
