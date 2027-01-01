"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { recommendApi, RecommendationCard } from "@/lib/api";
import { AnimeRow } from "./AnimeRow";

const MOODS = [
  { label: "😈 Dark & Intense", genres: ["Psychological", "Thriller", "Horror", "Mystery"], color: "from-red-900/40 to-purple-900/40" },
  { label: "😂 Funny & Light", genres: ["Comedy", "Slice of Life", "Parody"], color: "from-yellow-900/40 to-orange-900/40" },
  { label: "🥰 Wholesome", genres: ["Romance", "Drama", "School", "Shoujo"], color: "from-pink-900/40 to-rose-900/40" },
  { label: "💥 Action-Packed", genres: ["Action", "Adventure", "Shounen", "Mecha"], color: "from-orange-900/40 to-red-900/40" },
  { label: "🌌 Mind-Bending", genres: ["Sci-Fi", "Psychological", "Supernatural"], color: "from-indigo-900/40 to-violet-900/40" },
  { label: "😢 Emotional", genres: ["Drama", "Romance"], color: "from-blue-900/40 to-indigo-900/40" },
] as const;

export function MoodPicker() {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [results, setResults] = useState<RecommendationCard[]>([]);
  const [loading, setLoading] = useState(false);

  async function pickMood(moodLabel: string, genres: string[]) {
    if (selectedMood === moodLabel) {
      setSelectedMood(null);
      setResults([]);
      return;
    }
    setSelectedMood(moodLabel);
    setLoading(true);
    try {
      const res = await recommendApi.byGenres(genres, 12, 6.0);
      setResults(res.results);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-text-primary mb-4 flex items-center gap-2">
        <span className="text-2xl">🎭</span>
        <span className="gradient-text">What's Your Mood?</span>
      </h2>

      <div className="flex flex-wrap gap-3 mb-6">
        {MOODS.map((mood) => (
          <motion.button
            key={mood.label}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => pickMood(mood.label, [...mood.genres])}
            className={`px-5 py-2.5 rounded-2xl text-sm font-semibold border transition-all ${
              selectedMood === mood.label
                ? `bg-gradient-to-r ${mood.color} border-primary-500/60 text-white shadow-primary-glow`
                : "glass border-dark-border text-text-secondary hover:text-text-primary hover:border-primary-500/30"
            }`}
          >
            {mood.label}
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {(selectedMood && (loading || results.length > 0)) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35 }}
          >
            <AnimeRow
              title={`Top picks for ${selectedMood}`}
              anime={results}
              isLoading={loading}
              accentColor="secondary"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
