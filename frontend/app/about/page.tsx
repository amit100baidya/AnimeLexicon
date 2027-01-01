import { Metadata } from "next";
import Link from "next/link";
import {
  Code2,
  Sparkles,
  Zap,
  Database,
  Cpu,
  Layers,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";

function GithubIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export const metadata: Metadata = {
  title: "About AnimeLexicon & Team | AI-Powered Anime Discovery",
  description: "Meet the creator behind AnimeLexicon and discover the hybrid machine learning technology powering personalized recommendations.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-12">
      {/* Hero Section */}
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Our Vision & Team</span>
        </div>
        <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-[var(--text-primary)] tracking-tight">
          Next-Gen Anime Discovery Powered by AI
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
          AnimeLexicon bridges the gap between massive 24,000+ anime catalogs and your unique personal taste using Explainable AI, content-based vectorization, and collaborative filtering.
        </p>
      </div>

      {/* Creator & Team Showcase (#20 Team Photo & Bio) */}
      <div className="glass rounded-3xl border border-[var(--border)] p-8 sm:p-10 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[var(--primary)]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Avatar / Photo */}
          <div className="md:col-span-4 flex flex-col items-center text-center">
            <div className="relative">
              <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl bg-gradient-to-tr from-[var(--primary)] via-purple-600 to-cyan-400 p-1 shadow-2xl">
                <div className="w-full h-full rounded-[22px] bg-[var(--bg-card)] flex flex-col items-center justify-center relative overflow-hidden">
                  {/* Styled Creator Initials / Avatar representation */}
                  <span className="text-4xl sm:text-5xl font-extrabold font-display bg-gradient-to-r from-[var(--primary)] to-cyan-400 bg-clip-text text-transparent">
                    AB
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] font-mono mt-1">@amit100baidya</span>
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold shadow-md">
                ⚡ Lead Dev
              </div>
            </div>

            <h3 className="text-lg font-bold text-[var(--text-primary)] mt-4">
              Amit Baidya
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Full-Stack & Machine Learning Engineer
            </p>

            <a
              href="https://github.com/amit100baidya"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold border border-[var(--border)] transition-all text-[var(--text-primary)]"
            >
              <GithubIcon className="w-4 h-4" />
              <span>github.com/amit100baidya</span>
              <ExternalLink className="w-3 h-3 text-[var(--text-muted)]" />
            </a>
          </div>

          {/* Bio & Philosophy */}
          <div className="md:col-span-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--text-primary)]">
              Built by Otakus, Engineered for Precision
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Standard recommendation feeds often trap anime fans in repetitive loops of mainstream titles. AnimeLexicon was built from the ground up to solve the cold-start problem and surface hidden gems with <strong>Explainable AI (XAI)</strong>.
            </p>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Every recommendation isn&apos;t just a score; it comes with a transparent breakdown explaining exactly why it was chosen based on genre affinity, studio history, thematic tropes, and community ratings.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)]">
                <span className="text-xs text-[var(--text-muted)] block">Dataset</span>
                <span className="text-sm font-bold text-[var(--text-primary)]">24,000+ Titles</span>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)]">
                <span className="text-xs text-[var(--text-muted)] block">Inference Speed</span>
                <span className="text-sm font-bold text-emerald-400">&lt; 45ms Latency</span>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] col-span-2 sm:col-span-1">
                <span className="text-xs text-[var(--text-muted)] block">Engine Type</span>
                <span className="text-sm font-bold text-[var(--primary)]">Hybrid (CB + CF)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tech Stack Highlights */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold font-display text-center text-[var(--text-primary)]">
          Architecture & Technology
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass p-5 rounded-2xl border border-[var(--border)] space-y-2">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-primary)]">FastAPI Backend</h3>
            <p className="text-xs text-[var(--text-muted)]">
              High-performance asynchronous Python microservice with LRU cached dataframe lookups.
            </p>
          </div>

          <div className="glass p-5 rounded-2xl border border-[var(--border)] space-y-2">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-primary)]">Next.js 15 & React 19</h3>
            <p className="text-xs text-[var(--text-muted)]">
              App Router, Server Components, Tailwind CSS v4, and fluid Framer Motion animations.
            </p>
          </div>

          <div className="glass p-5 rounded-2xl border border-[var(--border)] space-y-2">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-primary)]">Scikit-Learn ML</h3>
            <p className="text-xs text-[var(--text-muted)]">
              TF-IDF text vectorizers, Cosine similarity, SVD matrix decomposition, and MMR re-ranking.
            </p>
          </div>

          <div className="glass p-5 rounded-2xl border border-[var(--border)] space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-primary)]">PostgreSQL / Supabase</h3>
            <p className="text-xs text-[var(--text-muted)]">
              Row-Level Security, user watchlists, community reviews, and real-time interaction logs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
