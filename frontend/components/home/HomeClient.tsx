"use client";
import { HomeSections } from "@/lib/api";
import { HeroSection } from "./HeroSection";
import { AnimeRow } from "./AnimeRow";
import { MoodPicker } from "./MoodPicker";

interface HomeClientProps {
  sections: HomeSections | null;
}

export function HomeClient({ sections }: HomeClientProps) {
  const isLoading = !sections;

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <HeroSection hero={sections?.hero ?? null} />

      {/* Page content */}
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">

        {/* Trending */}
        <AnimeRow
          title="Trending Now"
          emoji="🔥"
          anime={sections?.trending ?? []}
          isLoading={isLoading}
        />

        {/* Popular */}
        <AnimeRow
          title="Top Rated All Time"
          emoji="⭐"
          anime={sections?.popular ?? []}
          isLoading={isLoading}
          accentColor="secondary"
        />

        {/* Airing */}
        <AnimeRow
          title="Currently Airing"
          emoji="📡"
          anime={sections?.airing ?? []}
          isLoading={isLoading}
          accentColor="cyan"
        />

        {/* Mood Picker */}
        <div className="glass rounded-3xl p-6 sm:p-8 border border-dark-border">
          <MoodPicker />
        </div>

        {/* Hidden Gems */}
        <AnimeRow
          title="Hidden Gems"
          emoji="💎"
          anime={sections?.hidden_gems ?? []}
          isLoading={isLoading}
          accentColor="secondary"
        />

        {/* Genre rows */}
        <AnimeRow
          title="Action Picks"
          emoji="⚔️"
          anime={sections?.action ?? []}
          isLoading={isLoading}
        />

        <AnimeRow
          title="Romance"
          emoji="🌸"
          anime={sections?.romance ?? []}
          isLoading={isLoading}
          accentColor="secondary"
        />

        <AnimeRow
          title="Mystery & Thriller"
          emoji="🕵️"
          anime={sections?.mystery ?? []}
          isLoading={isLoading}
          accentColor="cyan"
        />

        <AnimeRow
          title="Psychological"
          emoji="🧠"
          anime={sections?.psychological ?? []}
          isLoading={isLoading}
        />

        <AnimeRow
          title="Sci-Fi"
          emoji="🚀"
          anime={sections?.sci_fi ?? []}
          isLoading={isLoading}
          accentColor="secondary"
        />
      </div>
    </div>
  );
}
