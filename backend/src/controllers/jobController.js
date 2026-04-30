const jobService = require("../services/jobService");
const interviewService = require("../services/interviewService");

async function listJobs(req, res, next) {
  try {
    res.json(await jobService.listJobs(req.query));
  } catch (err) {
    next(err);
  }
}

async function getJob(req, res, next) {
  try {
    res.json(await jobService.getJobById(req.params.id));
  } catch (err) {
    next(err);
  }
}

async function createJob(req, res, next) {
  try {
    const job = await jobService.createJob(req.body, req.user.sub);
    res.status(201).json(job);
  } catch (err) {
    next(err);
  }
}

async function updateJob(req, res, next) {
  try {
    res.json(await jobService.updateJob(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
}

async function deleteJob(req, res, next) {
  try {
    await jobService.deleteJob(req.params.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

async function saveConfig(req, res, next) {
  try {
    res.json(await jobService.saveInterviewConfig(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
}

async function getQuestions(req, res, next) {
  try {
    const qs = await jobService.getQuestionsForJob(req.params.id);
    res.json(qs || { questions: [] });
  } catch (err) {
    next(err);
  }
}

async function regenerateQuestions(req, res, next) {
  try {
    res.json(await jobService.regenerateQuestions(req.params.id));
  } catch (err) {
    next(err);
  }
}

async function createInterview(req, res, next) {
  try {
    const result = await interviewService.createInterview(req.params.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function listInterviews(req, res, next) {
  try {
    res.json(await interviewService.listInterviewsForJob(req.params.id));
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  saveConfig,
  getQuestions,
  regenerateQuestions,
  createInterview,
  listInterviews,
};
