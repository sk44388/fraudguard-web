import { useState, type FormEvent } from "react";
import { ImageSquare } from "@phosphor-icons/react";
import type { ImpersonationInput } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { useScan } from "../lib/useScan";
import { ResultCard, ResultPlaceholder } from "../components/ResultCard";
import { Recent } from "../components/Recent";
import { Field, Notice, PageHead, SubmitButton, errorText } from "../components/ui";

type Ref = ImpersonationInput["reference"];
const empty: Ref = { platform: "instagram", username: "", fullName: "", bio: "" };

function ProfileCol({
  title,
  hint,
  v,
  onChange,
  avatar,
  onAvatar,
  idp,
}: {
  title: string;
  hint: string;
  v: Ref;
  onChange: (r: Ref) => void;
  avatar: File | null;
  onAvatar: (f: File | null) => void;
  idp: string;
}) {
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div>
        <h2>{title}</h2>
        <p className="muted" style={{ fontSize: 13 }}>
          {hint}
        </p>
      </div>
      <Field label="Platform" htmlFor={`${idp}-pl`}>
        <select id={`${idp}-pl`} className="select" value={v.platform} onChange={(e) => onChange({ ...v, platform: e.target.value as Ref["platform"] })}>
          {["instagram", "x", "facebook", "linkedin", "tiktok", "telegram", "other"].map((p) => (
            <option key={p} value={p}>
              {p === "x" ? "X (Twitter)" : p[0]!.toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Username" htmlFor={`${idp}-u`}>
        <div className="prefix-input">
          <span className="prefix mono">@</span>
          <input id={`${idp}-u`} className="input mono" value={v.username} onChange={(e) => onChange({ ...v, username: e.target.value.replace(/^@/, "") })} />
        </div>
      </Field>
      <Field label="Display name" htmlFor={`${idp}-n`}>
        <input id={`${idp}-n`} className="input" value={v.fullName} onChange={(e) => onChange({ ...v, fullName: e.target.value })} />
      </Field>
      <Field label="Bio" htmlFor={`${idp}-b`}>
        <textarea id={`${idp}-b`} className="textarea" style={{ minHeight: 70 }} value={v.bio} onChange={(e) => onChange({ ...v, bio: e.target.value })} />
      </Field>
      <Field label="Profile picture" htmlFor={`${idp}-a`} hint="Optional. A screenshot of the picture works.">
        <label className="btn btn-sm" style={{ justifySelf: "start" }}>
          <ImageSquare size={15} />
          {avatar ? avatar.name.slice(0, 24) : "Choose image"}
          <input id={`${idp}-a`} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => onAvatar(e.target.files?.[0] ?? null)} />
        </label>
      </Field>
    </div>
  );
}

export default function ImpersonationPage() {
  const [ref, setRef] = useState<Ref>(empty);
  const [sus, setSus] = useState<Ref>(empty);
  const [ra, setRa] = useState<File | null>(null);
  const [sa, setSa] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const scan = useScan((x: { input: ImpersonationInput; ra: File | null; sa: File | null }) =>
    api.analyses.impersonation(x.input, { reference: x.ra ?? undefined, suspect: x.sa ?? undefined })
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    scan.mutate({ input: { reference: ref, suspect: sus, consent: true }, ra, sa });
  };

  return (
    <>
      <PageHead title="Check for impersonation" sub="Compare a real account with one you think is copying it. We compare handles, names, bios and profile pictures." />
      <form onSubmit={submit} className="stack" style={{ gap: 20 }}>
        <div className="panel panel-pad grid-2" style={{ gap: 28 }}>
          <ProfileCol idp="ref" title="Real account" hint="The person or brand you know." v={ref} onChange={setRef} avatar={ra} onAvatar={setRa} />
          <ProfileCol idp="sus" title="Suspected copy" hint="The account that contacted you." v={sus} onChange={setSus} avatar={sa} onAvatar={setSa} />
        </div>
        <div className="split">
          <div className="panel panel-pad stack">
            <label className="check">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>These are public details. Pictures are compared in memory and not saved.</span>
            </label>
            {scan.error && <Notice kind="error">{errorText(scan.error)}</Notice>}
            <SubmitButton busy={scan.isPending} disabled={!consent || !ref.username || !sus.username}>
              Compare profiles
            </SubmitButton>
            <Recent modules={["impersonation"]} />
          </div>
          <div>
            {scan.result ? (
              <ResultCard r={scan.result} />
            ) : (
              <ResultPlaceholder title="Lookalike tricks we catch">
                Swapped letters like <span className="mono">rn</span> for <span className="mono">m</span>, zeros for o's, extra words like
                "official" or "support", and the same profile picture reused.
              </ResultPlaceholder>
            )}
          </div>
        </div>
      </form>
    </>
  );
}
