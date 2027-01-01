import { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ArrowLeft, Lock, Eye, Database, Bell } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | AnimeLexicon",
  description: "Learn how AnimeLexicon protects your data, watchlist preferences, and user privacy.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)] px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-3xl text-[var(--text-primary)]">
              Privacy Policy
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Last updated: September 2026 • AnimeLexicon Platform
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="glass rounded-3xl border border-[var(--border)] p-6 sm:p-10 space-y-8 text-sm leading-relaxed text-[var(--text-secondary)] shadow-xl">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[var(--primary)]" /> 1. Overview & Commitment
          </h2>
          <p>
            At <strong>AnimeLexicon</strong>, we believe in radical transparency and user data sovereignty. AnimeLexicon is an open-source, AI-powered anime and manga discovery platform. We do not sell your personal data to advertisers or third-party data brokers.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--primary)]" /> 2. Information We Collect
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Account Information:</strong> When you register, we collect your email, username, and encrypted password hash (bcrypt).
            </li>
            <li>
              <strong>User Activity & Taste Signals:</strong> Anime added to your watchlist, star ratings, and community bookmarks used by our Machine Learning hybrid engine to personalize recommendations.
            </li>
            <li>
              <strong>Analytics:</strong> Anonymous clickstream telemetry (e.g. search queries, clicked recommendations) to compute model precision without tracking personal identity.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Eye className="w-4 h-4 text-[var(--primary)]" /> 3. How We Use Machine Learning
          </h2>
          <p>
            Our recommendation engine utilizes <strong>Content-Based Vectorization (TF-IDF)</strong> and <strong>Collaborative Filtering</strong> to compute similarity scores. Your ratings are tokenized into mathematical vectors to suggest titles you will love.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[var(--primary)]" /> 4. Data Security & Your Rights
          </h2>
          <p>
            You may request complete export or deletion of your profile, watchlist, and ratings at any time via your profile settings or by reaching out to our team at{" "}
            <a href="https://github.com/amit100baidya" className="text-[var(--primary)] hover:underline" target="_blank" rel="noreferrer">
              github.com/amit100baidya
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
}
