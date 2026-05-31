import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Navbar from "../components/Navbar";
import { jobsApi, type CandidateResult } from "../services/api";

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

function CandidateRow({ result, rank }: { result: CandidateResult; rank: number }) {
  const [expanded, setExpanded] = useState(false);
  const pct = result.overall_score !== null ? Math.round(result.overall_score * 10) : null;

  return (
    <div className="bg-surface-container-lowest border border-[#E2E8F0] rounded-xl overflow-hidden">
      {/* Summary row */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-md p-lg text-left hover:bg-surface-container-low transition-colors"
      >
        {/* Rank */}
        <div className="w-8 h-8 rounded-full bg-secondary/10 text-secondary font-bold text-sm flex items-center justify-center flex-shrink-0">
          {rank}
        </div>

        {/* Name + email */}
        <div className="flex-grow min-w-0">
          <p className="font-semibold text-[16px] text-on-surface truncate">
            {result.candidate_full_name ?? "Anonymous Candidate"}
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant truncate">{result.candidate_email ?? "—"}</p>
        </div>

        {/* Processing status */}
        <StatusBadge status={result.processing_status} />

        {/* Score circle */}
        <ScoreCircle value={result.overall_score} size={52} />

        {/* Expand icon */}
        <span className="material-symbols-outlined text-on-surface-variant text-[20px] transition-transform" style={{ transform: expanded ? "rotate(180deg)" : "none" }}>
          expand_more
        </span>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-[#E2E8F0] p-lg flex flex-col gap-lg">
          {result.processing_status !== "done" ? (
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {result.processing_status === "pending"
                ? "Evaluation is still in progress. Check back shortly."
                : "Evaluation failed for this candidate."}
            </p>
          ) : (
            <>
              {/* Score breakdown */}
              <div>
                <h4 className="font-label-md text-label-md text-on-surface mb-sm">Score Breakdown</h4>
                <div className="flex flex-col gap-sm">
                  <ScoreBar label="Technical" value={result.technical_score} />
                  <ScoreBar label="Communication" value={result.communication_score} />
                  <ScoreBar label="Experience" value={result.experience_score} />
                </div>
              </div>

              {/* Summary */}
              {result.summary && (
                <div>
                  <h4 className="font-label-md text-label-md text-on-surface mb-sm">AI Summary</h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">{result.summary}</p>
                </div>
              )}

              {/* Strengths & Weaknesses */}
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

              {/* Resume link */}
              {result.resume_url && (
                <a href={result.resume_url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-xs font-label-md text-label-md text-secondary hover:underline">
                  <span className="material-symbols-outlined text-[18px]">description</span>
                  View Resume
                </a>
              )}

              {/* Per-question breakdown */}
              {result.per_question_breakdown && Object.keys(result.per_question_breakdown).length > 0 && (
                <div>
                  <h4 className="font-label-md text-label-md text-on-surface mb-sm">Per-Question Scores</h4>
                  <div className="flex flex-col gap-sm">
                    {Object.values(result.per_question_breakdown as Record<string, { question: string; type: string; relevance?: number; clarity?: number; depth?: number; justification?: string }>).map((q, i) => (
                      <div key={i} className="bg-surface-container-low rounded-lg p-sm">
                        <p className="font-label-md text-label-md text-on-surface mb-xs">{i + 1}. {q.question}</p>
                        <div className="flex flex-wrap gap-sm">
                          {q.relevance !== undefined && <span className="text-xs font-medium bg-white border border-[#E2E8F0] px-2 py-0.5 rounded">Relevance: {Math.round(q.relevance * 10)}%</span>}
                          {q.clarity !== undefined && <span className="text-xs font-medium bg-white border border-[#E2E8F0] px-2 py-0.5 rounded">Clarity: {Math.round(q.clarity * 10)}%</span>}
                          {q.depth !== undefined && <span className="text-xs font-medium bg-white border border-[#E2E8F0] px-2 py-0.5 rounded">Depth: {Math.round(q.depth * 10)}%</span>}
                        </div>
                        {q.justification && <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs italic">{q.justification}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pct !== null && <div className="pt-sm border-t border-[#E2E8F0] font-label-md text-label-md text-on-surface-variant">Overall score: <strong className="text-on-surface">{pct}% ({(result.overall_score ?? 0).toFixed(1)}/10)</strong></div>}
            </>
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
            <Link to={`/jobs/${id}`} className="inline-flex items-center gap-xs font-body-sm text-body-sm text-on-surface-variant hover:text-secondary mb-sm transition-colors">
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Back to job
            </Link>
            <h1 className="font-h1 text-h1 text-on-surface">Candidate Results</h1>
            <p className="font-body-base text-body-base text-on-surface-variant mt-base">
              Ranked by AI overall score · {results.length} candidate{results.length !== 1 ? "s" : ""}
            </p>
          </div>
          {pending.length > 0 && (
            <div className="flex items-center gap-sm text-amber-700 bg-amber-50 border border-amber-200 px-md py-sm rounded-lg font-body-sm text-body-sm">
              <span className="material-symbols-outlined text-[18px]">hourglass_empty</span>
              {pending.length} evaluation{pending.length !== 1 ? "s" : ""} in progress…
            </div>
          )}
        </div>

        {error && (
          <div className="p-md rounded-lg bg-red-50 border border-red-200 text-red-700 font-body-sm text-body-sm mb-xl">
            Failed to load results.
          </div>
        )}

        {isLoading ? (
          <div className="py-xl text-center text-on-surface-variant">Loading results…</div>
        ) : results.length === 0 ? (
          <div className="py-xl text-center text-on-surface-variant">
            No candidates have submitted interviews yet.
          </div>
        ) : (
          <div className="flex flex-col gap-sm">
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
