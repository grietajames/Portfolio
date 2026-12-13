const loginPanel = document.querySelector("#login-panel");
const loginForm = document.querySelector("#login-form");
const loginStatus = document.querySelector("#login-status");
const dashboard = document.querySelector("#dashboard");
const adminIdentity = document.querySelector("#admin-identity");
const projectForm = document.querySelector("#project-form");
const projectFormStatus = document.querySelector("#project-form-status");
const projectsStatus = document.querySelector("#projects-status");
const projectList = document.querySelector("#admin-project-list");
const messagesStatus = document.querySelector("#messages-status");
const messageList = document.querySelector("#message-list");
let csrfToken = "";
let editingProjectId = null;

async function request(url, options) {
  const requestOptions = { credentials: "same-origin", ...options };
  const method = (requestOptions.method || "GET").toUpperCase();
  requestOptions.headers = { ...(requestOptions.headers || {}) };
  if (!["GET", "HEAD"].includes(method)) {
    requestOptions.headers["X-CSRF-Token"] = csrfToken;
  }
  if (requestOptions.body && typeof requestOptions.body !== "string") {
    requestOptions.headers["Content-Type"] = "application/json";
    requestOptions.body = JSON.stringify(requestOptions.body);
  }

  const response = await fetch(url, requestOptions);
  if (response.status === 204) {
    return null;
  }
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "The request could not be completed.");
  }
  return result;
}

async function refreshCsrfToken() {
  const result = await request("/api/auth/csrf");
  csrfToken = result.token;
}

function showStatus(element, message, isError) {
  element.textContent = message;
  element.dataset.state = isError ? "error" : "";
}

function setAuthenticated(isAuthenticated, email) {
  loginPanel.hidden = isAuthenticated;
  dashboard.hidden = !isAuthenticated;
  if (isAuthenticated) {
    adminIdentity.textContent = `Signed in as ${email}`;
  }
}

function makeProjectRecord(project) {
  const card = document.createElement("article");
  card.className = "record-card";
  card.dataset.projectId = project.id;

  const header = document.createElement("div");
  header.className = "record-header";
  const heading = document.createElement("div");
  heading.className = "record-title";
  const icon = document.createElement("span");
  icon.className = "record-icon";
  icon.textContent = project.icon || "NEW";
  const title = document.createElement("h3");
  title.textContent = project.title;
  heading.append(icon, title);

  const actions = document.createElement("div");
  actions.className = "record-actions";
  const editButton = document.createElement("button");
  editButton.className = "button button-quiet";
  editButton.type = "button";
  editButton.dataset.action = "edit-project";
  editButton.textContent = "Edit";
  const deleteButton = document.createElement("button");
  deleteButton.className = "button button-quiet";
  deleteButton.type = "button";
  deleteButton.dataset.action = "delete-project";
  deleteButton.textContent = "Delete";
  actions.append(editButton, deleteButton);
  header.append(heading, actions);

  const description = document.createElement("p");
  description.className = "record-copy";
  description.textContent = project.description;
  const technologies = document.createElement("p");
  technologies.className = "record-tech";
  technologies.textContent = project.technologies || "Technologies not specified";
  card.append(header, description, technologies);

  if (project.url) {
    const url = document.createElement("a");
    url.className = "record-tech";
    url.href = project.url;
    url.target = "_blank";
    url.rel = "noopener noreferrer";
    url.textContent = project.url;
    card.append(url);
  }
  return card;
}

async function loadProjects() {
  showStatus(projectsStatus, "Loading projects…", false);
  const projects = await request("/api/admin/projects");
  projectList.replaceChildren(...projects.map(makeProjectRecord));
  showStatus(projectsStatus, projects.length ? "" : "No projects yet. Add your first project above.", false);
}

function makeMessageRecord(message) {
  const card = document.createElement("article");
  card.className = "message-card";
  card.dataset.messageId = message.id;

  const header = document.createElement("div");
  header.className = "message-header";
  const sender = document.createElement("div");
  const name = document.createElement("span");
  name.className = "message-sender";
  name.textContent = message.name;
  const email = document.createElement("a");
  email.className = "message-email";
  email.href = `mailto:${message.email}`;
  email.textContent = message.email;
  sender.append(name, email);

  const date = document.createElement("time");
  date.className = "message-meta";
  const createdAt = new Date(message.created_at);
  if (!Number.isNaN(createdAt.getTime())) {
    date.dateTime = createdAt.toISOString();
    date.textContent = createdAt.toLocaleString();
  } else {
    date.textContent = "Date unavailable";
  }
  header.append(sender, date);

  const subject = document.createElement("h3");
  subject.className = "message-subject";
  subject.textContent = message.subject;
  const copy = document.createElement("p");
  copy.className = "message-copy";
  copy.textContent = message.message;
  const bottom = document.createElement("div");
  bottom.className = "message-bottom";
  const delivery = document.createElement("span");
  delivery.className = "delivery-status";
  delivery.textContent = `Email ${String(message.email_status).replaceAll("_", " ")}`;
  const deleteButton = document.createElement("button");
  deleteButton.className = "button button-quiet";
  deleteButton.type = "button";
  deleteButton.dataset.action = "delete-message";
  deleteButton.textContent = "Delete message";
  bottom.append(delivery, deleteButton);
  card.append(header, subject, copy, bottom);
  return card;
}

