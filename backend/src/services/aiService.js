const axios = require("axios");

const ai = axios.create({ baseURL: process.env.AI_SERVICE_URL });

async function generateQuestions(jobId, description, skills, n = 5) {
  const { data } = await ai.post("/api/ai/generate-questions", {
    job_id: jobId,
    resume_data: {
      full_name: "candidate",
      summary: description,
      skills,
      experience: [],
      education: [],
      years_of_experience: 0,
    },
    num_questions: n,
  });
  return data;
}

async function evaluateResponse(question, answer, jobContext) {
  const { data } = await ai.post("/api/ai/evaluate-response", {
    question,
    answer,
    job_context: jobContext,
  });
  return data;
}

module.exports = { generateQuestions, evaluateResponse };
