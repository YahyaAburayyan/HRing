import { useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Navbar from "../components/Navbar";
import { jobsApi, type Job } from "../services/api";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-800",
    draft: "bg-amber-100 text-amber-800",
    closed: "bg-slate-200 text-slate-700",
  };
  return (
    <span className={`font-label-caps text-label-caps px-sm py-xs rounded w-fit ${styles[status] ?? "bg-slate-100 text-slate-700"}`}>
      {status}
    </span>
  );
}

function CreateJobModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ title: "", description: "", requiredSkills: "" });
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await jobsApi.create({
        title: form.title,
        description: form.description,
        required_skills: form.requiredSkills.split(",").map((s) => s.trim()).filter(Boolean),
        deadline: deadline ? new Date(deadline).toISOString() : null,
        status: "draft",
      });
      onCreated();
    } catch {
      setError("Failed to create job");
    } finally {
      setLoading(false);
    }
  }

  return createPortal(
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 20px 60px rgba(0,0,0,0.2)", border: "1px solid #e5e7eb", width: "520px", maxWidth: "calc(100vw - 32px)", padding: 32, overflowY: "auto", maxHeight: "90vh" }}>
        <h2 className="text-xl font-bold text-gray-900 mb-6">Create New Job</h2>
        {error && (
          <div className="mb-4 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
            <input required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" placeholder="e.g. Senior Frontend Engineer" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea required rows={4} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none" placeholder="Describe the role and responsibilities…" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Required Skills <span className="text-gray-400 font-normal">(comma-separated)</span></label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" placeholder="React, TypeScript, Node.js" value={form.requiredSkills} onChange={(e) => setForm((f) => ({ ...f, requiredSkills: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Application Deadline</label>
            <input type="datetime-local" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="submit" disabled={loading} className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60">
              {loading ? "Creating…" : "Create Job"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export default function JobsPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const { data: jobs = [], isLoading, error } = useQuery<Job[]>({
    queryKey: ["jobs"],
    queryFn: jobsApi.list,
  });

  const filtered = jobs.filter((j) => {
    const matchStatus = statusFilter ? j.status === statusFilter : true;
    const matchSearch = search ? j.title.toLowerCase().includes(search.toLowerCase()) : true;
    return matchStatus && matchSearch;
  });

  function handleCreated() {
    setShowModal(false);
    void queryClient.invalidateQueries({ queryKey: ["jobs"] });
  }

  return (
    <div className="bg-background text-on-background font-body-base antialiased min-h-screen flex flex-col">
      {showModal && <CreateJobModal onClose={() => setShowModal(false)} onCreated={handleCreated} />}
      <Navbar />

      <main className="flex-grow w-full max-w-[1440px] mx-auto px-6 py-xl flex flex-col gap-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
          <div>
            <h1 className="font-h1 text-h1 text-on-background">Job Openings</h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs">Manage active listings and track candidate pipelines.</p>
          </div>
          <button onClick={() => setShowModal(true)} className="bg-secondary text-on-secondary font-label-md text-label-md px-lg py-sm rounded flex items-center gap-xs hover:bg-secondary-container transition-colors">
            <span className="material-symbols-outlined text-[18px]">add</span>
            Create New Job
          </button>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-sm flex flex-col md:flex-row gap-sm items-center shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)]">
          <div className="flex-grow flex items-center bg-surface-container-low border border-outline-variant rounded px-sm py-xs h-10 w-full">
            <span className="material-symbols-outlined text-on-surface-variant px-xs text-[20px]">search</span>
            <input className="bg-transparent border-none focus:ring-0 font-body-sm text-body-sm text-on-surface w-full p-0 outline-none" placeholder="Search jobs…" type="text" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="bg-surface-container-lowest border border-outline-variant rounded h-10 px-md font-body-sm text-body-sm text-on-surface" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {error && (
          <div className="p-md rounded-lg bg-red-50 border border-red-200 text-red-700 font-body-sm text-body-sm">Failed to load jobs</div>
        )}

        <div className="flex flex-col gap-sm">
          {isLoading ? (
            <div className="py-xl text-center text-on-surface-variant">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="py-xl text-center text-on-surface-variant">No jobs found. Create your first job opening.</div>
          ) : (
            filtered.map((job) => (
              <div key={job.id} className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md grid grid-cols-1 md:grid-cols-12 gap-md items-center hover:shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)] transition-shadow">
                <div className="md:col-span-4 flex flex-col">
                  <h3 className="font-semibold text-[18px] text-on-background">{job.title}</h3>
                  <div className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-xs mt-base">
                    <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                    {new Date(job.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="md:col-span-3 flex flex-wrap gap-xs">
                  {(job.required_skills ?? []).slice(0, 3).map((skill) => (
                    <span key={skill} className="bg-surface-container-high text-on-surface-variant font-label-caps text-label-caps px-sm py-xs rounded">{skill}</span>
                  ))}
                </div>
                <div className="md:col-span-2 flex flex-col items-start md:items-center gap-xs">
                  <StatusBadge status={job.status} />
                  <span className="font-label-md text-label-md flex items-center gap-xs text-on-surface">
                    <span className="material-symbols-outlined text-[16px]">groups</span>
                    {job.candidate_count ?? 0} Candidates
                  </span>
                </div>
                <div className="md:col-span-3 flex items-center justify-start md:justify-end gap-sm">
                  <Link to={`/jobs/${job.id}`} className="text-on-surface-variant hover:text-secondary transition-colors" title="View">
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
