import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Anime Community Discussions & Hot Takes | AnimeLexicon",
  description: "Join community discussions, share episode reviews, participate in anime hot takes, and follow top critics.",
};

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
