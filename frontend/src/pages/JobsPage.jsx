import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { jobsApi } from "../services/api";

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: "bg-emerald-100 text-emerald-800",
    DRAFT: "bg-amber-100 text-amber-800",
    CLOSED: "bg-slate-200 text-slate-700",
    EXPIRED: "bg-red-100 text-red-800",
  };
  return (
    <span
      className={`font-label-caps text-label-caps px-sm py-xs rounded w-fit ${styles[status] ?? "bg-slate-100 text-slate-700"}`}
    >
      {status}
    </span>
  );
}

function CreateJobModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ title: "", description: "", requiredSkills: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await jobsApi.create({
        title: form.title,
        description: form.description,
        requiredSkills: form.requiredSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onCreated();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create job");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-gray-200 w-full max-w-128 p-8 overflow-y-auto max-h-[90vh]">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Create New Job</h2>
        {error && (
          <div className="mb-4 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
            <input
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="e.g. Senior Frontend Engineer"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              required
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none"
              placeholder="Describe the role and responsibilities…"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Required Skills <span className="text-gray-400 font-normal">(comma-separated)</span>
            </label>
            <input
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="React, TypeScript, Node.js"
              value={form.requiredSkills}
              onChange={(e) => setForm((f) => ({ ...f, requiredSkills: e.target.value }))}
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
              {loading ? "Creating…" : "Create Job"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const debounceRef = useRef(null);

  function fetchJobs(params) {
    setLoading(true);
    jobsApi
      .list(params)
      .then(setJobs)
      .catch((err) => setError(err.response?.data?.error || "Failed to load jobs"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    fetchJobs({});
  }, []);

  function handleSearchChange(e) {
    const val = e.target.value;
    setSearch(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchJobs({ search: val, status: statusFilter || undefined });
    }, 300);
  }

  function handleStatusChange(e) {
    const val = e.target.value;
    setStatusFilter(val);
    fetchJobs({ search: search || undefined, status: val || undefined });
  }

  function handleCreated() {
    setShowModal(false);
    fetchJobs({ search: search || undefined, status: statusFilter || undefined });
  }

  return (
    <div className="bg-background text-on-background font-body-base antialiased min-h-screen flex flex-col">
      {showModal && <CreateJobModal onClose={() => setShowModal(false)} onCreated={handleCreated} />}
      <Navbar />

      <main className="flex-grow w-full max-w-[1440px] mx-auto px-6 py-xl flex flex-col gap-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
          <div>
            <h1 className="font-h1 text-h1 text-on-background">Job Openings</h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs">
              Manage active listings and track candidate pipelines.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="bg-secondary text-on-secondary font-label-md text-label-md px-lg py-sm rounded flex items-center gap-xs hover:bg-secondary-container transition-colors focus:ring-2 focus:ring-secondary focus:ring-offset-2"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Create New Job
          </button>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-sm flex flex-col md:flex-row gap-sm items-center shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)]">
          <div className="flex-grow flex items-center bg-surface-container-low border border-outline-variant rounded px-sm py-xs h-10 w-full shadow-inner focus-within:border-secondary focus-within:ring-1 focus-within:ring-secondary transition-all">
            <span
              className="material-symbols-outlined text-on-surface-variant px-xs text-[20px]"
              style={{ fontVariationSettings: "'FILL' 0" }}
            >
              search
            </span>
            <input
              className="bg-transparent border-none focus:ring-0 font-body-sm text-body-sm text-on-surface w-full p-0 outline-none"
              placeholder="Search by role, skills, or status..."
              type="text"
              value={search}
              onChange={handleSearchChange}
            />
          </div>
          <div className="flex items-center gap-sm w-full md:w-auto">
            <select
              className="bg-surface-container-lowest border border-outline-variant rounded h-10 px-md font-body-sm text-body-sm text-on-surface focus:border-secondary focus:ring-1 focus:ring-secondary"
              value={statusFilter}
              onChange={handleStatusChange}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="DRAFT">Draft</option>
              <option value="CLOSED">Closed</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-md rounded-lg bg-red-50 border border-red-200 text-red-700 font-body-sm text-body-sm">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-sm">
          <div className="hidden md:grid grid-cols-12 gap-sm px-md py-xs border-b border-outline-variant font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">
            <div className="col-span-4">Role details</div>
            <div className="col-span-3">Required skills</div>
            <div className="col-span-2 text-center">Status &amp; Pipeline</div>
            <div className="col-span-3 text-right">Actions</div>
          </div>

          {loading ? (
            <div className="py-xl text-center text-on-surface-variant font-body-sm text-body-sm">
              Loading…
            </div>
          ) : jobs.length === 0 ? (
            <div className="py-xl text-center text-on-surface-variant font-body-sm text-body-sm">
              No jobs found. Create your first job opening.
            </div>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md grid grid-cols-1 md:grid-cols-12 gap-md items-center hover:shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)] transition-shadow"
              >
                <div className="md:col-span-4 flex flex-col">
                  <h3 className="font-semibold text-[18px] text-on-background">{job.title}</h3>
                  <div className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-xs mt-base">
                    <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                    {new Date(job.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div className="md:col-span-3 flex flex-wrap gap-xs">
                  {(job.requiredSkills || []).slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="bg-surface-container-high text-on-surface-variant font-label-caps text-label-caps px-sm py-xs rounded"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="md:col-span-2 flex flex-col items-start md:items-center gap-xs">
                  <StatusBadge status={job.status} />
                  <span className="font-label-md text-label-md flex items-center gap-xs text-on-surface">
                    <span className="material-symbols-outlined text-[16px]">groups</span>
                    {job._count?.interviews ?? 0} Candidates
                  </span>
                </div>

                <div className="md:col-span-3 flex items-center justify-start md:justify-end gap-sm">
                  <Link
                    to={`/jobs/${job.id}`}
                    className="text-on-surface-variant hover:text-secondary transition-colors"
                    title="View"
                  >
                    <span className="material-symbols-outlined">visibility</span>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
