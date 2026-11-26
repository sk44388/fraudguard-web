import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Bell, CheckCircle, ThumbsDown, ThumbsUp, Warning, WarningOctagon } from "@phosphor-icons/react";
import type { AnalysisResult } from "@fraudguard/schemas";
import { moduleLabel, numbers, ordered } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { catLabel, stamp } from "../lib/format";
import { BandChip, DirectionIcon, Skeleton, useToast } from "./ui";

type Props = { r: AnalysisResult; compact?: boolean; marked?: boolean; active?: string | null; onActive?: (code: string | null) => void };

export function ResultCard({ r, compact, marked, active, onActive }: Props) {
  const reduce = useReducedMotion();
  if (r.status === "queued" || r.status === "running") return <PendingCard r={r} />;
  if (r.status === "failed") return <FailedCard r={r} />;

  const reasons = ordered(r);
  const n = numbers(r);

  return (
    <motion.article
      className="panel result"
      data-band={r.riskBand ?? undefined}
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
      aria-live="polite"
    >
      <div className="verdict">
        <div className="verdict-line">
          <Verdict band={r.riskBand} />
          {r.alertId && (
            <Link to={`/intel/${r.alertId}`} className="verdict-link">
              <Bell size={15} /> Alert raised
            </Link>
          )}
        </div>
        {r.summary && <p className="verdict-summary">{r.summary}</p>}
        <p className="verdict-kind">{catLabel(r.category)}</p>
      </div>
      <div className="result-top" hidden={!r.inputPreview || compact || marked}>
        {r.inputPreview && !compact && !marked && (
          <p className="mono faint" style={{ fontSize: 12.5, wordBreak: "break-word" }}>
            {r.inputPreview}
          </p>
        )}
      </div>

      {reasons.length > 0 && (
        <section className="result-section">
          <h3>Why</h3>
          <ul className="reasons">
            {reasons.map((x, i) => (
              <li
                key={x.code + i}
                className={active === x.code ? "on" : undefined}
                onMouseEnter={() => onActive?.(marked && n.has(x.code) ? x.code : null)}
                onMouseLeave={() => onActive?.(null)}
              >
                {marked && n.has(x.code) ? <span className="reason-n">{n.get(x.code)}</span> : <DirectionIcon d={x.direction} />}
                <span>
                  {x.label}
                  {x.detail && <span className="detail">{x.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.recommendedActions.length > 0 && (
        <section className="result-section">
          <h3>What to do</h3>
          <ol className="actions-list">
            {r.recommendedActions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ol>
        </section>
      )}

      {r.signals.length > 0 && !compact && (
        <section className="result-section">
          <h3>Checks that ran</h3>
          <table className="signals">
            <tbody>
              {r.signals.map((s, i) => (
                <tr key={s.source + i} className={s.available ? "" : "off"}>
                  <td>{s.source}</td>
                  <td>
                    {s.verdict}
                    {s.note && <span className="faint"> · {s.note}</span>}
                  </td>
                  <td>{typeof s.score === "number" && s.available ? s.score.toFixed(2) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {r.limitations.length > 0 && (
        <section className="result-section">
          <h3>Limits of this check</h3>
          <ul className="limits">
            {r.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
      )}

      <footer className="result-foot">
        {r.score !== null && (
          <span className="score-meter" title={r.scoreKind === "calibrated" ? "Calibrated probability" : "Model score, not a probability"}>
            <span className="bar">
              <i style={{ width: `${Math.round(r.score * 100)}%` }} />
            </span>
            <span className="mono">{r.score.toFixed(2)}</span>
            <span>{r.scoreKind === "calibrated" ? "calibrated" : "score, not a probability"}</span>
          </span>
        )}
        <span className="mono">{r.modelVersion}</span>
        <span style={{ marginLeft: "auto" }}>{stamp(r.completedAt ?? r.createdAt)}</span>
        {!compact && <Feedback id={r.analysisId} />}
      </footer>
    </motion.article>
  );
}

function Verdict({ band }: { band: AnalysisResult["riskBand"] }) {
  const I = band === "high" ? WarningOctagon : band === "medium" ? Warning : CheckCircle;
  const word = band === "high" ? "High risk" : band === "medium" ? "Be careful" : band === "low" ? "Low risk" : "No rating";
  return (
    <span className="verdict-word">
      <I size={34} weight="fill" aria-hidden />
      {word}
    </span>
  );
}

function Feedback({ id }: { id: string }) {
  const [sent, setSent] = useState<string | null>(null);
  const toast = useToast();
  const send = async (verdict: "correct" | "false_positive" | "false_negative") => {
    try {
      await api.analyses.feedback(id, { verdict });
      setSent(verdict);
    } catch {
      toast("Couldn't save feedback", "error");
    }
  };
  if (sent) return <span>Thanks, noted.</span>;
  return (
    <span className="row" style={{ gap: 4 }}>
      <span>Was this right?</span>
      <button className="btn btn-ghost btn-sm icon-btn" onClick={() => send("correct")} aria-label="Yes, this was right">
        <ThumbsUp size={15} />
      </button>
      <button className="btn btn-ghost btn-sm icon-btn" onClick={() => send("false_positive")} aria-label="No, this was wrong">
        <ThumbsDown size={15} />
      </button>
    </span>
  );
}

function PendingCard({ r }: { r: AnalysisResult }) {
  return (
    <article className="panel result" aria-busy="true">
      <div className="result-top">
        <div className="row">
          <BandChip band={null} status={r.status} large />
          <span className="muted">{r.status === "queued" ? "Waiting in the queue" : `Checking ${moduleLabel[r.module].toLowerCase()}`}</span>
        </div>
        <div className="progress">
          <i />
        </div>
        <Skeleton h={18} w="70%" />
        <Skeleton h={18} w="45%" />
      </div>
      <div className="result-section stack" style={{ gap: 10 }}>
        <Skeleton w="88%" />
        <Skeleton w="64%" />
        <Skeleton w="76%" />
      </div>
      <footer className="result-foot">Videos can take up to a minute. You can leave this page; the result is saved to your history.</footer>
    </article>
  );
}

function FailedCard({ r }: { r: AnalysisResult }) {
  return (
    <article className="panel result">
      <div className="result-top">
        <div className="row">
          <WarningOctagon size={20} weight="fill" color="var(--high)" />
          <h2>This check didn't finish</h2>
        </div>
        <p className="muted">{r.error ?? "Something went wrong while analysing this input."}</p>
      </div>
    </article>
  );
}

export function ResultPlaceholder({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel panel-pad" style={{ borderStyle: "dashed", background: "transparent" }}>
      <h2 style={{ marginBottom: 6 }}>{title}</h2>
      <div className="muted" style={{ fontSize: 13.5 }}>
        {children}
      </div>
    </div>
  );
}
