"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Menu,
  X,
  User,
  LogOut,
  BookmarkPlus,
  Star,
  Palette,
  Check,
  Bell,
  Sparkles,
  Tv,
  Users as UsersIcon,
  Layers,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { notificationsApi } from "@/lib/api";
import { SIDEBAR_ITEMS } from "@/components/layout/Sidebar";
import { avatarInitials } from "@/lib/utils";
import { AuthModal } from "@/components/auth/AuthModal";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { useTheme, Theme } from "@/lib/ThemeContext";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { user, token, logout } = useAuth();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [authModal, setAuthModal] = useState<"login" | "register" | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    notificationsApi
      .getAll(token)
      .then((res) => {
        if (active && res) setUnreadCount(res.filter((n) => !n.is_read).length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Global Autocomplete State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchFocused(false);
    }
  };

  const themesList: { key: Theme; label: string; dot: string }[] = [
    { key: "obsidian", label: "Obsidian Dark", dot: "bg-pink-500" },
    { key: "oled", label: "Midnight OLED", dot: "bg-cyan-400" },
    { key: "cyberpunk", label: "Cyberpunk Neon", dot: "bg-fuchsia-500" },
    { key: "slate", label: "Minimal Slate", dot: "bg-sky-400" },
  ];

  // Quick Autocomplete Suggestions
  const AUTOCOMPLETE_SUGGESTIONS = [
    { type: "anime", label: "Attack on Titan", category: "Anime Series", icon: <Tv className="w-3.5 h-3.5 text-sky-400" />, href: "/search?q=Attack+on+Titan" },
    { type: "anime", label: "Jujutsu Kaisen", category: "Anime Series", icon: <Tv className="w-3.5 h-3.5 text-purple-400" />, href: "/search?q=Jujutsu+Kaisen" },
    { type: "genre", label: "Dark Fantasy", category: "Genre Filter", icon: <Layers className="w-3.5 h-3.5 text-pink-400" />, href: "/explore?genre=Fantasy" },
    { type: "user", label: "LeviCaptain", category: "Community Critic", icon: <UsersIcon className="w-3.5 h-3.5 text-emerald-400" />, href: "/community" },
  ].filter(s => s.label.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <>
      <motion.nav
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
          scrolled
            ? "glass-strong shadow-lg"
            : "bg-gradient-to-b from-[var(--bg-dark)] to-transparent"
        )}
      >
        <div className="max-w-screen-2xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 gap-2 sm:gap-4 lg:gap-6">

            {/* Mobile Drawer Menu Toggle */}
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shrink-0"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            
            {/* Brand Logo: AnimeLexicon */}
            <Link href="/" className="flex items-center gap-2 shrink-0 group">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
                <span className="text-white font-display font-black text-xs sm:text-sm">AL</span>
              </div>
              <div className="flex flex-col">
                <span className="font-display font-extrabold text-base sm:text-lg tracking-tight gradient-text leading-none">
                  AnimeLexicon
                </span>
                <span className="hidden sm:block text-[10px] text-[var(--text-muted)] font-mono tracking-wider">DISCOVERY & COMMUNITY</span>
              </div>
            </Link>

            <div className="flex-1 max-w-md hidden md:block relative">
              {/* Global Search Input with Autocomplete */}
              <form onSubmit={handleGlobalSearch} className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Search anime, manga, users, genres..."
                  className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl pl-9 pr-12 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(true)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 kbd-badge cursor-pointer hover:bg-[var(--bg-card-hover)]"
                >
                  ⌘K
                </button>
              </form>

              {/* Autocomplete Dropdown */}
              <AnimatePresence>
                {searchFocused && searchQuery.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute top-full left-0 right-0 mt-2 glass-strong rounded-2xl border border-[var(--border)] shadow-2xl p-2 z-50 space-y-1"
                  >
                    <div className="px-3 py-1 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Search Suggestions
                    </div>
                    {AUTOCOMPLETE_SUGGESTIONS.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          router.push(item.href);
                          setSearchFocused(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left hover:bg-[var(--bg-card-hover)] transition-colors group"
                      >
                        <div className="flex items-center gap-2.5">
                          {item.icon}
                          <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                        </div>
                        <span className="text-[10px] text-[var(--text-muted)] font-mono">{item.category}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex-1 md:hidden" />

            {/* Notifications Shortcut Link */}
            <Link
              href="/notifications"
              className="p-2 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all relative shrink-0"
              title="Notifications"
            >
              <Bell className="w-4 h-4 text-amber-400" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse" />
              )}
            </Link>

            {/* Theme Selector Toggle */}
            <div className="relative shrink-0 hidden sm:block">
              <button
                onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                className="p-2 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all"
                title="Change Theme"
              >
                <Palette className="w-4 h-4 text-[var(--accent)]" />
              </button>

              <AnimatePresence>
                {themeMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-48 glass-strong rounded-2xl border border-[var(--border)] shadow-2xl p-1.5 z-50"
                  >
                    <div className="px-3 py-1.5 text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Select Theme
                    </div>
                    {themesList.map((t) => (
                      <button
                        key={t.key}
                        onClick={() => {
                          setTheme(t.key);
                          setThemeMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                          theme === t.key
                            ? "bg-[var(--primary-glow)] text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${t.dot}`} />
                          <span>{t.label}</span>
                        </div>
                        {theme === t.key && <Check className="w-3.5 h-3.5 text-[var(--primary)]" />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Auth Profile Menu */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1 rounded-xl hover:bg-[var(--bg-card-hover)] transition-all"
                >
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-md"
                    style={{ background: user.avatar_color || "var(--primary)" }}
                  >
                    {avatarInitials(user.username)}
                  </div>
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-56 glass-strong rounded-2xl border border-[var(--border)] shadow-2xl overflow-hidden z-50"
                    >
                      <div className="px-4 py-3 border-b border-[var(--border)]">
                        <p className="text-sm font-bold text-[var(--text-primary)]">{user.username}</p>
                        <p className="text-xs text-[var(--text-muted)]">AnimeLexicon Member</p>
                      </div>
                      <div className="p-1.5 space-y-0.5">
                        <Link
                          href="/profile"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-all"
                        >
                          <User size={15} /> My Social Profile
                        </Link>
                        <Link
                          href="/watchlist"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-all"
                        >
                          <BookmarkPlus size={15} /> My Watchlist
                        </Link>
                        <Link
                          href="/lists"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-all"
                        >
                          <Layers size={15} /> Custom Anime Lists
                        </Link>
                        <button
                          onClick={() => {
                            logout();
                            setUserMenuOpen(false);
                          }}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all w-full text-left"
                        >
                          <LogOut size={15} /> Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="sm:hidden px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md whitespace-nowrap shrink-0"
                >
                  Sign In
                </Link>
                <div className="hidden sm:flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setAuthModal("login")}
                    className="px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => setAuthModal("register")}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md hover:shadow-lg transition-all whitespace-nowrap"
                  >
                    Join AnimeLexicon
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </motion.nav>

      {/* Mobile Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ type: "tween", duration: 0.22 }}
              className="relative w-72 max-w-[85vw] h-full glass-strong border-r border-[var(--border)] p-4 flex flex-col gap-4 overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] flex items-center justify-center">
                    <span className="text-white font-display font-black text-xs">AL</span>
                  </div>
                  <span className="font-display font-extrabold text-base gradient-text">AnimeLexicon</span>
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  handleGlobalSearch(e);
                  setMobileOpen(false);
                }}
                className="relative"
              >
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search anime, manga..."
                  className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                />
              </form>

              <div className="space-y-1 flex-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all",
                        isActive
                          ? "bg-[var(--primary)] text-white shadow-md"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.href === "/notifications" && unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--primary)] text-white text-[10px]">
                          {unreadCount}
                        </span>
                      )}
                      {item.badge && item.href !== "/notifications" && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase font-mono bg-[var(--primary-glow)] text-[var(--primary)]">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[var(--border)] space-y-2">
                {user ? (
                  <button
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20"
                  >
                    <LogOut size={14} /> Sign Out ({user.username})
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="text-center py-2.5 rounded-xl text-xs font-bold glass border border-[var(--border)] text-[var(--text-primary)]"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/login?mode=register"
                      onClick={() => setMobileOpen(false)}
                      className="text-center py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white"
                    >
                      Join
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Command Palette Modal */}
      <CommandPalette isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* Auth Modal */}
      <AnimatePresence>
        {authModal && (
          <AuthModal
            mode={authModal}
            onClose={() => setAuthModal(null)}
            onSwitch={(m) => setAuthModal(m)}
          />
        )}
      </AnimatePresence>

      {/* Outside click handler */}
      {(userMenuOpen || themeMenuOpen || searchFocused) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setUserMenuOpen(false);
            setThemeMenuOpen(false);
            setSearchFocused(false);
          }}
        />
      )}
    </>
  );
}
