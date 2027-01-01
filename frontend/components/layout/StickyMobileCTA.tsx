"use client";
import React from "react";
import Link from "next/link";
import { Sparkles, Bot, Zap } from "lucide-react";
import { usePathname } from "next/navigation";

export function StickyMobileCTA() {
  const pathname = usePathname();

  // Hide on chat and recommendations page itself to avoid overlap
  if (pathname === "/chat" || pathname === "/recommendations") {
    return null;
  }

  return (
    <div className="fixed bottom-20 left-4 right-4 z-40 md:hidden pointer-events-none">
      <div className="flex items-center justify-center">
        <Link
          href="/recommendations"
          className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[var(--primary)] to-purple-600 text-white font-bold text-xs shadow-2xl shadow-[var(--primary)]/40 border border-white/20 hover:scale-105 active:scale-95 transition-all animate-pulse"
        >
          <Sparkles className="w-4 h-4" />
          <span>✨ Get AI Recommendations</span>
          <span className="text-[10px] bg-black/20 px-2 py-0.5 rounded-full">
            &lt; 45ms
          </span>
        </Link>
      </div>
    </div>
  );
}
