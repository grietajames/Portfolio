const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const { createApp } = require("../server");

test("public projects, contact form, and protected admin routes work over HTTP", async (t) => {
  const passwordHash = await bcrypt.hash("test-admin-password-123", 4);
  const savedMessages = [];
  const messageStatuses = new Map();
  const deliveredEmails = [];
  const project = {
    id: 1,
    title: "Simple CRUD Demo",
    description: "A PHP and MySQL CRUD project.",
    technologies: "PHP, MySQL",
    icon: "CRUD",
    url: null
  };
  let insertedProject = null;
  const pool = {
    async execute(query, parameters) {
      if (query.startsWith("SELECT COALESCE(MAX(sort_order)")) {
        return [[{ next_order: 60 }], []];
      }
      if (query.includes("FROM projects")) {
        if (query.includes("WHERE id = ?")) {
          return [[insertedProject], []];
        }
        return [[project], []];
      }
      if (query.startsWith("INSERT INTO projects")) {
        insertedProject = {
          id: 8,
          title: parameters[0],
          description: parameters[1],
          technologies: parameters[2],
          icon: parameters[3],
          url: parameters[4]
        };
        return [{ insertId: insertedProject.id }, []];
      }
      if (query.startsWith("UPDATE projects")) {
        return [{ affectedRows: 0 }, []];
      }
      if (query.includes("FROM admins WHERE email = ?")) {
        return [[{
          id: 5,
          email: "admin@example.com",
          password_hash: passwordHash
        }], []];
      }
      if (query.startsWith("UPDATE admins SET last_login")) {
        return [{ affectedRows: 1 }, []];
      }
      if (query.startsWith("INSERT INTO contact_messages")) {
        if (savedMessages.some((message) => message[4] === parameters[4])) {
          const error = new Error("Duplicate submission ID.");
          error.code = "ER_DUP_ENTRY";
          throw error;
        }
        savedMessages.push(parameters);
        messageStatuses.set(31, "pending");
        return [{ insertId: 31 }, []];
      }
      if (query.startsWith("SELECT email, subject, email_status FROM contact_messages")) {
        const message = savedMessages.find((saved) => saved[4] === parameters[0]);
        if (!message) {
          return [[], []];
        }
        return [[{
          email: message[1],
          subject: message[2],
          email_status: messageStatuses.get(31)
        }], []];
      }
      if (query.startsWith("UPDATE contact_messages")) {
        const status = query.match(/email_status = '([^']+)'/)[1];
        messageStatuses.set(parameters[0], status);
        return [{ affectedRows: 1 }, []];
      }
      if (query.startsWith("SELECT id, name, email, subject, message, email_status")) {
        return [[...savedMessages.map((message, index) => ({
          id: index + 31,
          name: message[0],
          email: message[1],
          subject: message[2],
          message: message[3],
          email_status: messageStatuses.get(index + 31),
          created_at: new Date().toISOString()
        }))], []];
      }
      throw new Error(`Unexpected SQL in test: ${query}`);
    }
  };
  const app = createApp({
    pool,
    sessionStore: new session.MemoryStore(),
    config: {
      environment: "test",
      sessionSecret: "test-secret-that-is-long-enough-to-pass",
      smtp: { user: "smtp@example.com", recipient: "owner@example.com" }
    },
    mailer: {
      async sendMail(mail) {
        deliveredEmails.push(mail);
      }
    }
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const homeResponse = await fetch(`${baseUrl}/`);
  assert.equal(homeResponse.status, 200);
  assert.match(homeResponse.headers.get("content-security-policy"), /frame-ancestors 'self'/);
  const homepage = await homeResponse.text();
  assert.match(homepage, /src="\/profile-image\.png"/);
  assert.match(homepage, /href="#expertise"/);
  assert.match(homepage, /id="milestones"/);
  assert.match(homepage, /id="certifications"/);
  assert.match(homepage, /id="certifications-title">Verified certificates<br>&amp; <em>trust\.<\/em>/);
  assert.match(homepage, /id="credential-showcase"/);
  assert.match(homepage, /id="credential-document"/);
  assert.match(homepage, /id="contact-title">Let's build your next/);
  assert.match(homepage, /id="capstone"/);
  assert.match(homepage, /id="team"/);
  assert.match(homepage, /Dalubhasaan ng Lungsod ng San Pablo/);
  assert.match(homepage, /class="about-portrait-swing swing-card"/);
  assert.match(homepage, /data-swing-surface="\.about-portrait"/);
  for (const [member, role] of [
    ["Alibutod, Rhina Mhay C.", "Technical Writer"],
    ["Ellio, James Young G.", "Quality Assurance Tester"],
    ["Antonio, Clara Maris B.", "UI/UX Designer"],
    ["Garcia, Cris Charles V.", "Programmer / Developer"],
    ["De Vera, Ermhar A.", "System Analyst"],
    ["Pasigan, Chinee R.", "Project Manager"]
  ]) {
    assert.ok(
      homepage.includes(`${member} <span class="team-member-role">${role}</span>`),
      `${member} should be credited as ${role}`
    );
  }
  assert.match(homepage, /id="milestones"/);
  assert.match(homepage, /My Journey <em>&amp; Experiences\.<\/em>/);
  assert.match(homepage, /A Cross-Platform Secure Academic Records Database System with an Optimized Automatic Archiving Algorithm for Talisay Integrated School/);
  for (const member of [
    "Alibutod, Rhina Mhay C.",
    "Ellio, James Young G.",
    "Antonio, Clara Maris B.",
    "Garcia, Cris Charles V.",
    "De Vera, Ermhar A.",
    "Pasigan, Chinee R."
  ]) {
    assert.ok(homepage.includes(member), `${member} should be listed in Team SB`);
  }

  for (const assetPath of ["/styles.css", "/portfolio.js"]) {
    const assetResponse = await fetch(`${baseUrl}${assetPath}`);
    assert.equal(assetResponse.status, 200);
    assert.ok((await assetResponse.text()).length > 0);
  }

  const profilePageResponse = await fetch(`${baseUrl}/apps/student-profile/`);
  assert.equal(profilePageResponse.status, 200);
  assert.match(await profilePageResponse.text(), /not saved to a database/);

  const enrollmentPageResponse = await fetch(`${baseUrl}/apps/student-management/`);
  assert.equal(enrollmentPageResponse.status, 200);
  assert.match(await enrollmentPageResponse.text(), /fictional sample data only/);

  const imageResponse = await fetch(`${baseUrl}/profile-image.png`, { method: "HEAD" });
  assert.equal(imageResponse.status, 200);
  assert.match(imageResponse.headers.get("content-type"), /image\/png/);
  assert.ok(Number(imageResponse.headers.get("content-length")) > 0);

  for (const imagePath of [
    "/images/journey/red-lit-portrait.jpg",
    "/images/journey/team-sb-capstone.jpg",
    "/images/journey/night-wheel-portrait.jpg",
    "/images/journey/reflective-installation.jpg",
    "/images/journey/music-wall-portrait.jpg",
    "/images/journey/night-gathering-portrait.jpg"
  ]) {
    const photoResponse = await fetch(`${baseUrl}${imagePath}`, { method: "HEAD" });
    assert.equal(photoResponse.status, 200, `${imagePath} should be served`);
    assert.match(photoResponse.headers.get("content-type"), /image\/jpeg/);
    assert.ok(Number(photoResponse.headers.get("content-length")) > 0);
  }

  const credentialsResponse = await fetch(`${baseUrl}/credentials.json`);
  assert.equal(credentialsResponse.status, 200);
  const credentials = await credentialsResponse.json();
  assert.equal(credentials.length, 3);
  for (const credential of credentials) {
    for (const assetPath of [credential.badgeImage, credential.certificateFile]) {
      const assetResponse = await fetch(`${baseUrl}${assetPath}`, { method: "HEAD" });
      assert.equal(assetResponse.status, 200, `${assetPath} should be served`);
      assert.ok(Number(assetResponse.headers.get("content-length")) > 0);
      const expectedType = assetPath.endsWith(".pdf") ? /application\/pdf/ : /image\/png/;
      assert.match(assetResponse.headers.get("content-type"), expectedType);
      if (assetPath.endsWith(".pdf")) {
        assert.match(assetResponse.headers.get("content-security-policy"), /frame-ancestors 'self'/);
      }
    }
  }

  for (const imagePath of [
    "/milestones/academic-records.svg",
    "/milestones/application-development.svg",
    "/milestones/learning-journey.svg"
  ]) {
    const imageResponse = await fetch(`${baseUrl}${imagePath}`, { method: "HEAD" });
    assert.equal(imageResponse.status, 200, `${imagePath} should be served`);
    assert.match(imageResponse.headers.get("content-type"), /image\/svg\+xml/);
  }

  const adminPageResponse = await fetch(`${baseUrl}/admin`);
  assert.equal(adminPageResponse.status, 200);

  const projectsResponse = await fetch(`${baseUrl}/api/projects`);
  assert.equal(projectsResponse.status, 200);
  assert.equal((await projectsResponse.json())[0].technologies, "PHP, MySQL");

  const protectedResponse = await fetch(`${baseUrl}/api/admin/projects`);
  assert.equal(protectedResponse.status, 401);

  const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`);
  const csrfCookie = csrfResponse.headers.get("set-cookie").split(";")[0];
  const { token } = await csrfResponse.json();
  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      Cookie: csrfCookie,
      "Content-Type": "application/json",
      "X-CSRF-Token": token
    },
    body: JSON.stringify({ email: "admin@example.com", password: "test-admin-password-123" })
  });
  assert.equal(loginResponse.status, 200);
  const adminCookie = loginResponse.headers.get("set-cookie").split(";")[0];

  const adminProjects = await fetch(`${baseUrl}/api/admin/projects`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(adminProjects.status, 200);

  const adminCsrfResponse = await fetch(`${baseUrl}/api/auth/csrf`, {
    headers: { Cookie: adminCookie }
  });
  const { token: adminToken } = await adminCsrfResponse.json();
  const projectPayload = {
    title: "Demo Project",
    description: "A sufficiently detailed project description.",
    technologies: "Node.js, Express",
    icon: "DEMO",
    url: ""
  };
  const rejectedProject = await fetch(`${baseUrl}/api/admin/projects`, {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify(projectPayload)
  });
  assert.equal(rejectedProject.status, 403);

  const createdProject = await fetch(`${baseUrl}/api/admin/projects`, {
    method: "POST",
    headers: {
      Cookie: adminCookie,
      "Content-Type": "application/json",
      "X-CSRF-Token": adminToken
    },
    body: JSON.stringify(projectPayload)
  });
  assert.equal(createdProject.status, 201);
  assert.equal((await createdProject.json()).title, "Demo Project");

  const updatedProject = await fetch(`${baseUrl}/api/admin/projects/8`, {
    method: "PUT",
    headers: {
      Cookie: adminCookie,
      "Content-Type": "application/json",
      "X-CSRF-Token": adminToken
    },
    body: JSON.stringify(projectPayload)
  });
  assert.equal(updatedProject.status, 200);

  const contactResponse = await fetch(`${baseUrl}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Site Visitor",
      email: "visitor@example.com",
      subject: "Portfolio inquiry",
      message: "I would like to discuss a project.",
      submissionId: "123e4567-e89b-42d3-a456-426614174000",
      website: ""
    })
  });
  assert.equal(contactResponse.status, 201);
  assert.equal(savedMessages.length, 1);
  assert.deepEqual(savedMessages[0].slice(0, 5), [
    "Site Visitor",
    "visitor@example.com",
    "Portfolio inquiry",
    "I would like to discuss a project.",
    "123e4567-e89b-42d3-a456-426614174000"
  ]);
  assert.equal(deliveredEmails.length, 1);
  assert.equal(deliveredEmails[0].subject, "Portfolio contact: Portfolio inquiry");
  assert.match(deliveredEmails[0].text, /Subject: Portfolio inquiry/);

  const duplicateContactResponse = await fetch(`${baseUrl}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Site Visitor",
      email: "visitor@example.com",
      subject: "Portfolio inquiry",
      message: "I would like to discuss a project.",
      submissionId: "123e4567-e89b-42d3-a456-426614174000",
      website: ""
    })
  });
  assert.equal(duplicateContactResponse.status, 200);
  assert.match((await duplicateContactResponse.json()).message, /already sent/i);
  assert.equal(savedMessages.length, 1);
  assert.equal(deliveredEmails.length, 1);

  const adminMessagesResponse = await fetch(`${baseUrl}/api/admin/messages`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(adminMessagesResponse.status, 200);
  assert.equal((await adminMessagesResponse.json())[0].subject, "Portfolio inquiry");

  const invalidJson = await fetch(`${baseUrl}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{"
  });
  assert.equal(invalidJson.status, 400);
});
