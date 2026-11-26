import { Fragment } from "react";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { numbers, pieces, type AnalysisResult } from "@fraudguard/schemas";

type Focus = { active: string | null; onActive: (code: string | null) => void };

export function Marked({ text, r, active, onActive }: { text: string; r: AnalysisResult } & Focus) {
  let order = 0;
  return (
    <p className={`marked${r.module === "url" ? " marked-url" : ""}`} data-focus={active ? "" : undefined}>
      {pieces(text, r).map((p, i) =>
        p.kind === "plain" ? (
          <Fragment key={i}>{p.text}</Fragment>
        ) : p.kind === "site" ? (
          <b key={i}>{p.text}</b>
        ) : (
          <mark
            key={i}
            className={[p.kind === "soft" && "soft", active && p.codes.includes(active) && "on"].filter(Boolean).join(" ") || undefined}
            style={{ animationDelay: `${180 + order++ * 110}ms` }}
            onMouseEnter={() => onActive(p.codes[0]!)}
            onMouseLeave={() => onActive(null)}
          >
            {p.text}
            {p.label && <sup>{p.label}</sup>}
          </mark>
        )
      )}
    </p>
  );
}

export function Specimen({ text, r, onReset, ...focus }: { text: string; r: AnalysisResult | null; onReset: () => void } & Focus) {
  if (!r)
    return (
      <section className="panel specimen reading" aria-busy="true">
        <div className="specimen-head">
          <h2>Reading it</h2>
        </div>
        <p className="marked">{text}</p>
      </section>
    );
  return (
    <section className="panel specimen" data-band={r.riskBand ?? undefined}>
      <div className="specimen-head">
        <h2>{numbers(r).size ? "What stood out" : "Nothing stood out"}</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          <ArrowCounterClockwise size={15} /> Check another
        </button>
      </div>
      <Marked text={text} r={r} {...focus} />
    </section>
  );
}
