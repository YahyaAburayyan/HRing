import { useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Navbar from "../components/Navbar";
import { jobsApi, type Job, type Interview, type Invitation } from "../services/api";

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

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const inv = await jobsApi.createInvitation(jobId);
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

  return createPortal(
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 20px 60px rgba(0,0,0,0.2)", border: "1px solid #e5e7eb", width: "520px", maxWidth: "calc(100vw - 32px)", padding: 32 }}>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Generate Invitation Link</h2>
        <p className="text-sm text-gray-500 mb-6">A unique interview link will be created. Share it directly with the candidate.</p>
        {error && (
          <div className="mb-4 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}
        {invitation ? (
          <div>
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 break-all text-sm text-indigo-700 mb-6 font-mono">
              {invitation.url}
            </div>
            <div className="flex gap-3">
              <button onClick={copy} className="flex-1 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[16px]">{copied ? "check" : "content_copy"}</span>
                {copied ? "Copied!" : "Copy link"}
              </button>
              <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-3">
            <button onClick={generate} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[16px]">link</span>
              {loading ? "Generating…" : "Generate link"}
            </button>
            <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"overview" | "candidates">("overview");
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const { data: job, isLoading: jobLoading, error: jobError } = useQuery<Job>({
    queryKey: ["job", id],
    queryFn: () => jobsApi.get(id!),
  });

  const { data: interviews = [], isLoading: interviewsLoading } = useQuery<Interview[]>({
    queryKey: ["interviews", id],
    queryFn: () => jobsApi.listInterviews(id!),
  });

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
              <p className="font-body-base text-body-base text-slate-600 mt-2 max-w-3xl">{job.description}</p>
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
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200 mb-lg">
          <nav className="-mb-px flex space-x-8">
            {(["overview", "candidates"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap py-4 px-1 border-b-2 font-label-md text-label-md transition-colors capitalize ${activeTab === tab ? "border-indigo-500 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"}`}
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
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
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
                          className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors disabled:opacity-60 ${job.status === s ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`}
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
          </div>
        )}

        {/* Candidates tab */}
        {activeTab === "candidates" && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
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
                  <div key={iv.id} className="py-4 flex items-center justify-between gap-md flex-wrap">
                    <div className="flex items-center gap-sm min-w-0">
                      <span className="material-symbols-outlined text-slate-400 text-[20px]">person</span>
                      <div className="min-w-0">
                        <p className="font-label-md text-label-md text-slate-900 truncate">
                          {iv.candidate_id ? "Candidate" : "Pending (link not opened)"}
                        </p>
                        <p className="font-body-sm text-body-sm text-slate-400 font-mono truncate">
                          …{iv.invitation_token.slice(-12)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-sm flex-wrap">
                      <InterviewStatusBadge status={iv.status} />
                      {iv.processing_status === "done" && (
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-700">evaluated</span>
                      )}
                      {iv.submitted_at && (
                        <span className="font-body-sm text-body-sm text-slate-400">
                          {new Date(iv.submitted_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
