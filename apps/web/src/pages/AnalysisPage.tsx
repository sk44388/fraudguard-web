import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash } from "@phosphor-icons/react";
import { moduleLabel } from "@fraudguard/schemas";
import { api, fetchAuthed } from "../lib/api";
import { ResultCard } from "../components/ResultCard";
import { Notice, PageHead, Skeleton, errorText, useToast } from "../components/ui";
import { usePolledAnalysis } from "./MediaPage";

function MediaPreview({ id, video }: { id: string; video: boolean }) {
  const { data, isError } = useQuery({
    queryKey: ["media", id],
    queryFn: async () => URL.createObjectURL(await fetchAuthed(api.analyses.mediaUrl(id))),
    retry: false,
    staleTime: Infinity,
  });
  if (isError) return <p className="muted" style={{ fontSize: 13 }}>The file has been deleted under your retention setting. The result is kept.</p>;
  if (!data) return <Skeleton h={220} />;
  return video ? <video className="preview-media" src={data} controls muted /> : <img className="preview-media" src={data} alt="Uploaded media" />;
}

export default function AnalysisPage() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const q = useQuery({ queryKey: ["analysis", id], queryFn: () => api.analyses.get(id) });
  const r = usePolledAnalysis(q.data ?? null);

  const remove = async () => {
    try {
      await api.analyses.remove(id);
      qc.invalidateQueries({ queryKey: ["analyses"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
      toast("Check deleted");
      nav("/history");
    } catch (e) {
      toast(errorText(e), "error");
    }
  };

  return (
    <>
      <Link to="/history" className="row muted" style={{ gap: 6, fontSize: 13, marginBottom: 12 }}>
        <ArrowLeft size={14} /> History
      </Link>
      <PageHead
        title={r ? `${moduleLabel[r.module]} check` : "Check"}
        actions={
          r &&
          (confirm ? (
            <>
              <span className="muted" style={{ fontSize: 13 }}>
                Delete this check and its files?
              </span>
              <button className="btn btn-sm" onClick={() => setConfirm(false)}>
                Keep
              </button>
              <button className="btn btn-sm btn-danger" onClick={remove}>
                Delete
              </button>
            </>
          ) : (
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(true)}>
              <Trash size={15} /> Delete
            </button>
          ))
        }
      />
      {q.isError && <Notice kind="error">{errorText(q.error)}</Notice>}
      {!r && !q.isError && <Skeleton h={320} />}
      {r && (
        <div className="split" style={{ gridTemplateColumns: r.module.startsWith("media") ? "minmax(0,5fr) minmax(0,6fr)" : "minmax(0,1fr)" }}>
          {r.module.startsWith("media") && (
            <div className="panel panel-pad">
              <MediaPreview id={r.analysisId} video={r.module === "media_video"} />
            </div>
          )}
          <div style={{ maxWidth: 760 }}>
            <ResultCard r={r} />
          </div>
        </div>
      )}
    </>
  );
}
