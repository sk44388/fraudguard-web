import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@fraudguard/schemas";
import { api, setAuthLostHandler } from "./api";

type Status = "loading" | "signed_in" | "signed_out";

interface AuthCtx {
  status: Status;
  user: User | null;
  unreachable: boolean;
  login(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  setUser(u: User): void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const start = async () => {
      try {
        const me = (await api.refresh()) ? await api.me.get() : null;
        if (!alive) return;
        setUnreachable(false);
        setUser(me);
        setStatus(me ? "signed_in" : "signed_out");
      } catch {
        if (!alive) return;
        setUnreachable(true);
        timer = setTimeout(start, 4000);
      }
    };
    start();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    setAuthLostHandler(() => {
      setUser(null);
      setStatus("signed_out");
      qc.clear();
    });
  }, [qc]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api.auth.login({ email, password });
    setUser(r.user);
    setStatus("signed_in");
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const r = await api.auth.register({ name, email, password });
    setUser(r.user);
    setStatus("signed_in");
  }, []);

  const logout = useCallback(async () => {
    await api.auth.logout();
    qc.clear();
    setUser(null);
    setStatus("signed_out");
  }, [qc]);

  const value = useMemo(() => ({ status, user, unreachable, login, register, logout, setUser }), [status, user, unreachable, login, register, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside provider");
  return c;
}

export const isStaff = (u: User | null) => u?.role === "analyst" || u?.role === "admin";
