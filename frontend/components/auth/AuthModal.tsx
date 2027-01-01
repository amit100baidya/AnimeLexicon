"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { X, Mail, Lock, User, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { trackLogin, trackSignup } from "@/lib/analytics";
import toast from "react-hot-toast";

interface Props {
  mode: "login" | "register";
  onClose: () => void;
  onSwitch: (mode: "login" | "register") => void;
}

export function AuthModal({ mode, onClose, onSwitch }: Props) {
  const { login, register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
        trackLogin("email");
        toast.success("Welcome back to AnimeLexicon! 🎌");
        onClose();
      } else {
        const res = await register(email, password, username);
        trackSignup("email");
        if (res?.needsEmailConfirm) {
          setInfoMessage("Account created! Check your email to confirm your address, then sign in.");
          onSwitch("login");
        } else {
          toast.success("Welcome to AnimeLexicon! 🎌");
          onClose();
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: "spring", duration: 0.4 }}
        className="fixed inset-0 flex items-center justify-center z-50 px-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full max-w-md glass-strong rounded-3xl border border-[var(--border)] shadow-2xl overflow-hidden relative">
          <div className="p-8">
            <button
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-all"
            >
              <X size={18} />
            </button>

            <div className="mb-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center mx-auto mb-4 shadow-md">
                <span className="text-white font-black text-xl">AL</span>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
                {mode === "login" ? "Welcome Back" : "Join AnimeLexicon"}
              </h2>
              <p className="text-[var(--text-muted)] text-xs mt-1">
                {mode === "login" ? "Sign in to access your watchlists & profile" : "Create your free social anime account"}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                  <input
                    type="text"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    minLength={2}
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
                  placeholder="Password"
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
                <p className="text-xs text-emerald-300 text-center bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2">
                  {infoMessage}
                </p>
              )}

              {error && (
                <p className="text-xs text-red-400 text-center bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl font-bold text-xs bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-md hover:shadow-lg disabled:opacity-70 transition-all flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                {mode === "login" ? "Sign In to Account" : "Create Free Account"}
              </button>
            </form>

            <p className="text-center text-xs text-[var(--text-muted)] mt-6">
              {mode === "login" ? "Don't have an account? " : "Already have an account? "}
              <button
                onClick={() => onSwitch(mode === "login" ? "register" : "login")}
                className="text-[var(--primary)] font-bold transition-colors"
              >
                {mode === "login" ? "Sign Up" : "Sign In"}
              </button>
            </p>
          </div>
        </div>
      </motion.div>
    </>
  );
}
