/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Anime dark palette
        dark: {
          DEFAULT: "#0a0a0f",
          50: "#12121a",
          100: "#1a1a26",
          200: "#1e1e2e",
          300: "#252538",
          400: "#2d2d42",
          card: "#141420",
          border: "#2a2a3e",
        },
        primary: {
          DEFAULT: "#e91e63",
          50: "#fce4ec",
          100: "#f48fb1",
          400: "#f06292",
          500: "#e91e63",
          600: "#c2185b",
          700: "#ad1457",
          glow: "rgba(233, 30, 99, 0.3)",
        },
        secondary: {
          DEFAULT: "#7c3aed",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
          glow: "rgba(124, 58, 237, 0.3)",
        },
        accent: {
          cyan: "#06b6d4",
          amber: "#f59e0b",
          green: "#10b981",
          orange: "#f97316",
        },
        text: {
          primary: "#f0f0f5",
          secondary: "#a0a0b8",
          muted: "#6b6b80",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        display: ["var(--font-outfit)", "Outfit", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "hero-gradient": "linear-gradient(135deg, #0a0a0f 0%, #1a0a2e 50%, #0a1a2e 100%)",
        "card-gradient": "linear-gradient(145deg, #1a1a26, #12121a)",
        "primary-gradient": "linear-gradient(135deg, #e91e63, #7c3aed)",
        "secondary-gradient": "linear-gradient(135deg, #7c3aed, #06b6d4)",
      },
      boxShadow: {
        "primary-glow": "0 0 30px rgba(233, 30, 99, 0.4)",
        "secondary-glow": "0 0 30px rgba(124, 58, 237, 0.4)",
        "card-hover": "0 20px 60px rgba(0, 0, 0, 0.6), 0 0 20px rgba(233, 30, 99, 0.15)",
        glass: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-in-out",
        "slide-up": "slideUp 0.4s ease-out",
        "slide-in-right": "slideInRight 0.4s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float": "float 6s ease-in-out infinite",
        "glow-pulse": "glowPulse 2s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
      },
      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        slideUp: { "0%": { opacity: "0", transform: "translateY(20px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        slideInRight: { "0%": { opacity: "0", transform: "translateX(20px)" }, "100%": { opacity: "1", transform: "translateX(0)" } },
        float: { "0%, 100%": { transform: "translateY(0px)" }, "50%": { transform: "translateY(-10px)" } },
        glowPulse: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(233, 30, 99, 0.3)" },
          "50%": { boxShadow: "0 0 40px rgba(233, 30, 99, 0.6)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      backdropBlur: { xs: "2px" },
    },
  },
  plugins: [],
};

export default config;
