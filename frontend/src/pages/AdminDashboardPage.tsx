import { useQuery } from "@tanstack/react-query";
import Navbar from "../components/Navbar";
import { adminApi, type AdminStats } from "../services/api";

function StatCard({ icon, label, value }: { icon: string; label: string; value: string | number }) {
  return (
    <div className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl p-lg hover:shadow-[0_4px_6px_-1px_rgb(0,0,0,0.1)] transition-shadow flex flex-col justify-between">
      <div className="flex items-center gap-sm mb-md text-on-surface-variant">
        <span className="material-symbols-outlined text-[20px]">{icon}</span>
        <h3 className="font-label-md text-label-md">{label}</h3>
      </div>
      <div className="text-4xl font-bold tracking-tighter text-on-surface">{value}</div>
    </div>
  );
}

function ScoreBar({ value }: { value: number | null }) {
  if (value === null) return <span className="text-on-surface-variant">—</span>;
  const pct = Math.round(value * 100);
  const color = pct >= 70 ? "#16a34a" : pct >= 50 ? "#d97706" : "#dc2626";
  return (
    <div className="flex items-center gap-sm">
      <div className="flex-grow h-2 bg-surface-container-low rounded-full overflow-hidden">
        <div style={{ width: `${pct}%`, background: color }} className="h-full rounded-full transition-all" />
      </div>
      <span className="font-label-md text-label-md text-on-surface w-12 text-right">{pct}%</span>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { data: stats, isLoading, error } = useQuery<AdminStats>({
    queryKey: ["admin-stats"],
    queryFn: adminApi.getStats,
  });

  return (
    <div className="bg-surface text-on-surface font-body-base antialiased min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow w-full max-w-[1440px] mx-auto px-6 py-xl">
        <div className="mb-xl">
          <h1 className="font-h1 text-h1 text-on-surface">Admin Dashboard</h1>
          <p className="font-body-base text-body-base text-on-surface-variant mt-base">
            System-wide statistics and platform health overview.
          </p>
        </div>

        {error && (
          <div className="p-md rounded-lg bg-red-50 border border-red-200 text-red-700 font-body-sm text-body-sm mb-xl">
            Failed to load statistics.
          </div>
        )}

        {/* Top-line stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md mb-xl">
          <StatCard icon="people" label="Total Recruiters" value={isLoading ? "—" : (stats?.total_recruiters ?? 0)} />
          <StatCard icon="work" label="Total Jobs" value={isLoading ? "—" : (stats?.total_jobs ?? 0)} />
          <StatCard icon="send" label="Interviews Sent" value={isLoading ? "—" : (stats?.total_interviews ?? 0)} />
          <StatCard icon="check_circle" label="Evaluations Done" value={isLoading ? "—" : (stats?.total_interviews_evaluated ?? 0)} />
        </div>

        {/* Secondary stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md mb-xl">
          <div className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl p-lg">
            <h3 className="font-label-md text-label-md text-on-surface-variant mb-md flex items-center gap-sm">
              <span className="material-symbols-outlined text-[20px]">work_history</span>
              Job Breakdown
            </h3>
            <div className="flex flex-col gap-sm">
              <div className="flex items-center justify-between font-body-sm text-body-sm">
                <span className="flex items-center gap-xs"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Active</span>
                <span className="font-semibold text-on-surface">{isLoading ? "—" : (stats?.total_jobs_active ?? 0)}</span>
              </div>
              <div className="flex items-center justify-between font-body-sm text-body-sm">
                <span className="flex items-center gap-xs"><span className="w-2 h-2 rounded-full bg-slate-400 inline-block" /> Closed</span>
                <span className="font-semibold text-on-surface">{isLoading ? "—" : (stats?.total_jobs_closed ?? 0)}</span>
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl p-lg">
            <h3 className="font-label-md text-label-md text-on-surface-variant mb-md flex items-center gap-sm">
              <span aria-hidden="true" className="material-symbols-outlined text-[20px]">assignment</span>
              Interview Funnel
            </h3>
            {isLoading || !stats?.funnel?.length ? (
              <div className="text-on-surface-variant text-sm">—</div>
            ) : (
              <div className="flex flex-col gap-2">
                {stats.funnel.map((stage, i) => {
                  const prev = i > 0 ? stats.funnel[i - 1] : null;
                  const dropoffPct = prev && prev.count > 0
                    ? Math.round(100 * (1 - stage.count / prev.count))
                    : 0;
                  return (
                    <div key={stage.name}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-on-surface">{stage.name}</span>
                        <span className="font-semibold text-on-surface">
                          {stage.count}
                          <span className="text-on-surface-variant font-normal ml-1">({stage.pct_of_invited}%)</span>
                        </span>
                      </div>
                      <div className="h-1.5 bg-surface-container-low rounded-full overflow-hidden mt-1">
                        <div
                          style={{ width: `${stage.pct_of_invited}%` }}
                          className="h-full bg-indigo-500 rounded-full transition-all"
                          role="progressbar"
                          aria-valuenow={stage.pct_of_invited}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${stage.name} stage: ${stage.pct_of_invited}% of invited`}
                        />
                      </div>
                      {prev && dropoffPct > 0 && (
                        <p className="text-[11px] text-amber-700 mt-0.5">↓ {dropoffPct}% drop-off from {prev.name}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl p-lg">
            <h3 className="font-label-md text-label-md text-on-surface-variant mb-md flex items-center gap-sm">
              <span className="material-symbols-outlined text-[20px]">analytics</span>
              Platform Score
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-sm">Average overall score</p>
            {isLoading ? (
              <div className="h-2 bg-surface-container-low rounded animate-pulse" />
            ) : (
              <ScoreBar value={stats?.average_overall_score ?? null} />
            )}
            {!isLoading && stats?.average_overall_score !== null && (
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-sm">
                Across all evaluated interviews
              </p>
            )}
          </div>
        </div>

        {/* Completion rate */}
        {!isLoading && stats && stats.total_interviews > 0 && (
          <div className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl p-lg">
            <h3 className="font-label-md text-label-md text-on-surface-variant mb-md flex items-center gap-sm">
              <span className="material-symbols-outlined text-[20px]">pie_chart</span>
              Completion Rate
            </h3>
            <div className="flex flex-col gap-sm max-w-lg">
              {[
                { label: "Submission rate", value: stats.total_interviews_submitted / stats.total_interviews },
                { label: "Evaluation rate", value: stats.total_interviews_evaluated / stats.total_interviews },
              ].map(({ label, value }) => (
                <div key={label}>
                  <div className="flex items-center justify-between font-body-sm text-body-sm mb-xs">
                    <span>{label}</span>
                    <span className="font-semibold text-on-surface">{Math.round(value * 100)}%</span>
                  </div>
                  <div className="h-2 bg-surface-container-low rounded-full overflow-hidden">
                    <div style={{ width: `${Math.round(value * 100)}%` }} className="h-full rounded-full bg-secondary transition-all" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
