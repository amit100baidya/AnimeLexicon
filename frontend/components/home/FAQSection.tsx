"use client";
import React, { useState } from "react";
import { ChevronDown, HelpCircle, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface FAQItem {
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    question: "1. How does the AnimeLexicon Hybrid ML recommendation engine work?",
    answer:
      "AnimeLexicon combines two primary approaches: Content-Based Filtering (which tokenizes genres, synopsis themes, and studio styles via TF-IDF and Cosine Similarity) and Collaborative Filtering (which analyzes community rating patterns). A master orchestration pipeline dynamically fuses these scores and applies Maximal Marginal Relevance (MMR) to guarantee both precision and discovery diversity.",
  },
  {
    question: "2. Where does the anime & manga dataset come from?",
    answer:
      "Our dataset is curated from verified MyAnimeList and public archival records containing over 24,000 anime titles and comprehensive manga/manhwa chapter logs. We continuously preprocess attributes like score distribution, episode counts, release dates, and studio lineages.",
  },
  {
    question: "3. What does the 'Match %' and 'Why this was recommended' mean?",
    answer:
      "AnimeLexicon features Explainable AI (XAI). Rather than giving you a black-box suggestion, our explainer module calculates the percentage overlap in key tropes, themes, and studios between titles, showing you exact reasons such as 'Shares Dark Fantasy and Psychological themes with Death Note, with a 94% composite alignment'.",
  },
  {
    question: "4. Is AnimeLexicon completely free to use?",
    answer:
      "Yes! AnimeLexicon is 100% free and open-source. You can browse anime, generate recommendations, chat with the AI Anime Sensei, and participate in community hubs with zero subscriptions or paywalls.",
  },
  {
    question: "5. How do I track what I've watched or plan to read?",
    answer:
      "Simply create an account or use our fast local watchlist. Click the '+' or bookmark icon on any anime or manga card to mark it as 'Watching', 'Completed', or 'Plan to Watch'. Your watchlist will automatically calibrate your personalized recommendation profile over time.",
  },
];

export function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section className="py-12 max-w-4xl mx-auto px-4 sm:px-6">
      <div className="text-center space-y-3 mb-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Frequently Asked Questions</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[var(--text-primary)]">
          Everything You Need to Know
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-lg mx-auto">
          Get answers about how our AI recommendation algorithm, community hubs, and data pipelines operate.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="glass rounded-2xl border border-[var(--border)] overflow-hidden transition-all hover:border-[var(--primary)]/30"
            >
              <button
                type="button"
                onClick={() => toggle(idx)}
                className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-[var(--text-primary)]"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--primary)] shrink-0 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-0 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border)]/50">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
