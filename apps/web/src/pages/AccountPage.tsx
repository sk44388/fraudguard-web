import { useState, type FormEvent } from "react";
import type { ProfileInput } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { useScan } from "../lib/useScan";
import { ResultCard, ResultPlaceholder } from "../components/ResultCard";
import { Recent } from "../components/Recent";
import { Field, Notice, PageHead, SubmitButton, Switch, errorText } from "../components/ui";

type Form = Omit<ProfileInput, "consent" | "accountAgeDays"> & { accountAgeDays: string };

const platforms: { value: ProfileInput["platform"]; label: string }[] = [
  { value: "instagram", label: "Instagram" },
  { value: "x", label: "X (Twitter)" },
  { value: "facebook", label: "Facebook" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "tiktok", label: "TikTok" },
  { value: "telegram", label: "Telegram" },
  { value: "other", label: "Other" },
];

const blank: Form = {
  platform: "instagram",
  profileUrl: "",
  username: "",
  fullName: "",
  bio: "",
  followers: 0,
  following: 0,
  posts: 0,
  hasProfilePicture: true,
  hasExternalUrl: false,
  isPrivate: false,
  accountAgeDays: "",
};

function Count({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (n: number) => void }) {
  return (
    <Field label={label} htmlFor={id}>
      <input id={id} className="input mono" type="number" min={0} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} />
    </Field>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="row" style={{ gap: 10, fontSize: 13.5 }}>
      <Switch checked={checked} onChange={onChange} label={label} />
      {label}
    </label>
  );
}

export default function AccountPage() {
  const [f, setF] = useState<Form>(blank);
  const [consent, setConsent] = useState(false);
  const scan = useScan(api.analyses.profile);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { accountAgeDays, profileUrl, ...rest } = f;
    scan.mutate({
      ...rest,
      profileUrl: profileUrl || undefined,
      accountAgeDays: accountAgeDays === "" ? undefined : Number(accountAgeDays),
      consent: true,
    });
  };

  return (
    <>
      <PageHead
        title="Check an account"
        sub="Copy the public numbers from a profile that messaged you. We never log in to the platform or read private content."
      />
      <div className="split">
        <form className="panel panel-pad stack" onSubmit={submit}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="muted" style={{ fontSize: 13 }}>
              Everything here is visible on the profile page.
            </span>
          </div>
          <div className="grid-2">
            <Field label="Platform" htmlFor="platform">
              <select id="platform" className="select" value={f.platform} onChange={(e) => set("platform", e.target.value as Form["platform"])}>
                {platforms.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Username" htmlFor="username">
              <div className="prefix-input">
                <span className="prefix mono">@</span>
                <input id="username" className="input mono" value={f.username} onChange={(e) => set("username", e.target.value.replace(/^@/, ""))} />
              </div>
            </Field>
          </div>
          <Field label="Display name" htmlFor="fullName">
            <input id="fullName" className="input" value={f.fullName} onChange={(e) => set("fullName", e.target.value)} />
          </Field>
          <Field label="Bio" htmlFor="bio">
            <textarea id="bio" className="textarea" style={{ minHeight: 70 }} maxLength={1000} value={f.bio} onChange={(e) => set("bio", e.target.value)} />
          </Field>
          <div className="grid-3">
            <Count id="followers" label="Followers" value={f.followers} onChange={(n) => set("followers", n)} />
            <Count id="following" label="Following" value={f.following} onChange={(n) => set("following", n)} />
            <Count id="posts" label="Posts" value={f.posts} onChange={(n) => set("posts", n)} />
          </div>
          <Field label="Account age in days" htmlFor="age" hint="Optional. Some platforms show the join date.">
            <input id="age" className="input mono" type="number" min={0} value={f.accountAgeDays} onChange={(e) => set("accountAgeDays", e.target.value)} />
          </Field>
          <div className="stack" style={{ gap: 10 }}>
            <Toggle label="Has a profile picture" checked={f.hasProfilePicture} onChange={(v) => set("hasProfilePicture", v)} />
            <Toggle label="Has a link in the bio" checked={f.hasExternalUrl} onChange={(v) => set("hasExternalUrl", v)} />
            <Toggle label="Private account" checked={f.isPrivate} onChange={(v) => set("isPrivate", v)} />
          </div>
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>These details are public or were shared with me. I won't use the result to harass anyone.</span>
          </label>
          {scan.error && <Notice kind="error">{errorText(scan.error)}</Notice>}
          <SubmitButton busy={scan.isPending} disabled={!consent || !f.username}>
            Check account
          </SubmitButton>
        </form>
        <div className="sticky stack">
          {scan.result ? (
            <ResultCard r={scan.result} />
          ) : (
            <ResultPlaceholder title="What gives fake accounts away">
              Following thousands while few follow back, almost no posts, digits stuffed in the username, and bios that steer you to WhatsApp or
              investments.
            </ResultPlaceholder>
          )}
          <Recent modules={["profile"]} />
        </div>
      </div>
    </>
  );
}
