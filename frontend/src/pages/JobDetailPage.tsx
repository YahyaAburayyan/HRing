import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Navbar from "../components/Navbar";
import { jobsApi, type Job, type Interview, type Invitation, type JobQuestion } from "../services/api";
import { useRealtimeInvalidation } from "../hooks/useRealtimeInvalidation";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-800 border-emerald-200",
    draft: "bg-amber-100 text-amber-800 border-amber-200",
    closed: "bg-slate-200 text-slate-700 border-slate-300",
  };
  return (
    <span className={`px-2.5 py-1 rounded font-label-caps text-label-caps border ${styles[status] ?? "bg-slate-100 text-slate-700 border-slate-200"}`}>
      {status}
    </span>
  );
}

function InterviewStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    not_started: "bg-slate-100 text-slate-600",
    in_progress: "bg-blue-100 text-blue-700",
    submitted: "bg-violet-100 text-violet-700",
    expired: "bg-red-100 text-red-700",
    failed: "bg-red-100 text-red-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${styles[status] ?? "bg-slate-100 text-slate-600"}`}>
      {status.replace("_", " ")}
    </span>
  );
}

function GenerateLinkModal({ jobId, onClose }: { jobId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [candidateEmail, setCandidateEmail] = useState("");
  const [candidateName, setCandidateName] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const inv = await jobsApi.createInvitation(jobId, {
        candidate_email: candidateEmail.trim() || undefined,
        candidate_name: candidateName.trim() || undefined,
      });
      setInvitation(inv);
      void queryClient.invalidateQueries({ queryKey: ["interviews", jobId] });
    } catch {
      setError("Failed to generate link.");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!invitation) return;
    await navigator.clipboard.writeText(invitation.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gen-link-title"
      onClick={onClose}
      style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, boxShadow: "0 20px 60px rgba(0,0,0,0.2)", border: "1px solid #e5e7eb", width: "520px", maxWidth: "calc(100vw - 32px)", padding: 32 }}>
        <h2 id="gen-link-title" className="text-xl font-bold text-gray-900 mb-2">Generate Invitation Link</h2>
        <p className="text-sm text-gray-500 mb-6">A unique interview link will be created. Share it directly with the candidate.</p>
        {error && (
          <div className="mb-4 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}
        {invitation ? (
          <div>
            {invitation.emailed && (
              <div role="status" className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2 mb-3 text-sm text-emerald-800 flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">mail</span>
                Invite emailed to {candidateEmail}.
              </div>
            )}
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 break-all text-sm text-indigo-700 mb-6 font-mono">
              {invitation.url}
            </div>
            <div className="flex gap-3">
              <button onClick={copy} className="flex-1 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">{copied ? "check" : "content_copy"}</span>
                {copied ? "Copied!" : "Copy link"}
              </button>
              <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-gray-500">
              Optionally fill in the candidate's email to email them the link automatically. Leave blank to just copy the URL.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Candidate name (optional)"
                aria-label="Candidate name"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus-visible:ring-2 focus-visible:ring-indigo-500"
              />
              <input
                type="email"
                placeholder="candidate@example.com (optional)"
                aria-label="Candidate email"
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus-visible:ring-2 focus-visible:ring-indigo-500"
              />
            </div>
            <div className="flex gap-3 pt-1">
              <button onClick={generate} disabled={loading} aria-busy={loading} className="flex-1 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-indigo-500">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">{candidateEmail ? "mail" : "link"}</span>
                {loading ? "Generating…" : candidateEmail ? "Generate & email" : "Generate link"}
              </button>
              <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

const TYPE_COLORS: Record<string, string> = {
  technical: "bg-blue-100 text-blue-700 border-blue-200",
  behavioral: "bg-violet-100 text-violet-700 border-violet-200",
  situational: "bg-amber-100 text-amber-800 border-amber-200",
};

function MandatoryQuestionsPanel({ jobId, jobClosed }: { jobId: string; jobClosed: boolean }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const [newType, setNewType] = useState<"technical" | "behavioral" | "situational">("behavioral");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [addError, setAddError] = useState("");

  const { data: questions = [], isLoading } = useQuery<JobQuestion[]>({
    queryKey: ["job-questions", jobId],
    queryFn: () => jobsApi.listQuestions(jobId),
  });

  const addMutation = useMutation({
    mutationFn: (data: { text: string; type: string }) => jobsApi.addQuestion(jobId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["job-questions", jobId] });
      setNewText("");
      setNewType("behavioral");
      setAdding(false);
      setAddError("");
    },
    onError: () => setAddError("Failed to add question."),
  });

  const deleteMutation = useMutation({
    mutationFn: (qid: string) => jobsApi.deleteQuestion(jobId, qid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["job-questions", jobId] });
      setDeletingId(null);
    },
  });

  function handleAdd() {
    if (!newText.trim()) { setAddError("Question text cannot be empty."); return; }
    setAddError("");
    addMutation.mutate({ text: newText.trim(), type: newType });
  }

  return (
    <div className="col-span-12 bg-white border border-slate-200 rounded-lg shadow-sm">
      {/* Header */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mandatory-questions-body"
        className="w-full flex items-center justify-between px-6 py-5 text-left focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-inset"
      >
        <h2 className="font-semibold text-[18px] text-slate-900 flex items-center gap-2">
          <span className="material-symbols-outlined text-slate-500">help</span>
          Mandatory Questions
          {questions.length > 0 && (
            <span className="ml-1 bg-indigo-100 text-indigo-700 text-xs font-semibold px-2 py-0.5 rounded-full">
              {questions.length}
            </span>
          )}
        </h2>
        <span className="material-symbols-outlined text-slate-400 transition-transform" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>
          expand_more
        </span>
      </button>

      {open && (
        <div id="mandatory-questions-body" className="px-6 pb-6">
          {/* Info banner */}
          <div className="flex items-start gap-2 bg-indigo-50 border border-indigo-100 rounded-lg px-4 py-3 mb-5 text-sm text-indigo-700">
            <span className="material-symbols-outlined text-[16px] mt-0.5 flex-shrink-0">info</span>
            <span>These questions appear for every candidate on this job, before AI-generated questions. Changes only affect interviews not yet started.</span>
          </div>

          {/* Question list */}
          {isLoading ? (
            <div className="py-4 text-center text-slate-400 text-sm">Loading…</div>
          ) : questions.length === 0 && !adding ? (
            <p className="text-slate-400 text-sm py-2">No mandatory questions yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 mb-4">
              {questions.map((q) => (
                <div key={q.id} className="py-3 flex items-start gap-3">
                  <span className="mt-0.5 w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {q.order}
                  </span>
                  <span className={`mt-0.5 px-2 py-0.5 rounded border text-xs font-semibold flex-shrink-0 ${TYPE_COLORS[q.type] ?? "bg-slate-100 text-slate-600 border-slate-200"}`}>
                    {q.type}
                  </span>
                  <p className="flex-1 text-sm text-slate-800 leading-relaxed">{q.text}</p>

                  {!jobClosed && (
                    deletingId === q.id ? (
                      <div className="flex items-center gap-2 flex-shrink-0 text-sm">
                        <span className="text-slate-500">Delete?</span>
                        <button
                          onClick={() => deleteMutation.mutate(q.id)}
                          disabled={deleteMutation.isPending}
                          className="text-red-600 font-semibold hover:underline disabled:opacity-60"
                        >Yes</button>
                        <button onClick={() => setDeletingId(null)} className="text-slate-500 hover:underline">Cancel</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeletingId(q.id)}
                        aria-label={`Delete mandatory question ${q.order}`}
                        className="flex-shrink-0 text-slate-400 hover:text-red-500 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                        title="Delete question"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Add form */}
          {!jobClosed && (
            adding ? (
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
                <textarea
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Enter your question…"
                  rows={3}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <div className="flex items-center gap-3 flex-wrap">
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as typeof newType)}
                    className="text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                  >
                    <option value="behavioral">Behavioral</option>
                    <option value="technical">Technical</option>
                    <option value="situational">Situational</option>
                  </select>
                  <button
                    onClick={handleAdd}
                    disabled={addMutation.isPending}
                    className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60"
                  >
                    {addMutation.isPending ? "Adding…" : "Add"}
                  </button>
                  <button onClick={() => { setAdding(false); setNewText(""); setAddError(""); }} className="text-sm text-slate-500 hover:underline">
                    Cancel
                  </button>
                </div>
                {addError && <p className="text-red-600 text-sm">{addError}</p>}
              </div>
            ) : (
              <button
                onClick={() => setAdding(true)}
                className="flex items-center gap-2 text-sm text-indigo-600 font-medium hover:underline mt-1"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                Add question
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

function InterviewRow({ iv, jobId }: { iv: Interview; jobId: string }) {
  const queryClient = useQueryClient();
  const [restarting, setRestarting] = useState(false);
  const [newUrl, setNewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const restartable =
    iv.status === "expired" || iv.status === "failed" || iv.processing_status === "failed";

  async function handleRestart() {
    if (!window.confirm("Restart this interview? The candidate's previous answers will be wiped and a new link will be generated.")) return;
    setRestarting(true);
    try {
      const inv = await jobsApi.restartInterview(jobId, iv.id);
      setNewUrl(inv.url);
      void queryClient.invalidateQueries({ queryKey: ["interviews", jobId] });
    } catch {
      window.alert("Failed to restart the interview.");
    } finally {
      setRestarting(false);
    }
  }

  return (
    <div className="py-4 flex items-center justify-between gap-md flex-wrap">
      <div className="flex items-center gap-sm min-w-0">
        <span aria-hidden="true" className="material-symbols-outlined text-slate-400 text-[20px]">person</span>
        <div className="min-w-0">
          <p className="font-label-md text-label-md text-slate-900 truncate">
            {iv.candidate_full_name || (iv.candidate_id ? "Candidate" : "Pending (link not opened)")}
          </p>
          <p className="font-body-sm text-body-sm text-slate-400 font-mono truncate">
            …{iv.invitation_token.slice(-12)}
          </p>
          {newUrl && (
            <div className="mt-2 flex items-center gap-2 text-xs">
              <span className="text-emerald-700 font-medium">New link:</span>
              <code className="bg-slate-50 px-1.5 py-0.5 rounded font-mono truncate max-w-[260px]" title={newUrl}>{newUrl}</code>
              <button
                aria-label="Copy new link"
                onClick={() => { navigator.clipboard.writeText(newUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                className="text-indigo-600 hover:underline focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
              >
                {copied ? "copied" : "copy"}
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-sm flex-wrap">
        <InterviewStatusBadge status={iv.status} />
        {iv.processing_status === "done" && (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-700">evaluated</span>
        )}
        {iv.processing_status === "failed" && (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-700">eval failed</span>
        )}
        {iv.submitted_at && (
          <span className="font-body-sm text-body-sm text-slate-400">
            {new Date(iv.submitted_at).toLocaleDateString()}
          </span>
        )}
        {restartable && (
          <button
            onClick={handleRestart}
            disabled={restarting}
            aria-busy={restarting}
            className="px-3 py-1.5 rounded border border-slate-300 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-indigo-500 flex items-center gap-1"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">refresh</span>
            {restarting ? "Restarting…" : "Restart"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"overview" | "candidates">("overview");
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState("");
  const [savingDesc, setSavingDesc] = useState(false);

  const { data: job, isLoading: jobLoading, error: jobError } = useQuery<Job>({
    queryKey: ["job", id],
    queryFn: () => jobsApi.get(id!),
  });

  const { data: interviews = [], isLoading: interviewsLoading } = useQuery<Interview[]>({
    queryKey: ["interviews", id],
    queryFn: () => jobsApi.listInterviews(id!),
  });

  // Reflect interview / evaluation activity from other recruiter sessions live.
  useRealtimeInvalidation("interviews", ["interviews", id]);
  useRealtimeInvalidation("evaluations", ["interviews", id]);
  useRealtimeInvalidation("jobs", ["job", id]);

  async function handleSaveDescription() {
    if (!id || !descDraft.trim()) return;
    setSavingDesc(true);
    try {
      await jobsApi.update(id, { description: descDraft.trim() });
      void queryClient.invalidateQueries({ queryKey: ["job", id] });
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
      setEditingDesc(false);
    } finally {
      setSavingDesc(false);
    }
  }

  async function handleStatusChange(newStatus: "draft" | "active" | "closed") {
    if (!id) return;
    setUpdatingStatus(true);
    setStatusMsg("");
    try {
      await jobsApi.update(id, { status: newStatus });
      void queryClient.invalidateQueries({ queryKey: ["job", id] });
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
      setStatusMsg("Status updated.");
    } catch {
      setStatusMsg("Failed to update status.");
    } finally {
      setUpdatingStatus(false);
      setTimeout(() => setStatusMsg(""), 2000);
    }
  }

  if (jobLoading) {
    return (
      <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-grow flex items-center justify-center text-on-surface-variant">Loading…</div>
      </div>
    );
  }

  if (jobError || !job) {
    return (
      <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-grow flex items-center justify-center text-red-600">Failed to load job.</div>
      </div>
    );
  }

  const submitted = interviews.filter((iv) => iv.status === "submitted");
  const evaluated = interviews.filter((iv) => iv.processing_status === "done");
  const hasActiveInterviews = interviews.some((iv) => iv.status !== "not_started");

  return (
    <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
      {showLinkModal && <GenerateLinkModal jobId={id!} onClose={() => setShowLinkModal(false)} />}
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-6 py-xl w-full">
        {/* Header */}
        <div className="col-span-12 mb-lg">
          <Link to="/jobs" className="inline-flex items-center gap-xs text-on-surface-variant hover:text-secondary font-body-sm text-body-sm mb-sm transition-colors">
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            Back to Jobs
          </Link>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-md">
            <div>
              <div className="flex items-center gap-md flex-wrap">
                <h1 className="font-h1 text-h1 text-slate-900">{job.title}</h1>
                <StatusBadge status={job.status} />
              </div>
              {editingDesc ? (
                <div className="mt-2 max-w-3xl space-y-2">
                  {hasActiveInterviews && (
                    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-sm text-amber-800">
                      <span className="material-symbols-outlined text-[16px] mt-0.5 flex-shrink-0">warning</span>
                      <span>Changing the description won't update questions for interviews already in progress.</span>
                    </div>
                  )}
                  <textarea
                    value={descDraft}
                    onChange={(e) => setDescDraft(e.target.value)}
                    rows={5}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveDescription}
                      disabled={savingDesc || !descDraft.trim()}
                      className="px-3 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60"
                    >
                      {savingDesc ? "Saving…" : "Save"}
                    </button>
                    <button
                      onClick={() => setEditingDesc(false)}
                      className="px-3 py-1.5 text-sm text-slate-500 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 max-w-3xl group flex items-start gap-2">
                  <p className="font-body-base text-body-base text-slate-600">{job.description}</p>
                  <button
                    onClick={() => { setDescDraft(job.description); setEditingDesc(true); }}
                    aria-label="Edit job description"
                    className="opacity-100 md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity text-slate-400 hover:text-indigo-600 flex-shrink-0 mt-0.5 focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                    title="Edit description"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-[16px]">edit</span>
                  </button>
                </div>
              )}
              {job.deadline && (
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs flex items-center gap-xs">
                  <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                  Deadline: {new Date(job.deadline).toLocaleDateString()}
                </p>
              )}
            </div>
            <button
              onClick={() => setShowLinkModal(true)}
              className="px-4 py-2 bg-indigo-600 rounded font-label-md text-label-md text-white hover:bg-indigo-700 transition-colors flex items-center gap-2 flex-shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">link</span>
              Generate Invite Link
            </button>
          </div>

          {/* Skills */}
          <div className="flex flex-wrap gap-2 mt-4">
            {(job.required_skills ?? []).map((skill) => (
              <span key={skill} className="px-2 py-1 bg-slate-100 border border-slate-200 rounded font-body-sm text-body-sm text-slate-700">
                {skill}
              </span>
            ))}
          </div>

          {/* Scoring weights — how the overall score is computed for this job */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-body-sm text-slate-600">
            <span className="font-label-md text-slate-700">Scoring weights:</span>
            <span className="px-2 py-1 bg-indigo-50 border border-indigo-100 rounded text-indigo-700">Technical {Math.round((job.weight_technical ?? 0) * 100)}%</span>
            <span className="px-2 py-1 bg-indigo-50 border border-indigo-100 rounded text-indigo-700">Communication {Math.round((job.weight_communication ?? 0) * 100)}%</span>
            <span className="px-2 py-1 bg-indigo-50 border border-indigo-100 rounded text-indigo-700">Experience {Math.round((job.weight_experience ?? 0) * 100)}%</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200 mb-lg">
          <nav role="tablist" aria-label="Job sections" className="-mb-px flex space-x-8">
            {(["overview", "candidates"] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                id={`tab-${tab}`}
                aria-controls={`panel-${tab}`}
                aria-selected={activeTab === tab}
                tabIndex={activeTab === tab ? 0 : -1}
                onClick={() => setActiveTab(tab)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    setActiveTab((cur) => (cur === "overview" ? "candidates" : "overview"));
                  }
                }}
                className={`whitespace-nowrap py-4 px-1 border-b-2 font-label-md text-label-md transition-colors capitalize focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeTab === tab ? "border-indigo-500 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"}`}
              >
                {tab}
                {tab === "candidates" && (
                  <span className="ml-2 bg-slate-100 text-slate-600 py-0.5 px-2 rounded-full text-xs">
                    {interviews.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Overview tab */}
        {activeTab === "overview" && (
          <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Status control */}
            <div className="col-span-12 md:col-span-5">
              <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
                <h2 className="font-semibold text-[18px] text-slate-900 mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-slate-500">settings</span>
                  Job Settings
                </h2>
                <div className="space-y-5">
                  <div>
                    <label className="block font-label-md text-label-md text-slate-700 mb-2">Status</label>
                    <div className="flex gap-2 flex-wrap">
                      {(["draft", "active", "closed"] as const).map((s) => (
                        <button
                          key={s}
                          onClick={() => handleStatusChange(s)}
                          disabled={updatingStatus || job.status === s}
                          aria-pressed={job.status === s}
                          aria-label={`Set status to ${s}`}
                          className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-indigo-500 ${job.status === s ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    {statusMsg && <p className="font-body-sm text-body-sm text-indigo-600 mt-2">{statusMsg}</p>}
                  </div>

                  <div>
                    <label className="block font-label-md text-label-md text-slate-700 mb-1">Application Deadline</label>
                    <p className="font-body-base text-body-base text-slate-600">
                      {job.deadline ? new Date(job.deadline).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "No deadline set"}
                    </p>
                  </div>

                  <div>
                    <label className="block font-label-md text-label-md text-slate-700 mb-1">Created</label>
                    <p className="font-body-base text-body-base text-slate-600">
                      {new Date(job.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="col-span-12 md:col-span-7">
              <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
                <h2 className="font-semibold text-[18px] text-slate-900 mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-slate-500">analytics</span>
                  Pipeline
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Invited", value: interviews.length, icon: "send" },
                    { label: "In Progress", value: interviews.filter((iv) => iv.status === "in_progress").length, icon: "pending" },
                    { label: "Submitted", value: submitted.length, icon: "assignment_turned_in" },
                    { label: "Evaluated", value: evaluated.length, icon: "psychology" },
                  ].map((s) => (
                    <div key={s.label} className="text-center p-4 bg-slate-50 rounded-lg">
                      <span className="material-symbols-outlined text-indigo-500 text-[24px]">{s.icon}</span>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{s.value}</div>
                      <div className="text-xs text-slate-500 font-medium">{s.label}</div>
                    </div>
                  ))}
                </div>

                {evaluated.length > 0 && (
                  <Link
                    to={`/jobs/${id}/results`}
                    className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-label-md text-label-md hover:bg-indigo-700 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">leaderboard</span>
                    View Ranked Results ({evaluated.length})
                  </Link>
                )}
              </div>
            </div>

            <MandatoryQuestionsPanel jobId={id!} jobClosed={job.status === "closed"} />
          </div>
        )}

        {/* Candidates tab */}
        {activeTab === "candidates" && (
          <div id="panel-candidates" role="tabpanel" aria-labelledby="tab-candidates" className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-[18px] text-slate-900">Interview Links</h2>
              <div className="flex gap-3">
                {evaluated.length > 0 && (
                  <Link to={`/jobs/${id}/results`} className="px-4 py-2 bg-indigo-50 text-indigo-600 border border-indigo-200 rounded font-label-md text-label-md hover:bg-indigo-100 transition-colors flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">leaderboard</span>
                    View Results
                  </Link>
                )}
                <button
                  onClick={() => setShowLinkModal(true)}
                  className="px-4 py-2 bg-indigo-600 rounded font-label-md text-label-md text-white hover:bg-indigo-700 transition-colors flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">add_link</span>
                  New Link
                </button>
              </div>
            </div>

            {interviewsLoading ? (
              <div className="py-xl text-center text-on-surface-variant">Loading…</div>
            ) : interviews.length === 0 ? (
              <div className="text-center py-xl">
                <span className="material-symbols-outlined text-slate-300 text-[48px]">link_off</span>
                <p className="text-slate-400 font-body-sm text-body-sm mt-2">No invitation links yet. Generate one to invite candidates.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {interviews.map((iv) => (
                  <InterviewRow key={iv.id} iv={iv} jobId={id!} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
