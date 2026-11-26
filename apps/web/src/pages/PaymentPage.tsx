import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { QrCode, X } from "@phosphor-icons/react";
import type { PaymentInput } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { useScan } from "../lib/useScan";
import { ResultCard, ResultPlaceholder } from "../components/ResultCard";
import { Recent } from "../components/Recent";
import { Field, Notice, PageHead, Segmented, SubmitButton, Switch, errorText } from "../components/ui";

type Direction = NonNullable<PaymentInput["direction"]>;

export default function PaymentPage() {
  const handed = (useLocation().state ?? {}) as { upiId?: string; text?: string; file?: File };
  const [direction, setDirection] = useState<Direction>("unsure");
  const [upiId, setUpiId] = useState(handed.upiId ?? "");
  const [payeeName, setPayee] = useState("");
  const [claimedAs, setClaimed] = useState("");
  const [amount, setAmount] = useState("");
  const [text, setText] = useState(handed.text ?? "");
  const [collect, setCollect] = useState(false);
  const [qr, setQr] = useState<File | null>(handed.file ?? null);
  const [preview, setPreview] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const scan = useScan((x: { body: PaymentInput; qr: File | null }) => api.analyses.payment(x.body, x.qr));

  useEffect(() => {
    if (!qr) return setPreview(null);
    const u = URL.createObjectURL(qr);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [qr]);

  const pick = (f?: File | null) => {
    setFileErr(null);
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return setFileErr("Use a JPG, PNG or WebP picture.");
    if (f.size > 10 * 1024 * 1024) return setFileErr("That picture is over 10 MB.");
    setQr(f);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    scan.mutate({
      body: {
        upiId: upiId || undefined,
        payeeName: payeeName || undefined,
        claimedAs: claimedAs || undefined,
        amount: amount && Number.isFinite(n) && n >= 0 ? n : undefined,
        text: text || undefined,
        direction,
        collectRequest: collect,
        consent: true,
      },
      qr,
    });
  };

  return (
    <>
      <PageHead title="Check a payment" sub="A UPI ID, QR code, payment link or request, before you approve it." />
      <div className="split">
        <form className="panel panel-pad stack" onSubmit={submit}>
          <div className="field">
            <span className="label">What were you told would happen?</span>
            <Segmented
              label="What were you told would happen"
              value={direction}
              onChange={setDirection}
              options={[
                { value: "pay", label: "I pay them" },
                { value: "receive", label: "I get money" },
                { value: "unsure", label: "Not sure" },
              ]}
            />
          </div>
          <div className="field">
            <span className="label">QR code</span>
            {qr && preview ? (
              <div className="row qr-picked">
                <img src={preview} alt="QR code you chose" />
                <span className="mono muted">{qr.name.slice(0, 28)}</span>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setQr(null)}>
                  <X size={14} /> Remove
                </button>
              </div>
            ) : (
              <button type="button" className="btn" style={{ justifySelf: "start" }} onClick={() => input.current?.click()}>
                <QrCode size={17} /> Choose a picture of it
              </button>
            )}
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
            <span className={fileErr ? "error" : "hint"}>{fileErr ?? "It's read on the server and not kept."}</span>
          </div>
          <div className="grid-2">
            <Field label="UPI ID" htmlFor="upi">
              <input id="upi" className="input mono" autoCapitalize="off" spellCheck={false} placeholder="name@bank" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
            </Field>
            <Field label="Amount" htmlFor="amount">
              <input id="amount" className="input mono" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
            </Field>
            <Field label="Name your app shows" htmlFor="payee" hint="The bank-verified name.">
              <input id="payee" className="input" value={payeeName} onChange={(e) => setPayee(e.target.value)} />
            </Field>
            <Field label="Who they say they are" htmlFor="claimed">
              <input id="claimed" className="input" value={claimedAs} onChange={(e) => setClaimed(e.target.value)} />
            </Field>
          </div>
          <Field label="Message or payment link" htmlFor="ptext">
            <textarea id="ptext" className="textarea" style={{ minHeight: 84 }} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <label className="row" style={{ gap: 10, fontSize: 14 }}>
            <Switch checked={collect} onChange={setCollect} label="Collect request" />
            My payment app is asking me to approve a request
          </label>
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>Check these details. Never type your UPI PIN, card number or CVV here.</span>
          </label>
          {scan.error && <Notice kind="error">{errorText(scan.error)}</Notice>}
          <SubmitButton busy={scan.isPending} disabled={!consent || (!qr && !upiId.trim() && !text.trim())}>
            Check payment
          </SubmitButton>
        </form>
        <div className="sticky stack">
          {scan.result ? (
            <ResultCard r={scan.result} />
          ) : (
            <ResultPlaceholder title="You never need a PIN to receive money">
              Scanning a code, approving a request or entering your UPI PIN only ever sends money out of your account.
            </ResultPlaceholder>
          )}
          <Recent modules={["payment"]} />
        </div>
      </div>
    </>
  );
}
