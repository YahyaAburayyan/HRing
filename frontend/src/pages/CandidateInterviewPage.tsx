import { useState, useEffect, useRef, useCallback } from "react";
import { useParams } from "react-router-dom";
import { interviewApi, type Interview, type PrepWarning, type Question } from "../services/api";

const PREP_WARNING_COPY: Record<PrepWarning, string> = {
  resume_parse_failed:
    "We couldn't fully read your resume, so your questions may be less personalized. Your answers will still be reviewed.",
  questions_fallback:
    "Our AI question generator is temporarily unavailable, so we're using standard interview questions for this role.",
};

type Screen =
  | "init"
  | "expired"
  | "already-submitted"
  | "consent"
  | "system-check"
  | "resume-upload"
  | "question-loading"
  | "recording"
  | "submitted"
  | "error";

type RecordingState = "idle" | "recording" | "reviewing" | "uploading";

// Tracks whether we're on a narrow (phone) viewport so styles can adapt.
// Inline styles can't carry media queries, so we drive responsive values off this.
function useIsMobile() {
  const query = "(max-width: 600px)";
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return isMobile;
}

const makeStyles = (m: boolean) => ({
  wrap: { minHeight: "100vh", background: "#fcf8fa", fontFamily: "'Inter', sans-serif", display: "flex", flexDirection: "column" as const, overflowX: "hidden" as const },
  nav: { background: "rgba(252,248,250,0.95)", backdropFilter: "blur(12px)", borderBottom: "1px solid #c6c6cd", height: 60, display: "flex", alignItems: "center", padding: m ? "0 16px" : "0 32px", gap: 12 },
  logo: { width: 28, height: 28, background: "#000", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  brand: { fontSize: 17, fontWeight: 800, letterSpacing: "-0.03em", color: "#1b1b1d", flexShrink: 0 },
  center: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: m ? 16 : 24 },
  card: { width: "100%", maxWidth: 520, background: "#fff", border: "1px solid #c6c6cd", borderRadius: m ? 12 : 16, padding: m ? 24 : 40, boxShadow: "0 4px 24px -4px rgba(0,0,0,0.1)" },
  h1: { fontSize: m ? 20 : 22, fontWeight: 800, color: "#1b1b1d", margin: "0 0 8px" },
  sub: { fontSize: 14, color: "#45464d", lineHeight: 1.6, margin: "0 0 24px" },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#1b1b1d", marginBottom: 6 },
  // fontSize 16 avoids iOS Safari's focus auto-zoom on inputs/textarea.
  input: { width: "100%", padding: "10px 12px", border: "1px solid #c6c6cd", borderRadius: 6, fontSize: 16, color: "#1b1b1d", background: "#fcf8fa", outline: "none", boxSizing: "border-box" as const },
  btn: (disabled?: boolean) => ({ width: "100%", padding: "12px", background: disabled ? "#a5a0f0" : "#4b41e1", color: "#fff", border: "none", borderRadius: 6, fontSize: 15, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer" }),
  btnOutline: { width: "100%", padding: "12px", background: "transparent", color: "#4b41e1", border: "1px solid #4b41e1", borderRadius: 6, fontSize: 15, fontWeight: 600, cursor: "pointer" },
  error: { padding: "10px 14px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: 14, marginBottom: 16 },
  warn: { padding: "10px 14px", borderRadius: 8, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: 13, marginBottom: 12, display: "flex", gap: 10, alignItems: "flex-start", lineHeight: 1.5 },
  badge: (color: string, bg: string) => ({ display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, color, background: bg }),
});

function Navbar({ jobTitle }: { jobTitle?: string }) {
  const S = makeStyles(useIsMobile());
  return (
    <nav style={S.nav}>
      <div style={S.logo}>
        <span className="material-symbols-outlined" style={{ fontSize: 16, color: "#fff", fontVariationSettings: "'FILL' 1" }}>work</span>
      </div>
      <span style={S.brand}>HRing</span>
      {jobTitle && <span style={{ fontSize: 13, color: "#76777d", marginLeft: 4, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>· {jobTitle}</span>}
    </nav>
  );
}

function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 24 }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: i <= current ? "#4b41e1" : "#e2e2e8", transition: "background 0.2s" }} />
      ))}
    </div>
  );
}