async function loadMessages() {
  showStatus(messagesStatus, "Loading messages…", false);
  const messages = await request("/api/admin/messages");
  messageList.replaceChildren(...messages.map(makeMessageRecord));
  showStatus(messagesStatus, messages.length ? "" : "No messages received yet.", false);
}

async function loadDashboard() {
  try {
    await Promise.all([loadProjects(), loadMessages()]);
  } catch (error) {
    showStatus(projectsStatus, error.message, true);
    showStatus(messagesStatus, error.message, true);
  }
}

function resetProjectForm() {
  editingProjectId = null;
  projectForm.reset();
  projectForm.elements.namedItem("icon").value = "NEW";
  projectForm.hidden = true;
  showStatus(projectFormStatus, "", false);
}

async function initialize() {
  try {
    await refreshCsrfToken();
    const user = await request("/api/auth/me");
    setAuthenticated(user.authenticated, user.email);
    if (user.authenticated) {
      await loadDashboard();
    }
  } catch (error) {
    showStatus(loginStatus, error.message, true);
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!loginForm.reportValidity()) {
    return;
  }
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  showStatus(loginStatus, "Signing in…", false);
  try {
    const formData = new FormData(loginForm);
    await request("/api/auth/login", {
      method: "POST",
      body: Object.fromEntries(formData.entries())
    });
    await refreshCsrfToken();
    const user = await request("/api/auth/me");
    setAuthenticated(user.authenticated, user.email);
    loginForm.reset();
    await loadDashboard();
  } catch (error) {
    showStatus(loginStatus, error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  try {
    await request("/api/auth/logout", { method: "POST" });
    csrfToken = "";
    setAuthenticated(false, "");
    await refreshCsrfToken();
    showStatus(loginStatus, "You have signed out.", false);
  } catch (error) {
    showStatus(projectsStatus, error.message, true);
  }
});

document.querySelector("#new-project-button").addEventListener("click", () => {
  resetProjectForm();
  projectForm.hidden = false;
  projectForm.elements.namedItem("title").focus();
});

document.querySelector("#cancel-project-button").addEventListener("click", resetProjectForm);

projectForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!projectForm.reportValidity()) {
    return;
  }
  const formData = new FormData(projectForm);
  const project = Object.fromEntries(formData.entries());
  const submitButton = projectForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  showStatus(projectFormStatus, "Saving project…", false);
  try {
    await request(
      editingProjectId ? `/api/admin/projects/${editingProjectId}` : "/api/admin/projects",
      { method: editingProjectId ? "PUT" : "POST", body: project }
    );
    resetProjectForm();
    await loadProjects();
  } catch (error) {
    showStatus(projectFormStatus, error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

projectList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  const card = button && button.closest("[data-project-id]");
  if (!button || !card) {
    return;
  }
  const projectId = card.dataset.projectId;

  if (button.dataset.action === "edit-project") {
    try {
      const projects = await request("/api/admin/projects");
      const project = projects.find((item) => String(item.id) === projectId);
      if (!project) {
        throw new Error("Project not found. Refresh and try again.");
      }
      editingProjectId = project.id;
      projectForm.elements.namedItem("title").value = project.title;
      projectForm.elements.namedItem("icon").value = project.icon || "NEW";
      projectForm.elements.namedItem("technologies").value = project.technologies || "";
      projectForm.elements.namedItem("url").value = project.url || "";
      projectForm.elements.namedItem("description").value = project.description;
      projectForm.hidden = false;
      showStatus(projectFormStatus, "Editing project.", false);
      projectForm.elements.namedItem("title").focus();
    } catch (error) {
      showStatus(projectsStatus, error.message, true);
    }
    return;
  }

  if (button.dataset.action === "delete-project" && window.confirm("Delete this project from your portfolio?")) {
    try {
      await request(`/api/admin/projects/${projectId}`, { method: "DELETE" });
      await loadProjects();
    } catch (error) {
      showStatus(projectsStatus, error.message, true);
    }
  }
});

messageList.addEventListener("click", async (event) => {
  const button = event.target.closest('button[data-action="delete-message"]');
  const card = button && button.closest("[data-message-id]");
  if (!button || !card || !window.confirm("Delete this contact message?")) {
    return;
  }
  try {
    await request(`/api/admin/messages/${card.dataset.messageId}`, { method: "DELETE" });
    await loadMessages();
  } catch (error) {
    showStatus(messagesStatus, error.message, true);
  }
});

initialize();
