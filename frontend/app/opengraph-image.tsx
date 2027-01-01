import { ImageResponse } from "next/og";

export const alt = "AnimeLexicon — AI-Powered Anime & Manga Discovery Platform";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #09090b 0%, #141420 50%, #0a0a0f 100%)",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#ffffff",
          padding: 60,
          position: "relative",
        }}
      >
        {/* Glow ambient background circles */}
        <div
          style={{
            position: "absolute",
            top: -100,
            left: -100,
            width: 500,
            height: 500,
            borderRadius: 250,
            background: "radial-gradient(circle, rgba(233, 30, 99, 0.35) 0%, rgba(233, 30, 99, 0) 70%)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -100,
            right: -100,
            width: 500,
            height: 500,
            borderRadius: 250,
            background: "radial-gradient(circle, rgba(124, 58, 237, 0.35) 0%, rgba(124, 58, 237, 0) 70%)",
            display: "flex",
          }}
        />

        {/* Top Tag Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "8px 24px",
            borderRadius: 9999,
            border: "1px solid rgba(233, 30, 99, 0.5)",
            background: "rgba(233, 30, 99, 0.15)",
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              background: "#e91e63",
              marginRight: 10,
              display: "flex",
            }}
          />
          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "#f48fb1",
              display: "flex",
            }}
          >
            AnimeLexicon v2.5 • Hybrid AI Recommender
          </div>
        </div>

        {/* Main Title */}
        <div
          style={{
            fontSize: 64,
            fontWeight: 900,
            letterSpacing: "-0.03em",
            textAlign: "center",
            lineHeight: 1.15,
            marginBottom: 20,
            color: "#ffffff",
            display: "flex",
            justifyContent: "center",
          }}
        >
          AI-Powered Anime & Manga Discovery
        </div>

        {/* Description */}
        <div
          style={{
            fontSize: 24,
            color: "#94a3b8",
            textAlign: "center",
            maxWidth: 860,
            lineHeight: 1.4,
            marginBottom: 40,
            display: "flex",
            justifyContent: "center",
          }}
        >
          Explore 24,000+ titles with Explainable AI recommendations, mood filters, chapter tracking, and real-time community hubs.
        </div>

        {/* Metric Badges */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              padding: "10px 24px",
              borderRadius: 14,
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              fontSize: 18,
              fontWeight: 600,
              color: "#f1f5f9",
              marginRight: 16,
              display: "flex",
            }}
          >
            ⚡ Sub-45ms ML Latency
          </div>
          <div
            style={{
              padding: "10px 24px",
              borderRadius: 14,
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              fontSize: 18,
              fontWeight: 600,
              color: "#f1f5f9",
              marginRight: 16,
              display: "flex",
            }}
          >
            🎯 94%+ Match Accuracy
          </div>
          <div
            style={{
              padding: "10px 24px",
              borderRadius: 14,
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              fontSize: 18,
              fontWeight: 600,
              color: "#f1f5f9",
              display: "flex",
            }}
          >
            📚 24,000+ Titles
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
