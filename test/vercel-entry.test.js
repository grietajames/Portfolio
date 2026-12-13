const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const app = require("../index");

test("Vercel allows same-origin certificate and photo previews", () => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "vercel.json"), "utf8"));
  const homepageRedirect = config.redirects.find((entry) => entry.source === "/index.html");
  const securityHeaders = config.headers.find((entry) => entry.source === "/(.*)").headers;
  const contentSecurityPolicy = securityHeaders.find((header) => header.key === "Content-Security-Policy").value;
  assert.deepEqual(homepageRedirect, {
    source: "/index.html",
    destination: "/",
    permanent: true
  });
  assert.match(contentSecurityPolicy, /frame-ancestors 'self'/);
});

test("root and deployed portfolio HTML stay in sync with valid navigation targets", () => {
  const rootHtml = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const publicHtml = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  const ids = [...publicHtml.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const fragmentTargets = [...publicHtml.matchAll(/\bhref="#([^"]+)"/g)].map((match) => match[1]);

  assert.equal(rootHtml, publicHtml, "local and deployed pages should use the same complete portfolio markup");
  assert.equal(new Set(ids).size, ids.length, "HTML IDs should be unique");
  for (const target of fragmentTargets) {
    assert.ok(ids.includes(target), `Navigation target #${target} should exist`);
  }
  for (const section of [
    "projects",
    "capstone",
    "team",
    "skills",
    "expertise",
    "about",
    "education",
    "milestones",
    "certifications",
    "contact"
  ]) {
    assert.ok(ids.includes(section), `The ${section} section should remain available`);
  }
  assert.match(publicHtml, /<script src="\/portfolio\.js" defer><\/script>/);
  assert.match(publicHtml, /<script src="\/id-card\.js" defer><\/script>/);
  assert.match(publicHtml, /<link rel="stylesheet" href="\/styles\.css">/);
});

test("serverless homepage and profile preview work without initializing database services", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.equal(await response.text(), fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8"));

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
