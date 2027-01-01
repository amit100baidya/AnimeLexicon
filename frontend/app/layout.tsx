import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/lib/ThemeContext";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomNav } from "@/components/layout/BottomNav";
import { Footer } from "@/components/layout/Footer";
import { GA4Script } from "@/components/layout/GA4Script";
import { ThemeCustomizer } from "@/components/ui/ThemeCustomizer";
import { StickyMobileCTA } from "@/components/layout/StickyMobileCTA";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AnimeLexicon — Anime & Manga Social Discovery Platform",
    template: "%s | AnimeLexicon",
  },
  description:
    "AnimeLexicon is a first-class anime and manga discovery, hybrid recommendation, and social community platform.",
  keywords: ["anime", "manga", "AnimeLexicon", "manga reading list", "anime discovery", "recommendations", "anime community"],
  authors: [{ name: "AnimeLexicon" }],
  openGraph: {
    title: "AnimeLexicon — Anime & Manga Discovery & Social Platform",
    description: "Discover anime and manga, track chapters, and join dedicated title hubs.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "AnimeLexicon — Anime & Manga Discovery & Social Platform",
    description: "Discover anime and manga, track chapters, and join dedicated title hubs.",
  },
  robots: { index: true, follow: true },
};

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://animelexicon.vercel.app").replace(/\/$/, "");

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      "url": siteUrl,
      "name": "AnimeLexicon",
      "description": "AI-Powered Anime & Manga Discovery, Hybrid Recommendations, and Social Community Platform",
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": `${siteUrl}/search?q={search_term_string}`
        },
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "SoftwareApplication",
      "name": "AnimeLexicon AI Sensei",
      "operatingSystem": "Web",
      "applicationCategory": "EntertainmentApplication",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      },
      "author": {
        "@type": "Person",
        "name": "Amit Baidya",
        "url": "https://github.com/amit100baidya"
      }
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`} data-theme="obsidian" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-[var(--bg-dark)] text-[var(--text-primary)] font-sans min-h-screen flex flex-col" suppressHydrationWarning>
        <GA4Script />
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <div className="flex-1 flex w-full">
              <Sidebar />
              <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
                <main className="flex-1 min-w-0">
                  {children}
                </main>
                <Footer />
              </div>
            </div>
            <StickyMobileCTA />
            <BottomNav />
            <ThemeCustomizer />
            <Toaster
              position="bottom-right"
              containerClassName="!bottom-24 lg:!bottom-6 !right-4 !left-4 sm:!left-auto"
              toastOptions={{
                style: {
                  background: "var(--bg-card)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border)",
                  borderRadius: "12px",
                },
                success: { iconTheme: { primary: "#10b981", secondary: "var(--bg-dark)" } },
                error: { iconTheme: { primary: "var(--primary)", secondary: "var(--bg-dark)" } },
              }}
            />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
