import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LockKey } from "@phosphor-icons/react";
import { useAuth } from "../lib/auth";
import { BrandMark } from "../components/BrandMark";
import { api, isDesktop } from "../lib/api";
import { Field, Notice, SubmitButton, errorText } from "../components/ui";

const why = [
  "Asks you to update or share account details",
  "Pushes you to act fast",
  "Tells you to call or WhatsApp a personal number",
  "Contains a link",
];

function Mark({ n, children }: { n: number; children: ReactNode }) {
  return (
    <mark style={{ animationDelay: `${300 + n * 160}ms` }}>
      {children}
      <sup>{n}</sup>
    </mark>
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-aside">
        <div className="brand" style={{ padding: 0 }}>
          <BrandMark />
          FraudGuard
        </div>
        <div>
          <h1>Check it before you click, pay or reply.</h1>
          <p className="lede">Texts, links, UPI requests, photos and profiles.</p>
          <figure className="auth-specimen">
            <p className="marked">
              Dear customer, your bank account will be <Mark n={2}>blocked</Mark> <Mark n={2}>today</Mark>. <Mark n={1}>Update your PAN</Mark> at{" "}
              <Mark n={4}>http://bank-kyc.example/update</Mark> or <Mark n={3}>call 98765 43210</Mark> to avoid suspension.
            </p>
            <ol>
              {why.map((w, i) => (
                <li key={w}>
                  <span className="reason-n">{i + 1}</span>
                  {w}
                </li>
              ))}
            </ol>
            <figcaption className="sr-only">An example scam message with the risky parts marked and explained</figcaption>
          </figure>
        </div>
        <p className="faint" style={{ fontSize: 12.5, display: "flex", gap: 8, alignItems: "flex-start", maxWidth: "52ch" }}>
          <LockKey size={15} style={{ flex: "none", marginTop: 2 }} />
          Codes, passwords and card numbers are removed before anything is saved. Results are risk assessments, not proof.
        </p>
      </aside>
      <main className="auth-main">
        <div style={{ maxWidth: 380, width: "100%", margin: "0 auto" }}>{children}</div>
        <p className="faint" style={{ fontSize: 12.5, textAlign: "center", marginTop: 28 }}>
          <Link to="/privacy">Privacy</Link>
          {"  ·  "}
          <Link to="/terms">Terms</Link>
        </p>
      </main>
    </div>
  );
}

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [server, setServer] = useState(() => localStorage.getItem("fg.server") ?? "");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
      nav(loc.state?.from ?? "/", { replace: true });
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <h2 style={{ fontSize: 22, marginBottom: 6 }}>{mode === "login" ? "Sign in" : "Create your account"}</h2>
      <p className="muted" style={{ marginBottom: 24 }}>
        {mode === "login" ? (
          <>
            New here? <Link to="/register">Create an account</Link>
          </>
        ) : (
          <>
            Already have one? <Link to="/login">Sign in</Link>
          </>
        )}
      </p>
      <form onSubmit={submit} noValidate className="auth-form">
        {mode === "register" && (
          <Field label="Name" htmlFor="name">
            <input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
        )}
        <Field label="Email" htmlFor="email">
          <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password" htmlFor="password" hint={mode === "register" ? "At least 10 characters with letters and numbers." : undefined}>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        {mode === "login" && (
          <Link to="/forgot" state={{ email }} style={{ fontSize: 13, justifySelf: "start", marginTop: -6 }}>
            Forgot password?
          </Link>
        )}
        {mode === "register" && (
          <label className="check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>
              I agree to the <Link to="/terms">Terms</Link> and have read the <Link to="/privacy">Privacy policy</Link>.
            </span>
          </label>
        )}
        {isDesktop && (
          <Field label="Server" htmlFor="server" hint="Leave empty to use the default server.">
            <input
              id="server"
              className="input mono"
              placeholder="https://"
              value={server}
              onChange={(e) => {
                setServer(e.target.value);
                if (e.target.value) localStorage.setItem("fg.server", e.target.value.trim());
                else localStorage.removeItem("fg.server");
              }}
              onBlur={() => window.location.reload()}
            />
          </Field>
        )}
        {err && <Notice kind="error">{err}</Notice>}
        <SubmitButton busy={busy} disabled={mode === "register" && !agree}>
          {mode === "login" ? "Sign in" : "Create account"}
        </SubmitButton>
      </form>
    </AuthShell>
  );
}

export function ForgotPage() {
  const loc = useLocation() as { state?: { email?: string } };
  const nav = useNavigate();
  const [step, setStep] = useState<"email" | "code" | "done">("email");
  const [email, setEmail] = useState(loc.state?.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setErr(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <h2 style={{ fontSize: 22, marginBottom: 6 }}>Reset your password</h2>
      {step === "email" && (
        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await api.auth.forgotPassword(email);
              setStep("code");
            });
          }}
        >
          <p className="muted">We'll email you a 6-digit code.</p>
          <Field label="Email" htmlFor="email">
            <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {err && <Notice kind="error">{err}</Notice>}
          <SubmitButton busy={busy} disabled={!email.includes("@")}>
            Send code
          </SubmitButton>
          <Link to="/login" style={{ fontSize: 13 }}>
            Back to sign in
          </Link>
        </form>
      )}
      {step === "code" && (
        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await api.auth.resetPassword(email, code, password);
              setStep("done");
            });
          }}
        >
          <p className="muted">If {email} has an account, a code is on its way. It works for 15 minutes.</p>
          <Field label="Code" htmlFor="code">
            <input
              id="code"
              className="input mono code-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <Field label="New password" htmlFor="new" hint="At least 10 characters with letters and numbers.">
            <input id="new" className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {err && <Notice kind="error">{err}</Notice>}
          <SubmitButton busy={busy} disabled={code.length !== 6 || password.length < 10}>
            Set new password
          </SubmitButton>
          <button type="button" className="btn btn-ghost btn-sm" style={{ justifySelf: "start" }} onClick={() => setStep("email")}>
            Use a different email
          </button>
        </form>
      )}
      {step === "done" && (
        <div className="auth-form">
          <Notice>Password changed. You've been signed out everywhere else.</Notice>
          <button className="btn btn-primary btn-lg" onClick={() => nav("/login", { replace: true })}>
            Sign in
          </button>
        </div>
      )}
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const { user, setUser, logout } = useAuth();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      setUser(await api.auth.verifyEmail(code));
    } catch (er) {
      setErr(errorText(er));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setErr(null);
    setNote(null);
    try {
      await api.auth.sendVerification();
      setNote("New code sent.");
    } catch (er) {
      setErr(errorText(er));
    }
  };

  return (
    <AuthShell>
      <h2 style={{ fontSize: 22, marginBottom: 6 }}>Confirm your email</h2>
      <form className="auth-form" onSubmit={verify}>
        <p className="muted">
          We sent a 6-digit code to <strong style={{ color: "var(--text)", fontWeight: 500 }}>{user?.email}</strong>. Check spam if you can't see it.
        </p>
        <Field label="Code" htmlFor="code">
          <input
            id="code"
            className="input mono code-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        </Field>
        {err && <Notice kind="error">{err}</Notice>}
        {note && <Notice>{note}</Notice>}
        <SubmitButton busy={busy} disabled={code.length !== 6}>
          Confirm
        </SubmitButton>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resend}>
            Send a new code
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => logout()}>
            Sign out
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
