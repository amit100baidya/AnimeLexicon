/**
 * lib/auth.tsx
 * Auth state management using localStorage + React context.
 */
"use client";
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { userApi, Token, UserProfile } from "./api";

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, username: string) => Promise<void>;
  logout: () => void;
  updateUser: (profile: UserProfile) => void;
}

const AuthContext = createContext<AuthState>({
  token: null,
  user: null,
  isLoading: false,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  updateUser: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore and validate session from localStorage
  useEffect(() => {
    let active = true;
    const rawStored = localStorage.getItem("aniwatch_token");
    const storedUser = localStorage.getItem("aniwatch_user");

    // Migrate legacy JSON-stringified token object if present
    let normalizedToken = rawStored;
    if (rawStored && rawStored.startsWith("{")) {
      try {
        const parsed = JSON.parse(rawStored);
        normalizedToken = typeof parsed?.access_token === "string" ? parsed.access_token : null;
        if (normalizedToken) {
          localStorage.setItem("aniwatch_token", normalizedToken);
        } else {
          localStorage.removeItem("aniwatch_token");
        }
      } catch {
        normalizedToken = null;
        localStorage.removeItem("aniwatch_token");
      }
    }

    if (!normalizedToken) {
      setIsLoading(false);
      return;
    }

    setToken(normalizedToken);
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {}
    }

    userApi
      .getProfile(normalizedToken)
      .then((profile) => {
        if (!active) return;
        setUser(profile);
        localStorage.setItem("aniwatch_user", JSON.stringify(profile));
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("401") || msg.toLowerCase().includes("not authenticated")) {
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
    const t: Token = await userApi.login(email, password);
    localStorage.setItem("aniwatch_token", t.access_token);
    setToken(t.access_token);
    let profile: UserProfile = { id: t.user_id, username: t.username, avatar_color: "#e91e63" };
    try {
      profile = await userApi.getProfile(t.access_token);
    } catch {}
    localStorage.setItem("aniwatch_user", JSON.stringify(profile));
    setUser(profile);
  }, []);

  const register = useCallback(async (email: string, password: string, username: string) => {
    const t: Token = await userApi.register(email, password, username);
    localStorage.setItem("aniwatch_token", t.access_token);
    setToken(t.access_token);
    let profile: UserProfile = { id: t.user_id, username: t.username, avatar_color: "#e91e63" };
    try {
      profile = await userApi.getProfile(t.access_token);
    } catch {}
    localStorage.setItem("aniwatch_user", JSON.stringify(profile));
    setUser(profile);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("aniwatch_token");
    localStorage.removeItem("aniwatch_user");
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((profile: UserProfile) => {
    setUser(profile);
    try {
      localStorage.setItem("aniwatch_user", JSON.stringify(profile));
    } catch {}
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
