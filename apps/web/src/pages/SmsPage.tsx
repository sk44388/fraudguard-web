import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { EyeSlash } from "@phosphor-icons/react";
import type { SenderCategory } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { useScan } from "../lib/useScan";
import { ResultCard, ResultPlaceholder } from "../components/ResultCard";
import { Specimen } from "../components/Marked";
import { Recent } from "../components/Recent";
import { SenderSelect } from "../components/SenderSelect";
import { Field, Notice, PageHead, SubmitButton, errorText } from "../components/ui";

const OTP_LIKE = /(?<![\d.,])\b\d{4,8}\b(?![\d,]|\.\d)/;

export default function SmsPage() {
  const handed = (useLocation().state ?? {}) as { text?: string; shared?: boolean; go?: boolean };
  const nav = useNavigate();
  const [text, setText] = useState(handed.text ?? "");
  const [sender, setSender] = useState<SenderCategory | "">("");
  const [consent, setConsent] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const scan = useScan(api.analyses.message);
  const reset = () => {
    scan.reset();
    setText("");
    setConsent(false);
  };

  const run = () => scan.mutate({ text, mode: "sms", senderCategory: sender || undefined, source: handed.shared ? "share" : "paste", consent: true });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run();
  };

  const ran = useRef(false);
  useEffect(() => {
    if (!handed.go || ran.current) return;
    ran.current = true;
    nav(".", { replace: true, state: null });
    run();
  }, []);

  return (
    <>
      <PageHead title="Check a message" sub="Links inside it are checked too, without opening them." />
      <div className="split">
        {scan.result || scan.isPending ? (
          <div className="stack">
            <Specimen text={text.trim()} r={scan.result} active={active} onActive={setActive} onReset={reset} />
            <Recent modules={["sms"]} />
          </div>
        ) : (
        <form className="panel panel-pad stack" onSubmit={submit}>
          <Field label="Message" htmlFor="msg" hint={`${text.length} / 2000`}>
            <textarea
              id="msg"
              className="textarea"
              maxLength={2000}
              placeholder="Paste the full message here"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <Field label="Who does it claim to be from?" htmlFor="sender">
            <SenderSelect id="sender" value={sender} onChange={setSender} />
          </Field>
          {OTP_LIKE.test(text) && (
            <Notice>
              <EyeSlash size={14} style={{ verticalAlign: -2 }} /> Codes and account numbers in this message are hidden before anything is saved.
            </Notice>
          )}
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              I'm sharing this message to have it checked. It's analysed and then only a redacted preview is kept, unless I turn on saving in Settings.
            </span>
          </label>
          {scan.error && <Notice kind="error">{errorText(scan.error)}</Notice>}
          <SubmitButton busy={scan.isPending} disabled={!consent || text.trim().length === 0}>
            Check message
          </SubmitButton>
        </form>
        )}

        <div className="sticky stack">
          {scan.result ? (
            <ResultCard r={scan.result} marked active={active} onActive={setActive} />
          ) : (
            <ResultPlaceholder title={scan.isPending ? "Checking" : "What you'll get"}>
              You'll see a risk rating, the parts of the message that drove it and what to do next. Nothing is sent until you press Check.
            </ResultPlaceholder>
          )}
          {!scan.result && !scan.isPending && <Recent modules={["sms"]} />}
        </div>
      </div>
    </>
  );
}
