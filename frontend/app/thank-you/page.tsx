import { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Home, Sparkles, Heart, Compass, BookOpen } from "lucide-react";

export const metadata: Metadata = {
  title: "Thank You! | AnimeLexicon",
  description: "Thank you for joining the AnimeLexicon community and exploring anime recommendations.",
};

export default function ThankYouPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full text-center space-y-6 glass rounded-3xl p-8 sm:p-12 border border-[var(--border)] shadow-2xl relative overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute -top-20 -left-20 w-48 h-48 bg-[var(--primary)]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Icon */}
        <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Action Confirmed
          </span>
          <h1 className="text-3xl font-extrabold font-display text-[var(--text-primary)]">
            Arigato Gozaimasu! 🎌
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
            Thank you for being a part of AnimeLexicon. Your watchlist, feedback, or review has been successfully processed and synced with our recommendation engine.
          </p>
        </div>

        {/* Next Steps Card */}
        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] text-left space-y-2">
          <p className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
            What to explore next:
          </p>
          <ul className="text-xs text-[var(--text-muted)] space-y-1.5 list-disc pl-4">
            <li>Generate tailored titles via our <strong>AI Hybrid Engine</strong>.</li>
            <li>Join discussions and theory threads in <strong>Dedicated Title Hubs</strong>.</li>
            <li>Track ongoing manga chapters in the <strong>Manga Directory</strong>.</li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white font-semibold text-sm shadow-lg shadow-[var(--primary)]/25 transition-all"
          >
            <Home className="w-4 h-4" />
            Go to Feed
          </Link>
          <Link
            href="/recommendations"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl glass hover:bg-white/10 text-[var(--text-primary)] font-semibold text-sm border border-[var(--border)] transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Explore Recommendations
          </Link>
        </div>
      </div>
    </div>
  );
}
