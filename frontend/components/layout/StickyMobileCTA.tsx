"use client";
import React from "react";
import Link from "next/link";
import { Sparkles, Bot, Zap } from "lucide-react";
import { usePathname } from "next/navigation";

const HIDDEN_PATHS = ["/chat", "/recommendations", "/messages", "/login", "/watchlist", "/profile"];

export function StickyMobileCTA() {
  const pathname = usePathname();

  // Hide on chat, recommendations, messages, auth, and account pages to avoid overlapping controls
  if (HIDDEN_PATHS.includes(pathname)) {
    return null;
  }

  return (
    <div className="fixed bottom-20 left-4 right-4 z-30 md:hidden pointer-events-none">
      <div className="flex items-center justify-center">
        <Link
          href="/recommendations"
          className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[var(--primary)] to-purple-600 text-white font-bold text-xs shadow-2xl shadow-[var(--primary)]/40 border border-white/20 hover:scale-105 active:scale-95 transition-all"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Get AI Recommendations</span>
        </Link>
      </div>
    </div>
  );
}
