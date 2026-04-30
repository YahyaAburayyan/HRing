const { Router } = require("express");
const { z } = require("zod");
const { authenticate, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const jobController = require("../controllers/jobController");

const router = Router();

const createJobSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  requiredSkills: z.array(z.string()).optional().default([]),
  status: z.enum(["DRAFT", "ACTIVE", "CLOSED", "EXPIRED"]).optional(),
});

const configSchema = z.object({
  deadline: z
    .string()
    .min(1, "Deadline is required")
    .transform((v, ctx) => {
      const d = new Date(v);
      if (isNaN(d.getTime())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid deadline date" });
        return z.NEVER;
      }
      return d;
    }),
  timeLimitMinutes: z.coerce.number().int().positive("Time limit must be a positive integer"),
  instructions: z.string().optional(),
});

const createInterviewSchema = z.object({
  email: z.string().email("Invalid email"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
});

router.get("/", authenticate, jobController.listJobs);
router.post("/", authenticate, validate(createJobSchema), jobController.createJob);
router.get("/:id", authenticate, jobController.getJob);
router.patch("/:id", authenticate, validate(createJobSchema.partial()), jobController.updateJob);
router.delete("/:id", authenticate, requireRole("ADMIN", "MANAGER"), jobController.deleteJob);
router.put("/:id/config", authenticate, validate(configSchema), jobController.saveConfig);
router.get("/:id/questions", authenticate, jobController.getQuestions);
router.post("/:id/questions/regenerate", authenticate, jobController.regenerateQuestions);
router.post(
  "/:id/interviews",
  authenticate,
  validate(createInterviewSchema),
  jobController.createInterview
);
router.get("/:id/interviews", authenticate, jobController.listInterviews);

module.exports = router;
