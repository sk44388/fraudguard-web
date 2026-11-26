import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { ModuleName } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { ago, catLabel } from "../lib/format";
import { BandChip, Skeleton } from "./ui";

export function Recent({ modules, title = "Recent checks" }: { modules: ModuleName[]; title?: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["analyses", "recent", modules.join(",")],
    queryFn: async () => {
      const lists = await Promise.all(modules.map((m) => api.analyses.list({ module: m, pageSize: 6 })));
      return lists
        .flatMap((l) => l.items)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6);
    },
  });
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>{title}</h2>
        <Link to={`/history?module=${modules[0]}`} style={{ fontSize: 13 }}>
          All history
        </Link>
      </div>
      {isLoading ? (
        <div className="panel-pad stack">
          <Skeleton />
          <Skeleton w="80%" />
          <Skeleton w="60%" />
        </div>
      ) : !data?.length ? (
        <p className="panel-pad muted" style={{ fontSize: 13.5 }}>
          Nothing yet. Your checks will show up here.
        </p>
      ) : (
        <table className="table rows">
          <tbody>
            {data.map((r) => (
              <tr key={r.analysisId}>
                <td className="c-band" style={{ width: 120 }}>
                  <BandChip band={r.riskBand} status={r.status} />
                </td>
                <td className="truncate c-main">
                  <Link to={`/analysis/${r.analysisId}`} style={{ color: "var(--text)" }}>
                    {r.inputPreview ?? catLabel(r.category)}
                  </Link>
                </td>
                <td className="muted c-when" style={{ textAlign: "right", whiteSpace: "nowrap", fontSize: 12.5 }}>
                  {ago(r.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
