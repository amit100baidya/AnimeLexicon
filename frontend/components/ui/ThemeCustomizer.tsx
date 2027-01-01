"use client";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Palette, Sun, Moon, Sparkles, Check, X, RefreshCw } from "lucide-react";
import { useTheme, PRESET_PALETTES, BaseTheme } from "@/lib/ThemeContext";

export function ThemeCustomizer() {
  const [isOpen, setIsOpen] = useState(false);
  const { baseTheme, setBaseTheme, customPrimary, setCustomPrimary, setPresetPalette } = useTheme();

  const themes: { key: BaseTheme; label: string; icon: any }[] = [
    { key: "obsidian", label: "Obsidian Dark", icon: Moon },
    { key: "oled", label: "Midnight OLED", icon: Moon },
    { key: "light", label: "Clean Light", icon: Sun },
    { key: "cyberpunk", label: "Cyberpunk", icon: Sparkles },
    { key: "slate", label: "Titanium Slate", icon: Moon },
    { key: "midnight-neon", label: "Midnight Neon", icon: Sparkles },
  ];

  return (
    <>
      {/* Floating Theme Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-36 right-4 md:bottom-24 lg:bottom-6 lg:right-6 z-40 p-3 rounded-full bg-[var(--primary)] text-white shadow-2xl hover:scale-110 transition-transform flex items-center justify-center border border-white/20"
        title="Live Theme Palette Customizer"
        aria-label="Open theme customizer"
      >
        <Palette className="w-5 h-5" />
      </button>

      {/* Theme Drawer Modal */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="w-full max-w-sm glass-strong border border-[var(--border)] rounded-3xl p-6 shadow-2xl space-y-6 overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-[var(--primary)]" />
                  <h2 className="font-display font-extrabold text-base text-[var(--text-primary)]">
                    Theme & Color Palette
                  </h2>
                </div>
                <button onClick={() => setIsOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Base Theme Modes */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Base Display Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {themes.map((t) => {
                    const Icon = t.icon;
                    const isActive = baseTheme === t.key;
                    return (
                      <button
                        key={t.key}
                        onClick={() => setBaseTheme(t.key)}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                          isActive
                            ? "border-[var(--primary)] bg-[var(--primary-glow)] text-[var(--text-primary)]"
                            : "border-[var(--border)] glass text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preset Palettes */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Preset Color Palettes
                </label>
                <div className="space-y-2">
                  {PRESET_PALETTES.map((p) => {
                    const isActive = customPrimary.toLowerCase() === p.primary.toLowerCase();
                    return (
                      <button
                        key={p.name}
                        onClick={() => setPresetPalette(p)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all ${
                          isActive
                            ? "border-[var(--primary)] bg-[var(--primary-glow)] text-[var(--text-primary)]"
                            : "border-[var(--border)] glass text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm" style={{ background: p.primary }} />
                          <span>{p.name}</span>
                        </div>
                        {isActive && <Check className="w-4 h-4 text-[var(--primary)]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Accent Hex Color Picker */}
              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Custom Hex Accent Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customPrimary}
                    onChange={(e) => setCustomPrimary(e.target.value)}
                    className="w-10 h-10 rounded-xl bg-transparent border-0 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={customPrimary}
                    onChange={(e) => setCustomPrimary(e.target.value)}
                    className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>

              {/* Live Preview Box */}
              <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] space-y-2 text-xs">
                <span className="font-bold text-[var(--primary)]">Live Theme Accent Preview</span>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Buttons, highlights, and glowing cards respond in real time to your color choices.
                </p>
                <button className="w-full py-2 rounded-xl bg-[var(--primary)] text-white font-bold shadow-md">
                  Sample Primary Button
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
