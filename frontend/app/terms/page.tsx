import { Metadata } from "next";
import Link from "next/link";
import { FileText, ArrowLeft, Scale, CheckCircle, AlertTriangle } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service | AnimeLexicon",
  description: "Terms and Conditions for using AnimeLexicon Anime Discovery platform.",
};

export default function TermsPage() {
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
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-3xl text-[var(--text-primary)]">
              Terms of Service
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Effective: September 2026 • AnimeLexicon Platform
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="glass rounded-3xl border border-[var(--border)] p-6 sm:p-10 space-y-8 text-sm leading-relaxed text-[var(--text-secondary)] shadow-xl">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Scale className="w-4 h-4 text-[var(--primary)]" /> 1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using <strong>AnimeLexicon</strong>, you agree to comply with and be bound by these Terms of Service. If you disagree with any part of these terms, please do not use the application.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-[var(--primary)]" /> 2. Informational & Discovery Use
          </h2>
          <p>
            AnimeLexicon is a discovery, recommendation, and cataloging utility. All anime and manga metadata, titles, images, and synopses are property of their respective studios, authors, and publishers (aggregated from MyAnimeList and public APIs). AnimeLexicon does not host, stream, or distribute pirated video content.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--primary)]" /> 3. Community Code of Conduct
          </h2>
          <p>
            Users engaging in Title Hubs, discussions, and review comments agree to maintain respect, avoid hate speech, and properly mark spoilers using the platform&apos;s spoiler tags.
          </p>
        </section>
      </div>
    </div>
  );
}
