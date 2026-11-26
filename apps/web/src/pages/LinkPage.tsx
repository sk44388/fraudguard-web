import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LinkSimple } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { useScan } from "../lib/useScan";
import { ResultCard, ResultPlaceholder } from "../components/ResultCard";
import { Specimen } from "../components/Marked";
import { Recent } from "../components/Recent";
import { Field, Notice, PageHead, SubmitButton, errorText } from "../components/ui";

export default function LinkPage() {
  const handed = (useLocation().state ?? {}) as { url?: string; shared?: boolean; go?: boolean };
  const nav = useNavigate();
  const [url, setUrl] = useState(handed.url ?? "");
  const [active, setActive] = useState<string | null>(null);
  const scan = useScan(api.analyses.url);
  const reset = () => {
    scan.reset();
    setUrl("");
  };

  const run = () => scan.mutate({ url, source: handed.shared ? "share" : "manual", consent: true });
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
      <PageHead
        title="Check a link"
        sub="We look at the address itself and at public threat lists. The page is never visited."
      />
      <div className="split">
        {scan.result || scan.isPending ? (
          <div className="stack">
            <Specimen text={url.trim()} r={scan.result} active={active} onActive={setActive} onReset={reset} />
            <Recent modules={["url"]} title="Recent link checks" />
          </div>
        ) : (
        <form className="panel panel-pad stack" onSubmit={submit}>
          <Field label="Link" htmlFor="url" hint="Copy it with a long press instead of tapping it.">
            <div className="prefix-input">
              <LinkSimple size={16} />
              <input
                id="url"
                className="input mono"
                inputMode="url"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="example.com/login"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
          </Field>
          <p className="muted" style={{ fontSize: 13 }}>
            By checking, the address is sent to the threat lists we use (Google Safe Browsing, URLhaus, VirusTotal) when they're set up on this server.
          </p>
          {scan.error && <Notice kind="error">{errorText(scan.error)}</Notice>}
          <SubmitButton busy={scan.isPending} disabled={url.trim().length < 3}>
            Check link
          </SubmitButton>
        </form>
        )}
        <div className="sticky stack">
          {scan.result ? (
            <ResultCard r={scan.result} marked active={active} onActive={setActive} />
          ) : (
            <ResultPlaceholder title="Tip">
              Scam links often borrow a real brand name inside a different domain, like <span className="mono">sbi-update.in</span>. The part right before
              <span className="mono"> .com</span> or <span className="mono">.in</span> is the one that matters.
            </ResultPlaceholder>
          )}
          {!scan.result && !scan.isPending && <Recent modules={["url"]} title="Recent link checks" />}
        </div>
      </div>
    </>
  );
}
