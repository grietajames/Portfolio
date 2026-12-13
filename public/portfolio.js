const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
const themeButton = document.querySelector(".theme-toggle");
const projectList = document.querySelector("#project-list");
const projectStatus = document.querySelector("#project-status");
const credentialShowcase = document.querySelector("#credential-showcase");
const credentialStatus = document.querySelector("#credential-status");
const credentialCounter = document.querySelector("#credential-counter");
const credentialPrevious = document.querySelector("#credential-previous");
const credentialNext = document.querySelector("#credential-next");
const credentialDocument = document.querySelector("#credential-document");
const credentialType = document.querySelector("#credential-type");
const credentialTitle = document.querySelector("#credential-title");
const credentialIssuer = document.querySelector("#credential-issuer");
const credentialDate = document.querySelector("#credential-date");
const credentialDescription = document.querySelector("#credential-description");
const credentialSkills = document.querySelector("#credential-skills");
const credentialBadgePreview = document.querySelector("#credential-badge-preview");
const credentialBadge = document.querySelector("#credential-badge");
const credentialView = document.querySelector("#credential-view");
const credentialVerify = document.querySelector("#credential-verify");
const credentialPagination = document.querySelector("#credential-pagination");
const credentialPreview = document.querySelector("#credential-preview");
const credentialPreviewTitle = document.querySelector("#credential-preview-title");
const credentialPreviewImage = document.querySelector("#credential-preview-image");
const galleryCards = Array.from(document.querySelectorAll(".journey-card"));
const galleryFilters = Array.from(document.querySelectorAll("[data-gallery-filter]"));
const galleryStatus = document.querySelector("#gallery-status");
const imageLightbox = document.querySelector("#image-lightbox");
const imageLightboxTitle = document.querySelector("#image-lightbox-title");
const imageLightboxImage = document.querySelector("#image-lightbox-image");
const imageLightboxDescription = document.querySelector("#image-lightbox-description");
const imageLightboxClose = document.querySelector("#image-lightbox-close");
const contactForm = document.querySelector("#contact-form");
const contactStatus = document.querySelector("#contact-status");
let contactSubmitting = false;
let pendingContactSubmission = null;
const systemThemeQuery = window.matchMedia("(prefers-color-scheme: light)");
const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function createContactSubmissionId() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const fallbackProjects = [
  {
    title: "Academic Records Database System",
    description: "A capstone project focused on secure academic records management and automatic archiving for Talisay Integrated School.",
    technologies: "Stack not specified",
    icon: "ACAD",
    url: null
  },
  {
    title: "Simple CRUD Demo",
    description: "A PHP and MySQL application demonstrating Create, Read, Update, and Delete operations.",
    technologies: "PHP, Node.js, MySQL",
    icon: "CRUD",
    url: "/apps/crud-demo/"
  },
  {
    title: "Student Profile System",
    description: "A profile form that validates sample input and displays a preview without storing it in a database.",
    technologies: "HTML, JavaScript",
    icon: "STU",
    url: "/apps/student-profile/"
  },
  {
    title: "Student Enrollment System",
    description: "A read-only enrollment dashboard preview with fictional student, course, and enrollment records.",
    technologies: "Stack not specified",
    icon: "ENRL",
    url: "/apps/student-management/",
  },
  {
    title: "Online Shopping System",
    description: "A retail operations dashboard concept with sections for products, categories, suppliers, orders, sales trends, and reviews.",
    technologies: "Firebase",
    icon: "SHOP",
    url: "https://onlineshopping-git-master-chinees-projects-9f093cc0.vercel.app/"
  },
  {
    title: "Firebase CRUD Demo",
    description: "A database application demonstrating Create, Read, Update, and Delete operations using Firebase.",
    technologies: "Firebase",
    icon: "FIRE",
    url: null
  }
];

let hasThemePreference = false;
let credentials = [];
let currentCredentialIndex = 0;
let revealObserver;

function setMenuOpen(isOpen) {
  menuButton.setAttribute("aria-expanded", String(isOpen));
  navigation.classList.toggle("is-open", isOpen);
}

menuButton.addEventListener("click", () => {
  setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    setMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuButton.focus();
  }
});

function applyTheme(theme) {
  const isLight = theme === "light";
  document.body.dataset.theme = isLight ? "light" : "dark";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  themeButton.setAttribute("aria-pressed", String(isLight));
  themeButton.setAttribute("aria-label", `Switch to ${isLight ? "dark" : "light"} theme`);
  themeButton.querySelector(".theme-label").textContent = isLight ? "Light" : "Dark";
  themeButton.querySelector(".theme-icon").textContent = isLight ? "◐" : "☼";
  document.querySelector('meta[name="theme-color"]').content = isLight ? "#f2f1ef" : "#070708";
}

