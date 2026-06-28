import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import Navbar from "../components/Navbar";
import { jobsApi, candidatesApi, type CandidateResult, type InterviewDetail, type QuestionDetail } from "../services/api";
import { useRealtimeInvalidation } from "../hooks/useRealtimeInvalidation";

function csvEscape(v: unknown): string {
  if (v == null) return "";
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportResultsCsv(jobId: string, results: CandidateResult[]) {
  const headers = [
    "rank",
    "candidate_name",
    "candidate_email",
    "processing_status",
    "overall_score",
    "technical_score",
    "communication_score",
    "experience_score",
    "submitted_at",
    "summary",
    "strengths",
    "weaknesses",
  ];
  const evaluated = results.filter((r) => r.processing_status === "done");
  evaluated.sort((a, b) => (b.overall_score ?? 0) - (a.overall_score ?? 0));
  const otherRows = results.filter((r) => r.processing_status !== "done");
  const rows = [...evaluated, ...otherRows].map((r, i) => [
    i + 1,
    r.candidate_full_name ?? "",
    r.candidate_email ?? "",
    r.processing_status,
    r.overall_score ?? "",
    r.technical_score ?? "",
    r.communication_score ?? "",
    r.experience_score ?? "",
    r.submitted_at ?? "",
    r.summary ?? "",
    (r.strengths ?? []).join("; "),
    (r.weaknesses ?? []).join("; "),
  ]);
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `candidates-${jobId}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function ScoreCircle({ value, size = 56 }: { value: number | null; size?: number }) {
  if (value === null) return <span className="text-on-surface-variant font-label-md text-label-md">Pending</span>;
  const pct = Math.round(value * 10);
  const color = pct >= 70 ? "#16a34a" : pct >= 50 ? "#d97706" : "#dc2626";
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={6} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={6}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size < 48 ? 11 : 13, fontWeight: 700, color }}>
        {pct}%
      </div>
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value: number | null }) {
  if (value === null) return null;
  const pct = Math.round(value * 10);
  const color = pct >= 70 ? "#16a34a" : pct >= 50 ? "#d97706" : "#dc2626";
  return (
    <div className="flex items-center gap-sm">
      <span className="font-body-sm text-body-sm text-on-surface-variant w-36 flex-shrink-0">{label}</span>
      <div className="flex-grow h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
        <div style={{ width: `${pct}%`, background: color }} className="h-full rounded-full" />
      </div>
      <span className="font-label-md text-label-md text-on-surface w-10 text-right" style={{ color }}>{pct}%</span>
    </div>
  );
}

/** Radar of the three section scores (0–100%). Shows a candidate's shape at a glance. */
function SectionRadar({ technical, communication, experience }: { technical: number | null; communication: number | null; experience: number | null }) {
  const data = [
    { dim: "Technical", score: technical !== null ? Math.round(technical * 10) : 0 },
    { dim: "Communication", score: communication !== null ? Math.round(communication * 10) : 0 },
    { dim: "Experience", score: experience !== null ? Math.round(experience * 10) : 0 },
  ];
  return (
    <ResponsiveContainer width="100%" height={220}>
      <RadarChart data={data} outerRadius="68%">
        <PolarGrid stroke="#e2e8f0" />
        <PolarAngleAxis dataKey="dim" tick={{ fontSize: 12, fill: "#475569" }} />
        <PolarRadiusAxis domain={[0, 100]} angle={90} tick={{ fontSize: 9, fill: "#94a3b8" }} />
        <Radar dataKey="score" stroke="#4b41e1" fill="#645efb" fillOpacity={0.35} />
        <Tooltip formatter={(v) => `${v}%`} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

/** Grouped bars of relevance/clarity/depth per question. */
function PerQuestionBars({ questions }: { questions: QuestionDetail[] }) {
  const data = questions.map((q, i) => ({
    name: `Q${i + 1}`,
    Relevance: parseScore(q.response?.relevance_score) ?? 0,
    Clarity: parseScore(q.response?.clarity_score) ?? 0,
    Depth: parseScore(q.response?.depth_score) ?? 0,
  }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} />
        <Tooltip formatter={(v) => `${v}%`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="Relevance" fill="#06b6d4" radius={[3, 3, 0, 0]} />
        <Bar dataKey="Clarity" fill="#645efb" radius={[3, 3, 0, 0]} />
        <Bar dataKey="Depth" fill="#f59e0b" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    done: "bg-emerald-100 text-emerald-700",
    pending: "bg-amber-100 text-amber-700",
    failed: "bg-red-100 text-red-700",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${map[status] ?? "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
}

const Q_TYPE_COLORS: Record<string, string> = {
  technical: "bg-blue-100 text-blue-700",
  behavioral: "bg-violet-100 text-violet-700",
  situational: "bg-amber-100 text-amber-800",
};

function resolveAnswer(q: QuestionDetail): string | null {
  return q.response?.transcript || q.response?.text_answer || null;
}

function parseScore(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const n = parseFloat(raw);
  return isNaN(n) ? null : Math.round(n * 10);
}

function QuestionCard({ q, index }: { q: QuestionDetail; index: number }) {
  const answer = resolveAnswer(q);
  const relevance = parseScore(q.response?.relevance_score);
  const clarity = parseScore(q.response?.clarity_score);
  const depth = parseScore(q.response?.depth_score);
  const hasScores = relevance !== null || clarity !== null || depth !== null;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
      {/* Question */}
      <div className="px-4 py-3 flex items-start gap-2 bg-slate-50 border-b border-[#E2E8F0]">
        <span className="font-bold text-slate-500 text-sm flex-shrink-0">Q{index + 1}</span>
        <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-xs font-semibold ${Q_TYPE_COLORS[q.type] ?? "bg-slate-100 text-slate-600"}`}>
          {q.type}
        </span>
        <p className="font-label-md text-label-md text-on-surface leading-snug">{q.text}</p>
      </div>

      {/* Candidate's answer */}
      <div className="px-4 py-3 border-b border-[#E2E8F0]">
        <p className="font-label-md text-label-md text-slate-500 mb-1 text-xs uppercase tracking-wide">Candidate's Answer</p>
        {answer ? (
          <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">{answer}</p>
        ) : (
          <p className="text-sm text-slate-400 italic">
            {q.response ? "No answer recorded" : "No response submitted"}
          </p>
        )}
      </div>

      {/* Scores */}
      {hasScores && (
        <div className="px-4 py-3 flex flex-wrap gap-2 border-b border-[#E2E8F0]">
          {relevance !== null && <span className="text-xs font-medium bg-slate-100 px-2 py-1 rounded">Relevance: {relevance}%</span>}
          {clarity !== null && <span className="text-xs font-medium bg-slate-100 px-2 py-1 rounded">Clarity: {clarity}%</span>}
          {depth !== null && <span className="text-xs font-medium bg-slate-100 px-2 py-1 rounded">Depth: {depth}%</span>}
        </div>
      )}

      {/* Justification */}
      {q.response?.justification && (
        <div className="px-4 py-3">
          <p className="font-label-md text-label-md text-slate-500 mb-1 text-xs uppercase tracking-wide">AI Justification</p>
          <p className="text-sm text-slate-600 italic leading-relaxed">{q.response.justification}</p>
        </div>
      )}
    </div>
  );
}

