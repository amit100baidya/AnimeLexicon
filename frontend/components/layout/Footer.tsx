import Link from "next/link";
import { Globe, Code2, ExternalLink } from "lucide-react";

export function Footer() {
  const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/$/, "");
  const apiDocsUrl = rawApiUrl && !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(rawApiUrl) ? `${rawApiUrl}/docs` : "";
  return (
    <footer className="border-t border-dark-border bg-dark-50 mt-16 pb-32 md:pb-20 lg:pb-0">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary-gradient flex items-center justify-center">
                <span className="text-white font-bold text-sm">AL</span>
              </div>
              <span className="font-display font-bold text-xl gradient-text">AnimeLexicon</span>
            </div>
            <p className="text-text-muted text-sm leading-relaxed">
              AI-powered anime discovery using hybrid machine learning — content-based, collaborative, and hybrid filtering.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-text-secondary font-semibold text-sm mb-3">Discover</h3>
            <ul className="space-y-2">
              {[["Home", "/"], ["Search", "/search"], ["Trending", "/search?sort=trending"], ["Top Rated", "/search?sort=popular"]].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-text-muted text-sm hover:text-primary-500 transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-text-secondary font-semibold text-sm mb-3">Account</h3>
            <ul className="space-y-2">
              {[["Profile", "/profile"], ["My List", "/profile?tab=watchlist"], ["Ratings", "/profile?tab=ratings"], ["Community", "/community"]].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-text-muted text-sm hover:text-primary-500 transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-text-secondary font-semibold text-sm mb-3">Project & Legal</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/about" className="text-text-muted text-sm hover:text-primary-500 transition-colors">
                  About Us & Team
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-text-muted text-sm hover:text-primary-500 transition-colors">
                  FAQs & Architecture
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-text-muted text-sm hover:text-primary-500 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-text-muted text-sm hover:text-primary-500 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <a href="https://github.com/amit100baidya" target="_blank" rel="noreferrer"
                  className="text-text-muted text-sm hover:text-primary-500 transition-colors flex items-center gap-1.5">
                  <Code2 size={14} /> GitHub (@amit100baidya)
                </a>
              </li>
              {apiDocsUrl && (
                <li>
                  <a href={apiDocsUrl} target="_blank" rel="noreferrer" className="text-text-muted text-sm hover:text-primary-500 transition-colors flex items-center gap-1.5">
                    <Globe size={14} /> API Docs (FastAPI)
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="border-t border-dark-border mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-text-muted text-xs">
            © 2026 AnimeLexicon. Developed by{" "}
            <a href="https://github.com/amit100baidya" target="_blank" rel="noreferrer" className="hover:text-primary-500 transition-colors font-semibold">
              Amit Baidya
            </a>
            . Powered by Hybrid Machine Learning. Dataset from{" "}
            <a href="https://myanimelist.net" className="hover:text-primary-500 transition-colors" target="_blank" rel="noreferrer">
              MyAnimeList
            </a>.
          </p>
          <div className="flex items-center gap-4 text-xs text-text-muted">
            <Link href="/privacy" className="hover:text-primary-500 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-primary-500 transition-colors">Terms</Link>
            <Link href="/faq" className="hover:text-primary-500 transition-colors">FAQ</Link>
            <a href="https://github.com/amit100baidya" target="_blank" rel="noreferrer"
              className="p-1.5 rounded-lg text-text-muted hover:text-primary-500 hover:bg-dark-200 transition-all" title="GitHub">
              <Code2 size={16} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
