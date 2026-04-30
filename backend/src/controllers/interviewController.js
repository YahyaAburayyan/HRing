const interviewService = require("../services/interviewService");
const logger = require("../lib/logger");

async function lookupByToken(req, res, next) {
  try {
    res.json(await interviewService.lookupByToken(req.params.token));
  } catch (err) {
    next(err);
  }
}

async function startInterview(req, res, next) {
  try {
    res.json(await interviewService.startInterview(req.params.id));
  } catch (err) {
    next(err);
  }
}

async function saveAnswer(req, res, next) {
  try {
    const { questionText, answerText } = req.body;
    res.json(
      await interviewService.saveAnswer(req.params.id, req.params.qId, questionText, answerText)
    );
  } catch (err) {
    next(err);
  }
}

async function submitInterview(req, res, next) {
  try {
    await interviewService.submitInterview(req.params.id);
    res.json({ status: "submitted" });
    // fire-and-forget evaluation
    interviewService.evaluateInterview(req.params.id).catch((err) => logger.error(err));
  } catch (err) {
    next(err);
  }
}

async function getEvaluation(req, res, next) {
  try {
    const evaluation = await interviewService.getEvaluation(req.params.id);
    res.json(evaluation || { status: "pending" });
  } catch (err) {
    next(err);
  }
}

module.exports = { lookupByToken, startInterview, saveAnswer, submitInterview, getEvaluation };
