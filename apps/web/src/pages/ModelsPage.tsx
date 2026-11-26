import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Cpu } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { Empty, PageHead, Skeleton } from "../components/ui";

const titles: Record<string, string> = {
  payment: "Payment requests",
  transaction: "Transaction fraud (research)",
  sms: "Messages",
  otp: "One-time codes",
  url: "Links",
  profile: "Accounts",
  media: "Photos and videos",
  impersonation: "Impersonation",
};

const ORDER = ["sms", "otp", "url", "payment", "media", "profile", "impersonation", "transaction"];

const fmt = (n: unknown) => (typeof n === "number" ? n.toFixed(3) : "n/a");

function Metrics({ card }: { card: any }) {
  if (!card) return null;
  if (card.module === "sms") {
    return (
      <dl className="kv">
        <dt>Test macro F1</dt>
        <dd className="mono">{fmt(card.test?.macro_f1_logreg)}</dd>
        <dt>Phishing recall</dt>
        <dd className="mono">{fmt(card.test?.per_class_logreg?.phishing?.recall)}</dd>
        <dt>Normal messages flagged</dt>
        <dd className="mono">{fmt(card.test?.benign_flagged_rate)}</dd>
        <dt>New scam texts, not seen in training</dt>
        <dd className="mono">{fmt(card.field_check?.independent_accuracy_without_supplement)}</dd>
      </dl>
    );
  }
  const m = card.test_medium_threshold;
  if (!m) return null;
  return (
    <dl className="kv">
      <dt>PR-AUC</dt>
      <dd className="mono">{fmt(m.pr_auc)}</dd>
      <dt>Precision</dt>
      <dd className="mono">{fmt(m.precision)}</dd>
      <dt>Recall</dt>
      <dd className="mono">{fmt(m.recall)}</dd>
      <dt>False positive rate</dt>
      <dd className="mono">{fmt(m.false_positive_rate)}</dd>
    </dl>
  );
}

export default function ModelsPage() {
  const { data, isLoading } = useQuery({ queryKey: ["models"], queryFn: api.models });
  return (
    <>
      <PageHead title="How it works" sub="What each check uses, what data it learned from and where it falls short." />
      {isLoading ? (
        <Skeleton h={300} />
      ) : !data?.length ? (
        <Empty icon={Cpu} title="Analysis service unreachable">
          Model details come from the analysis service, which isn't responding right now.
        </Empty>
      ) : (
        <div className="grid-2">
          {[...data].sort((a, b) => ORDER.indexOf(a.module) - ORDER.indexOf(b.module)).map((m) => {
            const c = m.card as any;
            return (
              <section key={m.module} className="panel panel-pad stack" style={{ gap: 12 }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h2>{titles[m.module] ?? m.module}</h2>
                  <span className={`tag${m.loaded ? " tag-accent" : ""}`}>{m.module === "transaction" ? "Research only" : m.loaded ? "Running" : "Not loaded"}</span>
                </div>
                <span className="mono faint" style={{ fontSize: 12 }}>
                  {m.version ?? "untrained"}
                </span>
                {c?.method && <p className="muted" style={{ fontSize: 13.5 }}>{c.method}</p>}
                {c?.dataset && (
                  <p style={{ fontSize: 13 }}>
                    Data:{" "}
                    {c.dataset.source ? (
                      <a href={c.dataset.source} target="_blank" rel="noreferrer">
                        {c.dataset.name}
                      </a>
                    ) : (
                      c.dataset.name
                    )}
                    {c.dataset.licence && <span className="faint"> · {c.dataset.licence}</span>}
                  </p>
                )}
                {c?.local_models && (
                  <p style={{ fontSize: 13 }}>
                    Local models:{" "}
                    {c.local_models.map((x: any, i: number) => (
                      <span key={x.name}>
                        {i > 0 && ", "}
                        <a href={x.url} target="_blank" rel="noreferrer" className="mono">
                          {x.name}
                        </a>
                      </span>
                    ))}
                  </p>
                )}
                <Metrics card={c} />
                {c?.limitations && (
                  <ul className="limits">
                    {c.limitations.map((l: string) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                )}
                {m.module === "transaction" && <Link to="/financial/model">Full evaluation</Link>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
