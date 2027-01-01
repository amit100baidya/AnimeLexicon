import { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Anime Sensei & Global Chat | AnimeLexicon",
  description: "Chat with the conversational AI Anime Sensei for instant personalized suggestions, or discuss seasonal anime in the global room.",
};

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
