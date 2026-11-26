import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle,
  Info,
  Minus,
  Warning,
  WarningOctagon,
  type Icon,
} from "@phosphor-icons/react";
import type { RiskBand } from "@fraudguard/schemas";

const bandIcon: Record<RiskBand, Icon> = { low: CheckCircle, medium: Warning, high: WarningOctagon };
const bandText: Record<RiskBand, string> = { low: "Low risk", medium: "Medium risk", high: "High risk" };

export function BandChip({ band, large, status }: { band: RiskBand | null; large?: boolean; status?: string }) {
  if (!band) {
    const label = status === "failed" ? "Failed" : status === "queued" || status === "running" ? "Checking" : "No rating";
    return <span className={`band band-none${large ? " band-lg" : ""}`}>{label}</span>;
  }
  const I = bandIcon[band];
  return (
    <span className={`band band-${band}${large ? " band-lg" : ""}`}>
      <I size={large ? 17 : 14} weight="fill" aria-hidden />
      {bandText[band]}
    </span>
  );
}

export function DirectionIcon({ d }: { d?: "up" | "down" | null }) {
  if (d === "up") return <ArrowUpRight size={15} weight="bold" className="up" aria-label="raises risk" />;
  if (d === "down") return <ArrowDownRight size={15} weight="bold" className="down" aria-label="lowers risk" />;
  return <Minus size={15} className="neutral" aria-hidden />;
}

export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

export function Empty({ icon: I, title, children, action }: { icon: Icon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="icon">
        <I size={18} />
      </span>
      <h3>{title}</h3>
      {children && <p style={{ maxWidth: "52ch" }}>{children}</p>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn" | "error"; children: ReactNode }) {
  const I = kind === "error" ? WarningOctagon : kind === "warn" ? Warning : Info;
  return (
    <div className={`notice notice-${kind}`} role={kind === "error" ? "alert" : undefined}>
      <I size={16} weight={kind === "info" ? "regular" : "fill"} />
      <div>{children}</div>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <span className="error">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <span className="switch">
      <input type="checkbox" role="switch" aria-label={label} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </span>
  );
}

export function Spinner() {
  return <span className="spinner" aria-hidden />;
}

export function SubmitButton({ busy, children, disabled, ...rest }: { busy?: boolean; children: ReactNode; disabled?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="submit" className="btn btn-primary btn-lg" disabled={busy || disabled} {...rest}>
      {busy && <Spinner />}
      {children}
    </button>
  );
}

export function Skeleton({ h = 14, w = "100%", style }: { h?: number; w?: number | string; style?: React.CSSProperties }) {
  return <div className="skeleton" style={{ height: h, width: w, ...style }} />;
}

type Toast = { id: number; text: string; kind: "ok" | "error" };
const ToastCtx = createContext<(text: string, kind?: "ok" | "error") => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: "ok" | "error" = "ok") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, text, kind }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-wrap" aria-live="polite">
        {items.map((t) => (
          <div className="toast" key={t.id}>
            {t.kind === "ok" ? (
              <CheckCircle size={17} weight="fill" color="var(--low)" />
            ) : (
              <WarningOctagon size={17} weight="fill" color="var(--high)" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

export function errorText(e: unknown) {
  if (e && typeof e === "object" && "message" in e) return String((e as Error).message);
  return "Something went wrong.";
}
