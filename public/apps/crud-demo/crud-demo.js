const studentForm = document.querySelector("#student-form");
const studentList = document.querySelector("#student-list");
const crudStatus = document.querySelector("#crud-status");
const emptyState = document.querySelector("#empty-state");
const saveButton = document.querySelector("#save-button");
const cancelEditButton = document.querySelector("#cancel-edit");
let csrfToken = "";
let editingId = null;

async function request(url, options) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options && options.headers),
      ...(options && options.method !== "GET" ? { "X-CSRF-Token": csrfToken } : {})
    }
  });
  if (response.status === 204) {
    return null;
  }

  const result = await response.json();
  if (!response.ok) {
    if (response.status === 503) {
      throw new Error("The CRUD backend is unavailable. Configure the Vercel MySQL environment and run database/demo-crud.sql.");
    }
    throw new Error(result.error || "The request could not be completed.");
  }
  return result;
}

function showStatus(message, isError) {
  crudStatus.textContent = message;
  crudStatus.classList.toggle("error", Boolean(isError));
}

function resetForm() {
  studentForm.reset();
  editingId = null;
  saveButton.textContent = "Save record";
  cancelEditButton.hidden = true;
  document.querySelector("#form-title").textContent = "Add a student";
}

function renderStudents(students) {
  studentList.replaceChildren();
  emptyState.hidden = students.length > 0;

  for (const student of students) {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    const emailCell = document.createElement("td");
    const actionCell = document.createElement("td");
    const editButton = document.createElement("button");
    const deleteButton = document.createElement("button");

    nameCell.textContent = student.name;
    emailCell.textContent = student.email;
    editButton.type = "button";
    editButton.className = "secondary";
    editButton.dataset.action = "edit";
    editButton.dataset.id = String(student.id);
    editButton.textContent = "Edit";
    deleteButton.type = "button";
    deleteButton.className = "danger";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = String(student.id);
    deleteButton.textContent = "Delete";
    actionCell.append(editButton, document.createTextNode(" "), deleteButton);
    row.append(nameCell, emailCell, actionCell);
    studentList.append(row);
  }
}

async function loadStudents() {
  const students = await request("/api/apps/crud-demo/students", { method: "GET" });
  renderStudents(students);
}

async function initialize() {
  try {
    const csrf = await request("/api/auth/csrf", { method: "GET" });
    csrfToken = csrf.token;
    await loadStudents();
    showStatus("", false);
  } catch (error) {
    showStatus(error.message, true);
  }
}

studentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(studentForm));
  const url = editingId
    ? `/api/apps/crud-demo/students/${encodeURIComponent(editingId)}`
    : "/api/apps/crud-demo/students";
  const method = editingId ? "PUT" : "POST";
  saveButton.disabled = true;

  try {
    await request(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    resetForm();
    await loadStudents();
    showStatus("Record saved.", false);
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    saveButton.disabled = false;
  }
});

studentList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }
  const row = button.closest("tr");
  const id = button.dataset.id;

  if (button.dataset.action === "edit") {
    const cells = row.querySelectorAll("td");
    document.querySelector("#student-name").value = cells[0].textContent;
    document.querySelector("#student-email").value = cells[1].textContent;
    editingId = id;
    saveButton.textContent = "Update record";
    cancelEditButton.hidden = false;
    document.querySelector("#form-title").textContent = "Edit a student";
    document.querySelector("#student-name").focus();
    return;
  }

  if (button.dataset.action === "delete" && window.confirm("Delete this demo record?")) {
    button.disabled = true;
    try {
      await request(`/api/apps/crud-demo/students/${encodeURIComponent(id)}`, { method: "DELETE" });
      await loadStudents();
      showStatus("Record deleted.", false);
    } catch (error) {
      showStatus(error.message, true);
      button.disabled = false;
    }
  }
});

cancelEditButton.addEventListener("click", resetForm);
initialize();