themeButton.addEventListener("click", () => {
  const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  hasThemePreference = true;
  try {
    localStorage.setItem("portfolio-theme", nextTheme);
  } catch {
    // Theme switching remains available when browser storage is disabled.
  }
});

try {
  const savedTheme = localStorage.getItem("portfolio-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    hasThemePreference = true;
    applyTheme(savedTheme);
  } else {
    applyTheme("dark");
  }
} catch {
  applyTheme("dark");
}

const handleSystemThemeChange = (event) => {
  if (!hasThemePreference) {
    applyTheme(event.matches ? "light" : "dark");
  }
};
if (typeof systemThemeQuery.addEventListener === "function") {
  systemThemeQuery.addEventListener("change", handleSystemThemeChange);
} else {
  systemThemeQuery.addListener(handleSystemThemeChange);
}

function observeReveals() {
  if (!("IntersectionObserver" in window) || reduceMotionQuery.matches) {
    document.documentElement.classList.remove("reveal-ready");
    document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.documentElement.classList.add("reveal-ready");
  }
  document.querySelectorAll(".reveal:not(.is-visible)").forEach((element) => revealObserver.observe(element));
}

function observeActiveNavigation() {
  if (!("IntersectionObserver" in window)) {
    return;
  }
  const links = Array.from(navigation.querySelectorAll('a[href^="#"]'));
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  const intersectingSections = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        intersectingSections.add(entry.target);
      } else {
        intersectingSections.delete(entry.target);
      }
    });
    const activeSection = Array.from(intersectingSections)
      .sort((first, second) => first.getBoundingClientRect().top - second.getBoundingClientRect().top)[0];
    if (!activeSection) {
      links.forEach((link) => link.removeAttribute("aria-current"));
      return;
    }
    links.forEach((link) => {
      if (link.getAttribute("href") === `#${activeSection.id}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }, { rootMargin: "-28% 0px -62% 0px", threshold: 0 });
  sections.forEach((section) => observer.observe(section));
}

function canOpenProjectUrl(value) {
  if (!value) {
    return false;
  }
  try {
    const targetHost = new URL(value, window.location.origin).hostname;
    const localHosts = ["localhost", "127.0.0.1", "::1"];
    return !localHosts.includes(targetHost) || localHosts.includes(window.location.hostname);
  } catch {
    return false;
  }
}

function createProjectCard(project, index) {
  const card = document.createElement("article");
  const isFeatured = index === 0;
  card.className = `project-card reveal${isFeatured ? " project-card--featured" : ""}`;

  const preview = document.createElement("div");
  preview.className = "project-preview";
  preview.setAttribute("aria-hidden", "true");
  const previewLabel = document.createElement("span");
  previewLabel.className = "project-preview-label";
  previewLabel.textContent = `Project / ${String(index + 1).padStart(2, "0")}`;
  const previewMark = document.createElement("span");
  previewMark.className = "project-preview-mark";
  previewMark.textContent = project.icon || "WEB";
  preview.append(previewLabel, previewMark);

  const title = document.createElement("h3");
  title.textContent = project.title;
  const description = document.createElement("p");
  description.textContent = project.description;
  const technologies = document.createElement("div");
  technologies.className = "project-meta";
  technologies.setAttribute("aria-label", "Technologies used");
  const projectTechnologies = (project.technologies || "")
    .split(",")
    .map((technology) => technology.trim())
    .filter((technology) => technology && technology.toLowerCase() !== "stack not specified");

  if (projectTechnologies.length) {
    projectTechnologies.forEach((technology) => {
      const tag = document.createElement("span");
      tag.className = "project-tech";
      tag.textContent = technology;
      technologies.append(tag);
    });
  } else {
    const tag = document.createElement("span");
    tag.className = "project-tech project-tech--unspecified";
    tag.textContent = "Stack not listed";
    technologies.append(tag);
  }

  const footer = document.createElement("div");
  footer.className = "project-card-footer";
  if (canOpenProjectUrl(project.url)) {
    const link = document.createElement("a");
    link.className = "project-link";
    link.href = project.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `View ${project.title} project`);
    link.textContent = "View demo ↗";
    footer.append(link);
  } else {
    const unavailable = document.createElement("span");
    unavailable.className = "project-unavailable";
    unavailable.textContent = "Demo or source link not provided";
    footer.append(unavailable);
  }

  const details = document.createElement("div");
  details.className = "project-details";
  if (isFeatured) {
    const featuredNote = document.createElement("p");
    featuredNote.className = "project-featured-note";
    featuredNote.textContent = "Featured capstone project";
    details.append(featuredNote);
  }
  details.append(title, description, technologies, footer);
  card.append(preview, details);
  return card;
}

async function loadProjects() {
  try {
    const response = await fetch("/api/projects");
    if (!response.ok) {
      throw new Error("The project list could not be loaded.");
    }
    const projects = await response.json();
    if (!Array.isArray(projects)) {
      throw new Error("The project list response was invalid.");
    }
    projectList.replaceChildren(...projects.map(createProjectCard));
    projectStatus.textContent = projects.length ? "" : "Projects will appear here soon.";
  } catch (error) {
    projectList.replaceChildren(...fallbackProjects.map(createProjectCard));
    projectStatus.textContent = "Showing saved project details; live project data is unavailable.";
    console.warn("Live portfolio projects are unavailable; showing the saved project list.", error);
  }
  observeReveals();
}

function formatCredentialDate(date) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${date}T00:00:00Z`));
}

