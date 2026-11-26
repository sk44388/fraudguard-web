import { useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { detect, parts, tally, type Part, type TextKind } from "@fraudguard/schemas";
import { ArrowRight, ChatCircleText, CreditCard, ImageSquare, Key, LinkSimple, QrCode, X, type Icon } from "@phosphor-icons/react";

function Mirror({ text, found }: { text: string; found: Part[] }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const f of found) {
    out.push(text.slice(at, f.s), <mark key={f.s}>{text.slice(f.s, f.e)}</mark>);
    at = f.e;
  }
  return <>{out}</>;
}

const meta: Record<TextKind, { label: string; icon: Icon }> = {
  upi: { label: "Payment", icon: CreditCard },
  url: { label: "Link", icon: LinkSimple },
  otp: { label: "One-time code", icon: Key },
  sms: { label: "Message", icon: ChatCircleText },
};

export function CheckBar() {
  const nav = useNavigate();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const found = parts(text);
  const kind = detect(text);
  const M = kind ? meta[kind] : null;

  const go = (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if (kind === "upi") nav("/financial/payment", { state: /^upi:/i.test(t) ? { text: t } : { upiId: t } });
    else if (kind === "url") nav("/messages/links", { state: { url: t, go: true } });
    else if (kind === "otp") nav("/messages/otp", { state: { text: t } });
    else if (kind) nav("/messages/sms", { state: { text: t, go: true } });
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f && /^(image|video)\//.test(f.type)) setFile(f);
  };

  return (
    <form
      className={`checkbar${over ? " over" : ""}`}
      onSubmit={go}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <label htmlFor="checkbar" className="sr-only">
        Paste a message, link or UPI ID
      </label>
      {file ? (
        <div className="checkbar-file">
          <span className="mono">{file.name.slice(0, 40)}</span>
          <button type="button" className="btn btn-primary" onClick={() => nav("/media", { state: { file } })}>
            <ImageSquare size={17} /> Look for editing
          </button>
          {file.type.startsWith("image/") && (
            <button type="button" className="btn" onClick={() => nav("/financial/payment", { state: { file } })}>
              <QrCode size={17} /> Read a QR code
            </button>
          )}
          <button type="button" className="btn btn-ghost icon-btn" aria-label="Remove file" onClick={() => setFile(null)}>
            <X size={16} />
          </button>
        </div>
      ) : (
        <>
          <div className="checkbar-text">
          <div className="checkbar-mirror" ref={mirror} aria-hidden>
            <Mirror text={text} found={found} />
          </div>
          <textarea
            id="checkbar"
            rows={3}
            maxLength={2000}
            value={text}
            placeholder="Paste a message, link or UPI ID, or drop a photo"
            onChange={(e) => setText(e.target.value)}
            onScroll={(e) => {
              if (mirror.current) mirror.current.scrollTop = e.currentTarget.scrollTop;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && kind) {
                e.preventDefault();
                go();
              }
            }}
          />
          </div>
          <div className="checkbar-foot">
            <button type="button" className="btn btn-ghost" onClick={() => picker.current?.click()}>
              <ImageSquare size={18} /> Photo or video
            </button>
            <span className="checkbar-kind" aria-live="polite">
              {M && (
                <>
                  <M.icon size={16} /> {M.label}
                  {kind !== "url" && kind !== "upi" && found.length > 0 && <span className="muted">with {tally(found)}</span>}
                </>
              )}
            </span>
            <button className="btn btn-primary btn-lg" disabled={!kind}>
              Check it <ArrowRight size={17} weight="bold" />
            </button>
          </div>
        </>
      )}
      <input ref={picker} type="file" hidden accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
    </form>
  );
}
