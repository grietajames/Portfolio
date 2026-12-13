const rateLimit = require("express-rate-limit").rateLimit;
const { validateStudentProfilePayload } = require("./validation");

const studentProfileLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({ error: "Too many profile previews. Please try again later." })
});

function handleStudentProfile(req, res) {
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};
  const validated = validateStudentProfilePayload(body);
  if (validated.error) {
    return res.status(400).json({ error: validated.error });
  }

  res.status(201).json({
    ...validated.value,
    submittedAt: new Date().toISOString()
  });
}

module.exports = { studentProfileLimiter, handleStudentProfile };