function selectCredential(index) {
  currentCredentialIndex = (index + credentials.length) % credentials.length;
  const credential = credentials[currentCredentialIndex];
  credentialCounter.textContent = `${String(currentCredentialIndex + 1).padStart(2, "0")} / ${String(credentials.length).padStart(2, "0")} · CISCO NETWORKING ACADEMY`;
  credentialType.textContent = "COURSE / CISCO NETWORKING ACADEMY";
  credentialTitle.textContent = credential.title;
  credentialIssuer.textContent = credential.issuer;
  credentialDate.textContent = `Issued ${formatCredentialDate(credential.issuedDate)}`;
  credentialDescription.textContent = credential.description;
  credentialSkills.replaceChildren(...credential.skills.map((skill) => {
    const item = document.createElement("li");
    item.textContent = skill;
    return item;
  }));
  credentialBadge.src = credential.badgeImage;
  credentialBadge.alt = `${credential.title} digital badge from ${credential.issuer}`;
  credentialBadgePreview.setAttribute("aria-label", `Preview ${credential.title} digital badge`);
  credentialView.href = credential.certificateFile;
  credentialView.setAttribute("aria-label", `View ${credential.title} certificate PDF`);
  credentialVerify.hidden = !credential.verificationUrl;
  if (credential.verificationUrl) {
    credentialVerify.href = credential.verificationUrl;
    credentialVerify.setAttribute("aria-label", `Verify ${credential.title} badge on Credly`);
  } else {
    credentialVerify.removeAttribute("href");
  }
  credentialDocument.title = `${credential.title} certificate preview`;
  credentialDocument.src = `${credential.certificateFile}#toolbar=0&navpanes=0`;
  credentialPreviewTitle.textContent = credential.title;
  credentialPreviewImage.src = credential.badgeImage;
  credentialPreviewImage.alt = `${credential.title} digital badge from ${credential.issuer}`;

  const buttons = credentials.map((item, buttonIndex) => {
    const button = document.createElement("button");
    button.className = "credential-page-button";
    button.type = "button";
    button.textContent = String(buttonIndex + 1).padStart(2, "0");
    button.setAttribute("aria-label", `View ${item.title} certificate`);
    if (buttonIndex === currentCredentialIndex) {
      button.setAttribute("aria-current", "true");
    }
    button.addEventListener("click", () => selectCredential(buttonIndex));
    return button;
  });
  credentialPagination.replaceChildren(...buttons);
}

async function loadCredentials() {
  try {
    const response = await fetch("/credentials.json");
    if (!response.ok) {
      throw new Error("The Cisco credentials could not be loaded.");
    }
    const loadedCredentials = await response.json();
    if (!Array.isArray(loadedCredentials)) {
      throw new Error("The Cisco credentials response was invalid.");
    }
    const titles = loadedCredentials.map((credential) => credential.title);
    if (new Set(titles).size !== titles.length) {
      throw new Error("Duplicate Cisco credentials were found.");
    }
    loadedCredentials.forEach((credential) => {
      if (!credential.title || !credential.issuer || !credential.issuedDate
        || !credential.description || !Array.isArray(credential.skills)
        || !credential.badgeImage || !credential.certificateFile) {
        throw new Error("A Cisco credential is missing required information.");
      }
    });
    credentials = loadedCredentials;
    if (!credentials.length) {
      credentialStatus.textContent = "No earned Cisco credentials are available.";
      return;
    }
    selectCredential(0);
    credentialShowcase.hidden = false;
    credentialStatus.textContent = "";
  } catch (error) {
    credentialStatus.textContent = "Earned Cisco credentials are temporarily unavailable.";
    console.error("Cisco credentials could not be displayed.", error);
  }
}

