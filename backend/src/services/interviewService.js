const { randomUUID } = require("crypto");
const prisma = require("../lib/prisma");
const QuestionSet = require("../models/QuestionSet");
const InterviewAnswers = require("../models/InterviewAnswers");
const aiService = require("./aiService");
const { AppError } = require("../middleware/errorHandler");

async function createInterview(jobId, candidateData) {
  const job = await prisma.jobOpening.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new AppError("Job not found", 404);
  }

  const token = randomUUID();
  const interview = await prisma.interview.create({
    data: {
      jobOpeningId: jobId,
      candidateEmail: candidateData.email,
      candidateFirstName: candidateData.firstName,
      candidateLastName: candidateData.lastName,
      token,
    },
  });

  const inviteUrl = `${process.env.FRONTEND_URL}/interview/${token}`;
  return { interview, inviteUrl };
}

async function listInterviewsForJob(jobId) {
  return prisma.interview.findMany({
    where: { jobOpeningId: jobId },
    orderBy: { createdAt: "desc" },
  });
}

async function lookupByToken(token) {
  const interview = await prisma.interview.findUnique({
    where: { token },
    include: { jobOpening: { include: { interviewConfig: true } } },
  });
  if (!interview) {
    throw new AppError("Interview session not found", 404);
  }

  const questionSet = await QuestionSet.findOne({ jobOpeningId: interview.jobOpeningId });

  return {
    interview,
    job: interview.jobOpening,
    config: interview.jobOpening.interviewConfig,
    questions: questionSet ? questionSet.questions : [],
  };
}

async function startInterview(interviewId) {
  const interview = await prisma.interview.findUnique({ where: { id: interviewId } });
  if (!interview) {
    throw new AppError("Interview not found", 404);
  }
  if (interview.status !== "NOT_STARTED") {
    return interview;
  }

  return prisma.interview.update({
    where: { id: interviewId },
    data: { status: "IN_PROGRESS" },
  });
}

async function saveAnswer(interviewId, questionId, questionText, answerText) {
  const now = new Date();
  await InterviewAnswers.findOneAndUpdate(
    { interviewId },
    {
      $set: { lastSavedAt: now },
      $pull: { answers: { questionId } },
    },
    { upsert: true }
  );
  return InterviewAnswers.findOneAndUpdate(
    { interviewId },
    {
      $push: { answers: { questionId, questionText, answerText, savedAt: now } },
      $set: { lastSavedAt: now },
    },
    { new: true }
  );
}

async function submitInterview(interviewId) {
  const interview = await prisma.interview.findUnique({ where: { id: interviewId } });
  if (!interview) {
    throw new AppError("Interview not found", 404);
  }

  return prisma.interview.update({
    where: { id: interviewId },
    data: { status: "SUBMITTED", submittedAt: new Date() },
  });
}

async function evaluateInterview(interviewId) {
  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
    include: { jobOpening: true },
  });
  if (!interview) {
    throw new AppError("Interview not found", 404);
  }

  const answersDoc = await InterviewAnswers.findOne({ interviewId });
  const answers = answersDoc ? answersDoc.answers : [];

  const evaluations = await Promise.all(
    answers.map((a) =>
      aiService.evaluateResponse(a.questionText, a.answerText, interview.jobOpening.title)
    )
  );

  if (evaluations.length === 0) {
    await prisma.interview.update({ where: { id: interviewId }, data: { status: "EVALUATED" } });
    return;
  }

  const avg = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;
  const technicalScore = avg(evaluations.map((e) => e.technical_score.score));
  const communicationScore = avg(evaluations.map((e) => e.communication_score.score));
  const softSkillsScore = avg(evaluations.map((e) => e.soft_skills_score.score));
  const overallScore = technicalScore * 0.5 + communicationScore * 0.3 + softSkillsScore * 0.2;

  const allStrengths = [...new Set(evaluations.flatMap((e) => e.strengths))];
  const allWeaknesses = [...new Set(evaluations.flatMap((e) => e.areas_for_improvement))];
  const summary = evaluations.map((e) => e.feedback).join(" ");

  await prisma.evaluation.create({
    data: {
      interviewId,
      technicalScore,
      communicationScore,
      softSkillsScore,
      overallScore,
      summary,
      strengths: JSON.stringify(allStrengths),
      weaknesses: JSON.stringify(allWeaknesses),
    },
  });

  await prisma.interview.update({ where: { id: interviewId }, data: { status: "EVALUATED" } });
}

async function getEvaluation(interviewId) {
  return prisma.evaluation.findUnique({ where: { interviewId } });
}

module.exports = {
  createInterview,
  listInterviewsForJob,
  lookupByToken,
  startInterview,
  saveAnswer,
  submitInterview,
  evaluateInterview,
  getEvaluation,
};