export default function CandidateInterviewPage() {
  const { token } = useParams<{ token: string }>();
  const isMobile = useIsMobile();
  const S = makeStyles(isMobile);

  const [screen, setScreen] = useState<Screen>("init");
  const [interview, setInterview] = useState<Interview | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [useText, setUseText] = useState(false);
  const [error, setError] = useState("");

  // Consent form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submittingConsent, setSubmittingConsent] = useState(false);

  // Resume
  const [file, setFile] = useState<File | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // System check
  const [camOk, setCamOk] = useState<boolean | null>(null);
  const [checkCountdown, setCheckCountdown] = useState(5);
  const checkVideoRef = useRef<HTMLVideoElement>(null);
  const checkStreamRef = useRef<MediaStream | null>(null);

  // Recording
  const [recState, setRecState] = useState<RecordingState>("idle");
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recTimer, setRecTimer] = useState(0);
  const [textAnswer, setTextAnswer] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Submission
  const [submitting, setSubmitting] = useState(false);

  // Initial fetch
  useEffect(() => {
    if (!token) { setScreen("error"); setError("Invalid interview link."); return; }
    interviewApi.getByToken(token).then((iv) => {
      setInterview(iv);
      if (iv.status === "expired") { setScreen("expired"); return; }
      if (iv.status === "submitted") { setScreen("already-submitted"); return; }
      if (iv.status === "in_progress" && iv.candidate_id) {
        // Resume mid-flow: try to get questions
        interviewApi.getQuestions(token).then((qs) => {
          if (qs.length > 0) { setQuestions(qs); setScreen("recording"); }
          else { setScreen("resume-upload"); }
        }).catch(() => setScreen("resume-upload"));
      } else {
        setScreen("consent");
      }
    }).catch(() => { setScreen("error"); setError("Could not load interview. The link may be invalid."); });
  }, [token]);

  // Poll for questions after resume upload
  const pollRef = useRef<number | null>(null);
  const startPolling = useCallback(() => {
    if (!token) return;
    pollRef.current = window.setInterval(async () => {
      try {
        const qs = await interviewApi.getQuestions(token);
        if (qs.length > 0) {
          clearInterval(pollRef.current!);
          setQuestions(qs);
          // Re-fetch the interview so prep_warnings (resume parse / fallback questions)
          // populate before the candidate hits the recording screen.
          try {
            const iv = await interviewApi.getByToken(token);
            setInterview(iv);
          } catch { /* non-fatal */ }
          setScreen("recording");
        }
      } catch { /* keep polling */ }
    }, 3000);
  }, [token]);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  // After submission, quietly poll for evaluation status so we can flag a scoring
  // failure to the candidate (their answers were still received).
  useEffect(() => {
    if (screen !== "submitted" || !token) return;
    if (interview?.processing_status && interview.processing_status !== "pending") return;
    const id = window.setInterval(async () => {
      try {
        const iv = await interviewApi.getByToken(token);
        setInterview(iv);
        if (iv.processing_status !== "pending") clearInterval(id);
      } catch { /* keep polling */ }
    }, 10000);
    return () => clearInterval(id);
  }, [screen, token, interview?.processing_status]);

  // Cleanup recording stream on unmount
  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    checkStreamRef.current?.getTracks().forEach((t) => t.stop());
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  /* ── Consent ── */
  async function handleConsent(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSubmittingConsent(true);
    setError("");
    try {
      const iv = await interviewApi.start(token, { full_name: name, email, consent_accepted: true });
      setInterview(iv);
      setScreen("system-check");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start interview.";
      setError(msg);
    } finally {
      setSubmittingConsent(false);
    }
  }

  /* ── System Check ── */
  async function startSystemCheck() {
    setCamOk(null);
    setCheckCountdown(5);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      checkStreamRef.current = stream;
      if (checkVideoRef.current) {
        checkVideoRef.current.srcObject = stream;
        checkVideoRef.current.play();
      }
      setCamOk(true);
      let count = 5;
      const interval = window.setInterval(() => {
        count -= 1;
        setCheckCountdown(count);
        if (count <= 0) {
          clearInterval(interval);
          stream.getTracks().forEach((t) => t.stop());
          setScreen("resume-upload");
        }
      }, 1000);
    } catch {
      setCamOk(false);
      setUseText(true);
    }
  }

  useEffect(() => {
    if (screen === "system-check") startSystemCheck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  function skipToResumeUpload() {
    checkStreamRef.current?.getTracks().forEach((t) => t.stop());
    setUseText(true);
    setScreen("resume-upload");
  }

  /* ── Resume Upload ── */
  function validateAndSetFile(f: File) {
    if (f.type === "application/pdf" || f.name.endsWith(".docx")) {
      setError("");
      setFile(f);
    } else if (f.name.endsWith(".doc")) {
      setError("Word .doc files are not supported — please save your CV as .docx or PDF.");
    } else {
      setError("Please upload a PDF or DOCX file.");
    }
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) validateAndSetFile(dropped);
  }

  async function handleResumeUpload() {
    if (!file || !token) return;
    setUploadingResume(true);
    setError("");
    try {
      await interviewApi.uploadResume(token, file);
      setScreen("question-loading");
      startPolling();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed. Please try again.";
      setError(msg);
    } finally {
      setUploadingResume(false);
    }
  }

  /* ── Recording ── */
  async function startRecording() {
    setRecordedBlob(null);
    chunksRef.current = [];
    setRecTimer(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }

      // Pick the first codec the browser actually supports. iOS Safari supports
      // neither webm option (it records MP4/H.264), so passing "video/webm" there
      // throws and used to force candidates into text-only mode. Fall back to the
      // browser's own default when none of our candidates match.
      const candidates = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
        "video/mp4;codecs=h264",
        "video/mp4",
      ];
      const supported = MediaRecorder.isTypeSupported
        ? candidates.find((t) => MediaRecorder.isTypeSupported(t))
        : undefined;
      const recorder = supported
        ? new MediaRecorder(stream, { mimeType: supported })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/mp4" });
        setRecordedBlob(blob);
        if (previewRef.current) {
          previewRef.current.src = URL.createObjectURL(blob);
          previewRef.current.load();
        }
        streamRef.current?.getTracks().forEach((t) => t.stop());
        setRecState("reviewing");
      };
      recorder.start(250);
      setRecState("recording");

      timerRef.current = window.setInterval(() => setRecTimer((t) => t + 1), 1000);
    } catch {
      setUseText(true);
    }
  }

  function stopRecording() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    recorderRef.current?.stop();
  }

  async function submitAnswer() {
    if (!token || !questions[currentQ]) return;
    const qId = questions[currentQ].id;
    setRecState("uploading");
    setError("");
    try {
      if (useText || !recordedBlob) {
        await interviewApi.submitText(token, qId, textAnswer);
      } else {
        const mimeType = recordedBlob.type || "video/webm";
        await interviewApi.submitVideo(token, qId, recordedBlob, mimeType);
      }
      if (currentQ + 1 < questions.length) {
        setCurrentQ((q) => q + 1);
        setRecordedBlob(null);
        setTextAnswer("");
        setRecState("idle");
      } else {
        await finalSubmit();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit answer.";
      setError(msg);
      setRecState(useText ? "idle" : "reviewing");
    }
  }

  async function finalSubmit() {
    if (!token) return;
    setSubmitting(true);
    try {
      await interviewApi.submit(token);
      setScreen("submitted");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Submission failed.";
      setError(msg);
      setSubmitting(false);
    }
  }

  function formatTime(s: number) {
    return `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
  }

  /* ── Renders ── */
  if (screen === "init") {
    return (
      <div style={S.wrap}>
        <Navbar />
        <div style={S.center}>
          <div style={{ textAlign: "center", color: "#76777d", fontSize: 14 }}>Loading your interview…</div>
        </div>
      </div>
    );
  }

  if (screen === "error") {
    return (
      <div style={S.wrap}>
        <Navbar />
        <div style={S.center}>
          <div style={{ ...S.card, textAlign: "center" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 40, color: "#b91c1c" }}>error</span>
            <h2 style={{ ...S.h1, marginTop: 12 }}>Something went wrong</h2>
            <p style={S.sub}>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "expired") {
    return (
      <div style={S.wrap}>
        <Navbar jobTitle={interview?.job_title ?? undefined} />
        <div style={S.center}>
          <div style={{ ...S.card, textAlign: "center" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 40, color: "#f97316" }}>schedule</span>
            <h2 style={{ ...S.h1, marginTop: 12 }}>This link has expired</h2>
            <p style={S.sub}>The application deadline for this role has passed. Please contact the recruiter if you believe this is a mistake.</p>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "already-submitted") {
    return (
      <div style={S.wrap}>
        <Navbar jobTitle={interview?.job_title ?? undefined} />
        <div style={S.center}>
          <div style={{ ...S.card, textAlign: "center" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 40, color: "#16a34a" }}>check_circle</span>
            <h2 style={{ ...S.h1, marginTop: 12 }}>Already submitted</h2>
            <p style={S.sub}>You&apos;ve already completed this interview. The recruiter will be in touch soon.</p>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "submitted") {
    const evalFailed = interview?.processing_status === "failed";
    return (
      <div style={S.wrap}>
        <Navbar jobTitle={interview?.job_title ?? undefined} />
        <div style={S.center}>
          <div style={{ ...S.card, textAlign: "center" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 48, color: "#4b41e1", fontVariationSettings: "'FILL' 1" }}>task_alt</span>
            <h2 style={{ ...S.h1, marginTop: 16 }}>Interview submitted!</h2>
            <p style={S.sub}>
              Thank you for completing the interview for <strong>{interview?.job_title}</strong>.
              {evalFailed
                ? " Your answers were received and will be reviewed by the recruiter."
                : " Our AI is now evaluating your responses. The recruiter will review the results and get back to you soon."}
            </p>
            {evalFailed ? (
              <div style={{ padding: "12px 16px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10, fontSize: 13, color: "#92400e", marginTop: 8, textAlign: "left" }}>
                Heads up: our automated scoring system hit an error processing your responses. Your answers are safely stored — the recruiter will review them manually.
              </div>
            ) : (
              <div style={{ padding: "16px", background: "#f5f3ff", borderRadius: 10, fontSize: 13, color: "#4b41e1", marginTop: 8 }}>
                Your responses are being scored across technical skill, communication, and experience depth.
              </div>
            )}
            {token && (
              <a
                href={`/interview/${token}/result`}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 16, fontSize: 13, color: "#4b41e1", textDecoration: "none", fontWeight: 600 }}
              >
                <span aria-hidden="true" className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_forward</span>
                View my result
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (screen === "consent") {
    return (
      <div style={S.wrap}>
        <Navbar jobTitle={interview?.job_title ?? undefined} />
        <div style={S.center}>
          <div style={S.card}>
            <StepDots total={5} current={0} />
            <h1 style={S.h1}>Welcome to your interview</h1>
            <p style={S.sub}>
              You&apos;ve been invited to interview for <strong>{interview?.job_title}</strong>.
              This is an AI-powered async interview — answer questions via video or text at your own pace.
            </p>
            {error && <div style={S.error}>{error}</div>}
            <form onSubmit={handleConsent} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <label style={S.label}>Full name</label>
                <input required style={S.input} placeholder="Jane Smith" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Email address</label>
                <input required type="email" style={S.input} placeholder="jane@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", fontSize: 13, color: "#45464d", lineHeight: 1.5 }}>
                <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 2, flexShrink: 0 }} />
                I consent to HRing recording and processing my interview responses for evaluation purposes, in accordance with the privacy policy.
              </label>
              <button type="submit" disabled={submittingConsent} style={S.btn(submittingConsent)}>
                {submittingConsent ? "Starting…" : "Start interview →"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "system-check") {
    return (
      <div style={S.wrap}>
        <Navbar jobTitle={interview?.job_title ?? undefined} />
        <div style={S.center}>
          <div style={S.card}>
            <StepDots total={5} current={1} />
            <h1 style={S.h1}>System check</h1>
            <p style={S.sub}>We&apos;re checking your camera and microphone. You should see yourself below.</p>
            <div style={{ borderRadius: 10, overflow: "hidden", background: "#000", aspectRatio: "16/9", marginBottom: 20 }}>
              <video ref={checkVideoRef} muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            {camOk === null && <p style={{ textAlign: "center", color: "#76777d", fontSize: 14 }}>Requesting camera access…</p>}
            {camOk === true && (
              <div style={{ textAlign: "center" }}>
                <span style={S.badge("#16a34a", "#dcfce7")}>Camera OK</span>
                <p style={{ fontSize: 13, color: "#45464d", marginTop: 10 }}>
                  Looks good! Proceeding in <strong>{checkCountdown}s</strong>…
                </p>
              </div>
            )}
            {camOk === false && (
              <div>
                <div style={S.error}>Camera access was denied. You can still complete the interview using text answers.</div>
                <button style={S.btn()} onClick={skipToResumeUpload}>Continue with text answers →</button>
              </div>
            )}
            {camOk === true && (
              <button style={{ ...S.btnOutline, marginTop: 12 }} onClick={skipToResumeUpload}>
                Skip check and continue →
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (screen === "resume-upload") {
    return (
      <div style={S.wrap}>
        <Navbar jobTitle={interview?.job_title ?? undefined} />
        <div style={S.center}>
          <div style={S.card}>
            <StepDots total={5} current={2} />
            <h1 style={S.h1}>Upload your resume</h1>
            <p style={S.sub}>Upload your CV (PDF or DOCX, max 5 MB). Our AI will use it to tailor your interview questions.</p>
            {error && <div style={S.error}>{error}</div>}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleFileDrop}
              onClick={() => document.getElementById("resume-input")?.click()}
              style={{ border: `2px dashed ${dragOver ? "#4b41e1" : "#c6c6cd"}`, borderRadius: 10, padding: "32px 24px", textAlign: "center", cursor: "pointer", background: dragOver ? "#f5f3ff" : "#fcf8fa", transition: "all 0.2s", marginBottom: 20 }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 36, color: "#4b41e1" }}>upload_file</span>
              {file ? (
                <p style={{ fontSize: 14, color: "#1b1b1d", fontWeight: 600, marginTop: 8 }}>{file.name}</p>
              ) : (
                <>
                  <p style={{ fontSize: 14, color: "#45464d", margin: "8px 0 4px" }}>Drag & drop or click to select</p>
                  <p style={{ fontSize: 12, color: "#76777d" }}>PDF or DOCX · Max 5 MB</p>
                </>
              )}
            </div>
            <input id="resume-input" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style={{ display: "none" }}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) validateAndSetFile(f); }} />
            <button style={S.btn(!file || uploadingResume)} disabled={!file || uploadingResume} onClick={handleResumeUpload}>
              {uploadingResume ? "Uploading…" : "Upload & continue →"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "question-loading") {
    return (
      <div style={S.wrap}>
        <Navbar jobTitle={interview?.job_title ?? undefined} />
        <div style={S.center}>
          <div style={{ ...S.card, textAlign: "center" }}>
            <StepDots total={5} current={3} />
            <span className="material-symbols-outlined" style={{ fontSize: 40, color: "#4b41e1" }}>psychology</span>
            <h2 style={{ ...S.h1, marginTop: 12 }}>Preparing your interview…</h2>
            <p style={S.sub}>Our AI is reading your resume and crafting tailored questions. This usually takes 30–60 seconds.</p>
            <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 8 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: "#4b41e1", animation: `bounce 1.2s ${i * 0.2}s infinite` }} />
              ))}
            </div>
            <style>{`@keyframes bounce { 0%,80%,100%{transform:scale(0.6);opacity:0.4} 40%{transform:scale(1);opacity:1} }`}</style>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "recording") {
    const q = questions[currentQ];
    if (!q) return null;
    const isLast = currentQ === questions.length - 1;

    return (
      <div style={S.wrap}>
        <Navbar jobTitle={interview?.job_title ?? undefined} />
        <div style={{ ...S.center, alignItems: "flex-start", paddingTop: isMobile ? 20 : 32 }}>
          <div style={{ width: "100%", maxWidth: 640 }}>
            <StepDots total={5} current={4} />

            {/* Question header */}
            <div style={{ background: "#fff", border: "1px solid #c6c6cd", borderRadius: 12, padding: isMobile ? "16px" : "20px 24px", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span style={S.badge("#4b41e1", "#ede9fe")}>Q {currentQ + 1} of {questions.length}</span>
                <span style={S.badge(q.type === "technical" ? "#0369a1" : "#7c3aed", q.type === "technical" ? "#e0f2fe" : "#ede9fe")}>{q.type}</span>
              </div>
              <p style={{ fontSize: 16, fontWeight: 600, color: "#1b1b1d", margin: 0, lineHeight: 1.5 }}>{q.text}</p>
            </div>

            {currentQ === 0 && (interview?.prep_warnings ?? []).map((w: PrepWarning) => (
              <div key={w} style={S.warn}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: "#b45309", flexShrink: 0 }}>info</span>
                <span>{PREP_WARNING_COPY[w]}</span>
              </div>
            ))}

            {error && <div style={S.error}>{error}</div>}

            {useText ? (
              /* Text fallback */
              <div style={{ background: "#fff", border: "1px solid #c6c6cd", borderRadius: 12, padding: isMobile ? 16 : 24 }}>
                <label style={{ ...S.label, marginBottom: 8 }}>Your answer</label>
                <textarea
                  rows={6}
                  style={{ ...S.input, resize: "vertical", fontFamily: "inherit" }}
                  placeholder="Type your answer here…"
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                />
                <button
                  style={{ ...S.btn(!textAnswer.trim() || recState === "uploading"), marginTop: 16 }}
                  disabled={!textAnswer.trim() || recState === "uploading"}
                  onClick={submitAnswer}
                >
                  {recState === "uploading" ? "Submitting…" : isLast ? "Submit interview →" : `Next question →`}
                </button>
              </div>
            ) : (
              /* Video recording */
              <div style={{ background: "#fff", border: "1px solid #c6c6cd", borderRadius: 12, padding: isMobile ? 16 : 24 }}>
                {/* Live camera / preview */}
                <div style={{ borderRadius: 10, overflow: "hidden", background: "#0f0f0f", aspectRatio: "16/9", marginBottom: 16, position: "relative" }}>
                  <video ref={videoRef} muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover", display: recState === "recording" || recState === "idle" ? "block" : "none" }} />
                  <video ref={previewRef} controls style={{ width: "100%", height: "100%", objectFit: "cover", display: recState === "reviewing" ? "block" : "none" }} />
                  {recState === "recording" && (
                    <div style={{ position: "absolute", top: 12, right: 12, background: "rgba(220,38,38,0.9)", color: "#fff", borderRadius: 20, padding: "4px 12px", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#fff", animation: "pulse 1s infinite" }} />
                      REC {formatTime(recTimer)}
                    </div>
                  )}
                  <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
                </div>

                {recState === "idle" && (
                  <button style={S.btn()} onClick={startRecording}>
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>videocam</span>
                      Start recording
                    </span>
                  </button>
                )}

                {recState === "recording" && (
                  <button style={{ ...S.btn(), background: "#dc2626" }} onClick={stopRecording}>
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>stop_circle</span>
                      Stop recording
                    </span>
                  </button>
                )}

                {recState === "reviewing" && (
                  <div style={{ display: "flex", gap: 10 }}>
                    <button style={{ ...S.btnOutline, flex: 1 }} onClick={() => { setRecordedBlob(null); setRecState("idle"); }}>
                      Re-record
                    </button>
                    <button style={{ ...S.btn(), flex: 2 }} onClick={submitAnswer}>
                      {isLast ? "Submit interview →" : "Next question →"}
                    </button>
                  </div>
                )}

                {recState === "uploading" && (
                  <div style={{ textAlign: "center", color: "#76777d", fontSize: 14, padding: "12px 0" }}>Uploading your answer…</div>
                )}

                <button
                  style={{ ...S.btnOutline, marginTop: 10, fontSize: 13, padding: "8px" }}
                  onClick={() => setUseText(true)}
                >
                  Switch to text answer instead
                </button>
              </div>
            )}

            {submitting && (
              <div style={{ textAlign: "center", color: "#76777d", fontSize: 14, padding: "16px 0" }}>Submitting interview…</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
