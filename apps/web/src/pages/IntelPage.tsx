import { useNavigate, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "@phosphor-icons/react";
import { ModuleName, moduleLabel, type AlertStatus } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { isStaff, useAuth } from "../lib/auth";
import { ago, humanize } from "../lib/format";
import { moduleIcon } from "../components/modules";
import { BandChip, Empty, PageHead, Skeleton } from "../components/ui";

const statusColor: Record<AlertStatus, string> = {
  open: "var(--high)",
  in_review: "var(--medium)",
  resolved: "var(--low)",
  dismissed: "var(--text-faint)",
};

export default function IntelPage() {
  const { user } = useAuth();
  const staff = isStaff(user);
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const scope = (params.get("scope") ?? (staff ? "queue" : "mine")) as "mine" | "queue" | "assigned";
  const status = (params.get("status") || undefined) as AlertStatus | undefined;
  const module = (params.get("module") || undefined) as ModuleName | undefined;

  const { data, isLoading } = useQuery({
    queryKey: ["alerts", "list", scope, status, module],
    queryFn: () => api.alerts.list({ scope, status, module, pageSize: 50 }),
    placeholderData: keepPreviousData,
  });

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p);
  };

  return (
    <>
      <PageHead
        title={staff ? "Review queue" : "Alerts"}
        sub={
          staff
            ? "High risk results from every user. Pick one up, review the signals, note what you found and close it."
            : "High risk results raise an alert. Mark them resolved once you've dealt with them, or dismiss ones that were wrong."
        }
      />
      {staff && (
        <div className="tabs" role="tablist">
          {(
            [
              ["queue", "Open queue"],
              ["assigned", "Assigned to me"],
              ["mine", "My own alerts"],
            ] as const
          ).map(([v, l]) => (
            <button key={v} role="tab" aria-selected={scope === v} className={scope === v ? "active" : ""} onClick={() => set("scope", v)}>
              {l}
            </button>
          ))}
        </div>
      )}
      <div className="row" style={{ marginBottom: 14 }}>
        <select className="select" style={{ width: 160 }} value={status ?? ""} onChange={(e) => set("status", e.target.value)} aria-label="Status">
          <option value="">{scope === "queue" ? "Open and in review" : "Any status"}</option>
          <option value="open">Open</option>
          <option value="in_review">In review</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <select className="select" style={{ width: 170 }} value={module ?? ""} onChange={(e) => set("module", e.target.value)} aria-label="Module">
          <option value="">Every type</option>
          {ModuleName.options.filter((m) => m !== "transaction").map((m) => (
            <option key={m} value={m}>
              {moduleLabel[m]}
            </option>
          ))}
        </select>
        {data && <span className="muted" style={{ fontSize: 13 }}>{data.total} total</span>}
      </div>
      <section className="panel">
        {isLoading ? (
          <div className="panel-pad stack">
            <Skeleton h={20} />
            <Skeleton h={20} />
          </div>
        ) : !data?.items.length ? (
          <Empty icon={ShieldCheck} title="Nothing here">
            {scope === "queue" ? "The queue is clear." : "No alerts match these filters."}
          </Empty>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table rows">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Alert</th>
                  {staff && scope !== "mine" && <th>User</th>}
                  <th>Status</th>
                  {staff && <th>Assignee</th>}
                  <th style={{ textAlign: "right" }}>Raised</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => {
                  const I = moduleIcon[a.module];
                  return (
                    <tr key={a.id} className="clickable" onClick={() => nav(`/intel/${a.id}`)}>
                      <td className="c-band" style={{ width: 120 }}>
                        <BandChip band={a.severity} />
                      </td>
                      <td className="c-main">
                        <span className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
                          <I size={15} className="muted" />
                          <a href={`/intel/${a.id}`} onClick={(e) => e.preventDefault()} style={{ color: "var(--text)" }}>
                            {a.title}
                          </a>
                          {a.noteCount > 0 && <span className="faint mono" style={{ fontSize: 12 }}>{a.noteCount} notes</span>}
                        </span>
                      </td>
                      {staff && scope !== "mine" && <td className="muted c-extra">{a.ownerName ?? "n/a"}</td>}
                      <td className="c-kind">
                        <span style={{ color: statusColor[a.status], fontSize: 13 }}>{humanize(a.status)}</span>
                      </td>
                      {staff && <td className="muted c-extra">{a.assignee?.name ?? "Unassigned"}</td>}
                      <td className="muted c-when" style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        {ago(a.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
