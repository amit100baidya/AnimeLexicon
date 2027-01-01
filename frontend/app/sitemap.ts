import { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://animelexicon.vercel.app").replace(/\/$/, "");
  const lastModified = new Date();

  const routes = [
    "",
    "/explore",
    "/search",
    "/recommendations",
    "/manga",
    "/calendar",
    "/chat",
    "/community",
    "/lists",
    "/watchlist",
    "/about",
    "/faq",
    "/privacy",
    "/terms",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified,
    changeFrequency: route === "" || route === "/explore" || route === "/calendar" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : route === "/recommendations" || route === "/explore" ? 0.9 : 0.7,
  }));
}
