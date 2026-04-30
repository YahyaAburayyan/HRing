import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { interviewApi } from "../services/api";

export default function CandidateResultsPage() {
  const { interviewId } = useParams();
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const pollRef = useRef(null);

  useEffect(() => {
    function poll() {
      interviewApi
        .getEvaluation(interviewId)
        .then((data) => {
          if (data && data.technicalScore !== undefined) {
            setEvaluation(data);
            setLoading(false);
            clearInterval(pollRef.current);
          }
        })
        .catch(console.error);
    }

    poll();
    pollRef.current = setInterval(poll, 3000);
    return () => clearInterval(pollRef.current);
  }, [interviewId]);

  const strengths = evaluation ? (() => {
    try { return JSON.parse(evaluation.strengths); } catch { return []; }
  })() : [];

  const weaknesses = evaluation ? (() => {
    try { return JSON.parse(evaluation.weaknesses); } catch { return []; }
  })() : [];

  const overall = evaluation?.overallScore ?? 0;
  const circumference = 283;
  const strokeDashoffset = circumference * (1 - overall / 10);

  const scores = evaluation
    ? [
        { label: "Technical", score: `${evaluation.technicalScore.toFixed(1)}/10`, pct: evaluation.technicalScore * 10 },
        { label: "Communication", score: `${evaluation.communicationScore.toFixed(1)}/10`, pct: evaluation.communicationScore * 10 },
        { label: "Soft Skills", score: `${evaluation.softSkillsScore.toFixed(1)}/10`, pct: evaluation.softSkillsScore * 10 },
      ]
    : [];

  return (
    <div className="bg-background text-on-background font-body-base antialiased min-h-screen flex flex-col">
      <header className="bg-slate-50/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="flex items-center justify-between px-8 h-14 w-full max-w-7xl mx-auto">
          <div className="text-lg font-black text-slate-900 tracking-tighter">HRing</div>
        </div>
      </header>

      {loading ? (
        <main className="flex-grow flex flex-col items-center justify-center gap-lg">
          <span className="material-symbols-outlined text-secondary text-4xl animate-spin">
            progress_activity
          </span>
          <p className="font-body-base text-body-base text-on-surface-variant">
            Evaluating your responses… This may take a moment.
          </p>
        </main>
      ) : (
        <main className="flex-grow w-full max-w-[1440px] mx-auto px-6 py-xl md:px-lg grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="col-span-1 lg:col-span-12 mb-lg">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
              <div>
                <h1 className="font-h1 text-h1 text-on-surface mb-xs">Your Interview Results</h1>
              </div>
              <div className="flex items-center gap-sm">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label-caps text-label-caps bg-secondary-fixed text-on-secondary-fixed">
                  COMPLETED
                </span>
                <span className="font-body-sm text-body-sm text-outline">
                  {new Date(evaluation.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="col-span-1 lg:col-span-4 flex flex-col gap-6">
            <div className="bg-surface-container-lowest border border-surface-variant rounded-xl p-lg shadow-sm flex flex-col items-center justify-center text-center">
              <h2 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-lg">
                Overall Score
              </h2>
              <div className="relative w-48 h-48 flex items-center justify-center mb-md">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    className="text-surface-container-highest"
                    cx="50"
                    cy="50"
                    fill="none"
                    r="45"
                    stroke="currentColor"
                    strokeWidth="8"
                  />
                  <circle
                    className="text-secondary"
                    cx="50"
                    cy="50"
                    fill="none"
                    r="45"
                    stroke="currentColor"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    strokeWidth="8"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="font-bold text-[30px] text-primary">
                    {overall.toFixed(1)}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">/ 10</span>
                </div>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-sm">
                {overall >= 8
                  ? "Excellent performance across key dimensions."
                  : overall >= 6
                  ? "Good performance with room for improvement."
                  : "Keep practicing — you'll get there!"}
              </p>
            </div>

            <div className="bg-surface-container-lowest border border-surface-variant rounded-xl p-lg shadow-sm">
              <h3 className="font-semibold text-[18px] text-on-surface mb-md">Score Breakdown</h3>
              <div className="space-y-md">
                {scores.map((s) => (
                  <div key={s.label}>
                    <div className="flex justify-between items-center mb-xs">
                      <span className="font-label-md text-label-md text-on-surface">{s.label}</span>
                      <span className="font-label-md text-label-md text-secondary">{s.score}</span>
                    </div>
                    <div className="w-full bg-surface-container-highest rounded-full h-2">
                      <div
                        className="bg-secondary h-2 rounded-full"
                        style={{ width: `${s.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col-span-1 lg:col-span-8 flex flex-col gap-6">
            <div className="bg-surface-container-lowest border border-surface-variant rounded-xl p-lg shadow-sm h-full flex flex-col">
              <div className="flex items-center gap-sm mb-lg border-b border-surface-variant pb-md">
                <span className="material-symbols-outlined text-secondary">smart_toy</span>
                <h2 className="font-semibold text-[24px] text-on-surface">AI Feedback Summary</h2>
              </div>

              <div className="mb-xl">
                <h4 className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider mb-sm">
                  Executive Summary
                </h4>
                <p className="font-body-base text-body-base text-on-surface leading-relaxed">
                  {evaluation.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-md flex-grow">
                <div className="bg-surface-container-low rounded-lg p-md border border-surface-container-highest">
                  <div className="flex items-center gap-sm mb-md">
                    <span className="material-symbols-outlined text-secondary-container">
                      thumb_up
                    </span>
                    <h4 className="font-semibold text-[18px] text-on-surface">Strengths</h4>
                  </div>
                  <ul className="space-y-sm">
                    {strengths.map((s) => (
                      <li key={s} className="flex items-start gap-xs">
                        <span className="material-symbols-outlined text-secondary text-sm mt-0.5">
                          check_circle
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface">{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-surface-bright rounded-lg p-md border border-surface-container-highest">
                  <div className="flex items-center gap-sm mb-md">
                    <span className="material-symbols-outlined text-outline">trending_up</span>
                    <h4 className="font-semibold text-[18px] text-on-surface">
                      Areas for Improvement
                    </h4>
                  </div>
                  <ul className="space-y-sm">
                    {weaknesses.map((item) => (
                      <li key={item} className="flex items-start gap-xs">
                        <span className="material-symbols-outlined text-outline text-sm mt-0.5">
                          arrow_right
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      <footer className="mt-auto py-lg border-t border-surface-variant text-center">
        <p className="font-body-sm text-body-sm text-outline">Powered by HRing</p>
      </footer>
    </div>
  );
}
