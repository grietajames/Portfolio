require("dotenv").config();

const bcrypt = require("bcryptjs");
const express = require("express");
const MySQLStoreFactory = require("express-mysql-session");
const rateLimit = require("express-rate-limit").rateLimit;
const session = require("express-session");
const helmet = require("helmet");
const mysql = require("mysql2/promise");
const nodemailer = require("nodemailer");
const crypto = require("node:crypto");
const path = require("node:path");
const {
  parseRecordId,
  validateContactPayload,
  validateProjectPayload,
  validateDemoStudentPayload
} = require("./validation");
const { studentProfileLimiter, handleStudentProfile } = require("./student-profile-route");

const ROOT = __dirname;
const PUBLIC_ROOT = path.join(ROOT, "public");
const SESSION_COOKIE = "portfolio.sid";
const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function readConfig() {
  const config = {
    port: Number(process.env.PORT || 3000),
    host: process.env.HOST || "127.0.0.1",
    environment: process.env.NODE_ENV || "development",
    sessionSecret: process.env.SESSION_SECRET || "",
    database: {
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 3306),
      name: process.env.DB_NAME || "personal_portfolio",
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      ssl: process.env.DB_SSL === "true"
    },
    adminEmail: (process.env.ADMIN_EMAIL || "").trim().toLowerCase(),
    adminPassword: process.env.ADMIN_PASSWORD || "",
    smtp: {
      host: process.env.SMTP_HOST || "",
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      user: process.env.SMTP_USER || "",
      password: process.env.SMTP_PASSWORD || "",
      recipient: process.env.CONTACT_TO || ""
    }
  };
  const smtpCredentials = [
    config.smtp.host,
    config.smtp.user,
    config.smtp.password,
    config.smtp.recipient
  ];
  const smtpConfigured = smtpCredentials.every(Boolean);

  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    throw new Error("PORT must be a valid TCP port.");
  }
  if (!Number.isInteger(config.database.port) || config.database.port < 1 || config.database.port > 65535) {
    throw new Error("DB_PORT must be a valid TCP port.");
  }
  if (!config.sessionSecret || config.sessionSecret.length < 32) {
    throw new Error("Set SESSION_SECRET to a random value at least 32 characters long.");
  }
  if (!config.adminEmail || config.adminEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.adminEmail)) {
    throw new Error("Set ADMIN_EMAIL to a valid email address.");
  }
  if (config.adminPassword.length < 12) {
    throw new Error("Set ADMIN_PASSWORD to a password at least 12 characters long.");
  }
  if (smtpCredentials.some(Boolean) && !smtpConfigured) {
    throw new Error("Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and CONTACT_TO together.");
  }
  if (!Number.isInteger(config.smtp.port) || config.smtp.port < 1 || config.smtp.port > 65535) {
    throw new Error("SMTP_PORT must be a valid TCP port.");
  }

  config.smtp.configured = smtpConfigured;
  return config;
}

function createPool(config, serverless = false) {
  return mysql.createPool({
    host: config.database.host,
    port: config.database.port,
    database: config.database.name,
    user: config.database.user,
    password: config.database.password,
    ssl: config.database.ssl ? { rejectUnauthorized: true } : undefined,
    charset: "utf8mb4",
    waitForConnections: true,
    connectionLimit: serverless ? 3 : 10,
    queueLimit: 0
  });
}

async function ensureAdmin(pool, config) {
  const [admins] = await pool.execute("SELECT id FROM admins LIMIT 1");
  if (admins.length > 0) {
    return;
  }

  const passwordHash = await bcrypt.hash(config.adminPassword, 12);
  await pool.execute(
    "INSERT INTO admins (email, password_hash) VALUES (?, ?)",
    [config.adminEmail, passwordHash]
  );
  console.info(`Created the initial admin account for ${config.adminEmail}.`);
}

