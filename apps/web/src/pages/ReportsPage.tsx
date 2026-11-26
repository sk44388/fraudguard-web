import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DownloadSimple, FileText } from "@phosphor-icons/react";
import { ModuleName, moduleLabel, type RiskBand } from "@fraudguard/schemas";
import { api, downloadBlob } from "../lib/api";
import { stamp } from "../lib/format";
import { Empty, Field, Notice, PageHead, Segmented, Skeleton, SubmitButton, errorText, useToast } from "../components/ui";

export default function ReportsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [title, setTitle] = useState("FraudGuard summary");
  const [format, setFormat] = useState<"pdf" | "csv">("pdf");
  const [range, setRange] = useState<"7" | "30" | "all">("30");
  const [minRisk, setMinRisk] = useState<RiskBand | "">("");
  const [modules, setModules] = useState<ModuleName[]>([]);

  const list = useQuery({ queryKey: ["reports"], queryFn: api.reports.list });

  const download = async (id: string, t: string, f: string) => {
    try {
      downloadBlob(await api.reports.download(id), `${t.replace(/[^a-z0-9 -]/gi, "").trim() || "report"}.${f}`);
    } catch (e) {
      toast(errorText(e), "error");
    }
  };

  const create = useMutation({
    mutationFn: () =>
      api.reports.create({
        title,
        format,
        from: range === "all" ? undefined : new Date(Date.now() - Number(range) * 86400_000).toISOString(),
        minRisk: minRisk || undefined,
        modules: modules.length ? modules : undefined,
      }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["reports"] });
      download(r.id, r.title, r.format);
    },
  });

  const toggle = (m: ModuleName) => setModules((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));

  return (
    <>
      <PageHead title="Reports" sub="Export a summary of your checks, for your records or to share with your bank or the police." />
      <div className="split">
        <form
          className="panel panel-pad stack"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <Field label="Title" htmlFor="title">
            <input id="title" className="input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <div className="grid-2">
            <div className="field">
              <span className="label">Format</span>
              <Segmented label="Format" value={format} onChange={setFormat} options={[{ value: "pdf", label: "PDF" }, { value: "csv", label: "CSV" }]} />
            </div>
            <div className="field">
              <span className="label">Period</span>
              <Segmented
                label="Period"
                value={range}
                onChange={setRange}
                options={[
                  { value: "7", label: "7 days" },
                  { value: "30", label: "30 days" },
                  { value: "all", label: "All" },
                ]}
              />
            </div>
          </div>
          <Field label="Minimum risk" htmlFor="risk">
            <select id="risk" className="select" value={minRisk} onChange={(e) => setMinRisk(e.target.value as RiskBand | "")}>
              <option value="">Include everything</option>
              <option value="medium">Medium and high</option>
              <option value="high">High only</option>
            </select>
          </Field>
          <div className="field">
            <span className="label">Modules</span>
            <div className="row" style={{ gap: 6 }}>
              {ModuleName.options.filter((m) => m !== "transaction").map((m) => (
                <button type="button" key={m} className={`btn btn-sm${modules.includes(m) ? " btn-primary" : ""}`} aria-pressed={modules.includes(m)} onClick={() => toggle(m)}>
                  {moduleLabel[m]}
                </button>
              ))}
            </div>
            <span className="hint">None selected means all modules.</span>
          </div>
          {create.error && <Notice kind="error">{errorText(create.error)}</Notice>}
          <SubmitButton busy={create.isPending}>Create and download</SubmitButton>
        </form>

        <section className="panel">
          <div className="panel-head">
            <h2>Past exports</h2>
          </div>
          {list.isLoading ? (
            <div className="panel-pad">
              <Skeleton />
            </div>
          ) : !list.data?.length ? (
            <Empty icon={FileText} title="No reports yet">
              Reports you create are kept here so you can download them again.
            </Empty>
          ) : (
            <table className="table">
              <tbody>
                {list.data.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.title}
                      <div className="faint" style={{ fontSize: 12 }}>
                        {r.rowCount} checks · {stamp(r.createdAt)}
                      </div>
                    </td>
                    <td>
                      <span className="tag mono">{r.format.toUpperCase()}</span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button className="btn btn-sm btn-ghost" onClick={() => download(r.id, r.title, r.format)} aria-label={`Download ${r.title}`}>
                        <DownloadSimple size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
