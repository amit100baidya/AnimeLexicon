import { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Recommendation Engine & Lab | AnimeLexicon",
  description: "Get personalized anime recommendations powered by Hybrid Machine Learning (TF-IDF Content-Based + SVD Collaborative Filtering) and Explainable AI.",
};

export default function RecommendationsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
