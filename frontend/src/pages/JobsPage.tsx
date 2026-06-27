import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Navbar from "../components/Navbar";
import { jobsApi, type Job, type Invitation } from "../services/api";
import { useRealtimeInvalidation } from "../hooks/useRealtimeInvalidation";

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

function formatSalary(min: number | null, max: number | null) {
  if (min == null && max == null) return null;
  const fmt = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);
  if (min != null && max != null) return `$${fmt(min)} – $${fmt(max)}`;
  if (min != null) return `from $${fmt(min)}`;
  return `up to $${fmt(max as number)}`;
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Modal: create job (now includes salary range)
 * ────────────────────────────────────────────────────────────────────────── */
function CreateJobModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ title: "", description: "", requiredSkills: "" });
  const [deadline, setDeadline] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  // Scoring weights as whole percentages — sent to the API as fractions. The
  // backend normalizes, but we show the running total so recruiters aim for 100.
  const [wTech, setWTech] = useState("40");
  const [wComm, setWComm] = useState("30");
  const [wExp, setWExp] = useState("30");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const firstInputRef = useRef<HTMLInputElement>(null);

  const weightTotal = (Number(wTech) || 0) + (Number(wComm) || 0) + (Number(wExp) || 0);

  useEffect(() => { firstInputRef.current?.focus(); }, []);
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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
        salary_min: salaryMin ? Number(salaryMin) : null,
        salary_max: salaryMax ? Number(salaryMax) : null,
        status: "draft",
        weight_technical: (Number(wTech) || 0) / 100,
        weight_communication: (Number(wComm) || 0) / 100,
        weight_experience: (Number(wExp) || 0) / 100,
      });
      onCreated();
    } catch {
      setError("Failed to create job");
    } finally {
      setLoading(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-job-title"
      style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, boxShadow: "0 20px 60px rgba(0,0,0,0.2)", border: "1px solid #e5e7eb", width: "560px", maxWidth: "calc(100vw - 32px)", padding: 32, overflowY: "auto", maxHeight: "90vh" }}>
        <h2 id="create-job-title" className="text-xl font-bold text-gray-900 mb-6">Create New Job</h2>
        {error && (
          <div role="alert" className="mb-4 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="cj-title" className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
            <input id="cj-title" ref={firstInputRef} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" placeholder="e.g. Senior Frontend Engineer" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div>
            <label htmlFor="cj-desc" className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea id="cj-desc" required rows={4} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 resize-none" placeholder="Describe the role and responsibilities…" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div>
            <label htmlFor="cj-skills" className="block text-sm font-medium text-gray-700 mb-1">Required Skills <span className="text-gray-400 font-normal">(comma-separated)</span></label>
            <input id="cj-skills" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" placeholder="React, TypeScript, Node.js" value={form.requiredSkills} onChange={(e) => setForm((f) => ({ ...f, requiredSkills: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cj-smin" className="block text-sm font-medium text-gray-700 mb-1">Salary min ($/yr)</label>
              <input id="cj-smin" type="number" min={0} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" placeholder="e.g. 80000" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} />
            </div>
            <div>
              <label htmlFor="cj-smax" className="block text-sm font-medium text-gray-700 mb-1">Salary max ($/yr)</label>
              <input id="cj-smax" type="number" min={0} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" placeholder="e.g. 120000" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} />
            </div>
          </div>
          <div>
            <label htmlFor="cj-dead" className="block text-sm font-medium text-gray-700 mb-1">Application Deadline</label>
            <input id="cj-dead" type="datetime-local" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">Scoring weights <span className="text-gray-400 font-normal">(%)</span></label>
              <span className={`text-xs font-medium ${weightTotal === 100 ? "text-emerald-600" : "text-amber-600"}`}>Total: {weightTotal}%</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="cj-wt" className="block text-xs text-gray-500 mb-1">Technical</label>
                <input id="cj-wt" type="number" min={0} max={100} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" value={wTech} onChange={(e) => setWTech(e.target.value)} />
              </div>
              <div>
                <label htmlFor="cj-wc" className="block text-xs text-gray-500 mb-1">Communication</label>
                <input id="cj-wc" type="number" min={0} max={100} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" value={wComm} onChange={(e) => setWComm(e.target.value)} />
              </div>
              <div>
                <label htmlFor="cj-we" className="block text-xs text-gray-500 mb-1">Experience</label>
                <input id="cj-we" type="number" min={0} max={100} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" value={wExp} onChange={(e) => setWExp(e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-1">How much each dimension counts toward the candidate's overall score. Auto-normalized if they don't total 100%.</p>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500">Cancel</button>
            <button type="submit" disabled={loading} aria-busy={loading} className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-indigo-500">
              {loading ? "Creating…" : "Create Job"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Modal: bulk invitations
 * ────────────────────────────────────────────────────────────────────────── */
function BulkInviteModal({ jobs, onClose }: { jobs: Job[]; onClose: () => void }) {
  const [jobId, setJobId] = useState(jobs[0]?.id ?? "");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState<Invitation[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function generate() {
    if (!jobId) return;
    setLoading(true); setError("");
    try {
      const res = await jobsApi.createInvitationsBatch(jobId, count);
      setGenerated(res.invitations);
    } catch {
      setError("Failed to generate invitations");
    } finally { setLoading(false); }
  }

  function copyAll() {
    if (!generated) return;
    navigator.clipboard.writeText(generated.map((i) => i.url).join("\n"));
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-invite-title"
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, boxShadow: "0 20px 60px rgba(0,0,0,0.2)", width: 560, maxWidth: "calc(100vw - 32px)", padding: 32, maxHeight: "90vh", overflowY: "auto" }}>
        <h2 id="bulk-invite-title" className="text-xl font-bold text-gray-900 mb-6">Bulk-generate invitation links</h2>
        {error && <div role="alert" className="mb-4 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

        {!generated ? (
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="bi-job" className="block text-sm font-medium text-gray-700 mb-1">Job</label>
              <select id="bi-job" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus-visible:ring-2 focus-visible:ring-indigo-500" value={jobId} onChange={(e) => setJobId(e.target.value)}>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="bi-count" className="block text-sm font-medium text-gray-700 mb-1">Number of links (1–50)</label>
              <input id="bi-count" type="number" min={1} max={50} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus-visible:ring-2 focus-visible:ring-indigo-500" value={count} onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} />
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <button onClick={onClose} className="px-5 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-indigo-500">Cancel</button>
              <button onClick={generate} disabled={loading || !jobId} aria-busy={loading} className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-indigo-500">
                {loading ? "Generating…" : `Generate ${count} link${count > 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-gray-600">{generated.length} invitation link{generated.length > 1 ? "s" : ""} ready. Share each with a different candidate.</p>
            <div className="border border-gray-200 rounded-lg max-h-72 overflow-auto divide-y">
              {generated.map((inv, i) => (
                <div key={inv.token} className="flex items-center gap-2 px-3 py-2 text-xs font-mono">
                  <span className="text-gray-400 w-6 flex-shrink-0">{i + 1}.</span>
                  <span className="truncate flex-grow" title={inv.url}>{inv.url}</span>
                  <button
                    aria-label={`Copy link ${i + 1}`}
                    onClick={() => navigator.clipboard.writeText(inv.url)}
                    className="text-indigo-600 hover:underline flex-shrink-0 focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                  >copy</button>
                </div>
              ))}
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={copyAll} className="px-5 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-indigo-500">Copy all</button>
              <button onClick={onClose} className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500">Done</button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Page
 * ────────────────────────────────────────────────────────────────────────── */
export default function JobsPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [showBulkInvite, setShowBulkInvite] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState<string[]>([]);
  const [minSal, setMinSal] = useState("");
  const [maxSal, setMaxSal] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [archiving, setArchiving] = useState(false);

  // Debounce the typed filters so we don't refetch on every keystroke.
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [debouncedMin, setDebouncedMin] = useState<number | undefined>(undefined);
  const [debouncedMax, setDebouncedMax] = useState<number | undefined>(undefined);
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setDebouncedMin(minSal ? Number(minSal) : undefined);
      setDebouncedMax(maxSal ? Number(maxSal) : undefined);
    }, 300);
    return () => clearTimeout(t);
  }, [search, minSal, maxSal]);

  const queryParams = {
    status: statusFilter ? [statusFilter] : undefined,
    skill: skillFilter.length > 0 ? skillFilter : undefined,
    min_salary: debouncedMin,
    max_salary: debouncedMax,
    q: debouncedSearch || undefined,
  };
  const queryKey = ["jobs", queryParams] as const;

  const { data: jobs = [], isLoading, error } = useQuery<Job[]>({
    queryKey,
    queryFn: () => jobsApi.list(queryParams),
  });

  // Live-refresh job list when any job row changes from another session.
  // The hook is a no-op if Supabase Realtime / RLS isn't wired up — polling
  // and manual refresh still work.
  useRealtimeInvalidation("jobs", ["jobs"]);

  // Skill universe for the filter dropdown — drawn from the unfiltered cache so
  // the available options don't shrink as you filter.
  const allJobsCache = queryClient.getQueriesData<Job[]>({ queryKey: ["jobs"] });
  const skillUniverse = useMemo(() => {
    const set = new Set<string>();
    allJobsCache.forEach(([, list]) => list?.forEach((j) => j.required_skills?.forEach((s) => set.add(s))));
    jobs.forEach((j) => j.required_skills?.forEach((s) => set.add(s)));
    return Array.from(set).sort();
  }, [jobs, allJobsCache]);

  function toggleSkill(s: string) {
    setSkillFilter((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  }
  function clearFilters() {
    setStatusFilter(""); setSearch(""); setSkillFilter([]); setMinSal(""); setMaxSal("");
  }

  const allVisibleIds = jobs.map((j) => j.id);
  const allSelected = allVisibleIds.length > 0 && allVisibleIds.every((id) => selected.has(id));
  function toggleSelect(id: string) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }
  function toggleSelectAll() {
    setSelected(allSelected ? new Set() : new Set(allVisibleIds));
  }

  async function archiveSelected() {
    if (selected.size === 0) return;
    if (!window.confirm(`Archive ${selected.size} job${selected.size > 1 ? "s" : ""}? They'll be marked closed.`)) return;
    setArchiving(true);
    try {
      await Promise.all(Array.from(selected).map((id) => jobsApi.delete(id)));
      setSelected(new Set());
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
    } finally {
      setArchiving(false);
    }
  }

  function handleCreated() {
    setShowCreate(false);
    void queryClient.invalidateQueries({ queryKey: ["jobs"] });
  }

  const activeFilterCount =
    (statusFilter ? 1 : 0) + (skillFilter.length > 0 ? 1 : 0) + (minSal ? 1 : 0) + (maxSal ? 1 : 0) + (search ? 1 : 0);

  return (
    <div className="bg-background text-on-background font-body-base antialiased min-h-screen flex flex-col">
      {showCreate && <CreateJobModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />}
      {showBulkInvite && <BulkInviteModal jobs={jobs.filter((j) => j.status !== "closed")} onClose={() => setShowBulkInvite(false)} />}
      <Navbar />

      <main className="flex-grow w-full max-w-[1440px] mx-auto px-6 py-xl flex flex-col gap-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
          <div>
            <h1 className="font-h1 text-h1 text-on-background">Job Openings</h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs">Manage active listings and track candidate pipelines.</p>
          </div>
          <div className="flex gap-sm">
            <button
              onClick={() => setShowBulkInvite(true)}
              disabled={jobs.filter((j) => j.status !== "closed").length === 0}
              className="bg-white border border-outline-variant text-on-surface font-label-md text-label-md px-lg py-sm rounded flex items-center gap-xs hover:bg-surface-container-low disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">link</span>
              Bulk invite
            </button>
            <button onClick={() => setShowCreate(true)} className="bg-secondary text-on-secondary font-label-md text-label-md px-lg py-sm rounded flex items-center gap-xs hover:bg-secondary-container transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              Create New Job
            </button>
          </div>
        </div>

        {/* Filters */}
        <div
          role="search"
          aria-label="Job filters"
          className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)]"
        >
          <div className="flex flex-col md:flex-row gap-sm items-stretch md:items-center">
            <div className="flex-grow flex items-center bg-surface-container-low border border-outline-variant rounded px-sm h-10 w-full focus-within:ring-2 focus-within:ring-indigo-500">
              <span className="material-symbols-outlined text-on-surface-variant px-xs text-[20px]" aria-hidden="true">search</span>
              <input aria-label="Search jobs by title" className="bg-transparent border-none focus:ring-0 font-body-sm text-body-sm text-on-surface w-full p-0 outline-none" placeholder="Search jobs…" type="text" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select aria-label="Filter by status" className="bg-surface-container-lowest border border-outline-variant rounded h-10 px-md font-body-sm text-body-sm text-on-surface focus-visible:ring-2 focus-visible:ring-indigo-500" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="closed">Closed</option>
            </select>
            <div className="flex items-center gap-1">
              <label htmlFor="filter-min" className="text-xs text-on-surface-variant">$</label>
              <input id="filter-min" aria-label="Minimum salary" type="number" min={0} placeholder="min" className="bg-surface-container-lowest border border-outline-variant rounded h-10 px-2 w-24 text-sm focus-visible:ring-2 focus-visible:ring-indigo-500" value={minSal} onChange={(e) => setMinSal(e.target.value)} />
              <span className="text-on-surface-variant text-sm">–</span>
              <input aria-label="Maximum salary" type="number" min={0} placeholder="max" className="bg-surface-container-lowest border border-outline-variant rounded h-10 px-2 w-24 text-sm focus-visible:ring-2 focus-visible:ring-indigo-500" value={maxSal} onChange={(e) => setMaxSal(e.target.value)} />
            </div>
            {activeFilterCount > 0 && (
              <button onClick={clearFilters} className="text-sm text-indigo-600 hover:underline focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-2 py-1">
                Clear ({activeFilterCount})
              </button>
            )}
          </div>

          {skillUniverse.length > 0 && (
            <div className="flex flex-wrap gap-xs items-center pt-1" role="group" aria-label="Filter by required skills">
              <span className="text-xs uppercase tracking-wide text-on-surface-variant mr-2">Skills:</span>
              {skillUniverse.map((s) => {
                const active = skillFilter.includes(s);
                return (
                  <button
                    key={s}
                    onClick={() => toggleSkill(s)}
                    aria-pressed={active}
                    className={`px-2 py-1 rounded-full text-xs font-medium border transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 ${active ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-on-surface border-outline-variant hover:bg-surface-container-low"}`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bulk actions bar */}
        {selected.size > 0 && (
          <div role="region" aria-label="Bulk action bar" className="bg-indigo-50 border border-indigo-200 rounded-lg p-sm flex items-center justify-between text-sm">
            <span className="text-indigo-900 font-medium">{selected.size} job{selected.size > 1 ? "s" : ""} selected</span>
            <div className="flex gap-2">
              <button onClick={() => setSelected(new Set())} className="px-3 py-1.5 text-indigo-700 hover:underline focus-visible:ring-2 focus-visible:ring-indigo-500 rounded">Clear</button>
              <button
                onClick={archiveSelected}
                disabled={archiving}
                aria-busy={archiving}
                className="px-3 py-1.5 rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {archiving ? "Archiving…" : "Archive selected"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="p-md rounded-lg bg-red-50 border border-red-200 text-red-700 font-body-sm text-body-sm">Failed to load jobs</div>
        )}

        <div className="flex flex-col gap-sm" aria-busy={isLoading}>
          {isLoading ? (
            <div className="py-xl text-center text-on-surface-variant">Loading…</div>
          ) : jobs.length === 0 ? (
            <div className="py-xl text-center text-on-surface-variant">No jobs found. Create your first job opening.</div>
          ) : (
            <>
              {/* Select-all row */}
              <label className="flex items-center gap-2 px-md text-sm text-on-surface-variant select-none cursor-pointer">
                <input type="checkbox" aria-label="Select all visible jobs" checked={allSelected} onChange={toggleSelectAll} className="rounded focus-visible:ring-2 focus-visible:ring-indigo-500" />
                {allSelected ? "Deselect all" : "Select all"}
              </label>

              {jobs.map((job) => {
                const salary = formatSalary(job.salary_min, job.salary_max);
                const isSelected = selected.has(job.id);
                return (
                  <div key={job.id} className={`bg-surface-container-lowest border rounded-lg p-md grid grid-cols-1 md:grid-cols-12 gap-md items-center transition-shadow ${isSelected ? "border-indigo-400 ring-1 ring-indigo-200" : "border-outline-variant hover:shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)]"}`}>
                    <div className="md:col-span-1 flex md:justify-center">
                      <input
                        type="checkbox"
                        aria-label={`Select job ${job.title}`}
                        checked={isSelected}
                        onChange={() => toggleSelect(job.id)}
                        className="rounded focus-visible:ring-2 focus-visible:ring-indigo-500"
                      />
                    </div>
                    <div className="md:col-span-3 flex flex-col">
                      <h3 className="font-semibold text-[18px] text-on-background">{job.title}</h3>
                      <div className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-xs mt-base">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">calendar_today</span>
                        {new Date(job.created_at).toLocaleDateString()}
                      </div>
                      {salary && <div className="text-xs text-on-surface-variant mt-xs">{salary}</div>}
                    </div>
                    <div className="md:col-span-3 flex flex-wrap gap-xs">
                      {(job.required_skills ?? []).slice(0, 3).map((skill) => (
                        <span key={skill} className="bg-surface-container-high text-on-surface-variant font-label-caps text-label-caps px-sm py-xs rounded">{skill}</span>
                      ))}
                    </div>
                    <div className="md:col-span-2 flex flex-col items-start md:items-center gap-xs">
                      <StatusBadge status={job.status} />
                      <span className="font-label-md text-label-md flex items-center gap-xs text-on-surface">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">groups</span>
                        {job.candidate_count ?? 0} Candidates
                      </span>
                    </div>
                    <div className="md:col-span-3 flex items-center justify-start md:justify-end gap-sm">
                      <Link
                        to={`/jobs/${job.id}`}
                        aria-label={`View ${job.title}`}
                        className="text-on-surface-variant hover:text-secondary transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 rounded p-1"
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">visibility</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
