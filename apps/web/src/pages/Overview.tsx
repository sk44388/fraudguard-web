import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { moduleLabel } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { useAuth, isStaff } from "../lib/auth";
import { ago } from "../lib/format";
import { moduleIcon } from "../components/modules";
import { BandChip, Notice, Skeleton, errorText } from "../components/ui";
import { CheckBar } from "../components/CheckBar";
import { Recent } from "../components/Recent";

type Day = { date: string; low: number; medium: number; high: number };
const BANDS = ["low", "medium", "high"] as const;

function Days({ daily }: { daily: Day[] }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.low + d.medium + d.high));
  const day = at === null ? null : daily[at];
  const name = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return (
    <>
      <div className="days" onMouseLeave={() => setAt(null)}>
        {daily.map((d, i) => (
          <button
            type="button"
            key={d.date}
            className={`day${at === i ? " on" : ""}`}
            onMouseEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
            onBlur={() => setAt(null)}
            aria-label={`${name(d.date)}: ${d.high} high, ${d.medium} medium, ${d.low} low risk`}
          >
            {BANDS.map((b) => (d[b] ? <i key={b} style={{ height: `${(d[b] / max) * 100}%`, background: `var(--${b})` }} /> : null))}
          </button>
        ))}
      </div>
      <div className="days-read">
        {day ? (
          <>
            <strong>{name(day.date)}</strong>
            <span>{day.high} high</span>
            <span>{day.medium} medium</span>
            <span>{day.low} low</span>
          </>
        ) : (
          <>
            <span>{name(daily[0]!.date)}</span>
            <span style={{ marginLeft: "auto" }}>Today</span>
          </>
        )}
      </div>
    </>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const staff = isStaff(user);
  const o = useQuery({ queryKey: ["overview"], queryFn: api.overview });
  const alerts = useQuery({
    queryKey: ["alerts", "overview", staff],
    queryFn: () => api.alerts.list({ scope: staff ? "queue" : "mine", status: "open", pageSize: 4 }),
  });
  const d = o.data;
  const fresh = d && d.totals.analyses === 0;

  return (
    <>
      <section className="ask">
        <h1>What came in?</h1>
        <p>Paste it here before you click, pay or reply.</p>
        <CheckBar />
        <p className="ask-note">Checking sends it to FraudGuard. We keep a preview with codes and numbers removed.</p>
      </section>

      {o.isError && <Notice kind="error">{errorText(o.error)}</Notice>}
      {!d && !o.isError && <Skeleton h={120} />}

      {d && !fresh && (
        <div className="home-grid">
          <section className="home-main">
            <div className="home-numbers">
              <div>
                <b>{d.totals.analyses}</b>
                <span>{d.totals.analyses === 1 ? "check" : "checks"}</span>
              </div>
              <div data-hot={d.totals.high > 0 || undefined}>
                <b>{d.totals.high}</b>
                <span>high risk</span>
              </div>
              <div>
                <b>{d.totals.openAlerts}</b>
                <span>{staff ? "in the queue" : d.totals.openAlerts === 1 ? "open alert" : "open alerts"}</span>
              </div>
            </div>
            <div className="panel panel-pad">
              <div className="row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
                <h2>Last 14 days</h2>
                <div className="legend">
                  {[...BANDS].reverse().map((b) => (
                    <span key={b}>
                      <i style={{ background: `var(--${b})` }} />
                      {b[0]!.toUpperCase() + b.slice(1)}
                    </span>
                  ))}
                </div>
              </div>
              <Days daily={d.daily} />
            </div>
            <Recent modules={["sms", "otp", "url", "payment", "media_image", "media_video", "profile", "impersonation"]} title="Latest checks" />
          </section>

          <aside className="stack">
            <section className="panel">
              <div className="panel-head">
                <h2>{staff ? "Waiting for review" : "Needs a look"}</h2>
                <Link to="/intel">All</Link>
              </div>
              {alerts.isLoading ? (
                <div className="panel-pad">
                  <Skeleton />
                </div>
              ) : !alerts.data?.items.length ? (
                <p className="panel-pad muted">Nothing open. High risk results show up here.</p>
              ) : (
                <div className="module-list" style={{ padding: 6 }}>
                  {alerts.data.items.map((a) => {
                    const I = moduleIcon[a.module];
                    return (
                      <Link key={a.id} to={`/intel/${a.id}`} className="module-row">
                        <I size={18} />
                        <span className="ellipsis">{a.title}</span>
                        <span />
                        <span className="faint">{ago(a.createdAt)}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
            <section className="panel">
              <div className="panel-head">
                <h2>By type</h2>
              </div>
              <div className="module-list" style={{ padding: 6 }}>
                {d.byModule.map((m) => {
                  const I = moduleIcon[m.module];
                  return (
                    <Link key={m.module} to={`/history?module=${m.module}`} className="module-row">
                      <I size={18} />
                      <span>{moduleLabel[m.module]}</span>
                      {m.high > 0 ? <BandChip band="high" /> : <span />}
                      <span className="mono muted">{m.count}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      )}
    </>
  );
}
