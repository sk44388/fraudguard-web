import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "@phosphor-icons/react";
import type { AlertUpdateInput } from "@fraudguard/schemas";
import { api } from "../lib/api";
import { isStaff, useAuth } from "../lib/auth";
import { humanize, stamp } from "../lib/format";
import { ResultCard } from "../components/ResultCard";
import { Field, Notice, PageHead, Skeleton, errorText, useToast } from "../components/ui";

const resolutions = [
  { value: "confirmed_threat", label: "Confirmed threat" },
  { value: "false_positive", label: "False positive" },
  { value: "benign", label: "Benign" },
  { value: "insufficient_info", label: "Not enough information" },
] as const;

export default function AlertPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const staff = isStaff(user);
  const qc = useQueryClient();
  const toast = useToast();
  const [note, setNote] = useState("");
  const [resolution, setResolution] = useState<string>("confirmed_threat");

  const alert = useQuery({ queryKey: ["alert", id], queryFn: () => api.alerts.get(id) });
  const notes = useQuery({ queryKey: ["alert", id, "notes"], queryFn: () => api.alerts.notes(id) });

  const update = useMutation({
    mutationFn: (input: AlertUpdateInput) => api.alerts.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["alert", id] });
      qc.invalidateQueries({ queryKey: ["alerts"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
    },
    onError: (e) => toast(errorText(e), "error"),
  });
  const addNote = useMutation({
    mutationFn: (body: string) => api.alerts.addNote(id, body),
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["alert", id] });
    },
    onError: (e) => toast(errorText(e), "error"),
  });

  const a = alert.data;
  const mine = a && a.assignee?.id === user?.id;
  const closed = a && (a.status === "resolved" || a.status === "dismissed");

  const submitNote = (e: FormEvent) => {
    e.preventDefault();
    if (note.trim()) addNote.mutate(note.trim());
  };

  return (
    <>
      <Link to="/intel" className="row muted" style={{ gap: 6, fontSize: 13, marginBottom: 12 }}>
        <ArrowLeft size={14} /> {staff ? "Threat queue" : "My alerts"}
      </Link>
      {alert.isError && <Notice kind="error">{errorText(alert.error)}</Notice>}
      {!a ? (
        !alert.isError && <Skeleton h={300} />
      ) : (
        <>
          <PageHead title={a.title} sub={`Raised ${stamp(a.createdAt)}${a.ownerName && staff ? ` for ${a.ownerName}` : ""}`} />
          <div className="split" style={{ gridTemplateColumns: "minmax(0,7fr) minmax(0,5fr)" }}>
            <div>{a.analysis ? <ResultCard r={a.analysis} /> : <Notice>The original check was deleted.</Notice>}</div>
            <div className="sticky stack">
              <section className="panel panel-pad stack">
                <dl className="kv">
                  <dt>Status</dt>
                  <dd>{humanize(a.status)}</dd>
                  <dt>Resolution</dt>
                  <dd>{a.resolution ? humanize(a.resolution) : "None yet"}</dd>
                  <dt>Assignee</dt>
                  <dd>{a.assignee?.name ?? "Unassigned"}</dd>
                  <dt>Updated</dt>
                  <dd>{stamp(a.updatedAt)}</dd>
                </dl>
                {staff ? (
                  <div className="stack" style={{ gap: 10 }}>
                    {!mine && !closed && (
                      <button className="btn" onClick={() => update.mutate({ assignToMe: true })} disabled={update.isPending}>
                        Assign to me
                      </button>
                    )}
                    {!closed ? (
                      <>
                        <Field label="Resolution" htmlFor="res">
                          <select id="res" className="select" value={resolution} onChange={(e) => setResolution(e.target.value)}>
                            {resolutions.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <button
                          className="btn btn-primary"
                          disabled={update.isPending}
                          onClick={() => update.mutate({ status: "resolved", resolution: resolution as AlertUpdateInput["resolution"] })}
                        >
                          Resolve
                        </button>
                      </>
                    ) : (
                      <button className="btn" onClick={() => update.mutate({ status: "open" })} disabled={update.isPending}>
                        Reopen
                      </button>
                    )}
                  </div>
                ) : closed ? (
                  <button className="btn" onClick={() => update.mutate({ status: "open" })} disabled={update.isPending}>
                    Reopen
                  </button>
                ) : (
                  <button className="btn" onClick={() => update.mutate({ status: "dismissed" })} disabled={update.isPending}>
                    Dismiss, this was wrong
                  </button>
                )}
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2>Case notes</h2>
                </div>
                <div className="panel-pad stack">
                  {notes.data?.length ? (
                    notes.data.map((n) => (
                      <div key={n.id} style={{ fontSize: 13.5 }}>
                        <div className="row" style={{ gap: 8, marginBottom: 2 }}>
                          <strong style={{ fontWeight: 500 }}>{n.author.name}</strong>
                          {n.author.role !== "user" && <span className="tag">{n.author.role}</span>}
                          <span className="faint" style={{ fontSize: 12 }}>
                            {stamp(n.createdAt)}
                          </span>
                        </div>
                        <p style={{ whiteSpace: "pre-wrap" }}>{n.body}</p>
                      </div>
                    ))
                  ) : (
                    <p className="muted" style={{ fontSize: 13 }}>
                      No notes yet.
                    </p>
                  )}
                  <form onSubmit={submitNote} className="stack" style={{ gap: 8 }}>
                    <label htmlFor="note" className="sr-only">
                      Add a note
                    </label>
                    <textarea
                      id="note"
                      className="textarea"
                      style={{ minHeight: 70 }}
                      placeholder={staff ? "What did you check, and what did you find?" : "Add context, e.g. what you did about it"}
                      value={note}
                      maxLength={2000}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <button className="btn btn-sm" style={{ justifySelf: "end" }} disabled={!note.trim() || addNote.isPending}>
                      Add note
                    </button>
                  </form>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </>
  );
}
