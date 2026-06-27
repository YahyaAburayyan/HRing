import axios from "axios";
import { supabase } from "@/lib/supabase";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Job {
  id: string;
  recruiter_id: string;
  title: string;
  description: string;
  required_skills: string[];
  deadline: string | null;
  salary_min: number | null;
  salary_max: number | null;
  status: "draft" | "active" | "closed";
  weight_technical: number;
  weight_communication: number;
  weight_experience: number;
  created_at: string;
  candidate_count: number;
}

export interface JobListParams {
  status?: string[];
  skill?: string[];
  min_salary?: number;
  max_salary?: number;
  q?: string;
}

export type PrepWarning = "resume_parse_failed" | "questions_fallback";

export interface Interview {
  id: string;
  job_id: string;
  candidate_id: string | null;
  invitation_token: string;
  status: "not_started" | "in_progress" | "submitted" | "expired" | "failed";
  processing_status: "pending" | "done" | "failed";
  consent_accepted_at: string | null;
  started_at: string | null;
  submitted_at: string | null;
  job_title?: string;
  job_description?: string;
  candidate_full_name?: string;
  candidate_email?: string;
  overall_score?: number;
  prep_warnings?: PrepWarning[];
}

export interface Question {
  id: string;
  interview_id: string;
  order: number;
  text: string;
  type: "technical" | "behavioral" | "situational";
  expected_signals: string[];
}

export interface CandidateResult {
  interview_id: string;
  candidate_id: string | null;
  candidate_full_name: string | null;
  candidate_email: string | null;
  resume_url: string | null;
  processing_status: string;
  submitted_at: string | null;
  overall_score: number | null;
  technical_score: number | null;
  communication_score: number | null;
  experience_score: number | null;
  summary: string | null;
  strengths: string[];
  weaknesses: string[];
  per_question_breakdown: Record<string, unknown>;
}

export interface Invitation {
  token: string;
  url: string;
  interview_id: string;
  emailed?: boolean;
}

export interface InvitationCreatePayload {
  candidate_email?: string;
  candidate_name?: string;
}

export interface JobQuestion {
  id: string;
  job_id: string;
  order: number;
  text: string;
  type: "technical" | "behavioral" | "situational";
  created_at: string;
}

export interface QuestionResponse {
  video_url: string | null;
  transcript: string | null;
  text_answer: string | null;
  relevance_score: string | null;
  clarity_score: string | null;
  depth_score: string | null;
  justification: string | null;
}

export interface QuestionDetail {
  id: string;
  order: number;
  text: string;
  type: string;
  expected_signals: string[];
  response: QuestionResponse | null;
}

export interface InterviewDetail {
  interview_id: string;
  processing_status: string;
  submitted_at: string | null;
  candidate: {
    id: string;
    full_name: string;
    email: string;
    resume_url: string | null;
    parsed_resume: Record<string, unknown> | null;
  } | null;
  evaluation: {
    overall_score: number;
    technical_score: number;
    communication_score: number;
    experience_score: number;
    summary: string;
    strengths: string[];
    weaknesses: string[];
  } | null;
  questions: QuestionDetail[];
}

export interface FunnelStage {
  name: string;
  count: number;
  pct_of_invited: number;
}

export interface AdminStats {
  total_recruiters: number;
  total_jobs: number;
  total_jobs_active: number;
  total_jobs_closed: number;
  total_interviews: number;
  total_interviews_submitted: number;
  total_interviews_evaluated: number;
  average_overall_score: number | null;
  funnel: FunnelStage[];
}

export interface Profile {
  id: string;
  full_name: string;
  role: "recruiter" | "admin";
}

// ── Axios instance ─────────────────────────────────────────────────────────────

// In dev, Vite proxies "/api" → the backend (see vite.config.ts). In production
// the frontend is a static site on a different origin than the API, so point it
// at the backend's absolute URL via VITE_API_URL (e.g. https://app.up.railway.app/api).
const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL as string | undefined) || "/api",
  headers: { "Content-Type": "application/json" },
  // FastAPI Query(list[str]) expects repeated keys (?skill=A&skill=B), not the
  // bracketed array form axios emits by default (?skill[]=A&skill[]=B).
  paramsSerializer: (params) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null) continue;
      if (Array.isArray(v)) v.forEach((item) => u.append(k, String(item)));
      else u.append(k, String(v));
    }
    return u.toString();
  },
});

api.interceptors.request.use(async (config) => {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await supabase.auth.signOut();
      window.location.href = "/login";
    }
    const detail = error.response?.data?.detail;
    if (detail && typeof detail === "string") {
      error.message = detail;
    }
    return Promise.reject(error);
  }
);

