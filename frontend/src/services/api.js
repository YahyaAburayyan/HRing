import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT from localStorage to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Surface error messages cleanly
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;

export const authApi = {
  login: (email, password) =>
    api.post("/v1/auth/login", { email, password }).then((r) => r.data),
  getMe: () => api.get("/v1/auth/me").then((r) => r.data),
};

export const jobsApi = {
  list: (params) => api.get("/v1/jobs", { params }).then((r) => r.data),
  get: (id) => api.get(`/v1/jobs/${id}`).then((r) => r.data),
  create: (data) => api.post("/v1/jobs", data).then((r) => r.data),
  update: (id, data) => api.patch(`/v1/jobs/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/v1/jobs/${id}`),
  saveConfig: (id, data) => api.put(`/v1/jobs/${id}/config`, data).then((r) => r.data),
  getQuestions: (id) => api.get(`/v1/jobs/${id}/questions`).then((r) => r.data),
  regenerateQuestions: (id) =>
    api.post(`/v1/jobs/${id}/questions/regenerate`).then((r) => r.data),
  createInterview: (id, data) =>
    api.post(`/v1/jobs/${id}/interviews`, data).then((r) => r.data),
  listInterviews: (id) => api.get(`/v1/jobs/${id}/interviews`).then((r) => r.data),
};

export const interviewApi = {
  getByToken: (token) => api.get(`/v1/interviews/token/${token}`).then((r) => r.data),
  start: (id) => api.post(`/v1/interviews/${id}/start`).then((r) => r.data),
  saveAnswer: (id, qId, data) =>
    api.put(`/v1/interviews/${id}/answers/${qId}`, data).then((r) => r.data),
  submit: (id) => api.post(`/v1/interviews/${id}/submit`).then((r) => r.data),
  getEvaluation: (id) => api.get(`/v1/interviews/${id}/evaluation`).then((r) => r.data),
};
