"use client";
import React, { createContext, useContext, useEffect, useState } from "react";

export type BaseTheme = "obsidian" | "oled" | "light" | "cyberpunk" | "slate" | "midnight-neon";
export type Theme = BaseTheme;

export interface ColorPalette {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
}

export const PRESET_PALETTES: ColorPalette[] = [
  { name: "Sakura Crimson", primary: "#e91e63", secondary: "#7c3aed", accent: "#06b6d4" },
  { name: "Cyber Cyan", primary: "#00f2fe", secondary: "#4facfe", accent: "#ff007f" },
  { name: "Emerald Blade", primary: "#10b981", secondary: "#059669", accent: "#f59e0b" },
  { name: "Amber Flame", primary: "#f59e0b", secondary: "#d97706", accent: "#e91e63" },
  { name: "Royal Violet", primary: "#8b5cf6", secondary: "#6d28d9", accent: "#06b6d4" },
  { name: "Neon Sunburst", primary: "#ff5722", secondary: "#ff9800", accent: "#00e676" },
];

interface ThemeContextType {
  theme: BaseTheme;
  setTheme: (theme: BaseTheme) => void;
  baseTheme: BaseTheme;
  setBaseTheme: (theme: BaseTheme) => void;
  customPrimary: string;
  setCustomPrimary: (color: string) => void;
  customSecondary: string;
  setCustomSecondary: (color: string) => void;
  setPresetPalette: (palette: ColorPalette) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [baseTheme, setBaseThemeState] = useState<BaseTheme>("obsidian");
  const [customPrimary, setCustomPrimaryState] = useState<string>("#e91e63");
  const [customSecondary, setCustomSecondaryState] = useState<string>("#7c3aed");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("aniwatch_base_theme") as BaseTheme | null;
    const savedPrimary = localStorage.getItem("aniwatch_custom_primary");
    const savedSecondary = localStorage.getItem("aniwatch_custom_secondary");
    
    if (savedTheme && ["obsidian", "oled", "light", "cyberpunk", "slate", "midnight-neon"].includes(savedTheme)) {
      setBaseThemeState(savedTheme);
    }
    if (savedPrimary) setCustomPrimaryState(savedPrimary);
    if (savedSecondary) setCustomSecondaryState(savedSecondary);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("data-theme", baseTheme);
    document.documentElement.style.setProperty("--primary", customPrimary);
    document.documentElement.style.setProperty("--primary-glow", `${customPrimary}4d`);
    document.documentElement.style.setProperty("--secondary", customSecondary);
    document.documentElement.style.setProperty("--secondary-glow", `${customSecondary}4d`);
    
    localStorage.setItem("aniwatch_base_theme", baseTheme);
    localStorage.setItem("aniwatch_custom_primary", customPrimary);
    localStorage.setItem("aniwatch_custom_secondary", customSecondary);
  }, [baseTheme, customPrimary, customSecondary, mounted]);

  const setBaseTheme = (theme: BaseTheme) => setBaseThemeState(theme);
  const setCustomPrimary = (color: string) => setCustomPrimaryState(color);
  const setCustomSecondary = (color: string) => setCustomSecondaryState(color);

  const setPresetPalette = (palette: ColorPalette) => {
    setCustomPrimaryState(palette.primary);
    setCustomSecondaryState(palette.secondary);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: baseTheme,
        setTheme: setBaseTheme,
        baseTheme,
        setBaseTheme,
        customPrimary,
        setCustomPrimary,
        customSecondary,
        setCustomSecondary,
        setPresetPalette,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

