const test = require("node:test");
const assert = require("node:assert/strict");
const session = require("express-session");
const { createApp } = require("../server");

test("CRUD demo records are CSRF-protected and isolated by session", async (t) => {
  const records = new Map();
  let nextId = 1;
  const pool = {
    async execute(query, parameters = []) {
      if (query.startsWith("DELETE FROM demo_crud_students WHERE expires_at")) {
        return [{ affectedRows: 0 }, []];
      }
      if (query.startsWith("SELECT COUNT(*) AS count FROM demo_crud_students")) {
        const count = [...records.values()].filter((row) => row.session_id === parameters[0]).length;
        return [[{ count }], []];
      }
      if (query.startsWith("INSERT INTO demo_crud_students")) {
        const record = {
          id: nextId++,
          session_id: parameters[0],
          name: parameters[1],
          email: parameters[2],
          created_at: "2026-12-13T00:00:00.000Z"
        };
        records.set(record.id, record);
        return [{ insertId: record.id }, []];
      }
      if (query.startsWith("UPDATE demo_crud_students")) {
        const record = records.get(parameters[2]);
        if (!record || record.session_id !== parameters[3]) {
          return [{ affectedRows: 0 }, []];
        }
        record.name = parameters[0];
        record.email = parameters[1];
        return [{ affectedRows: 1 }, []];
      }
      if (query.startsWith("DELETE FROM demo_crud_students WHERE id")) {
        const record = records.get(parameters[0]);
        if (!record || record.session_id !== parameters[1]) {
          return [{ affectedRows: 0 }, []];
        }
        records.delete(parameters[0]);
        return [{ affectedRows: 1 }, []];
      }
      if (query.startsWith("SELECT id, name, email, created_at FROM demo_crud_students WHERE id")) {
        const record = records.get(parameters[0]);
        return [[record && record.session_id === parameters[1] ? {
          id: record.id,
          name: record.name,
          email: record.email,
          created_at: record.created_at
        } : null].filter(Boolean), []];
      }
      if (query.startsWith("SELECT id, name, email, created_at FROM demo_crud_students WHERE session_id")) {
        const students = [...records.values()]
          .filter((record) => record.session_id === parameters[0])
          .map(({ id, name, email, created_at }) => ({ id, name, email, created_at }));
        return [students, []];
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
    mailer: null
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`);
  const cookie = csrfResponse.headers.get("set-cookie").split(";")[0];
  const { token } = await csrfResponse.json();
  const listUrl = `${baseUrl}/api/apps/crud-demo/students`;

  const rejectedCreate = await fetch(listUrl, {
    method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Alex Demo", email: "alex@example.test" })
  });
  assert.equal(rejectedCreate.status, 403);

  const createdResponse = await fetch(listUrl, {
    method: "POST",
    headers: {
      Cookie: cookie,
      "Content-Type": "application/json",
      "X-CSRF-Token": token
    },
    body: JSON.stringify({ name: "Alex Demo", email: "alex@example.test" })
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();

  const otherSessionCsrf = await fetch(`${baseUrl}/api/auth/csrf`);
  const otherCookie = otherSessionCsrf.headers.get("set-cookie").split(";")[0];
  const otherSessionList = await fetch(listUrl, { headers: { Cookie: otherCookie } });
  assert.deepEqual(await otherSessionList.json(), []);

  const updatedResponse = await fetch(`${listUrl}/${created.id}`, {
    method: "PUT",
    headers: {
      Cookie: cookie,
      "Content-Type": "application/json",
      "X-CSRF-Token": token
    },
    body: JSON.stringify({ name: "Updated Demo", email: "updated@example.test" })
  });
  assert.equal(updatedResponse.status, 200);
  assert.equal((await updatedResponse.json()).name, "Updated Demo");

  const deletedResponse = await fetch(`${listUrl}/${created.id}`, {
    method: "DELETE",
    headers: { Cookie: cookie, "X-CSRF-Token": token }
  });
  assert.equal(deletedResponse.status, 204);
  const finalList = await fetch(listUrl, { headers: { Cookie: cookie } });
  assert.deepEqual(await finalList.json(), []);
});
