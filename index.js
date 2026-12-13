const express = require("express");
const { createRuntime } = require("./server");
const { studentProfileLimiter, handleStudentProfile } = require("./student-profile-route");

const app = express();
let runtimePromise;

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.get("/", (_req, res) => res.sendFile("public/index.html", { root: __dirname }));

app.use(express.json({ limit: "20kb" }));
app.post("/api/apps/student-profile", studentProfileLimiter, handleStudentProfile);

app.use((req, res, next) => {
  if (!runtimePromise) {
    runtimePromise = createRuntime({ serverless: true }).catch((error) => {
      runtimePromise = null;
      throw error;
    });
  }

  runtimePromise
    .then((runtime) => runtime.app(req, res))
    .catch(next);
});

app.use((error, _req, res, _next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must contain valid JSON." });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body is too large." });
  }
  console.error("Unable to initialize the portfolio runtime:", error.message);
  if (!res.headersSent) {
    res.status(503).json({ error: "Portfolio services are temporarily unavailable." });
  }
});

module.exports = app;
