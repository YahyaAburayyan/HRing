import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { jobsApi } from "../services/api";

const criteria = [
  { label: "Technical Knowledge", pct: 40 },
  { label: "Problem Solving", pct: 35 },
  { label: "Communication", pct: 25 },
];

function InviteCandidateModal({ jobId, onClose, onInvited }) {
  const [form, setForm] = useState({ email: "", firstName: "", lastName: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await jobsApi.createInterview(jobId, form);
      setInviteUrl(result.inviteUrl);
      onInvited();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create invite");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-gray-200 w-full max-w-112 p-8 overflow-y-auto max-h-[90vh]">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Invite Candidate</h2>
        {error && (
          <div className="mb-4 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {inviteUrl ? (
          <div>
            <p className="text-sm text-gray-500 mb-4">
              Invite link created. Share this URL with the candidate:
            </p>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 break-all text-sm text-indigo-600 mb-6">
              {inviteUrl}
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => navigator.clipboard.writeText(inviteUrl)}
                className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">content_copy</span>
                Copy Link
              </button>
              <button
                onClick={onClose}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  First Name
                </label>
                <input
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  value={form.firstName}
                  onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Name
                </label>
                <input
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  value={form.lastName}
                  onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                required
                type="email"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60"
              >
                {loading ? "Sending…" : "Send Invite"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function JobDetailPage() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("config");
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState("");
  const [regenerating, setRegenerating] = useState(false);

  // Config form state
  const [configForm, setConfigForm] = useState({
    deadline: "",
    timeLimitMinutes: 45,
    instructions: "",
  });

  useEffect(() => {
    Promise.all([jobsApi.get(id), jobsApi.getQuestions(id), jobsApi.listInterviews(id)])
      .then(([jobData, qs, invs]) => {
        setJob(jobData);
        setQuestions(qs?.questions || []);
        setInterviews(invs);
        if (jobData.interviewConfig) {
          setConfigForm({
            deadline: jobData.interviewConfig.deadline
              ? new Date(jobData.interviewConfig.deadline).toISOString().split("T")[0]
              : "",
            timeLimitMinutes: jobData.interviewConfig.timeLimitMinutes || 45,
            instructions: jobData.interviewConfig.instructions || "",
          });
        }
      })
      .catch((err) => setError(err.response?.data?.error || "Failed to load job"))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSaveConfig(e) {
    e.preventDefault();
    setSavingConfig(true);
    setConfigMsg("");
    try {
      await jobsApi.saveConfig(id, {
        deadline: configForm.deadline,
        timeLimitMinutes: Number(configForm.timeLimitMinutes),
        instructions: configForm.instructions,
      });
      setConfigMsg("Config saved.");
    } catch (err) {
      setConfigMsg(err.response?.data?.error || "Failed to save config");
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleRegenerateQuestions() {
    setRegenerating(true);
    try {
      const result = await jobsApi.regenerateQuestions(id);
      setQuestions(result?.questions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setRegenerating(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-grow flex items-center justify-center text-on-surface-variant">
          Loading…
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-grow flex items-center justify-center text-red-600">
          {error || "Job not found"}
        </div>
      </div>
    );
  }

  const statusColors = {
    ACTIVE: "bg-emerald-100 text-emerald-800 border-emerald-200",
    DRAFT: "bg-amber-100 text-amber-800 border-amber-200",
    CLOSED: "bg-slate-200 text-slate-700 border-slate-300",
    EXPIRED: "bg-red-100 text-red-800 border-red-200",
  };

  return (
    <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col">
      {showInviteModal && (
        <InviteCandidateModal
          jobId={id}
          onClose={() => setShowInviteModal(false)}
          onInvited={() =>
            jobsApi.listInterviews(id).then(setInterviews).catch(console.error)
          }
        />
      )}
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-6 py-xl grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="col-span-12 mb-lg">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-sm mb-xs">
                <Link
                  to="/jobs"
                  className="text-slate-500 hover:text-slate-900 transition-colors flex items-center"
                >
                  <span className="material-symbols-outlined mr-1 text-[16px]">arrow_back</span>
                  <span className="font-body-sm text-body-sm">Back to Jobs</span>
                </Link>
              </div>
              <div className="flex items-center gap-md">
                <h1 className="font-h1 text-h1 text-slate-900">{job.title}</h1>
                <span
                  className={`px-2.5 py-1 rounded font-label-caps text-label-caps border ${statusColors[job.status] ?? "bg-slate-100 text-slate-700 border-slate-200"}`}
                >
                  {job.status}
                </span>
              </div>
              <p className="font-body-base text-body-base text-slate-600 mt-2 max-w-3xl">
                {job.description}
              </p>
            </div>
            <div className="flex gap-sm">
              <button
                onClick={() => setShowInviteModal(true)}
                className="px-4 py-2 bg-indigo-600 border border-transparent rounded font-label-md text-label-md text-white hover:bg-indigo-700 transition-colors shadow-sm focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">person_add</span>
                Invite Candidate
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            {(job.requiredSkills || []).map((skill) => (
              <span
                key={skill}
                className="px-2 py-1 bg-slate-100 border border-slate-200 rounded font-body-sm text-body-sm text-slate-700"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div className="col-span-12 border-b border-slate-200 mb-lg">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab("config")}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-label-md text-label-md transition-colors ${activeTab === "config" ? "border-indigo-500 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"}`}
            >
              Overview &amp; Config
            </button>
            <button
              onClick={() => setActiveTab("candidates")}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-label-md text-label-md transition-colors ${activeTab === "candidates" ? "border-indigo-500 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"}`}
            >
              Candidates{" "}
              <span className="ml-2 bg-slate-100 text-slate-600 py-0.5 px-2 rounded-full text-xs">
                {interviews.length}
              </span>
            </button>
          </nav>
        </div>

        {activeTab === "config" ? (
          <>
            <div className="col-span-12 md:col-span-5 flex flex-col gap-lg">
              <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
                <h2 className="font-semibold text-[18px] text-slate-900 mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-slate-500">
                    settings_applications
                  </span>
                  Interview Configuration
                </h2>
                <form onSubmit={handleSaveConfig} className="space-y-5">
                  <div>
                    <label className="block font-label-md text-label-md text-slate-700 mb-2">
                      Application Deadline
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                        calendar_today
                      </span>
                      <input
                        className="w-full pl-10 pr-3 py-2 bg-white border border-slate-300 rounded font-body-base text-body-base text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-inner"
                        type="date"
                        value={configForm.deadline}
                        onChange={(e) =>
                          setConfigForm((f) => ({ ...f, deadline: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-label-md text-label-md text-slate-700 mb-2">
                      Time Limit (Minutes)
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                        timer
                      </span>
                      <input
                        className="w-full pl-10 pr-3 py-2 bg-white border border-slate-300 rounded font-body-base text-body-base text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-inner"
                        type="number"
                        min={5}
                        value={configForm.timeLimitMinutes}
                        onChange={(e) =>
                          setConfigForm((f) => ({
                            ...f,
                            timeLimitMinutes: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-label-md text-label-md text-slate-700 mb-2">
                      Candidate Instructions
                    </label>
                    <textarea
                      className="w-full p-3 bg-white border border-slate-300 rounded font-body-base text-body-base text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-inner resize-none"
                      rows={4}
                      value={configForm.instructions}
                      onChange={(e) =>
                        setConfigForm((f) => ({ ...f, instructions: e.target.value }))
                      }
                    />
                  </div>
                  {configMsg && (
                    <p className="font-body-sm text-body-sm text-indigo-600">{configMsg}</p>
                  )}
                  <button
                    type="submit"
                    disabled={savingConfig}
                    className="w-full px-4 py-2 bg-indigo-600 border border-transparent rounded font-label-md text-label-md text-white hover:bg-indigo-700 transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[18px]">save</span>
                    {savingConfig ? "Saving…" : "Save Config"}
                  </button>
                </form>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
                <h2 className="font-semibold text-[18px] text-slate-900 mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-slate-500">analytics</span>
                  Evaluation Criteria
                </h2>
                <div className="space-y-4">
                  {criteria.map((c) => (
                    <div key={c.label} className="flex items-center justify-between">
                      <span className="font-body-base text-body-base text-slate-700">
                        {c.label}
                      </span>
                      <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="bg-indigo-500 h-full" style={{ width: `${c.pct}%` }} />
                      </div>
                      <span className="font-label-md text-label-md text-slate-900">{c.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-span-12 md:col-span-7 flex flex-col gap-lg">
              <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm h-full">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-semibold text-[18px] text-slate-900 flex items-center gap-2">
                    <span className="material-symbols-outlined text-indigo-500">psychology</span>
                    AI Question Preview
                  </h2>
                  <button
                    onClick={handleRegenerateQuestions}
                    disabled={regenerating}
                    className="text-indigo-600 font-label-md text-label-md hover:text-indigo-700 flex items-center gap-1 transition-colors disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[18px]">autorenew</span>
                    {regenerating ? "Generating…" : "Regenerate Set"}
                  </button>
                </div>
                <p className="font-body-sm text-body-sm text-slate-500 mb-6">
                  These questions have been auto-generated based on the job description and required
                  skills.
                </p>

                {questions.length === 0 ? (
                  <div className="py-xl text-center text-slate-400 font-body-sm text-body-sm">
                    No questions yet. Click &ldquo;Regenerate Set&rdquo; to generate AI questions.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {questions.map((q, i) => (
                      <div
                        key={q.id || i}
                        className="p-4 border border-slate-200 rounded hover:shadow-md transition-shadow bg-slate-50"
                      >
                        <div className="flex gap-3">
                          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-label-md text-label-md flex items-center justify-center text-xs">
                            {i + 1}
                          </span>
                          <div>
                            <h4 className="font-label-md text-label-md text-slate-900">
                              {q.question}
                            </h4>
                            <div className="mt-2 flex gap-2">
                              {q.topic && (
                                <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-xs font-body-sm text-slate-500">
                                  {q.topic}
                                </span>
                              )}
                              {q.difficulty && (
                                <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-xs font-body-sm text-slate-500">
                                  {q.difficulty}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="col-span-12">
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-semibold text-[18px] text-slate-900">Candidates</h2>
                <button
                  onClick={() => setShowInviteModal(true)}
                  className="px-4 py-2 bg-indigo-600 rounded font-label-md text-label-md text-white hover:bg-indigo-700 transition-colors flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  Invite Candidate
                </button>
              </div>
              {interviews.length === 0 ? (
                <p className="text-center text-slate-400 font-body-sm text-body-sm py-xl">
                  No candidates invited yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {interviews.map((inv) => (
                    <div key={inv.id} className="py-4 flex items-center justify-between">
                      <div>
                        <p className="font-label-md text-label-md text-slate-900">
                          {inv.candidateFirstName} {inv.candidateLastName}
                        </p>
                        <p className="font-body-sm text-body-sm text-slate-500">
                          {inv.candidateEmail}
                        </p>
                      </div>
                      <div className="flex items-center gap-md">
                        <span className="font-body-sm text-body-sm text-slate-500">
                          {inv.status}
                        </span>
                        {inv.status === "EVALUATED" && (
                          <Link
                            to={`/results/${inv.id}`}
                            className="text-indigo-600 font-label-md text-label-md hover:underline"
                          >
                            View Results
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
