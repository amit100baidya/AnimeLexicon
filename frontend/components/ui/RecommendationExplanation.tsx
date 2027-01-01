"use client";
import { motion } from "framer-motion";
import { Sparkles, Layers, Users, Star, Building2, Info } from "lucide-react";
import { RecommendationCard } from "@/lib/api";

interface Props {
  rec: RecommendationCard;
  seedName?: string;
}

export function RecommendationExplanation({ rec, seedName }: Props) {
  if (!rec.match_pct && !rec.explanation) return null;

  const matchNum = rec.match_pct ? parseInt(rec.match_pct) : null;
  const matchColor =
    matchNum !== null
      ? matchNum >= 90 ? "text-accent-green"
      : matchNum >= 80 ? "text-accent-amber"
      : "text-primary-400"
      : "text-primary-400";

  // Parse the explanation to extract components
  const explanation = rec.explanation || "";
  const hasStudio = explanation.includes("Studio");
  const hasDemographic = explanation.includes("demographic");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="explanation-card p-4 mt-3"
    >
      {/* Match header */}
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={16} className="text-primary-400" />
        <span className="text-sm font-semibold text-text-secondary">Why Recommended</span>
        {rec.match_pct && (
          <span className={`ml-auto text-lg font-bold ${matchColor}`}>
            {rec.match_pct}
          </span>
        )}
      </div>

      {/* Match bar */}
      {matchNum && (
        <div className="mb-3">
          <div className="h-1.5 rounded-full bg-dark-300 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${matchNum}%` }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
              className="h-full rounded-full bg-primary-gradient"
            />
          </div>
        </div>
      )}

      {/* Full explanation text */}
      {explanation && (
        <p className="text-xs text-text-muted leading-relaxed">
          {explanation}
        </p>
      )}

      {/* Seed reference */}
      {seedName && (
        <div className="mt-2 pt-2 border-t border-dark-border flex items-center gap-1.5 text-xs text-text-muted">
          <Info size={10} />
          <span>Because you like <em className="text-primary-400">{seedName}</em></span>
        </div>
      )}
    </motion.div>
  );
}
