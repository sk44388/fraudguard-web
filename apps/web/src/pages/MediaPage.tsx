import { useEffect, useRef, useState, type DragEvent } from "react";
import { useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileArrowUp, X } from "@phosphor-icons/react";
import type { AnalysisResult } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { useScan } from "../lib/useScan";
import { ResultCard, ResultPlaceholder } from "../components/ResultCard";
import { Recent } from "../components/Recent";
import { Notice, PageHead, SubmitButton, errorText } from "../components/ui";
import { notify } from "../lib/notify";

const ACCEPT = "image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm";

export function usePolledAnalysis(initial: AnalysisResult | null) {
  const qc = useQueryClient();
  const pending = initial && (initial.status === "queued" || initial.status === "running");
  const q = useQuery({
    queryKey: ["analysis", initial?.analysisId],
    queryFn: () => api.analyses.get(initial!.analysisId),
    enabled: !!pending,
    initialData: initial ?? undefined,
    refetchInterval: (query) => {
      const s = query.state.data?.status;
      return s === "queued" || s === "running" ? 1500 : false;
    },
  });
  const data = q.data ?? initial;
  const prev = useRef(data?.status);
  useEffect(() => {
    if (prev.current && prev.current !== "done" && data?.status === "done") {
      qc.invalidateQueries({ queryKey: ["analyses"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
      if (document.hidden) notify("Media check finished", data.summary ?? "Your result is ready.");
    }
    prev.current = data?.status;
  }, [data?.status, data?.summary, qc]);
  return data;
}

export default function MediaPage() {
  const handed = (useLocation().state ?? {}) as { file?: File };
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [consent, setConsent] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const scan = useScan((f: File) => api.analyses.media(f, f.name));
  const result = usePolledAnalysis(scan.result);

  useEffect(() => {
    if (!file) return setPreview(null);
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  useEffect(() => {
    if (handed.file) pick(handed.file);
  }, []);

  const pick = (f: File | undefined | null) => {
    setLocalErr(null);
    if (!f) return;
    if (!ACCEPT.split(",").includes(f.type)) return setLocalErr("Use a JPG, PNG or WebP image, or an MP4, MOV or WebM video.");
    const max = f.type.startsWith("video/") ? 60 : 10;
    if (f.size > max * 1024 * 1024) return setLocalErr(`That file is over ${max} MB.`);
    setFile(f);
    scan.reset();
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    pick(e.dataTransfer.files?.[0]);
  };

  const isVideo = file?.type.startsWith("video/");

  return (
    <>
      <PageHead
        title="Check a photo or video"
        sub="Looks for face swaps and AI generation. Files are kept privately for one day by default, then deleted."
      />
      <div className="split">
        <div className="panel panel-pad stack">
          {!file ? (
            <div
              className={`drop${over ? " over" : ""}`}
              role="button"
              tabIndex={0}
              onClick={() => input.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={onDrop}
            >
              <FileArrowUp size={28} />
              <strong>Drop a file or choose one</strong>
              <span style={{ fontSize: 13 }}>Images up to 10 MB. Videos up to 60 MB, best under 2 minutes.</span>
            </div>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {isVideo ? (
                <video className="preview-media" src={preview ?? undefined} controls muted playsInline />
              ) : (
                <img className="preview-media" src={preview ?? undefined} alt="Selected file preview" />
              )}
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="mono muted" style={{ fontSize: 12.5 }}>
                  {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    setFile(null);
                    scan.reset();
                  }}
                >
                  <X size={14} /> Remove
                </button>
              </div>
            </div>
          )}
          <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => pick(e.target.files?.[0])} />
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I have the right to upload this file. It's stored privately for analysis and deleted after the retention period in Settings.</span>
          </label>
          {(localErr || scan.error) && <Notice kind="error">{localErr ?? errorText(scan.error)}</Notice>}
          <SubmitButton type="button" busy={scan.isPending} disabled={!file || !consent} onClick={() => file && scan.mutate(file)}>
            {scan.isPending ? "Uploading" : "Check media"}
          </SubmitButton>
        </div>
        <div className="sticky stack">
          {result ? (
            <ResultCard r={result} />
          ) : (
            <ResultPlaceholder title="How this works">
              We look for faces and check them for signs of swapping, and check the whole picture for traces of AI generation. Videos are sampled
              about once a second. A clean result doesn't prove something is real.
            </ResultPlaceholder>
          )}
          <Recent modules={["media_image", "media_video"]} title="Media history" />
        </div>
      </div>
    </>
  );
}