export default api;

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authApi = {
  getMe: (): Promise<Profile> => api.get("/v1/auth/me").then((r) => r.data),
};

// ── Jobs ──────────────────────────────────────────────────────────────────────

export const jobsApi = {
  list: (params: JobListParams = {}): Promise<Job[]> =>
    api.get("/v1/jobs", { params }).then((r) => r.data),
  get: (id: string): Promise<Job> => api.get(`/v1/jobs/${id}`).then((r) => r.data),
  create: (data: Partial<Job>): Promise<Job> => api.post("/v1/jobs", data).then((r) => r.data),
  update: (id: string, data: Partial<Job>): Promise<Job> =>
    api.patch(`/v1/jobs/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/v1/jobs/${id}`),
  createInvitation: (jobId: string, payload?: InvitationCreatePayload): Promise<Invitation> =>
    api.post(`/v1/jobs/${jobId}/invitations`, payload ?? {}).then((r) => r.data),
  createInvitationsBatch: (jobId: string, count: number): Promise<{ invitations: Invitation[] }> =>
    api.post(`/v1/jobs/${jobId}/invitations/batch`, { count }).then((r) => r.data),
  restartInterview: (jobId: string, interviewId: string): Promise<Invitation> =>
    api.post(`/v1/jobs/${jobId}/interviews/${interviewId}/restart`).then((r) => r.data),
  listInterviews: (jobId: string): Promise<Interview[]> =>
    api.get(`/v1/jobs/${jobId}/interviews`).then((r) => r.data),
  getResults: (jobId: string): Promise<CandidateResult[]> =>
    api.get(`/v1/jobs/${jobId}/results`).then((r) => r.data),
  listQuestions: (jobId: string): Promise<JobQuestion[]> =>
    api.get(`/v1/jobs/${jobId}/questions`).then((r) => r.data),
  addQuestion: (jobId: string, data: { text: string; type: string }): Promise<JobQuestion> =>
    api.post(`/v1/jobs/${jobId}/questions`, data).then((r) => r.data),
  deleteQuestion: (jobId: string, questionId: string): Promise<void> =>
    api.delete(`/v1/jobs/${jobId}/questions/${questionId}`).then((r) => r.data),
};

// ── Interviews (public — candidate flow) ──────────────────────────────────────

export interface SelfResult {
  interview_id: string;
  processing_status: "pending" | "done" | "failed";
  submitted_at: string | null;
  job_title: string | null;
  candidate_full_name: string | null;
  evaluation: {
    overall_score: number;
    technical_score: number;
    communication_score: number;
    experience_score: number;
    summary: string;
    strengths: string[];
    weaknesses: string[];
  } | null;
}

export const interviewApi = {
  getByToken: (token: string): Promise<Interview> =>
    api.get(`/v1/interview/${token}`).then((r) => r.data),
  getSelfResult: (token: string): Promise<SelfResult> =>
    api.get(`/v1/interview/${token}/result`).then((r) => r.data),
  start: (
    token: string,
    data: { full_name: string; email: string; consent_accepted: boolean }
  ): Promise<Interview> => api.post(`/v1/interview/${token}/start`, data).then((r) => r.data),
  uploadResume: (token: string, file: File): Promise<{ status: string; key: string }> => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/v1/interview/${token}/resume`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  getQuestions: (token: string): Promise<Question[]> =>
    api.get(`/v1/interview/${token}/questions`).then((r) => r.data),
  submitVideo: (
    token: string,
    questionId: string,
    blob: Blob,
    mimeType: string
  ): Promise<{ status: string }> => {
    const form = new FormData();
    const ext = mimeType.includes("webm") ? "webm" : "mp4";
    form.append("file", blob, `answer.${ext}`);
    return api
      .post(`/v1/interview/${token}/responses/${questionId}/video`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  submitText: (
    token: string,
    questionId: string,
    text: string
  ): Promise<{ status: string }> =>
    api
      .post(`/v1/interview/${token}/responses/${questionId}/text`, { text })
      .then((r) => r.data),
  submit: (token: string): Promise<{ status: string }> =>
    api.post(`/v1/interview/${token}/submit`).then((r) => r.data),
};

// ── Admin ─────────────────────────────────────────────────────────────────────

export const adminApi = {
  getStats: (): Promise<AdminStats> => api.get("/v1/admin/stats").then((r) => r.data),
};

// ── Candidate detail (recruiter view) ────────────────────────────────────────

export const candidatesApi = {
  getDetail: (interviewId: string): Promise<InterviewDetail> =>
    api.get(`/v1/interviews/${interviewId}/detail`).then((r) => r.data),
};
