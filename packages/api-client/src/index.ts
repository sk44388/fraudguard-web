import type {
  Alert,
  AlertListQuery,
  AlertUpdateInput,
  AnalysisListQuery,
  AnalysisResult,
  AuditEntry,
  AuthResponse,
  CaseNote,
  ClientKind,
  FeedbackInput,
  ImpersonationInput,
  LoginInput,
  MessageInput,
  Overview,
  PaymentInput,
  ProfileInput,
  RegisterInput,
  Report,
  ReportInput,
  Role,
  ServiceHealth,
  Session,
  TransactionInput,
  UpdateMeInput,
  UrlInput,
  User,
} from "@fraudguard/schemas";

export interface TokenStore {
  getAccess(): string | null;
  getRefresh(): Promise<string | null> | string | null;
  save(tokens: { accessToken: string; refreshToken?: string }): Promise<void> | void;
  clear(): Promise<void> | void;
}

export interface ClientOptions {
  baseUrl: string;
  client: ClientKind;
  store: TokenStore;
  cookieRefresh?: boolean;
  onAuthLost?: () => void;
}

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ModelCard {
  module: string;
  version: string;
  loaded: boolean;
  card: Record<string, unknown> | null;
}

export interface ClientDownload {
  platform: string;
  label: string;
  url: string | null;
  note: string;
}

type Query = Record<string, string | number | boolean | undefined | null>;

