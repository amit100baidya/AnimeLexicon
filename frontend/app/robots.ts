import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://animelexicon.vercel.app").replace(/\/$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/messages", "/notifications"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
