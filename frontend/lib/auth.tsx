/**
 * lib/auth.tsx
 * Real cross-device authentication backed by Supabase Auth (with FastAPI fallback if configured).
 */
"use client";
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { userApi, Token, UserProfile } from "./api";
import { getSupabase, isSupabaseConfigured } from "./supabase";

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, username: string) => Promise<{ needsEmailConfirm?: boolean }>;
  logout: () => Promise<void>;
  updateUser: (profile: UserProfile) => void;
}

const AuthContext = createContext<AuthState>({
  token: null,
  user: null,
  isLoading: false,
  login: async () => {},
  register: async () => ({}),
  logout: async () => {},
  updateUser: () => {},
});

async function loadSupabaseProfile(userId: string, email?: string, fallbackName?: string): Promise<UserProfile> {
  const sb = getSupabase();
  if (!sb) {
    return { id: userId, email, username: fallbackName || email?.split("@")[0] || "Member", avatar_color: "#e91e63" };
  }
  const { data } = await sb.from("profiles").select("id, username, avatar_color").eq("id", userId).maybeSingle();
  if (data) {
    return {
      id: data.id,
      email,
      username: data.username,
      avatar_color: data.avatar_color || "#e91e63",
    };
  }
  const safeName = (fallbackName || email?.split("@")[0] || "Member").slice(0, 28);
  await sb.from("profiles").upsert({ id: userId, username: safeName, avatar_color: "#e91e63" }).select().maybeSingle();
  return { id: userId, email, username: safeName, avatar_color: "#e91e63" };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const sb = getSupabase();

    if (isSupabaseConfigured && sb) {
      sb.auth
        .getSession()
        .then(async ({ data: { session } }) => {
          if (!active) return;
          if (session?.user) {
            setToken(session.access_token);
            const profile = await loadSupabaseProfile(
              session.user.id,
              session.user.email,
              session.user.user_metadata?.username
            );
            if (!active) return;
            setUser(profile);
          } else {
            setToken(null);
            setUser(null);
          }
        })
        .catch(() => {
          if (active) {
            setToken(null);
            setUser(null);
          }
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });

      const {
        data: { subscription },
      } = sb.auth.onAuthStateChange(async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          setToken(session.access_token);
          const profile = await loadSupabaseProfile(
            session.user.id,
            session.user.email,
            session.user.user_metadata?.username
          );
          if (active) setUser(profile);
        } else {
          setToken(null);
          setUser(null);
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    // Legacy FastAPI JWT restore (when Supabase is not configured)
    const rawStored = typeof window !== "undefined" ? localStorage.getItem("aniwatch_token") : null;
    if (!rawStored || rawStored.startsWith("local_")) {
      setIsLoading(false);
      return;
    }

    setToken(rawStored);
    userApi
      .getProfile(rawStored)
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem("aniwatch_token");
          localStorage.removeItem("aniwatch_user");
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new Error(error.message);
      if (!data.session || !data.user) throw new Error("Unable to sign in. Please check your credentials.");
      setToken(data.session.access_token);
      const profile = await loadSupabaseProfile(
        data.user.id,
        data.user.email,
        data.user.user_metadata?.username
      );
      setUser(profile);
      return;
    }

    const t: Token = await userApi.login(email, password);
    localStorage.setItem("aniwatch_token", t.access_token);
    setToken(t.access_token);
    let profile: UserProfile = { id: t.user_id, email, username: t.username, avatar_color: "#e91e63" };
    try {
      profile = await userApi.getProfile(t.access_token);
    } catch {}
    localStorage.setItem("aniwatch_user", JSON.stringify(profile));
    setUser(profile);
  }, []);

  const register = useCallback(async (email: string, password: string, username: string) => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      const cleanName = username.trim();
      const { data, error } = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { username: cleanName },
        },
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error("Registration failed.");
      // If email confirmation is enabled in Supabase, session is null until verified
      if (!data.session) {
        return { needsEmailConfirm: true };
      }
      setToken(data.session.access_token);
      const profile = await loadSupabaseProfile(data.user.id, data.user.email, cleanName);
      setUser(profile);
      return { needsEmailConfirm: false };
    }

    const t: Token = await userApi.register(email, password, username);
    localStorage.setItem("aniwatch_token", t.access_token);
    setToken(t.access_token);
    let profile: UserProfile = { id: t.user_id, email, username: t.username, avatar_color: "#e91e63" };
    try {
      profile = await userApi.getProfile(t.access_token);
    } catch {}
    localStorage.setItem("aniwatch_user", JSON.stringify(profile));
    setUser(profile);
    return { needsEmailConfirm: false };
  }, []);

  const logout = useCallback(async () => {
    const sb = getSupabase();
    if (isSupabaseConfigured && sb) {
      await sb.auth.signOut();
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("aniwatch_token");
      localStorage.removeItem("aniwatch_user");
    }
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((profile: UserProfile) => {
    setUser(profile);
    if (!isSupabaseConfigured && typeof window !== "undefined") {
      try {
        localStorage.setItem("aniwatch_user", JSON.stringify(profile));
      } catch {}
    }
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, isLoading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
