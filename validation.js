const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBMISSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateContactPayload(body) {
  if (body.website !== undefined && typeof body.website !== "string") {
    return { error: "Unable to submit this message." };
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const submissionId = typeof body.submissionId === "string" ? body.submissionId.trim() : "";

  if (typeof body.website === "string" && body.website.trim()) {
    return { error: "Unable to submit this message." };
  }
  if (name.length < 2 || name.length > 100) {
    return { error: "Name must be between 2 and 100 characters." };
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (subject.length < 3 || subject.length > 150 || /[\u0000-\u001f\u007f]/.test(subject)) {
    return { error: "Subject must be between 3 and 150 characters and fit on one line." };
  }
  if (message.length < 10 || message.length > 5000) {
    return { error: "Message must be between 10 and 5000 characters." };
  }
  if (!SUBMISSION_ID_PATTERN.test(submissionId)) {
    return { error: "Refresh the page and try submitting again." };
  }

  return { value: { name, email, subject, message, submissionId } };
}

function validateProjectPayload(body) {
  if (
    (body.technologies !== undefined && typeof body.technologies !== "string") ||
    (body.url !== undefined && typeof body.url !== "string")
  ) {
    return { error: "Project technologies and link must be text." };
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const technologies = typeof body.technologies === "string" ? body.technologies.trim() : "";
  const icon = typeof body.icon === "string" ? body.icon.trim() : "";
  const url = typeof body.url === "string" ? body.url.trim() : "";

  if (title.length < 2 || title.length > 100) {
    return { error: "Project title must be between 2 and 100 characters." };
  }
  if (description.length < 10 || description.length > 2000) {
    return { error: "Description must be between 10 and 2000 characters." };
  }
  if (technologies.length > 500) {
    return { error: "Technologies must be 500 characters or fewer." };
  }
  if (!icon || Array.from(icon).length > 12) {
    return { error: "Project icon must contain between 1 and 12 characters." };
  }
  if (url) {
    try {
      const parsedUrl = new URL(url);
      if (!["http:", "https:"].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password) {
        return { error: "Project link must use HTTP or HTTPS." };
      }
    } catch {
      return { error: "Enter a valid project link." };
    }
  }

  return { value: { title, description, technologies, icon, url: url || null } };
}

function validateStudentProfilePayload(body) {
  const fullName = typeof body.fullname === "string" ? body.fullname.trim() : "";
  const studentId = typeof body.student_id === "string" ? body.student_id.trim() : "";
  const yearLevel = typeof body.year_level === "number"
    ? body.year_level
    : typeof body.year_level === "string" && /^[1-4]$/.test(body.year_level)
      ? Number(body.year_level)
      : Number.NaN;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (fullName.length < 2 || fullName.length > 120) {
    return { error: "Full name must be between 2 and 120 characters." };
  }
  if (studentId.length < 1 || studentId.length > 40) {
    return { error: "Enter a valid student ID." };
  }
  if (!Number.isInteger(yearLevel) || yearLevel < 1 || yearLevel > 4) {
    return { error: "Choose a valid year level." };
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { error: "Enter a valid email address." };
  }

  return { value: { fullName, studentId, yearLevel, email } };
}

function validateDemoStudentPayload(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (name.length < 2 || name.length > 100) {
    return { error: "Name must be between 2 and 100 characters." };
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { error: "Enter a valid email address." };
  }

  return { value: { name, email } };
}

function parseRecordId(rawId) {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

module.exports = {
  validateContactPayload,
  validateProjectPayload,
  validateStudentProfilePayload,
  validateDemoStudentPayload,
  parseRecordId
};
