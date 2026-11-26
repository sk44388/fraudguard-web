import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Empty, Notice, PageHead, Skeleton } from "../components/ui";
import { Table } from "@phosphor-icons/react";

const f3 = (n: unknown) => (typeof n === "number" ? n.toFixed(3) : "n/a");
const pc = (n: unknown, d = 2) => (typeof n === "number" ? `${(n * 100).toFixed(d)}%` : "n/a");

export default function ModelPage() {
  const { data, isLoading } = useQuery({ queryKey: ["models"], queryFn: api.models });
  const card = data?.find((m) => m.module === "transaction")?.card as any;

  if (isLoading) return <Skeleton h={400} />;
  if (!card)
    return (
      <Empty icon={Table} title="Model not trained yet">
        Run <span className="mono">python ml/transaction/train.py</span> to train it.
      </Empty>
    );

  const rows: [string, any][] = [
    ["LightGBM, high band", card.test_high_threshold],
    ["LightGBM, medium band", card.test_medium_threshold],
    ["Random forest", card.baselines_at_90pct_val_recall?.random_forest],
    ["Logistic regression", card.baselines_at_90pct_val_recall?.logistic_regression],
  ];
  const fraudByType = Object.entries(card.dataset?.fraud_by_type ?? {}) as [string, { fraud: number; total: number }][];

  return (
    <>
      <PageHead title="Dataset and model" sub={`Version ${card.version}. Trained ${new Date(card.trained_at).toLocaleDateString()}.`} />
      <div className="stack" style={{ gap: 20 }}>
        <Notice kind="warn">
          PaySim is simulated data. Scores here are much higher than any real bank would see, and the page below explains why. Use this module to learn
          how fraud models work, not to approve or block a real payment.
        </Notice>

        <div className="grid-2">
          <section className="panel panel-pad stack" style={{ gap: 12 }}>
            <h2>Dataset</h2>
            <dl className="kv">
              <dt>Name</dt>
              <dd>
                <a href={card.dataset.source} target="_blank" rel="noreferrer">
                  {card.dataset.name}
                </a>
              </dd>
              <dt>Citation</dt>
              <dd style={{ fontSize: 13 }}>{card.dataset.citation}</dd>
              <dt>Licence</dt>
              <dd>{card.dataset.licence}</dd>
              <dt>Rows</dt>
              <dd className="mono">{card.dataset.rows.toLocaleString()}</dd>
              <dt>Fraud</dt>
              <dd className="mono">
                {card.dataset.fraud.toLocaleString()} ({pc(card.dataset.fraud / card.dataset.rows, 3)})
              </dd>
            </dl>
            <table className="table" style={{ marginTop: 4 }}>
              <thead>
                <tr>
                  <th>Type</th>
                  <th style={{ textAlign: "right" }}>Transactions</th>
                  <th style={{ textAlign: "right" }}>Fraud</th>
                </tr>
              </thead>
              <tbody>
                {fraudByType.map(([t, v]) => (
                  <tr key={t}>
                    <td className="mono">{t}</td>
                    <td className="mono" style={{ textAlign: "right" }}>
                      {v.total.toLocaleString()}
                    </td>
                    <td className="mono" style={{ textAlign: "right", color: v.fraud ? "var(--high)" : undefined }}>
                      {v.fraud.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="panel panel-pad stack" style={{ gap: 12 }}>
            <h2>How it was split</h2>
            <p className="muted" style={{ fontSize: 13.5 }}>
              {card.split.method}
            </p>
            <dl className="kv">
              {Object.entries(card.split.steps as Record<string, number[]>).map(([k, v]) => (
                <div key={k} style={{ display: "contents" }}>
                  <dt style={{ textTransform: "capitalize" }}>{k}</dt>
                  <dd className="mono">
                    steps {v[0]} to {v[1]}, fraud rate {pc(card.split.fraud_rate[k], 3)}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="muted" style={{ fontSize: 13.5 }}>
              {card.split.negative_sampling}. Thresholds and calibration were fitted on the validation steps, never on test.
            </p>
            <h3 style={{ marginTop: 6 }}>Fields left out</h3>
            <p className="muted" style={{ fontSize: 13.5 }}>
              In PaySim the receiver's balance stays at zero in {pc(card.artifact_evidence?.receiver_balance_zero_before_and_after_rate?.fraud, 0)} of fraud
              transfers and {pc(card.artifact_evidence?.receiver_balance_zero_before_and_after_rate?.legit, 0)} of legitimate ones. That's how the simulator
              writes data, not how fraud works, so those fields are excluded:
            </p>
            <div className="row" style={{ gap: 6 }}>
              {card.features.excluded_as_simulator_artifacts.map((f: string) => (
                <span key={f} className="tag mono">
                  {f}
                </span>
              ))}
            </div>
          </section>
        </div>

        <section className="panel">
          <div className="panel-head">
            <h2>Test results</h2>
            <span className="muted" style={{ fontSize: 13 }}>
              {card.test_medium_threshold.support.positive.toLocaleString()} fraud in {(card.test_medium_threshold.support.positive + card.test_medium_threshold.support.negative).toLocaleString()} test transactions
            </span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th style={{ textAlign: "right" }}>Precision</th>
                  <th style={{ textAlign: "right" }}>Recall</th>
                  <th style={{ textAlign: "right" }}>F1</th>
                  <th style={{ textAlign: "right" }}>False positive rate</th>
                  <th style={{ textAlign: "right" }}>PR-AUC</th>
                  <th style={{ textAlign: "right" }}>ROC-AUC</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, m]) =>
                  m ? (
                    <tr key={name}>
                      <td>{name}</td>
                      {[m.precision, m.recall, m.f1].map((v: number, i: number) => (
                        <td key={i} className="mono" style={{ textAlign: "right" }}>
                          {f3(v)}
                        </td>
                      ))}
                      <td className="mono" style={{ textAlign: "right" }}>
                        {pc(m.false_positive_rate, 3)}
                      </td>
                      <td className="mono" style={{ textAlign: "right" }}>
                        {f3(m.pr_auc)}
                      </td>
                      <td className="mono" style={{ textAlign: "right" }}>
                        {f3(m.roc_auc)}
                      </td>
                    </tr>
                  ) : null
                )}
              </tbody>
            </table>
          </div>
          {card.ablation && (
            <div className="panel-pad" style={{ borderTop: "1px solid var(--line)", fontSize: 13.5 }}>
              <h3 style={{ marginBottom: 8 }}>Ablation</h3>
              <dl className="kv">
                <dt>All fields, including simulator artifacts</dt>
                <dd className="mono">PR-AUC {f3(card.ablation.all_features_test_pr_auc)}</dd>
                <dt>Deployed fields</dt>
                <dd className="mono">PR-AUC {f3(card.ablation.deployed_features_test_pr_auc)}</dd>
                {card.ablation.no_balance_test_pr_auc !== undefined && (
                  <>
                    <dt>No balance fields at all</dt>
                    <dd className="mono">PR-AUC {f3(card.ablation.no_balance_test_pr_auc)}</dd>
                  </>
                )}
              </dl>
            </div>
          )}
        </section>

        <div className="grid-2">
          <section className="panel panel-pad stack" style={{ gap: 10 }}>
            <h2>What drives the score</h2>
            <p className="muted" style={{ fontSize: 13 }}>
              Total gain per feature in the LightGBM model.
            </p>
            {(() => {
              const imp = Object.entries(card.feature_importance_gain as Record<string, number>);
              const max = Math.max(...imp.map(([, v]) => v));
              return (
                <div className="stack" style={{ gap: 7 }}>
                  {imp.slice(0, 10).map(([k, v]) => (
                    <div key={k} style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 10, alignItems: "center", fontSize: 12.5 }}>
                      <span className="mono muted">{k}</span>
                      <span style={{ height: 6, width: `${Math.max(2, (v / max) * 100)}%`, background: "var(--accent)", borderRadius: 1 }} />
                    </div>
                  ))}
                </div>
              );
            })()}
          </section>
          <section className="panel panel-pad stack" style={{ gap: 10 }}>
            <h2>Thresholds</h2>
            <dl className="kv">
              <dt>High risk from</dt>
              <dd className="mono">{card.thresholds.high}</dd>
              <dt>Medium risk from</dt>
              <dd className="mono">{card.thresholds.medium}</dd>
            </dl>
            <p className="muted" style={{ fontSize: 13 }}>
              {card.thresholds.rule}. Calibration error on test {card.calibration.ece}, so scores are shown as{" "}
              {card.calibration.shown_as_calibrated ? "calibrated probabilities" : "raw scores"}.
            </p>
            <h3 style={{ marginTop: 6 }}>Limitations</h3>
            <ul className="limits">
              {card.limitations.map((l: string) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
