const prisma = require("../lib/prisma");
const QuestionSet = require("../models/QuestionSet");
const aiService = require("./aiService");
const { AppError } = require("../middleware/errorHandler");

async function listJobs({ status, search } = {}) {
  const where = {};
  if (status) {
    where.status = status;
  }
  if (search) {
    where.title = { contains: search, mode: "insensitive" };
  }

  return prisma.jobOpening.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { interviews: true } }, interviewConfig: true },
  });
}

async function getJobById(id) {
  const job = await prisma.jobOpening.findUnique({
    where: { id },
    include: { interviewConfig: true, _count: { select: { interviews: true } } },
  });
  if (!job) {
    throw new AppError("Job not found", 404);
  }
  return job;
}

async function createJob(data, userId) {
  return prisma.jobOpening.create({
    data: {
      title: data.title,
      description: data.description,
      requiredSkills: data.requiredSkills || [],
      status: data.status || "DRAFT",
      createdById: userId,
    },
  });
}

async function updateJob(id, data) {
  return prisma.jobOpening.update({ where: { id }, data });
}

async function deleteJob(id) {
  return prisma.jobOpening.delete({ where: { id } });
}

async function saveInterviewConfig(jobId, data) {
  return prisma.interviewConfig.upsert({
    where: { jobOpeningId: jobId },
    create: { jobOpeningId: jobId, ...data },
    update: data,
  });
}

async function getQuestionsForJob(jobId) {
  return QuestionSet.findOne({ jobOpeningId: jobId });
}

async function regenerateQuestions(jobId) {
  const job = await getJobById(jobId);
  const result = await aiService.generateQuestions(jobId, job.description, job.requiredSkills);

  return QuestionSet.findOneAndUpdate(
    { jobOpeningId: jobId },
    {
      $set: {
        questions: result.questions.map((q) => ({
          id: q.id,
          question: q.question,
          topic: q.topic,
          difficulty: q.difficulty,
          expectedAnswerHints: q.expected_answer_hints,
        })),
        totalEstimatedMinutes: result.total_estimated_minutes,
        generatedAt: new Date(),
      },
      $inc: { version: 1 },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

module.exports = {
  listJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  saveInterviewConfig,
  getQuestionsForJob,
  regenerateQuestions,
};
