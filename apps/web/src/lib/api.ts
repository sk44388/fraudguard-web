import { createClient, type TokenStore } from "@fraudguard/api-client";

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export const isDesktop = typeof window !== "undefined" && !!window.__TAURI_INTERNALS__;

let access: string | null = null;

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

const webStore: TokenStore = {
  getAccess: () => access,
  getRefresh: () => null,
  save: (t) => {
    access = t.accessToken;
  },
  clear: () => {
    access = null;
  },
};

const desktopStore: TokenStore = {
  getAccess: () => access,
  getRefresh: async () => (await tauriInvoke<string | null>("secret_get", { key: "refresh" }).catch(() => null)) ?? null,
  save: async (t) => {
    access = t.accessToken;
    if (t.refreshToken) await tauriInvoke("secret_set", { key: "refresh", value: t.refreshToken });
  },
  clear: async () => {
    access = null;
    await tauriInvoke("secret_delete", { key: "refresh" }).catch(() => undefined);
  },
};

export function apiBase() {
  if (!isDesktop) return import.meta.env.VITE_API_URL ?? "";
  return localStorage.getItem("fg.server") || import.meta.env.VITE_API_URL || "http://localhost:4000";
}

let onLost: () => void = () => undefined;
export const setAuthLostHandler = (fn: () => void) => {
  onLost = fn;
};

export const api = createClient({
  baseUrl: apiBase(),
  client: isDesktop ? "desktop" : "web",
  store: isDesktop ? desktopStore : webStore,
  cookieRefresh: !isDesktop,
  onAuthLost: () => onLost(),
});

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function fetchAuthed(url: string) {
  const token = (isDesktop ? desktopStore : webStore).getAccess();
  const res = await fetch(url, { headers: token ? { authorization: `Bearer ${token}` } : {}, credentials: "include" });
  if (!res.ok) throw new Error(String(res.status));
  return res.blob();
}
