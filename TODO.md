# HRing — To Do / Not Yet Done

> Read this with `FEATURES_DONE.md` and `CLAUDE.md` at the start of any session.
> Last verified: 2026-06-03 (against `main` @ commit 673aeed).

## Known cleanup / tech debt

_None outstanding._ The orphaned `ai_router.py` stub (dead, unregistered mock router holding the only 4 TODO comments in the repo) was deleted on 2026-06-03. There are now no TODO/FIXME markers in active code — everything below is "not built yet," not "half-built."

## Assigned sprint tasks not yet done

### Aboud's task — `aboud-task.html`
- [x] **Free Whisper transcription** — DONE 2026-06-04, but via **Groq cloud Whisper** instead of the local `openai-whisper` the task spec described. Local Whisper needs ~1.5–2 GB RAM + torch and would OOM on Render's free 512 MB tier, defeating the "free" goal. Groq's hosted `whisper-large-v3-turbo` is free, cloud-based, and reuses the existing Groq client — no torch/ffmpeg, deploy-safe. `transcriber.py` now uses Groq when `GROQ_API_KEY` is set, else falls back to OpenAI Whisper-1. _Caveat: Groq free tier caps audio uploads at ~25 MB/file — fine for short answers, but very long/high-res clips could be rejected._
- [x] **OCR fallback for scanned PDFs** — DONE 2026-06-04. `extract_text()` in `resume_parser.py` now falls back to `pdf2image` (rasterize) + `pytesseract` (OCR) when pdfplumber yields <100 chars on a PDF. Added `pytesseract` + `pdf2image` to `requirements.txt` and `tesseract-ocr` + `poppler-utils` to the Dockerfile (the spec only mentioned tesseract — pdf2image also needs poppler, or `convert_from_bytes` throws). Verified end-to-end: an image-only PDF that pdfplumber read as 0 chars OCR'd cleanly to all 126 chars. Light enough to run on the deploy host (no GPU/torch).

> Mohammad's task (`mohammad-task.html`) and Yahia's task (`yahia-task.html`) are both DONE and verified — see `FEATURES_DONE.md` (commits 00cf48e and 32fc3b4).

## Partial / rough edges
- **Groq question fallback** — when generation fails it returns a *static* 5-question set (`FALLBACK_QUESTIONS`), not personalized. Acceptable, but worth noting.
- **Error UX** — backend fails gracefully, but candidate-facing feedback on AI failures is thin (e.g. resume parse fails silently → empty resume).
- [x] **Mobile UI (responsive layout)** — DONE + visually verified 2026-06-04. Added a `useIsMobile()` (`matchMedia "(max-width:600px)"`) hook + `makeStyles(isMobile)` factory in `CandidateInterviewPage.tsx`, so all `S.*` styles get phone-tuned values: reduced `center`/`card`/`nav` padding, smaller card radius + h1, responsive recording-card padding. Also: input/textarea font-size 14→16 to stop iOS focus auto-zoom; nav job-title `minWidth:0`+ellipsis truncation; `overflowX:hidden` safety net on the page wrap. **Verified visually** at a true 390px viewport (Chrome CDP device emulation, seeded interview) on both the consent and recording screens — card/inputs/buttons/text all fit with margins, no overflow (`scrollWidth==clientWidth`). _Note: verified on emulated mobile, not a physical device — but layout + `matchMedia` confirmed correct._

## Functional bugs

- [x] **iOS video recording** — FIXED 2026-06-04. `startRecording()` in `CandidateInterviewPage.tsx` now probes a candidate list (`webm vp9/vp8/webm`, then `mp4 h264/mp4`) via `MediaRecorder.isTypeSupported`, uses the first match, and falls back to the browser's default `MediaRecorder(stream)` when none match (iOS Safari's case). The blob now uses `recorder.mimeType` so the upload carries the real type (mp4 on iOS); backend already handles mp4 (`interviews.py:216`). Verified by `tsc -b` + `vite build` (frontend-only change). _Caveat: not run on a physical iPhone — logic & types check out, but a real-device pass before launch is still worth doing._
- [ ] **CV upload must be restricted to PDF or Word only** — *mostly enforced already*: backend `interviews.py:16,114` rejects anything outside `{application/pdf, .docx}` with a 400; frontend `:206/:488` restricts the picker + drop handler to `.pdf`/`.docx`. Two gaps to close: (1) legacy `.doc` (`application/msword`, Word 97–2003) is rejected — decide whether to accept it or keep the restriction intentional and surface a clear message; (2) the backend trusts the client-supplied `content_type`, which is spoofable — harden by validating the file extension / magic bytes server-side, not just the declared MIME.
<!-- (removed) "GET /interview/{token} returns 500 for unknown tokens" — investigated 2026-06-04 and NOT a real bug. `_interview_or_404` (interviews.py:20) already raises a clean 404; verified with multiple unknown/edge tokens, all return 404. The one-off 500 seen earlier was a transient right after a bulk DB delete, not reproducible. -->Right now there are no other confirmed functional bugs beyond the items above.

## Not implemented (deferred / out of MVP scope)

### Backend
- [~] Email notifications — **submission-confirmation → candidate is DONE** (2026-06-04, Gmail SMTP via `services/emailer.py`, fired from `/interview/{token}/submit`). Still pending: (a) **results-ready → recruiter** when evaluation finishes — needs the recruiter's email, which isn't in the DB (`Profile` has no email; fetch via Supabase admin API with the service-role key, no migration); (b) **invite → candidate** — needs a candidate-email field + new endpoint + UI in the invite flow. _Note: graceful-disable verified; actual Gmail delivery unverified until `SMTP_USER`/`SMTP_PASSWORD` (App Password) are set in `.env`._
- [ ] Candidate self-serve portal (candidates can't log in to see their own results)
- [ ] Interview redo / restart for expired or failed sessions
- [ ] Interview scheduling / calendar / availability
- [ ] Deeper analytics (drop-off, funnel analysis beyond basic stats)
- [ ] Multi-language support (English only)
- [ ] API rate limiting

### Frontend
- [ ] Advanced job filtering (skills, salary range — only status + title search today)
- [ ] Bulk operations (bulk invite, export, archive)
- [ ] Mobile responsiveness pass (see above)
- [ ] Accessibility (ARIA labels, keyboard nav untested)
- [ ] Real-time updates between recruiter sessions

### Infra / ops
- [ ] Automated DB backups (not documented)
- [ ] Monitoring / error tracking / alerting (only a basic `/health` endpoint)
- [ ] Full CI/CD pipeline coverage (GitHub Actions exists but may not cover all stages)
- [ ] Load / performance testing setup

## Open items carried from memory
- AI API key was previously mocked in some setups — confirm real `ANTHROPIC_API_KEY` / `GROQ_API_KEY` is wired in the current env before testing AI paths.
- Deployment: Fly.io free tier is gone; Render free + cron-warmer is the recommended target (not yet deployed).

## Suggested next steps (priority order)
1. Email notifications — biggest UX gap (invites + results-ready).
2. Surface AI-failure states to candidates/recruiters instead of silent empty results.
3. Pick a deploy target (Render) and stand up staging.
