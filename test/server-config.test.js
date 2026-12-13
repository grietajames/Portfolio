const test = require("node:test");
const assert = require("node:assert/strict");
const { readConfig } = require("../server");

test("SMTP stays optional when no mail settings are supplied", () => {
  const keys = [
    "SESSION_SECRET",
    "ADMIN_EMAIL",
    "ADMIN_PASSWORD",
    "DB_SSL",
    "SMTP_HOST",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "CONTACT_TO"
  ];
  const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  process.env.SESSION_SECRET = "test-secret-that-is-long-enough-to-pass";
  process.env.ADMIN_EMAIL = "admin@example.com";
  process.env.ADMIN_PASSWORD = "a-long-test-password";
  delete process.env.DB_SSL;
  for (const key of keys.slice(3)) {
    delete process.env[key];
  }

  try {
    const config = readConfig();
    assert.equal(config.database.ssl, false);
    assert.equal(config.smtp.configured, false);

    process.env.DB_SSL = "true";
    assert.equal(readConfig().database.ssl, true);
  } finally {
    for (const key of keys) {
      if (original[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = original[key];
      }
    }
  }
});
