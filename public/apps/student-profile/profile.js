const profileForm = document.querySelector("#profile-form");
const profileStatus = document.querySelector("#profile-status");
const profileResult = document.querySelector("#profile-result");
const yearLabels = ["", "1st Year", "2nd Year", "3rd Year", "4th Year"];

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  profileStatus.textContent = "Validating profile…";
  profileStatus.classList.remove("error");

  try {
    const response = await fetch("/api/apps/student-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(profileForm)))
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Profile validation failed.");
    }

    document.querySelector("#result-name").textContent = result.fullName;
    document.querySelector("#result-student-id").textContent = result.studentId;
    document.querySelector("#result-year").textContent = yearLabels[result.yearLevel];
    document.querySelector("#result-email").textContent = result.email;
    document.querySelector("#result-submitted").textContent = new Date(result.submittedAt).toLocaleString();
    profileResult.hidden = false;
    profileStatus.textContent = "Profile validated. No data was saved.";
  } catch (error) {
    profileStatus.textContent = error.message;
    profileStatus.classList.add("error");
  }
});

profileForm.addEventListener("reset", () => {
  profileResult.hidden = true;
  profileStatus.textContent = "";
  profileStatus.classList.remove("error");
});
