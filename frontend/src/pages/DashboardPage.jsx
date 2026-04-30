import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { jobsApi } from "../services/api";

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: "bg-emerald-100/50 text-emerald-800",
    DRAFT: "bg-slate-100 text-slate-700",
    CLOSED: "bg-surface-dim text-on-surface-variant",
    EXPIRED: "bg-error-container/50 text-on-error-container",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] uppercase tracking-wider ${styles[status] ?? "bg-slate-100 text-slate-700"}`}
    >
      {status}
    </span>
  );
}

export default function DashboardPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    jobsApi
      .list()
      .then(setJobs)
      .catch((err) => setError(err.response?.data?.error || "Failed to load jobs"))
      .finally(() => setLoading(false));
  }, []);

  const totalActive = jobs.filter((j) => j.status === "ACTIVE").length;
  const totalCandidates = jobs.reduce((s, j) => s + (j._count?.interviews || 0), 0);
  const recentJobs = jobs.slice(0, 5);

  return (
    <div className="bg-surface text-on-surface font-body-base antialiased min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-grow w-full max-w-[1440px] mx-auto px-6 py-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-xl gap-md">
          <div>
            <h1 className="font-h1 text-h1 text-on-surface">Dashboard</h1>
            <p className="font-body-base text-body-base text-on-surface-variant mt-base">
              Welcome back. Here&apos;s what&apos;s happening with your hiring pipeline.
            </p>
          </div>
          <Link
            to="/jobs"
            className="bg-secondary text-on-secondary font-label-md text-label-md px-lg py-sm rounded border border-transparent hover:bg-on-secondary-fixed-variant transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Create New Job
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md mb-xl">
          {[
            {
              icon: "work_history",
              label: "Total Active Jobs",
              value: loading ? "—" : totalActive,
            },
            {
              icon: "group_add",
              label: "Total Candidates Invited",
              value: loading ? "—" : totalCandidates,
            },
            { icon: "check_circle", label: "Interviews Completed", value: "—" },
            { icon: "pending_actions", label: "Interviews Pending", value: "—" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl p-lg hover:shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)] transition-shadow flex flex-col justify-between"
            >
              <div className="flex items-center gap-sm mb-md text-on-surface-variant">
                <span className="material-symbols-outlined text-[20px]">{stat.icon}</span>
                <h3 className="font-label-md text-label-md">{stat.label}</h3>
              </div>
              <div className="text-4xl font-bold tracking-tighter text-on-surface">{stat.value}</div>
            </div>
          ))}
        </div>

        <section>
          <div className="flex items-center justify-between mb-lg">
            <h2 className="font-h2 text-h2 text-on-surface">Recent Jobs</h2>
            <Link
              to="/jobs"
              className="font-label-md text-label-md text-secondary hover:text-on-secondary-fixed-variant transition-colors flex items-center gap-xs"
            >
              View All
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>

          {error && (
            <div className="p-md rounded-lg bg-red-50 border border-red-200 text-red-700 font-body-sm text-body-sm mb-lg">
              {error}
            </div>
          )}

          <div className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl overflow-hidden hover:shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)] transition-shadow">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-[#E2E8F0]">
                    <th className="font-label-caps text-label-caps text-on-surface-variant py-sm px-lg uppercase">
                      Job Title
                    </th>
                    <th className="font-label-caps text-label-caps text-on-surface-variant py-sm px-lg uppercase">
                      Status
                    </th>
                    <th className="font-label-caps text-label-caps text-on-surface-variant py-sm px-lg uppercase">
                      Pipeline
                    </th>
                    <th className="font-label-caps text-label-caps text-on-surface-variant py-sm px-lg uppercase">
                      Created Date
                    </th>
                    <th className="font-label-caps text-label-caps text-on-surface-variant py-sm px-lg uppercase text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="font-body-sm text-body-sm divide-y divide-[#E2E8F0]">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-xl text-center text-on-surface-variant">
                        Loading…
                      </td>
                    </tr>
                  ) : recentJobs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-xl text-center text-on-surface-variant">
                        No jobs yet. Create your first job opening.
                      </td>
                    </tr>
                  ) : (
                    recentJobs.map((job) => (
                      <tr
                        key={job.id}
                        className="hover:bg-surface-container-lowest transition-colors group"
                      >
                        <td className="py-md px-lg font-semibold text-[18px] text-on-surface">
                          {job.title}
                        </td>
                        <td className="py-md px-lg">
                          <StatusBadge status={job.status} />
                        </td>
                        <td className="py-md px-lg text-on-surface-variant">
                          {job._count?.interviews ?? 0} Candidates
                        </td>
                        <td className="py-md px-lg text-on-surface-variant">
                          {new Date(job.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-md px-lg text-right">
                          <Link
                            to={`/jobs/${job.id}`}
                            className="p-sm text-outline-variant hover:text-secondary transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex"
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              arrow_forward
                            </span>
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
