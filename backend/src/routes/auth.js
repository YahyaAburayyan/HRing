const { Router } = require("express");
const { z } = require("zod");
const { validate } = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { login, getMe } = require("../controllers/authController");

const router = Router();

const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

router.post("/login", validate(loginSchema), login);
router.get("/me", authenticate, getMe);

module.exports = router;