function createApp({ pool, sessionStore, config, mailer }) {
  const app = express();
  const production = config.environment === "production";

  if (production) {
    app.set("trust proxy", 1);
  }

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        formAction: ["'self'"],
        frameAncestors: ["'self'"],
        imgSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "https://fonts.googleapis.com"]
      }
    }
  }));
  app.use(express.json({ limit: "20kb" }));
  app.use(session({
    name: SESSION_COOKIE,
    secret: config.sessionSecret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: production,
      maxAge: 8 * 60 * 60 * 1000
    }
  }));

  const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: "Too many messages. Please try again later." })
  });
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: "Too many login attempts. Please try again later." })
  });
  const demoWriteLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: "Too many demo changes. Please try again later." })
  });

  function requireCsrf(req, res, next) {
    const expected = req.session.csrfToken;
    const received = req.get("X-CSRF-Token");
    if (typeof expected !== "string" || typeof received !== "string") {
      return res.status(403).json({ error: "Your session has expired. Refresh the page and try again." });
    }

    const expectedBuffer = Buffer.from(expected);
    const receivedBuffer = Buffer.from(received);
    if (expectedBuffer.length !== receivedBuffer.length || !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
      return res.status(403).json({ error: "Your session has expired. Refresh the page and try again." });
    }
    next();
  }

  function requireAdmin(req, res, next) {
    if (!req.session.adminId) {
      return res.status(401).json({ error: "Please sign in to continue." });
    }
    next();
  }

  app.get("/profile-image", (_req, res) => res.redirect(308, "/profile-image.png"));
  app.get("/admin", (_req, res) => res.redirect(308, "/admin.html"));
  app.use(express.static(PUBLIC_ROOT));

  app.get("/api/projects", asyncRoute(async (_req, res) => {
    const [projects] = await pool.execute(
      "SELECT id, title, description, technologies, icon, url FROM projects ORDER BY sort_order ASC, id ASC"
    );
    res.json(projects);
  }));

  app.post("/api/apps/student-profile", studentProfileLimiter, handleStudentProfile);

  app.get("/api/apps/crud-demo/students", asyncRoute(async (req, res) => {
    await pool.execute(
      "DELETE FROM demo_crud_students WHERE expires_at <= CURRENT_TIMESTAMP"
    );
    const [students] = await pool.execute(
      "SELECT id, name, email, created_at FROM demo_crud_students WHERE session_id = ? AND expires_at > CURRENT_TIMESTAMP ORDER BY created_at DESC, id DESC LIMIT 50",
      [req.sessionID]
    );
    res.json(students);
  }));

  app.post("/api/apps/crud-demo/students", demoWriteLimiter, requireCsrf, asyncRoute(async (req, res) => {
    const validated = validateDemoStudentPayload(req.body || {});
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }
    const [[countRow]] = await pool.execute(
      "SELECT COUNT(*) AS count FROM demo_crud_students WHERE session_id = ? AND expires_at > CURRENT_TIMESTAMP",
      [req.sessionID]
    );
    if (Number(countRow.count) >= 50) {
      return res.status(429).json({ error: "This demo session has reached its 50-record limit." });
    }

    const [result] = await pool.execute(
      "INSERT INTO demo_crud_students (session_id, name, email, expires_at) VALUES (?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 24 HOUR))",
      [req.sessionID, validated.value.name, validated.value.email]
    );
    const [students] = await pool.execute(
      "SELECT id, name, email, created_at FROM demo_crud_students WHERE id = ? AND session_id = ?",
      [result.insertId, req.sessionID]
    );
    res.status(201).json(students[0]);
  }));

  app.put("/api/apps/crud-demo/students/:id", demoWriteLimiter, requireCsrf, asyncRoute(async (req, res) => {
    const id = parseRecordId(req.params.id);
    const validated = validateDemoStudentPayload(req.body || {});
    if (!id) {
      return res.status(400).json({ error: "Invalid student ID." });
    }
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const [result] = await pool.execute(
      "UPDATE demo_crud_students SET name = ?, email = ? WHERE id = ? AND session_id = ? AND expires_at > CURRENT_TIMESTAMP",
      [validated.value.name, validated.value.email, id, req.sessionID]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Student record not found." });
    }

    const [students] = await pool.execute(
      "SELECT id, name, email, created_at FROM demo_crud_students WHERE id = ? AND session_id = ?",
      [id, req.sessionID]
    );
    res.json(students[0]);
  }));

  app.delete("/api/apps/crud-demo/students/:id", demoWriteLimiter, requireCsrf, asyncRoute(async (req, res) => {
    const id = parseRecordId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid student ID." });
    }

    const [result] = await pool.execute(
      "DELETE FROM demo_crud_students WHERE id = ? AND session_id = ? AND expires_at > CURRENT_TIMESTAMP",
      [id, req.sessionID]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Student record not found." });
    }
    res.status(204).end();
  }));

  app.get("/api/auth/csrf", (req, res) => {
    if (!req.session.csrfToken) {
      req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    }
    res.json({ token: req.session.csrfToken });
  });

  app.get("/api/auth/me", (req, res) => {
    res.json({
      authenticated: Boolean(req.session.adminId),
      email: req.session.adminEmail || null
    });
  });

  app.post("/api/auth/login", loginLimiter, requireCsrf, asyncRoute(async (req, res) => {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (email.length > 254 || password.length === 0 || password.length > 200) {
      return res.status(400).json({ error: "Enter a valid email and password." });
    }

    const [admins] = await pool.execute(
      "SELECT id, email, password_hash FROM admins WHERE email = ? LIMIT 1",
      [email]
    );
    const admin = admins[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => error ? reject(error) : resolve());
    });
    req.session.adminId = admin.id;
    req.session.adminEmail = admin.email;
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    await new Promise((resolve, reject) => {
      req.session.save((error) => error ? reject(error) : resolve());
    });
    await pool.execute("UPDATE admins SET last_login = CURRENT_TIMESTAMP WHERE id = ?", [admin.id]);
    res.json({ authenticated: true });
  }));

  app.post("/api/auth/logout", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => error ? reject(error) : resolve());
    });
    res.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      sameSite: "lax",
      secure: production
    });
    res.json({ authenticated: false });
  }));

  app.post("/api/contact", contactLimiter, asyncRoute(async (req, res) => {
    const validated = validateContactPayload(req.body || {});
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const { name, email, subject, message, submissionId } = validated.value;
    let result;
    try {
      [result] = await pool.execute(
        "INSERT INTO contact_messages (name, email, subject, message, submission_id) VALUES (?, ?, ?, ?, ?)",
        [name, email, subject, message, submissionId]
      );
    } catch (error) {
      if (error.code !== "ER_DUP_ENTRY") {
        throw error;
      }

      const [existingMessages] = await pool.execute(
        "SELECT email, subject, email_status FROM contact_messages WHERE submission_id = ? LIMIT 1",
        [submissionId]
      );
      const existing = existingMessages[0];
      if (!existing) {
        throw error;
      }
      if (existing.email !== email || existing.subject !== subject) {
        return res.status(409).json({ error: "This submission was already recorded. Refresh the page before sending a different message." });
      }
      if (existing.email_status === "sent") {
        return res.json({ message: "This message was already sent." });
      }
      return res.status(409).json({
        error: "This message was already recorded, but email delivery was not confirmed. Please contact me through a social link."
      });
    }

    if (!mailer) {
      await pool.execute(
        "UPDATE contact_messages SET email_status = 'not_configured' WHERE id = ?",
        [result.insertId]
      );
      return res.status(503).json({
        error: "Your message was saved, but email delivery is not configured. Please contact me through a social link."
      });
    }

    try {
      await mailer.sendMail({
        from: config.smtp.user,
        to: config.smtp.recipient,
        replyTo: email,
        subject: `Portfolio contact: ${subject}`,
        text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`
      });
    } catch (error) {
      console.error("Contact email delivery failed:", error.message);
      await pool.execute(
        "UPDATE contact_messages SET email_status = 'failed' WHERE id = ?",
        [result.insertId]
      );
      return res.status(502).json({
        error: "Your message was saved, but email delivery failed. Please contact me through a social link."
      });
    }

    await pool.execute(
      "UPDATE contact_messages SET email_status = 'sent' WHERE id = ?",
      [result.insertId]
    );
    res.status(201).json({ message: "Thanks! Your message has been sent." });
  }));

  app.get("/api/admin/projects", requireAdmin, asyncRoute(async (_req, res) => {
    const [projects] = await pool.execute(
      "SELECT id, title, description, technologies, icon, url FROM projects ORDER BY sort_order ASC, id ASC"
    );
    res.json(projects);
  }));

  app.post("/api/admin/projects", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    const validated = validateProjectPayload(req.body || {});
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }
    const { title, description, technologies, icon, url } = validated.value;
    const [[orderRow]] = await pool.execute("SELECT COALESCE(MAX(sort_order), 0) + 10 AS next_order FROM projects");
    const [result] = await pool.execute(
      "INSERT INTO projects (title, description, technologies, icon, url, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
      [title, description, technologies, icon, url, orderRow.next_order]
    );
    const [rows] = await pool.execute(
      "SELECT id, title, description, technologies, icon, url FROM projects WHERE id = ?",
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  }));

  app.put("/api/admin/projects/:id", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    const id = parseRecordId(req.params.id);
    const validated = validateProjectPayload(req.body || {});
    if (!id) {
      return res.status(400).json({ error: "Invalid project ID." });
    }
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const { title, description, technologies, icon, url } = validated.value;
    await pool.execute(
      "UPDATE projects SET title = ?, description = ?, technologies = ?, icon = ?, url = ? WHERE id = ?",
      [title, description, technologies, icon, url, id]
    );
    const [rows] = await pool.execute(
      "SELECT id, title, description, technologies, icon, url FROM projects WHERE id = ?",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Project not found." });
    }
    res.json(rows[0]);
  }));

  app.delete("/api/admin/projects/:id", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    const id = parseRecordId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid project ID." });
    }
    const [result] = await pool.execute("DELETE FROM projects WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Project not found." });
    }
    res.status(204).end();
  }));

  app.get("/api/admin/messages", requireAdmin, asyncRoute(async (_req, res) => {
    const [messages] = await pool.execute(
      "SELECT id, name, email, subject, message, email_status, created_at FROM contact_messages ORDER BY created_at DESC, id DESC"
    );
    res.json(messages);
  }));

  app.delete("/api/admin/messages/:id", requireAdmin, requireCsrf, asyncRoute(async (req, res) => {
    const id = parseRecordId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid message ID." });
    }
    const [result] = await pool.execute("DELETE FROM contact_messages WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Message not found." });
    }
    res.status(204).end();
  }));

  app.use("/api", (_req, res) => res.status(404).json({ error: "API endpoint not found." }));
  app.use((_req, res) => res.status(404).send("Page not found."));
  app.use((error, _req, res, _next) => {
    if (res.headersSent) {
      return;
    }
    if (error.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Request body must contain valid JSON." });
    }
    if (error.type === "entity.too.large") {
      return res.status(413).json({ error: "Request body is too large." });
    }
    console.error("Request failed:", error.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  return app;
}

async function createRuntime({ serverless = false } = {}) {
  const config = readConfig();
  const pool = createPool(config, serverless);
  let sessionStore;

  try {
    await pool.query("SELECT 1");
    await ensureAdmin(pool, config);

    const MySQLStore = MySQLStoreFactory(session);
    const sessionStoreOptions = {
      host: config.database.host,
      port: config.database.port,
      user: config.database.user,
      password: config.database.password,
      database: config.database.name,
      ssl: config.database.ssl ? { rejectUnauthorized: true } : undefined,
      clearExpired: !serverless,
      expiration: 8 * 60 * 60 * 1000,
      connectionLimit: serverless ? 3 : 10,
      schema: {
        tableName: "sessions",
        columnNames: {
          session_id: "session_id",
          expires: "expires",
          data: "data"
        }
      }
    };
    if (!serverless) {
      sessionStoreOptions.checkExpirationInterval = 15 * 60 * 1000;
    }
    sessionStore = new MySQLStore(sessionStoreOptions);

    const mailer = config.smtp.configured
      ? nodemailer.createTransport({
          host: config.smtp.host,
          port: config.smtp.port,
          secure: config.smtp.secure,
          auth: { user: config.smtp.user, pass: config.smtp.password }
        })
      : null;
    return { app: createApp({ pool, sessionStore, config, mailer }), pool, sessionStore, config };
  } catch (error) {
    if (sessionStore) {
      sessionStore.close();
    }
    await pool.end();
    throw error;
  }
}

async function start() {
  const runtime = await createRuntime();
  const { app, config, pool, sessionStore } = runtime;
  const server = app.listen(config.port, config.host, () => {
    console.info(`Portfolio server listening at http://${config.host}:${config.port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      sessionStore.close();
      await pool.end();
      process.exit(0);
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Unable to start the portfolio server:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { createApp, createRuntime, readConfig };
