const { Router } = require("express");
const { z } = require("zod");
const { validate } = require("../middleware/validate");
const interviewController = require("../controllers/interviewController");

const router = Router();

const answerSchema = z.object({
  questionText: z.string().min(1, "Question text is required"),
  answerText: z.string(),
});

// All routes are public — the UUID token is the credential
router.get("/token/:token", interviewController.lookupByToken);
router.post("/:id/start", interviewController.startInterview);
router.put("/:id/answers/:qId", validate(answerSchema), interviewController.saveAnswer);
router.post("/:id/submit", interviewController.submitInterview);
router.get("/:id/evaluation", interviewController.getEvaluation);

module.exports = router;