function qs(q?: Query) {
  if (!q) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function createClient(opts: ClientOptions) {
  const base = opts.baseUrl.replace(/\/$/, "") + "/api/v1";
  let refreshing: Promise<boolean> | null = null;

  async function doRefresh(attempt = 0): Promise<boolean> {
    const rt = opts.cookieRefresh ? undefined : await opts.store.getRefresh();
    if (!opts.cookieRefresh && !rt) return false;
    const res = await fetch(`${base}/auth/refresh`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-fg-client": opts.client },
      credentials: opts.cookieRefresh ? "include" : "omit",
      body: JSON.stringify(rt ? { refreshToken: rt } : {}),
    }).catch(() => null);
    if (res?.status === 409 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 300 * (attempt + 1) + Math.random() * 300));
      return doRefresh(attempt + 1);
    }
    if (!res || res.status === 429 || res.status >= 500) throw new ApiRequestError(0, "network", "Can't reach the FraudGuard server. Check your connection.");
    if (!res.ok) {
      await opts.store.clear();
      return false;
    }
    const data = (await res.json()) as AuthResponse;
    await opts.store.save({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    return true;
  }

  function refreshOnce() {
    refreshing ??= doRefresh(0).finally(() => (refreshing = null));
    return refreshing;
  }

  async function request<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
    const headers: Record<string, string> = { "x-fg-client": opts.client };
    const token = opts.store.getAccess();
    if (token) headers.authorization = `Bearer ${token}`;
    let payload: BodyInit | undefined;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      headers["content-type"] = "application/json";
      payload = JSON.stringify(body);
    }
    let res: Response;
    try {
      res = await fetch(base + path, {
        method,
        headers,
        body: payload,
        credentials: opts.cookieRefresh ? "include" : "omit",
      });
    } catch {
      throw new ApiRequestError(0, "network", "Can't reach the FraudGuard server. Check your connection.");
    }
    if (res.status === 401 && retry && !/^\/auth\/(login|register|refresh|password)/.test(path)) {
      if (await refreshOnce()) return request<T>(method, path, body, false);
      opts.onAuthLost?.();
    }
    if (!res.ok) {
      let code = "http_" + res.status;
      let message = res.statusText || "Request failed";
      let details: unknown;
      try {
        const j = await res.json();
        code = j.error?.code ?? code;
        message = j.error?.message ?? message;
        details = j.error?.details;
      } catch {
        void 0;
      }
      throw new ApiRequestError(res.status, code, message, details);
    }
    if (res.status === 204) return undefined as T;
    const ct = res.headers.get("content-type") ?? "";
    if (ct.includes("application/json")) return (await res.json()) as T;
    return (await res.blob()) as T;
  }

  async function authed(path: string, body: unknown) {
    const data = await request<AuthResponse>("POST", path, body);
    await opts.store.save({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    return data;
  }

  return {
    refresh: refreshOnce,
    auth: {
      register: (input: Omit<RegisterInput, "client">) => authed("/auth/register", { ...input, client: opts.client }),
      login: (input: Omit<LoginInput, "client">) => authed("/auth/login", { ...input, client: opts.client }),
      sendVerification: () => request<void>("POST", "/auth/verify-email/send", {}),
      verifyEmail: (code: string) => request<User>("POST", "/auth/verify-email", { code }),
      forgotPassword: (email: string) => request<void>("POST", "/auth/password/forgot", { email }),
      resetPassword: (email: string, code: string, newPassword: string) =>
        request<void>("POST", "/auth/password/reset", { email, code, newPassword }),
      logout: async () => {
        const rt = opts.cookieRefresh ? undefined : await opts.store.getRefresh();
        await request<void>("POST", "/auth/logout", rt ? { refreshToken: rt } : {}).catch(() => undefined);
        await opts.store.clear();
      },
    },
    me: {
      get: () => request<User>("GET", "/users/me"),
      update: (input: UpdateMeInput) => request<User>("PATCH", "/users/me", input),
      changePassword: (currentPassword: string, newPassword: string) =>
        request<void>("POST", "/users/me/password", { currentPassword, newPassword }),
      sessions: () => request<Session[]>("GET", "/users/me/sessions"),
      revokeSession: (id: string) => request<void>("DELETE", `/users/me/sessions/${id}`),
      exportData: () => request<Blob>("GET", "/users/me/export"),
      deleteAccount: (password: string) => request<void>("DELETE", "/users/me", { password }),
    },
    analyses: {
      transaction: (input: TransactionInput) => request<AnalysisResult>("POST", "/analyses/transactions", input),
      payment: (input: PaymentInput, qr?: Blob | null) => {
        if (!qr) return request<AnalysisResult>("POST", "/analyses/payments", input);
        const fd = new FormData();
        fd.set("payload", JSON.stringify(input));
        fd.set("qr", qr, "qr");
        return request<AnalysisResult>("POST", "/analyses/payments", fd);
      },
      message: (input: MessageInput) => request<AnalysisResult>("POST", "/analyses/messages", input),
      url: (input: UrlInput) => request<AnalysisResult>("POST", "/analyses/urls", input),
      profile: (input: ProfileInput) => request<AnalysisResult>("POST", "/analyses/profiles", input),
      impersonation: (input: ImpersonationInput, avatars?: { reference?: Blob; suspect?: Blob }) => {
        if (!avatars?.reference && !avatars?.suspect)
          return request<AnalysisResult>("POST", "/analyses/impersonation", input);
        const fd = new FormData();
        fd.set("payload", JSON.stringify(input));
        if (avatars.reference) fd.set("referenceAvatar", avatars.reference, "reference");
        if (avatars.suspect) fd.set("suspectAvatar", avatars.suspect, "suspect");
        return request<AnalysisResult>("POST", "/analyses/impersonation", fd);
      },
      media: (file: Blob, filename: string) => {
        const fd = new FormData();
        fd.set("file", file, filename);
        fd.set("consent", "true");
        return request<AnalysisResult>("POST", "/analyses/media", fd);
      },
      get: (id: string) => request<AnalysisResult>("GET", `/analyses/${id}`),
      list: (q?: Partial<AnalysisListQuery>) => request<Page<AnalysisResult>>("GET", `/analyses${qs(q as Query)}`),
      remove: (id: string) => request<void>("DELETE", `/analyses/${id}`),
      feedback: (id: string, input: FeedbackInput) => request<void>("POST", `/analyses/${id}/feedback`, input),
      mediaUrl: (id: string) => `${base}/analyses/${id}/media`,
    },
    alerts: {
      list: (q?: Partial<AlertListQuery>) => request<Page<Alert>>("GET", `/alerts${qs(q as Query)}`),
      get: (id: string) => request<Alert & { analysis: AnalysisResult }>("GET", `/alerts/${id}`),
      update: (id: string, input: AlertUpdateInput) => request<Alert>("PATCH", `/alerts/${id}`, input),
      notes: (id: string) => request<CaseNote[]>("GET", `/alerts/${id}/notes`),
      addNote: (id: string, body: string) => request<CaseNote>("POST", `/alerts/${id}/notes`, { body }),
    },
    reports: {
      create: (input: Partial<ReportInput>) => request<Report>("POST", "/reports", input),
      list: () => request<Report[]>("GET", "/reports"),
      download: (id: string) => request<Blob>("GET", `/reports/${id}/file`),
    },
    overview: () => request<Overview>("GET", "/overview"),
    health: () => request<ServiceHealth>("GET", "/health"),
    models: () => request<ModelCard[]>("GET", "/models"),
    clients: () => request<ClientDownload[]>("GET", "/clients"),
    admin: {
      users: (q?: { page?: number; search?: string }) =>
        request<Page<User & { lastLoginAt: string | null }>>("GET", `/admin/users${qs(q)}`),
      updateUser: (id: string, input: { role?: Role; status?: "active" | "disabled" }) =>
        request<User>("PATCH", `/admin/users/${id}`, input),
      audit: (q?: { page?: number; action?: string }) => request<Page<AuditEntry>>("GET", `/admin/audit${qs(q)}`),
    },
  };
}

export type FraudGuardClient = ReturnType<typeof createClient>;
