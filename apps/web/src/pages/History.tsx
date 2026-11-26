import { useNavigate, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ClockCounterClockwise } from "@phosphor-icons/react";
import { ModuleName, moduleLabel, type RiskBand } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { catLabel, stamp } from "../lib/format";
import { moduleIcon } from "../components/modules";
import { BandChip, Empty, PageHead, Skeleton } from "../components/ui";

export default function History() {
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const module = (params.get("module") || undefined) as ModuleName | undefined;
  const riskBand = (params.get("risk") || undefined) as RiskBand | undefined;
  const page = Number(params.get("page") ?? 1);

  const { data, isLoading } = useQuery({
    queryKey: ["analyses", "history", module, riskBand, page],
    queryFn: () => api.analyses.list({ module, riskBand, page, pageSize: 25 }),
    placeholderData: keepPreviousData,
  });

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    p.delete("page");
    setParams(p);
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <PageHead
        title="History"
        sub="Every check you've run, newest first."
        actions={
          <>
            <select className="select" style={{ width: 170 }} value={module ?? ""} onChange={(e) => setParam("module", e.target.value)} aria-label="Filter by module">
              <option value="">Every type</option>
              {ModuleName.options.filter((m) => m !== "transaction").map((m) => (
                <option key={m} value={m}>
                  {moduleLabel[m]}
                </option>
              ))}
            </select>
            <select className="select" style={{ width: 150 }} value={riskBand ?? ""} onChange={(e) => setParam("risk", e.target.value)} aria-label="Filter by risk">
              <option value="">Any risk</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </>
        }
      />
      <section className="panel">
        {isLoading ? (
          <div className="panel-pad stack">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} h={20} />
            ))}
          </div>
        ) : !data?.items.length ? (
          <Empty icon={ClockCounterClockwise} title={module || riskBand ? "Nothing matches these filters" : "No checks yet"}>
            {module || riskBand ? "Try clearing a filter." : "Paste something on Home to run your first check."}
          </Empty>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table rows">
              <thead>
                <tr>
                  <th>Result</th>
                  <th>Type</th>
                  <th>What you checked</th>
                  <th>Verdict</th>
                  <th style={{ textAlign: "right" }}>When</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => {
                  const I = moduleIcon[r.module];
                  return (
                    <tr key={r.analysisId} className="clickable" onClick={() => nav(`/analysis/${r.analysisId}`)}>
                      <td className="c-band" style={{ width: 130 }}>
                        <BandChip band={r.riskBand} status={r.status} />
                      </td>
                      <td className="c-kind" style={{ whiteSpace: "nowrap" }}>
                        <span className="row" style={{ gap: 8 }}>
                          <I size={15} className="muted" />
                          {moduleLabel[r.module]}
                        </span>
                      </td>
                      <td className="truncate c-main">
                        <a href={`/analysis/${r.analysisId}`} onClick={(e) => e.preventDefault()} style={{ color: "var(--text)" }}>
                          {r.inputPreview ?? "n/a"}
                        </a>
                      </td>
                      <td className="muted c-extra">{catLabel(r.category)}</td>
                      <td className="muted c-when" style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        {stamp(r.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data && pages > 1 && (
          <div className="row panel-head" style={{ borderTop: "1px solid var(--line)", borderBottom: 0, justifyContent: "flex-end" }}>
            <span className="muted" style={{ fontSize: 13 }}>
              Page {page} of {pages}
            </span>
            <button className="btn btn-sm" disabled={page <= 1} onClick={() => setParams((p) => (p.set("page", String(page - 1)), p))}>
              Previous
            </button>
            <button className="btn btn-sm" disabled={page >= pages} onClick={() => setParams((p) => (p.set("page", String(page + 1)), p))}>
              Next
            </button>
          </div>
        )}
      </section>
    </>
  );
}
