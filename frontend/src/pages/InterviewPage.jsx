import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { interviewApi } from "../services/api";

function CandidateNav() {
  return (
    <nav className="bg-slate-50/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
      <div className="flex items-center justify-between px-8 h-14 w-full max-w-7xl mx-auto">
        <div className="flex items-center gap-sm">
          <div className="w-8 h-8 rounded bg-secondary flex items-center justify-center text-on-secondary">
            <span
              className="material-symbols-outlined text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              work
            </span>
          </div>
          <span className="text-lg font-black text-slate-900 tracking-tighter">HRing</span>
        </div>
        <div className="flex items-center gap-md">
          <button className="font-label-md text-label-md text-slate-500 hover:text-secondary transition-colors">
            Support
          </button>
        </div>
      </div>
    </nav>
  );
}

function WelcomeScreen({ session, onStart }) {
  const { interview, job, config } = session;
  const deadline = config?.deadline
    ? new Date(config.deadline).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

  return (
    <main className="flex-grow flex items-center justify-center p-6">
      <div className="w-full max-w-3xl">
        <div className="bg-surface-container-lowest border border-surface-variant rounded-xl p-xl shadow-[0_10px_15px_-3px_rgb(0_0_0_/_0.1)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-secondary-container to-primary-fixed" />
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-secondary-fixed-dim opacity-20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid gap-xl">
            <div className="text-center space-y-sm">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-lg bg-surface-container mb-md border border-surface-variant">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant">
                  terminal
                </span>
              </div>
              <h1 className="font-h1 text-h1 text-on-surface">
                Hello {interview.candidateFirstName}, welcome to your interview for {job.title}
              </h1>
              <p className="font-body-base text-body-base text-on-surface-variant max-w-xl mx-auto">
                {job.description?.slice(0, 100)}…
              </p>
            </div>

            <hr className="border-t border-surface-variant" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              <div className="bg-surface-container-low p-md rounded-lg border border-surface-variant flex items-start gap-md hover:shadow-[0_4px_6px_-1px_rgb(0_0_0_/_0.1)] transition-shadow">
                <div className="p-sm bg-surface-container-highest rounded text-on-surface-variant">
                  <span className="material-symbols-outlined">timer</span>
                </div>
                <div>
                  <span className="block font-label-caps text-label-caps text-on-surface-variant mb-xs">
                    TIME LIMIT
                  </span>
                  <span className="font-semibold text-[18px] text-on-surface">
                    {config?.timeLimitMinutes ?? 45} minutes
                  </span>
                </div>
              </div>
              <div className="bg-surface-container-low p-md rounded-lg border border-surface-variant flex items-start gap-md hover:shadow-[0_4px_6px_-1px_rgb(0_0_0_/_0.1)] transition-shadow">
                <div className="p-sm bg-surface-container-highest rounded text-on-surface-variant">
                  <span className="material-symbols-outlined">event</span>
                </div>
                <div>
                  <span className="block font-label-caps text-label-caps text-on-surface-variant mb-xs">
                    DEADLINE
                  </span>
                  <span className="font-semibold text-[18px] text-on-surface">{deadline}</span>
                </div>
              </div>
            </div>

            <div className="bg-primary-fixed/30 border border-primary-fixed-dim rounded-lg p-lg">
              <div className="flex items-start gap-md">
                <span className="material-symbols-outlined text-secondary-container mt-xs">
                  info
                </span>
                <div className="space-y-sm">
                  <h3 className="font-semibold text-[18px] text-on-surface">Before you begin</h3>
                  <p className="font-body-base text-body-base text-on-surface-variant">
                    {config?.instructions ||
                      "Please ensure your webcam is on and you are in a quiet environment. Your timer starts once you click the button."}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-md flex flex-col items-center gap-sm">
              <button
                onClick={onStart}
                className="w-full sm:w-auto bg-secondary text-on-secondary px-xl py-md rounded-lg font-label-md text-label-md text-lg hover:bg-secondary-container focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2 transition-all shadow-sm flex items-center justify-center gap-sm"
              >
                Start Interview
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                By clicking start, you agree to our{" "}
                <a className="text-secondary hover:underline" href="#">
                  Code of Conduct
                </a>
                .
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function ActiveScreen({ session, navigate }) {
  const { interview, config, questions } = session;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState((config?.timeLimitMinutes ?? 45) * 60);
  const [submitting, setSubmitting] = useState(false);
  const saveTimeoutRef = useRef(null);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");

  useEffect(() => {
    const interval = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(interval);
  }, []);

  function handleAnswerChange(e) {
    const val = e.target.value;
    setAnswer(val);
    if (currentQuestion) {
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }));
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        interviewApi
          .saveAnswer(interview.id, currentQuestion.id, {
            questionText: currentQuestion.question,
            answerText: val,
          })
          .catch(console.error);
      }, 2000);
    }
  }

  async function handleNext() {
    if (currentQuestion && answer.trim()) {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      await interviewApi
        .saveAnswer(interview.id, currentQuestion.id, {
          questionText: currentQuestion.question,
          answerText: answer,
        })
        .catch(console.error);
    }
    const nextIndex = currentIndex + 1;
    setCurrentIndex(nextIndex);
    setAnswer(answers[questions[nextIndex]?.id] || "");
  }

  async function handleSubmit() {
    if (currentQuestion && answer.trim()) {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      await interviewApi
        .saveAnswer(interview.id, currentQuestion.id, {
          questionText: currentQuestion.question,
          answerText: answer,
        })
        .catch(console.error);
    }
    setSubmitting(true);
    try {
      await interviewApi.submit(interview.id);
      navigate(`/results/${interview.id}`);
    } catch (err) {
      console.error(err);
      setSubmitting(false);
    }
  }

  if (!currentQuestion) {
    return (
      <main className="flex-grow flex items-center justify-center">
        <p className="text-on-surface-variant font-body-base text-body-base">
          No questions available for this interview.
        </p>
      </main>
    );
  }

  return (
    <main className="flex-grow flex justify-center items-start pt-xl pb-xl px-6 w-full max-w-[1440px] mx-auto">
      <div className="w-full max-w-[800px] flex flex-col gap-lg">
        <div className="flex justify-between items-center w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-md shadow-sm">
          <div className="flex flex-col gap-xs">
            <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">
              Progress
            </span>
            <span className="font-semibold text-[18px] text-on-background">
              Question {currentIndex + 1} of {questions.length}
            </span>
          </div>
          <div className="flex items-center gap-md">
            <div className="hidden sm:flex gap-base w-[120px]">
              {questions.map((_, i) => (
                <div
                  key={i}
                  className={`h-2 flex-1 rounded-full ${i <= currentIndex ? "bg-secondary" : "bg-surface-variant"}`}
                />
              ))}
            </div>
            <div className="w-[1px] h-8 bg-outline-variant mx-xs hidden sm:block" />
            <div className="flex items-center gap-sm bg-surface-container-low px-sm py-xs rounded-lg border border-outline-variant">
              <span
                className="material-symbols-outlined text-secondary text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                timer
              </span>
              <span className="font-semibold text-[24px] text-secondary tabular-nums tracking-tight">
                {mins}:{secs}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm flex flex-col overflow-hidden">
          <div className="p-lg bg-surface-container-low border-b border-outline-variant">
            <h1 className="font-semibold text-[24px] text-on-background leading-tight">
              {currentQuestion.question}
            </h1>
          </div>

          <div className="p-lg flex flex-col gap-sm bg-surface-container-lowest">
            <label
              className="font-label-md text-label-md text-on-surface-variant flex justify-between items-center"
              htmlFor="response-textarea"
            >
              <span>Your Response</span>
              <span className="font-body-sm text-body-sm text-outline font-normal">
                Auto-saving…
              </span>
            </label>
            <textarea
              className="w-full min-h-[300px] p-md bg-surface-container-lowest border border-outline-variant rounded-lg font-body-base text-body-base text-on-background focus:ring-2 focus:ring-secondary focus:border-secondary transition-all resize-y shadow-inner"
              id="response-textarea"
              placeholder="Start typing your answer here..."
              spellCheck
              value={answer}
              onChange={handleAnswerChange}
            />
            <div className="flex justify-between items-center pt-sm">
              <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-xs">
                <span className="material-symbols-outlined text-[16px]">info</span>
                Markdown is supported
              </span>
              <span className="font-body-sm text-body-sm text-outline">{wordCount} words</span>
            </div>
          </div>

          <div className="p-md bg-surface-container border-t border-outline-variant flex justify-end gap-sm items-center">
            {isLastQuestion ? (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-lg py-sm rounded-lg font-label-md text-label-md text-on-secondary bg-secondary hover:bg-on-secondary-fixed-variant transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-secondary outline-none shadow-sm flex items-center gap-xs disabled:opacity-60"
              >
                {submitting ? "Submitting…" : "Submit Interview"}
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-lg py-sm rounded-lg font-label-md text-label-md text-on-secondary bg-secondary hover:bg-on-secondary-fixed-variant transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-secondary outline-none shadow-sm flex items-center gap-xs"
              >
                Next Question
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex justify-center items-center gap-xs text-outline font-body-sm text-body-sm">
          <div className="w-2 h-2 rounded-full bg-secondary" />
          Connected and syncing
        </div>
      </div>
    </main>
  );
}

export default function InterviewPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    interviewApi
      .getByToken(token)
      .then(setSession)
      .catch((err) => setError(err.response?.data?.error || "Interview session not found"))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleStart() {
    await interviewApi.start(session.interview.id).catch(console.error);
    setStarted(true);
  }

  if (loading) {
    return (
      <div className="bg-background min-h-screen flex items-center justify-center">
        <span className="material-symbols-outlined text-secondary text-4xl animate-spin">
          progress_activity
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-background min-h-screen flex items-center justify-center">
        <p className="text-red-600 font-body-base text-body-base">{error}</p>
      </div>
    );
  }

  return (
    <div className="bg-background text-on-background font-body-base antialiased min-h-screen flex flex-col">
      <CandidateNav />
      {started ? (
        <ActiveScreen session={session} navigate={navigate} />
      ) : (
        <WelcomeScreen session={session} onStart={handleStart} />
      )}
    </div>
  );
}
