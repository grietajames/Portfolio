const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseRecordId,
  validateContactPayload,
  validateProjectPayload,
  validateDemoStudentPayload,
  validateStudentProfilePayload
} = require("../validation");

test("contact messages are trimmed and validated", () => {
  const result = validateContactPayload({
    name: "  James Ellio ",
    email: " JAMES@example.com ",
    subject: "  Portfolio inquiry ",
    message: "  I would like to discuss a project. ",
    submissionId: "123e4567-e89b-42d3-a456-426614174000"
  });

  assert.deepEqual(result.value, {
    name: "James Ellio",
    email: "james@example.com",
    subject: "Portfolio inquiry",
    message: "I would like to discuss a project.",
    submissionId: "123e4567-e89b-42d3-a456-426614174000"
  });
});

test("contact form rejects invalid email and honeypot submissions", () => {
  assert.match(validateContactPayload({
    name: "A Visitor",
    email: "not-an-email",
    subject: "Project question",
    message: "This message is long enough.",
    submissionId: "123e4567-e89b-42d3-a456-426614174000"
  }).error, /email/i);
  assert.match(validateContactPayload({
    name: "A Visitor",
    email: "visitor@example.com",
    subject: "Project question",
    message: "This message is long enough.",
    website: "spam"
  }).error, /unable/i);
  assert.match(validateContactPayload({
    name: "A Visitor",
    email: "visitor@example.com",
    subject: "Bad\nSubject",
    message: "This message is long enough.",
    submissionId: "123e4567-e89b-42d3-a456-426614174000"
  }).error, /subject/i);
  assert.match(validateContactPayload({
    name: "A Visitor",
    email: "visitor@example.com",
    subject: "No",
    message: "This message is long enough.",
    submissionId: "123e4567-e89b-42d3-a456-426614174000"
  }).error, /subject/i);
  assert.match(validateContactPayload({
    name: "A Visitor",
    email: "visitor@example.com",
    subject: "Project question",
    message: "This message is long enough.",
    submissionId: "not-a-uuid"
  }).error, /refresh/i);
});

test("project links must use http or https", () => {
  const base = { title: "Demo Project", description: "A sufficiently long project description.", icon: "💻" };
  assert.ok(validateProjectPayload({ ...base, url: "javascript:alert(1)" }).error);
  assert.ok(validateProjectPayload({ ...base, url: "https://user:pass@example.com" }).error);
  assert.ok(validateProjectPayload({ ...base, technologies: ["PHP"] }).error);
  assert.equal(validateProjectPayload({ ...base, url: "https://example.com" }).value.url, "https://example.com");
});

test("record IDs must be positive safe integers", () => {
  assert.equal(parseRecordId("12"), 12);
  assert.equal(parseRecordId("0"), null);
  assert.equal(parseRecordId("1 OR 1=1"), null);
});

test("student profile submissions are validated and normalized without being stored", () => {
  const result = validateStudentProfilePayload({
    fullname: "  Alex Demo ",
    student_id: "  DEMO-01 ",
    year_level: "2",
    email: " ALEX@EXAMPLE.TEST "
  });
  assert.deepEqual(result.value, {
    fullName: "Alex Demo",
    studentId: "DEMO-01",
    yearLevel: 2,
    email: "alex@example.test"
  });
  assert.match(validateStudentProfilePayload({
    fullname: "Alex Demo",
    student_id: "DEMO-01",
    year_level: "5",
    email: "alex@example.test"
  }).error, /year level/i);
  assert.match(validateStudentProfilePayload({
    fullname: "Alex Demo",
    student_id: "DEMO-01",
    year_level: true,
    email: "alex@example.test"
  }).error, /year level/i);
});

test("CRUD demo records reject invalid names and emails", () => {
  assert.deepEqual(validateDemoStudentPayload({
    name: "  Alex Demo ",
    email: " ALEX@EXAMPLE.TEST "
  }).value, {
    name: "Alex Demo",
    email: "alex@example.test"
  });
  assert.match(validateDemoStudentPayload({
    name: "A",
    email: "not-an-email"
  }).error, /name/i);
});
