import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { LockKey } from "@phosphor-icons/react";
import type { SenderCategory } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { useScan } from "../lib/useScan";
import { ResultCard, ResultPlaceholder } from "../components/ResultCard";
import { Specimen } from "../components/Marked";
import { Recent } from "../components/Recent";
import { SenderSelect } from "../components/SenderSelect";
import { Field, Notice, PageHead, Segmented, SubmitButton, errorText } from "../components/ui";

export default function OtpPage() {
  const handed = (useLocation().state ?? {}) as { text?: string };
  const [text, setText] = useState(handed.text ?? "");
  const [requested, setRequested] = useState<"yes" | "no" | "unsure">("unsure");
  const [sender, setSender] = useState<SenderCategory | "">("");
  const [consent, setConsent] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const scan = useScan(api.analyses.message);
  const reset = () => {
    scan.reset();
    setText("");
    setConsent(false);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    scan.mutate({ text, mode: "otp", requestedCode: requested, senderCategory: sender || undefined, source: "paste", consent: true });
  };

  return (
    <>
      <PageHead
        title="Check a one-time code"
        sub="For a code you weren't expecting, or one someone is asking you for. The code itself is never stored."
      />
      <div className="split">
        {scan.result || scan.isPending ? (
          <div className="stack">
          <Specimen text={text.trim()} r={scan.result} active={active} onActive={setActive} onReset={reset} />
          <Recent modules={["otp"]} title="Recent code checks" />
          </div>
        ) : (
        <form className="panel panel-pad stack" onSubmit={submit}>
          <Notice>
            <LockKey size={14} style={{ verticalAlign: -2 }} /> You can replace the digits with XXXX before pasting. The check works the same.
          </Notice>
          <Field label="Message with the code" htmlFor="otp">
            <textarea
              id="otp"
              className="textarea"
              style={{ minHeight: 110 }}
              maxLength={2000}
              placeholder="e.g. 482913 is your login code for ..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <div className="field">
            <span className="label">Did you ask for this code?</span>
            <Segmented
              label="Did you ask for this code"
              value={requested}
              onChange={setRequested}
              options={[
                { value: "yes", label: "Yes, I did" },
                { value: "no", label: "No" },
                { value: "unsure", label: "Not sure" },
              ]}
            />
            <span className="hint">This matters most. A code you didn't request can mean someone is trying your account.</span>
          </div>
          <Field label="Where did it come from?" htmlFor="sender">
            <SenderSelect id="sender" value={sender} onChange={setSender} />
          </Field>
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I understand the digits are removed before anything is saved, and only the type of event is logged.</span>
          </label>
          {scan.error && <Notice kind="error">{errorText(scan.error)}</Notice>}
          <SubmitButton busy={scan.isPending} disabled={!consent || !text.trim()}>
            Check code message
          </SubmitButton>
        </form>
        )}
        <div className="sticky stack">
          {scan.result ? (
            <ResultCard r={scan.result} marked active={active} onActive={setActive} />
          ) : (
            <ResultPlaceholder title="Never share a code">
              Banks, delivery staff and support teams never need your OTP. If anyone asks for it, that alone is the warning.
            </ResultPlaceholder>
          )}
          {!scan.result && !scan.isPending && <Recent modules={["otp"]} title="Recent code checks" />}
        </div>
      </div>
    </>
  );
}
