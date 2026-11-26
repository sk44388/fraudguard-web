import { useState, type FormEvent, type ReactNode } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Preferences, Role } from "@fraudguard/schemas";
import { api, downloadBlob } from "../lib/api";
import { useAuth } from "../lib/auth";
import { ago, stamp } from "../lib/format";
import { askNotificationPermission } from "../lib/notify";
import { Field, Notice, PageHead, Skeleton, Switch, errorText, useToast } from "../components/ui";

function Row({ title, desc, children }: { title: string; desc?: ReactNode; children: ReactNode }) {
  return (
    <div className="row" style={{ justifyContent: "space-between", padding: "14px 0", borderTop: "1px solid var(--line)", flexWrap: "nowrap", gap: 20 }}>
      <div>
        <div style={{ fontWeight: 500 }}>{title}</div>
        {desc && <div className="muted" style={{ fontSize: 13, maxWidth: "60ch" }}>{desc}</div>}
      </div>
      <div style={{ flex: "none" }}>{children}</div>
    </div>
  );
}

function usePrefs() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  return async (p: Partial<Preferences>) => {
    try {
      setUser(await api.me.update({ preferences: p }));
      toast("Saved");
    } catch (e) {
      toast(errorText(e), "error");
    }
    return user;
  };
}

function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setUser(await api.me.update({ name }));
      toast("Saved");
    } catch (er) {
      toast(errorText(er), "error");
    }
  };
  return (
    <form className="panel panel-pad stack" onSubmit={save} style={{ maxWidth: 560 }}>
      <Field label="Name" htmlFor="name">
        <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Email" htmlFor="email" hint="Email can't be changed yet.">
        <input id="email" className="input" value={user?.email ?? ""} disabled />
      </Field>
      <dl className="kv">
        <dt>Role</dt>
        <dd style={{ textTransform: "capitalize" }}>{user?.role}</dd>
        <dt>Member since</dt>
        <dd>{stamp(user?.createdAt)}</dd>
      </dl>
      <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={!name.trim() || name === user?.name}>
        Save
      </button>
    </form>
  );
}

