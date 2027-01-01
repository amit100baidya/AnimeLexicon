"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, User, Eye, EyeOff, Loader2, ShieldCheck, Cloud, Trophy } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { trackLogin, trackSignup } from "@/lib/analytics";
import toast from "react-hot-toast";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/profile";
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";

  const { user, isLoading, login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(nextPath.startsWith("/") ? nextPath : "/profile");
    }
  }, [user, isLoading, nextPath, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
        trackLogin("email");
        toast.success("Welcome back to AnimeLexicon!");
        router.replace(nextPath.startsWith("/") ? nextPath : "/profile");
      } else {
        const res = await register(email, password, username);
        trackSignup("email");
        if (res?.needsEmailConfirm) {
          setInfoMessage("Account created! Please check your email to confirm your address, then sign in.");
          setMode("login");
        } else {
          toast.success("Account created! Your watchlist now syncs across devices.");
          router.replace(nextPath.startsWith("/") ? nextPath : "/profile");
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 flex items-center justify-center bg-[var(--bg-dark)]">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 glass-strong border border-[var(--border)] rounded-3xl overflow-hidden shadow-2xl">
        {/* Left info panel */}
        <div className="md:col-span-5 p-8 bg-gradient-to-br from-purple-950/60 via-pink-950/40 to-[var(--bg-card)] border-b md:border-b-0 md:border-r border-[var(--border)] flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center shadow-lg">
                <span className="text-white font-display font-black text-sm">AL</span>
              </div>
              <span className="font-display font-extrabold text-xl gradient-text">AnimeLexicon</span>
            </Link>

            <h1 className="font-display font-extrabold text-2xl text-[var(--text-primary)] leading-tight">
              Your anime world, synced everywhere.
            </h1>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Sign in with your account to save watchlists, rate shows, and unlock rare achievements across every browser and device.
            </p>
          </div>

          <div className="space-y-3 text-xs text-[var(--text-secondary)]">
            <div className="flex items-center gap-2.5">
              <Cloud className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Cloud-synced watchlist &amp; ratings across devices</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Server-verified achievements with live rarity %</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Protected with Supabase Auth &amp; Row Level Security</span>
            </div>
          </div>
        </div>

        {/* Right auth form */}
        <div className="md:col-span-7 p-8 sm:p-10">
          <div className="mb-6">
            <h2 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">
              {mode === "login" ? "Sign In" : "Create Account"}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {mode === "login"
                ? "Enter your email and password to access your synced profile."
                : "Start tracking anime and climbing the achievement tiers."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                <input
                  type="text"
                  placeholder="Username (2–32 chars)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  minLength={2}
                  maxLength={32}
                  className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl pl-11 pr-4 py-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl pl-11 pr-4 py-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
              <input
                type={showPass ? "text" : "password"}
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl pl-11 pr-11 py-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {infoMessage && (
              <p className="text-xs text-emerald-300 text-center bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2.5">
                {infoMessage}
              </p>
            )}

            {error && (
              <p className="text-xs text-red-400 text-center bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl font-bold text-xs bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md hover:shadow-lg disabled:opacity-70 transition-all flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
              {mode === "login" ? "Sign In to Account" : "Create Free Account"}
            </button>
          </form>

          <p className="text-center text-xs text-[var(--text-muted)] mt-6">
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setError("");
                setInfoMessage("");
                setMode(mode === "login" ? "register" : "login");
              }}
              className="text-[var(--primary)] font-bold hover:underline"
            >
              {mode === "login" ? "Sign Up" : "Sign In"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-24 flex items-center justify-center text-xs text-[var(--text-muted)]">
          Loading sign in...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