credentialPrevious.addEventListener("click", () => selectCredential(currentCredentialIndex - 1));
credentialNext.addEventListener("click", () => selectCredential(currentCredentialIndex + 1));
credentialBadgePreview.addEventListener("click", () => credentialPreview.showModal());
document.querySelector(".credential-preview-close").addEventListener("click", () => credentialPreview.close());
credentialPreview.addEventListener("click", (event) => {
  if (event.target === credentialPreview) {
    credentialPreview.close();
  }
});

galleryFilters.forEach((filterButton) => {
  filterButton.addEventListener("click", () => {
    const category = filterButton.dataset.galleryFilter;
    let visibleCount = 0;
    galleryCards.forEach((card) => {
      const categories = card.dataset.categories.split(/\s+/);
      const isVisible = category === "all" || categories.includes(category);
      card.hidden = !isVisible;
      if (isVisible) {
        visibleCount += 1;
      }
    });
    galleryFilters.forEach((button) => {
      button.setAttribute("aria-pressed", String(button === filterButton));
    });
    galleryStatus.textContent = visibleCount
      ? ""
      : "No photos were provided for this category yet. Try another category or view all photos.";
  });
});

document.querySelectorAll("[data-lightbox-image]").forEach((imageButton) => {
  imageButton.addEventListener("click", () => {
    const source = imageButton.dataset.lightboxImage;
    if (!source) {
      return;
    }
    imageLightboxTitle.textContent = imageButton.dataset.lightboxTitle || "Portfolio photograph";
    imageLightboxDescription.textContent = imageButton.dataset.lightboxDescription || "";
    imageLightboxImage.src = source;
    imageLightboxImage.alt = imageButton.dataset.lightboxDescription || imageLightboxTitle.textContent;
    imageLightbox.showModal();
  });
});

imageLightboxClose.addEventListener("click", () => imageLightbox.close());
imageLightbox.addEventListener("click", (event) => {
  if (event.target === imageLightbox) {
    imageLightbox.close();
  }
});

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (contactSubmitting || !contactForm.reportValidity()) {
    return;
  }
  const formData = new FormData(contactForm);
  const submission = Object.fromEntries(formData.entries());
  const fingerprint = JSON.stringify([
    submission.name,
    submission.email,
    submission.subject,
    submission.message
  ]);
  const controls = Array.from(contactForm.elements);
  contactSubmitting = true;
  controls.forEach((control) => { control.disabled = true; });
  contactStatus.textContent = "Sending your message…";
  contactStatus.dataset.state = "";
  try {
    if (!pendingContactSubmission || pendingContactSubmission.fingerprint !== fingerprint) {
      pendingContactSubmission = {
        fingerprint,
        id: createContactSubmissionId()
      };
    }
    submission.submissionId = pendingContactSubmission.id;
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submission)
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Your message could not be sent.");
    }
    contactStatus.textContent = result.message;
    contactStatus.dataset.state = "success";
    contactForm.reset();
    pendingContactSubmission = null;
  } catch (error) {
    contactStatus.textContent = error.message || "Your message could not be sent. Please try again.";
    contactStatus.dataset.state = "error";
  } finally {
    contactSubmitting = false;
    controls.forEach((control) => { control.disabled = false; });
  }
});

function startAmbientAnimation() {
  const canvas = document.querySelector("#ambient-canvas");
  const context = canvas.getContext("2d");
  if (!context || reduceMotionQuery.matches) {
    return;
  }
  let width = 0;
  let height = 0;
  let particles = [];
  let frame = 0;
  const resize = () => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const count = Math.min(42, Math.max(16, Math.round((width * height) / 30000)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.15 + 0.25,
      phase: Math.random() * Math.PI * 2,
      drift: Math.random() * 0.11 + 0.025
    }));
  };
  const draw = () => {
    frame += 1;
    context.clearRect(0, 0, width, height);
    const light = document.body.dataset.theme === "light";
    particles.forEach((particle) => {
      const alpha = (Math.sin(frame * particle.drift + particle.phase) + 1) * 0.13 + 0.08;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = light
        ? `rgba(51, 45, 70, ${alpha * 0.56})`
        : `rgba(226, 218, 255, ${alpha})`;
      context.fill();
    });
    window.requestAnimationFrame(draw);
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });
  window.requestAnimationFrame(draw);
}

function dismissLoader() {
  const loader = document.querySelector("#page-loader");
  window.setTimeout(() => loader.classList.add("is-done"), 180);
}

document.querySelector("#current-year").textContent = new Date().getFullYear();
observeActiveNavigation();
observeReveals();
startAmbientAnimation();
loadProjects();
loadCredentials();
if (document.readyState === "complete") {
  dismissLoader();
} else {
  window.addEventListener("load", dismissLoader, { once: true });
  window.setTimeout(dismissLoader, 1800);
}