function Security() {
  const qc = useQueryClient();
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const sessions = useQuery({ queryKey: ["sessions"], queryFn: api.me.sessions });
  const change = useMutation({
    mutationFn: () => api.me.changePassword(cur, next),
    onSuccess: () => {
      setCur("");
      setNext("");
      setErr(null);
      toast("Password changed. Other devices were signed out.");
      qc.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (e) => setErr(errorText(e)),
  });
  const revoke = useMutation({
    mutationFn: api.me.revokeSession,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sessions"] }),
  });
  return (
    <div className="stack" style={{ gap: 20, maxWidth: 720 }}>
      <form
        className="panel panel-pad stack"
        onSubmit={(e) => {
          e.preventDefault();
          change.mutate();
        }}
      >
        <h2>Change password</h2>
        <div className="grid-2">
          <Field label="Current password" htmlFor="cur">
            <input id="cur" className="input" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </Field>
          <Field label="New password" htmlFor="new" hint="At least 10 characters with letters and numbers.">
            <input id="new" className="input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
        </div>
        {err && <Notice kind="error">{err}</Notice>}
        <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={!cur || next.length < 10 || change.isPending}>
          Change password
        </button>
      </form>
      <section className="panel">
        <div className="panel-head">
          <h2>Signed-in devices</h2>
        </div>
        {sessions.isLoading ? (
          <div className="panel-pad">
            <Skeleton />
          </div>
        ) : (
          <table className="table">
            <tbody>
              {sessions.data?.map((s) => (
                <tr key={s.id}>
                  <td style={{ textTransform: "capitalize", width: 110 }}>{s.client}</td>
                  <td className="truncate muted" style={{ fontSize: 12.5 }}>
                    {s.userAgent ?? "Unknown device"}
                  </td>
                  <td className="muted" style={{ whiteSpace: "nowrap", fontSize: 12.5 }}>
                    {ago(s.lastUsedAt)}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {s.current ? (
                      <span className="tag tag-accent">This device</span>
                    ) : (
                      <button className="btn btn-sm btn-ghost" onClick={() => revoke.mutate(s.id)}>
                        Sign out
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Privacy() {
  const { user } = useAuth();
  const save = usePrefs();
  const p = user!.preferences;
  return (
    <section className="panel panel-pad" style={{ maxWidth: 720, paddingTop: 6 }}>
      <Row title="Save redacted message text" desc="Off by default. When on, scanned messages are kept with codes and account numbers removed. When off, only a short redacted preview is kept.">
        <Switch label="Save redacted message text" checked={p.saveMessageText} onChange={(v) => save({ saveMessageText: v })} />
      </Row>
      <Row title="Keep uploaded media for" desc="Files are deleted after this. Results stay in your history.">
        <select
          className="select"
          style={{ width: 150 }}
          value={p.mediaRetentionDays}
          onChange={(e) => save({ mediaRetentionDays: Number(e.target.value) })}
          aria-label="Media retention"
        >
          <option value={0}>Delete after check</option>
          <option value={1}>1 day</option>
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
        </select>
      </Row>
      <Row title="Notifications" desc="Get notified when a video check finishes while the app is in the background.">
        <Switch
          label="Notifications"
          checked={p.desktopNotifications}
          onChange={async (v) => {
            if (v) await askNotificationPermission();
            save({ desktopNotifications: v });
          }}
        />
      </Row>
      <Row title="What we never store" desc="One-time codes, passwords, PINs and card security codes. They're stripped before anything is saved, and the link checker never opens links.">
        <span />
      </Row>
    </section>
  );
}

function Data() {
  const { logout } = useAuth();
  const toast = useToast();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const exp = async () => {
    try {
      downloadBlob(await api.me.exportData(), `fraudguard-export-${new Date().toISOString().slice(0, 10)}.json`);
    } catch (e) {
      toast(errorText(e), "error");
    }
  };
  const del = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.me.deleteAccount(pw);
      await logout();
    } catch (er) {
      setErr(errorText(er));
    }
  };
  return (
    <div className="stack" style={{ gap: 20, maxWidth: 720 }}>
      <section className="panel panel-pad stack">
        <h2>Export your data</h2>
        <p className="muted" style={{ fontSize: 13.5 }}>
          Download every check, alert and note on your account as a JSON file.
        </p>
        <button className="btn" style={{ justifySelf: "start" }} onClick={exp}>
          Download export
        </button>
      </section>
      <section className="panel panel-pad stack" style={{ borderColor: "color-mix(in srgb, var(--high) 35%, var(--line))" }}>
        <h2>Delete account</h2>
        <p className="muted" style={{ fontSize: 13.5 }}>
          Removes your account, history, alerts, notes, reports and uploaded files. This can't be undone.
        </p>
        {!confirm ? (
          <button className="btn btn-danger" style={{ justifySelf: "start" }} onClick={() => setConfirm(true)}>
            Delete my account
          </button>
        ) : (
          <form onSubmit={del} className="stack" style={{ gap: 10 }}>
            <Field label="Enter your password to confirm" htmlFor="delpw">
              <input id="delpw" className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            </Field>
            {err && <Notice kind="error">{err}</Notice>}
            <div className="row">
              <button type="button" className="btn" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" disabled={!pw}>
                Delete everything
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function Users() {
  const qc = useQueryClient();
  const toast = useToast();
  const { user: me } = useAuth();
  const [search, setSearch] = useState("");
  const q = useQuery({ queryKey: ["admin-users", search], queryFn: () => api.admin.users({ search: search || undefined } as any), placeholderData: keepPreviousData });
  const upd = useMutation({
    mutationFn: (x: { id: string; role?: Role; status?: "active" | "disabled" }) => api.admin.updateUser(x.id, { role: x.role, status: x.status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast("User updated");
    },
    onError: (e) => toast(errorText(e), "error"),
  });
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Users</h2>
        <input className="input" style={{ maxWidth: 240 }} placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
      </div>
      <div style={{ overflowX: "auto" }}>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last sign-in</th>
            </tr>
          </thead>
          <tbody>
            {q.data?.items.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td className="muted">{u.email}</td>
                <td>
                  <select className="select" style={{ width: 120, padding: "5px 28px 5px 9px" }} value={u.role} disabled={u.id === me?.id} onChange={(e) => upd.mutate({ id: u.id, role: e.target.value as Role })} aria-label={`Role for ${u.name}`}>
                    <option value="user">User</option>
                    <option value="analyst">Analyst</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td>
                  {u.id === me?.id ? (
                    <span className="muted">You</span>
                  ) : (
                    <button className={`btn btn-sm${u.status === "active" ? " btn-ghost" : ""}`} onClick={() => upd.mutate({ id: u.id, status: u.status === "active" ? "disabled" : "active" })}>
                      {u.status === "active" ? "Disable" : "Enable"}
                    </button>
                  )}
                </td>
                <td className="muted" style={{ whiteSpace: "nowrap" }}>
                  {u.lastLoginAt ? ago(u.lastLoginAt) : "Never"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Audit() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const q = useQuery({ queryKey: ["audit", page, action], queryFn: () => api.admin.audit({ page, action: action || undefined }), placeholderData: keepPreviousData });
  const pages = q.data ? Math.max(1, Math.ceil(q.data.total / q.data.pageSize)) : 1;
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Audit log</h2>
        <select className="select" style={{ width: 180 }} value={action} onChange={(e) => (setAction(e.target.value), setPage(1))} aria-label="Filter actions">
          <option value="">All actions</option>
          <option value="auth">Sign-ins</option>
          <option value="alert">Alerts</option>
          <option value="admin">Admin changes</option>
          <option value="user">Account changes</option>
          <option value="report">Reports</option>
          <option value="media">Media access</option>
        </select>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Action</th>
              <th>Target</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {q.data?.items.map((a) => (
              <tr key={a.id}>
                <td className="muted" style={{ whiteSpace: "nowrap" }}>
                  {stamp(a.createdAt)}
                </td>
                <td>{a.actor?.name ?? <span className="faint">system or anonymous</span>}</td>
                <td className="mono" style={{ fontSize: 12.5 }}>
                  {a.action}
                </td>
                <td className="mono faint" style={{ fontSize: 12 }}>
                  {a.target ?? ""}
                </td>
                <td className="mono faint" style={{ fontSize: 12 }}>
                  {a.ip ?? ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row panel-head" style={{ borderTop: "1px solid var(--line)", borderBottom: 0, justifyContent: "flex-end" }}>
        <span className="muted" style={{ fontSize: 13 }}>
          Page {page} of {pages}
        </span>
        <button className="btn btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <button className="btn btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const tabs: [string, string][] = [
    ["profile", "Profile"],
    ["security", "Security"],
    ["privacy", "Privacy"],
    ["data", "Your data"],
    ...(admin ? ([["users", "Users"], ["audit", "Audit log"]] as [string, string][]) : []),
  ];
  return (
    <>
      <PageHead title="Settings" />
      <nav className="tabs">
        {tabs.map(([p, l]) => (
          <NavLink key={p} to={`/settings/${p}`} className={({ isActive }) => (isActive ? "active" : "")}>
            {l}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Navigate to="profile" replace />} />
        <Route path="profile" element={<Profile />} />
        <Route path="security" element={<Security />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="data" element={<Data />} />
        {admin && <Route path="users" element={<Users />} />}
        {admin && <Route path="audit" element={<Audit />} />}
        <Route path="*" element={<Navigate to="profile" replace />} />
      </Routes>
    </>
  );
}
