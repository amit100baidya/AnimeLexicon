import { Metadata } from "next";
import { FAQSection } from "@/components/home/FAQSection";

export const metadata: Metadata = {
  title: "FAQs | AnimeLexicon Anime Discovery",
  description: "Frequently asked questions about AnimeLexicon's hybrid ML recommendations, dataset, and community hubs.",
};

export default function FAQPage() {
  return (
    <div className="min-h-screen pt-20 pb-16 bg-[var(--bg-dark)]">
      <FAQSection />
    </div>
  );
}
