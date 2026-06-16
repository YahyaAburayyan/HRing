import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { interviewApi, type SelfResult } from "../services/api";

function ScoreBar({ label, value }: { label: string; value: number | null | undefined }) {
  if (value == null) return null;
  const pct = Math.round(value * 10);
  const color = pct >= 70 ? "#16a34a" : pct >= 50 ? "#d97706" : "#dc2626";
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-slate-600 w-40 flex-shrink-0">{label}</span>
      <div className="flex-grow h-2 bg-slate-200 rounded-full overflow-hidden">
        <div style={{ width: `${pct}%`, background: color }} className="h-full rounded-full transition-all" />
      </div>
      <span className="text-sm font-semibold w-12 text-right" style={{ color }}>{pct}%</span>
    </div>
  );
}

export default function CandidateResultPage() {
  const { token } = useParams<{ token: string }>();

  const { data, isLoading, error } = useQuery<SelfResult>({
    queryKey: ["self-result", token],
    queryFn: () => interviewApi.getSelfResult(token!),
    refetchInterval: (q: { state: { data?: SelfResult } }) =>
      q.state.data?.processing_status === "pending" ? 15_000 : false,
  });

  const wrap = "min-h-screen bg-[#fcf8fa] font-[Inter] flex flex-col";
  const center = "flex-grow flex items-center justify-center px-4 py-12";
  const card = "w-full max-w-2xl bg-white border border-[#c6c6cd] rounded-xl p-8 shadow-sm";

  if (isLoading) {
    return (
      <div className={wrap}><div className={center}><div className="text-slate-500 text-sm">Loading your result…</div></div></div>
    );
  }
  if (error || !data) {
    return (
      <div className={wrap}>
        <div className={center}>
          <div className={`${card} text-center`}>
            <span aria-hidden="true" className="material-symbols-outlined text-red-500 text-[40px]">error</span>
            <h1 className="text-xl font-bold mt-2">Result not available</h1>
            <p className="text-sm text-slate-500 mt-2">We couldn't load this interview's result. The link may be invalid or the interview hasn't been submitted yet.</p>
          </div>
        </div>
      </div>
    );
  }

  const ev = data.evaluation;
  const status = data.processing_status;
  const overall = ev ? Math.round((ev.overall_score ?? 0) * 10) : null;

  return (
    <div className={wrap}>
      <header className="bg-white/95 border-b border-[#c6c6cd] px-6 h-14 flex items-center gap-3">
        <div className="w-7 h-7 bg-black rounded-md grid place-items-center text-white text-xs font-bold">H</div>
        <span className="font-bold text-[15px]">HRing</span>
        {data.job_title && <span className="text-sm text-slate-500">· {data.job_title}</span>}
      </header>

      <div className={center}>
        <div className={card}>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Your interview result</h1>
              {data.candidate_full_name && <p className="text-sm text-slate-500 mt-1">{data.candidate_full_name}</p>}
            </div>
            {overall != null && (
              <div className="text-right">
                <div className="text-3xl font-bold text-indigo-600">{overall}%</div>
                <div className="text-xs text-slate-500 uppercase tracking-wide">Overall</div>
              </div>
            )}
          </div>

          {status === "pending" && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <span aria-hidden="true" className="material-symbols-outlined text-amber-600 text-[20px] flex-shrink-0">hourglass_empty</span>
              <div>
                <p className="text-sm font-medium text-amber-900">Evaluation in progress</p>
                <p className="text-sm text-amber-800 mt-1">Our AI is still reviewing your answers. This page will refresh automatically — usually within a couple of minutes.</p>
              </div>
            </div>
          )}

          {status === "failed" && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg p-4">
              <span aria-hidden="true" className="material-symbols-outlined text-amber-600 text-[20px] flex-shrink-0">info</span>
              <div>
                <p className="text-sm font-medium text-amber-900">Manual review</p>
                <p className="text-sm text-amber-800 mt-1">Our automated scoring hit an error, but your answers were received. The recruiter will review them manually.</p>
              </div>
            </div>
          )}

          {status === "done" && ev && (
            <>
              <section className="space-y-3 mb-6">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Score breakdown</h2>
                <ScoreBar label="Technical" value={ev.technical_score} />
                <ScoreBar label="Communication" value={ev.communication_score} />
                <ScoreBar label="Experience" value={ev.experience_score} />
              </section>

              {ev.summary && (
                <section className="mb-6">
                  <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">Summary</h2>
                  <p className="text-sm text-slate-700 leading-relaxed">{ev.summary}</p>
                </section>
              )}

              {(ev.strengths.length > 0 || ev.weaknesses.length > 0) && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ev.strengths.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-emerald-700 mb-2 flex items-center gap-1">
                        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">thumb_up</span> Strengths
                      </h3>
                      <ul className="space-y-1">
                        {ev.strengths.map((s, i) => (
                          <li key={i} className="text-sm text-slate-700">• {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {ev.weaknesses.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-amber-700 mb-2 flex items-center gap-1">
                        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">lightbulb</span> Areas to improve
                      </h3>
                      <ul className="space-y-1">
                        {ev.weaknesses.map((w, i) => (
                          <li key={i} className="text-sm text-slate-700">• {w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              <p className="text-xs text-slate-400 mt-6">
                The recruiter sees more detail than this view, including per-question scoring. Reach out to them for specific feedback.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
