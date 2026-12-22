"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, TOKEN_KEY } from "@/lib/api";
import { ROLE_DASHBOARD_PATH } from "@/lib/constants";
import { RoleCode, UserSummary } from "@/types";

interface AuthContextValue {
  user: UserSummary | null;
  loading: boolean;
  demoMode: boolean;
  login: (identifier: string, password: string) => Promise<UserSummary>;
  quickEnter: () => Promise<UserSummary>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  demoSwitchRole: (role: RoleCode) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  demoMode: false,
  login: async () => {
    throw new Error("AuthProvider not initialized");
  },
  quickEnter: async () => {
    throw new Error("AuthProvider not initialized");
  },
  logout: async () => {},
  refreshUser: async () => {},
  demoSwitchRole: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchMe = async () => {
    const token = typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_KEY) : null;
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const [meRes, healthRes] = await Promise.all([
        api.get<UserSummary>("/auth/me"),
        api.get("/health").catch(() => ({ data: { demo_mode: false } })),
      ]);
      setUser(meRes.data);
      setDemoMode(Boolean(healthRes.data?.demo_mode));
    } catch {
      window.localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  const login = async (identifier: string, password: string) => {
    const res = await api.post("/auth/login", { identifier, password });
    window.localStorage.setItem(TOKEN_KEY, res.data.access_token);
    setUser(res.data.user);
    setDemoMode(Boolean(res.data.demo_mode));
    const dest = ROLE_DASHBOARD_PATH[res.data.user.primary_role_code as RoleCode] || "/dashboard";
    router.push(dest);
    return res.data.user;
  };

  const quickEnter = async () => {
    const res = await api.post("/auth/quick-enter");
    window.localStorage.setItem(TOKEN_KEY, res.data.access_token);
    setUser(res.data.user);
    setDemoMode(Boolean(res.data.demo_mode));
    const dest = ROLE_DASHBOARD_PATH[res.data.user.primary_role_code as RoleCode] || "/dashboard";
    router.push(dest);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore network errors on logout
    }
    window.localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    router.push("/login");
  };

  const demoSwitchRole = async (targetRole: RoleCode) => {
    const res = await api.post("/auth/demo-switch", { target_role_code: targetRole });
    window.localStorage.setItem(TOKEN_KEY, res.data.access_token);
    setUser(res.data.user);
    setDemoMode(Boolean(res.data.demo_mode));
    router.push(ROLE_DASHBOARD_PATH[targetRole] || "/dashboard");
  };

  return (
    <AuthContext.Provider value={{ user, loading, demoMode, login, quickEnter, logout, refreshUser: fetchMe, demoSwitchRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