function CandidateRow({ result, rank }: { result: CandidateResult; rank: number }) {
  const [expanded, setExpanded] = useState(false);
  const pct = result.overall_score !== null ? Math.round(result.overall_score * 10) : null;
  const panelId = `cand-panel-${result.interview_id}`;

  const { data: detail, isFetching } = useQuery<InterviewDetail>({
    queryKey: ["interview-detail", result.interview_id],
    queryFn: () => candidatesApi.getDetail(result.interview_id),
    enabled: expanded,
    staleTime: Infinity,
  });

  return (
    <div className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl overflow-hidden">
      {/* Summary row */}
      <button
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls={panelId}
        aria-label={`${expanded ? "Collapse" : "Expand"} candidate ${result.candidate_full_name ?? "anonymous"}, ranked ${rank}`}
        className="w-full flex items-center gap-md p-lg text-left hover:bg-surface-container-low transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-inset"
      >
        <div className="w-8 h-8 rounded-full bg-secondary/10 text-secondary font-bold text-sm flex items-center justify-center flex-shrink-0">
          {rank}
        </div>
        <div className="flex-grow min-w-0">
          <p className="font-semibold text-[16px] text-on-surface truncate">
            {result.candidate_full_name ?? "Anonymous Candidate"}
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant truncate">{result.candidate_email ?? "—"}</p>
        </div>
        <StatusBadge status={result.processing_status} />
        <ScoreCircle value={result.overall_score} size={52} />
        <span aria-hidden="true" className="material-symbols-outlined text-on-surface-variant text-[20px] transition-transform" style={{ transform: expanded ? "rotate(180deg)" : "none" }}>
          expand_more
        </span>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div id={panelId} role="region" aria-label={`Details for candidate ${result.candidate_full_name ?? "anonymous"}`} className="border-t border-[#E2E8F0] p-lg flex flex-col gap-lg">
          {result.processing_status === "failed" && (
            <p className="font-body-sm text-body-sm text-on-surface-variant">Evaluation failed for this candidate.</p>
          )}

          {result.processing_status === "pending" && (
            <p className="font-body-sm text-body-sm text-on-surface-variant">Evaluation is still in progress. Check back shortly.</p>
          )}

          {/* Score breakdown (from results list — available even before detail loads) */}
          {result.processing_status === "done" && (
            <>
              <div>
                <h4 className="font-label-md text-label-md text-on-surface mb-sm">Score Breakdown</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-md items-center">
                  <div className="bg-white border border-[#E2E8F0] rounded-lg p-2">
                    <SectionRadar technical={result.technical_score} communication={result.communication_score} experience={result.experience_score} />
                  </div>
                  <div className="flex flex-col gap-sm">
                    <ScoreBar label="Technical" value={result.technical_score} />
                    <ScoreBar label="Communication" value={result.communication_score} />
                    <ScoreBar label="Experience" value={result.experience_score} />
                  </div>
                </div>
              </div>

              {result.summary && (
                <div>
                  <h4 className="font-label-md text-label-md text-on-surface mb-sm">AI Summary</h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">{result.summary}</p>
                </div>
              )}

              {(result.strengths?.length > 0 || result.weaknesses?.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                  {result.strengths?.length > 0 && (
                    <div>
                      <h4 className="font-label-md text-label-md text-on-surface mb-sm flex items-center gap-xs">
                        <span className="material-symbols-outlined text-emerald-500 text-[18px]">thumb_up</span> Strengths
                      </h4>
                      <ul className="flex flex-col gap-xs">
                        {result.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-xs font-body-sm text-body-sm text-on-surface-variant">
                            <span className="text-emerald-500 mt-0.5">•</span> {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.weaknesses?.length > 0 && (
                    <div>
                      <h4 className="font-label-md text-label-md text-on-surface mb-sm flex items-center gap-xs">
                        <span className="material-symbols-outlined text-amber-500 text-[18px]">thumb_down</span> Areas to improve
                      </h4>
                      <ul className="flex flex-col gap-xs">
                        {result.weaknesses.map((w, i) => (
                          <li key={i} className="flex items-start gap-xs font-body-sm text-body-sm text-on-surface-variant">
                            <span className="text-amber-500 mt-0.5">•</span> {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {result.resume_url && (
                <a href={result.resume_url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-xs font-label-md text-label-md text-secondary hover:underline">
                  <span className="material-symbols-outlined text-[18px]">description</span>
                  View Resume
                </a>
              )}
            </>
          )}

          {/* Per-question breakdown — lazy-loaded from detail endpoint */}
          <div>
            <h4 className="font-label-md text-label-md text-on-surface mb-sm">Per-Question Breakdown</h4>
            {isFetching && !detail ? (
              <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                Loading answers…
              </div>
            ) : detail?.questions && detail.questions.length > 0 ? (
              <div className="flex flex-col gap-md">
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-3">
                  <PerQuestionBars questions={detail.questions} />
                </div>
                <div className="flex flex-col gap-sm">
                  {detail.questions.map((q, i) => (
                    <QuestionCard key={q.id} q={q} index={i} />
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400 italic">No questions found.</p>
            )}
          </div>

          {pct !== null && (
            <div className="pt-sm border-t border-[#E2E8F0] font-label-md text-label-md text-on-surface-variant">
              Overall score: <strong className="text-on-surface">{pct}% ({(result.overall_score ?? 0).toFixed(1)}/10)</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function RecruiterResultsPage() {
  const { id } = useParams<{ id: string }>();

  const { data: results = [], isLoading, error } = useQuery<CandidateResult[]>({
    queryKey: ["job-results", id],
    queryFn: () => jobsApi.getResults(id!),
    refetchInterval: (query: { state: { data?: CandidateResult[] } }) => {
      const data = query.state.data ?? [];
      const hasPending = data.some((r: CandidateResult) => r.processing_status === "pending");
      return hasPending ? 10_000 : false;
    },
  });

  // Live-refresh when another recruiter session submits an answer or evaluation
  // lands. Both watches use the same query key so duplicate invalidations are
  // cheap (TanStack collapses them).
  useRealtimeInvalidation("interviews", ["job-results", id]);
  useRealtimeInvalidation("evaluations", ["job-results", id]);

  const evaluated = results.filter((r) => r.processing_status === "done");
  const pending = results.filter((r) => r.processing_status === "pending");
  const failed = results.filter((r) => r.processing_status === "failed");

  return (
    <div className="bg-surface text-on-surface font-body-base antialiased min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow w-full max-w-[1440px] mx-auto px-6 py-xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-md mb-xl">
          <div>
            <Link to={`/jobs/${id}`} className="inline-flex items-center gap-xs font-body-sm text-body-sm text-on-surface-variant hover:text-secondary mb-sm transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 rounded">
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">arrow_back</span>
              Back to job
            </Link>
            <h1 className="font-h1 text-h1 text-on-surface">Candidate Results</h1>
            <p className="font-body-base text-body-base text-on-surface-variant mt-base">
              Ranked by AI overall score · {results.length} candidate{results.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex items-center gap-md">
            {pending.length > 0 && (
              <div className="flex items-center gap-sm text-amber-700 bg-amber-50 border border-amber-200 px-md py-sm rounded-lg font-body-sm text-body-sm" role="status">
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">hourglass_empty</span>
                {pending.length} evaluation{pending.length !== 1 ? "s" : ""} in progress…
              </div>
            )}
            <button
              onClick={() => id && exportResultsCsv(id, results)}
              disabled={results.length === 0}
              className="inline-flex items-center gap-xs bg-secondary text-on-secondary font-label-md text-label-md px-lg py-sm rounded hover:bg-secondary-container disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-indigo-500"
              aria-label="Export all candidate results as CSV"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">download</span>
              Export CSV
            </button>
          </div>
        </div>

        {error && (
          <div className="p-md rounded-lg bg-red-50 border border-red-200 text-red-700 font-body-sm text-body-sm mb-xl">
            Failed to load results.
          </div>
        )}

        {isLoading ? (
          <div className="py-xl text-center text-on-surface-variant" role="status">Loading results…</div>
        ) : results.length === 0 ? (
          <div className="py-xl text-center text-on-surface-variant" role="status">
            No candidates have submitted interviews yet.
          </div>
        ) : (
          <div className="flex flex-col gap-sm" aria-busy={isLoading}>
            {/* Evaluated candidates (ranked) */}
            {evaluated.map((result, i) => (
              <CandidateRow key={result.interview_id} result={result} rank={i + 1} />
            ))}

            {/* Pending */}
            {pending.map((result, i) => (
              <CandidateRow key={result.interview_id} result={result} rank={evaluated.length + i + 1} />
            ))}

            {/* Failed */}
            {failed.map((result, i) => (
              <CandidateRow key={result.interview_id} result={result} rank={evaluated.length + pending.length + i + 1} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
