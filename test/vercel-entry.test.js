const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const app = require("../index");

test("Vercel allows same-origin certificate and photo previews", () => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "vercel.json"), "utf8"));
  const securityHeaders = config.headers.find((entry) => entry.source === "/(.*)").headers;
  const contentSecurityPolicy = securityHeaders.find((header) => header.key === "Content-Security-Policy").value;
  assert.match(contentSecurityPolicy, /frame-ancestors 'self'/);
});

test("serverless homepage and profile preview work without initializing database services", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const response = await fetch(`${baseUrl}/`, {
    redirect: "manual"
  });
  assert.equal(response.status, 308);
  assert.equal(response.headers.get("location"), "/index.html");

  const profileResponse = await fetch(`${baseUrl}/api/apps/student-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullname: "Alex Demo",
      student_id: "DEMO-01",
      year_level: "2",
      email: "alex@example.test"
    })
  });
  assert.equal(profileResponse.status, 201);
  assert.equal((await profileResponse.json()).studentId, "DEMO-01");
});
