const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
const themeButton = document.querySelector(".theme-toggle");
const siteHeader = document.querySelector(".site-header");
const projectList = document.querySelector("#project-list");
const projectStatus = document.querySelector("#project-status");
const credentialGrid = document.querySelector("#credential-grid");
const credentialStatus = document.querySelector("#credential-status");
const credentialPreview = document.querySelector("#credential-preview");
const credentialPreviewIssuer = document.querySelector("#credential-preview-issuer");
const credentialPreviewTitle = document.querySelector("#credential-preview-title");
const credentialPreviewDate = document.querySelector("#credential-preview-date");
const credentialPreviewDescription = document.querySelector("#credential-preview-description");
const credentialPreviewImage = document.querySelector("#credential-preview-image");
const credentialPreviewDocument = document.querySelector("#credential-preview-document");
const credentialPreviewPdf = document.querySelector("#credential-preview-pdf");
const credentialPreviewVerify = document.querySelector("#credential-preview-verify");
const credentialPreviewClose = document.querySelector("#credential-preview-close");
const imageLightbox = document.querySelector("#image-lightbox");
const imageLightboxTitle = document.querySelector("#image-lightbox-title");
const imageLightboxImage = document.querySelector("#image-lightbox-image");
const imageLightboxDescription = document.querySelector("#image-lightbox-description");
const imageLightboxClose = document.querySelector("#image-lightbox-close");
const contactForm = document.querySelector("#contact-form");
const contactStatus = document.querySelector("#contact-status");

let contactSubmitting = false;
let pendingContactSubmission = null;
let hasThemePreference = false;
const systemThemeQuery = window.matchMedia("(prefers-color-scheme: light)");

const GITHUB_REPO_URL = "https://github.com/grietajames/Portfolio";

const fallbackProjects = [
  {
    title: "Academic Records Database System",
    description: "A cross-platform capstone project focused on secure academic records management and an optimized automatic archiving algorithm for Talisay Integrated School.",
    technologies: "Database Systems, Quality Assurance",
    icon: "ACAD",
    url: null
  },
  {
    title: "Simple CRUD Demo",
    description: "A session-isolated MySQL and Express web application demonstrating Create, Read, Update, and Delete operations with CSRF protection and input validation.",
    technologies: "PHP, Node.js, Express, MySQL",
    icon: "CRUD",
    url: "/apps/crud-demo/"
  },
  {
    title: "Student Profile System",
    description: "An interactive student profile form that validates submitted fields via a server API and renders a live structured confirmation card.",
    technologies: "HTML, CSS, JavaScript, Node.js",
    icon: "STU",
    url: "/apps/student-profile/"
  },
  {
    title: "Student Enrollment System",
    description: "A clean enrollment dashboard interface displaying student records, course catalogs, and enrollment status metrics.",
    technologies: "HTML, CSS, UI Design",
    icon: "ENRL",
    url: "/apps/student-management/"
  },
  {
    title: "Online Shopping System",
    description: "A retail operations dashboard concept featuring sections for products, categories, suppliers, orders, sales trends, and customer reviews.",
    technologies: "Firebase, Web App",
    icon: "SHOP",
    url: "https://onlineshopping-git-master-chinees-projects-9f093cc0.vercel.app/"
  },
  {
    title: "Firebase CRUD Demo",
    description: "A cloud database application demonstrating real-time Create, Read, Update, and Delete workflows using Firebase.",
    technologies: "Firebase, JavaScript",
    icon: "FIRE",
    url: null
  }
];

function createContactSubmissionId() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/* Mobile Navigation */
function setMenuOpen(isOpen) {
  if (!menuButton || !navigation) {
    return;
  }
  menuButton.setAttribute("aria-expanded", String(isOpen));
  navigation.classList.toggle("is-open", isOpen);
}

if (menuButton && navigation) {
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

  document.addEventListener("click", (event) => {
    if (
      menuButton.getAttribute("aria-expanded") === "true" &&
      !navigation.contains(event.target) &&
      !menuButton.contains(event.target)
    ) {
      setMenuOpen(false);
    }
  });
}

/* Theme Management */
function applyTheme(theme) {
  const isLight = theme === "light";
  const resolved = isLight ? "light" : "dark";
  document.documentElement.dataset.theme = resolved;
  document.body.dataset.theme = resolved;

  if (themeButton) {
    themeButton.setAttribute("aria-pressed", String(isLight));
    themeButton.setAttribute("aria-label", `Switch to ${isLight ? "dark" : "light"} theme`);
    const label = themeButton.querySelector(".theme-label");
    if (label) {
      label.textContent = isLight ? "Light" : "Dark";
    }
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.content = isLight ? "#fafafa" : "#09090b";
  }
}

if (themeButton) {
  themeButton.addEventListener("click", () => {
    const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    hasThemePreference = true;
    try {
      localStorage.setItem("portfolio-theme", nextTheme);
    } catch {
      // Ignore storage errors when private mode disables localStorage.
    }
  });
}

try {
  const savedTheme = localStorage.getItem("portfolio-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    hasThemePreference = true;
    applyTheme(savedTheme);
  } else {
    applyTheme(systemThemeQuery.matches ? "light" : "dark");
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
} else if (typeof systemThemeQuery.addListener === "function") {
  systemThemeQuery.addListener(handleSystemThemeChange);
}

/* Header Scroll State */
function updateHeaderScroll() {
  if (!siteHeader) {
    return;
  }
  if (window.scrollY > 20) {
    siteHeader.classList.add("is-scrolled");
  } else {
    siteHeader.classList.remove("is-scrolled");
  }
}

window.addEventListener("scroll", updateHeaderScroll, { passive: true });
updateHeaderScroll();

/* Scroll Reveal Animations */
function initScrollReveal() {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -80px 0px",
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll(".section-reveal, .card-reveal").forEach((el) => {
    observer.observe(el);
  });
}

initScrollReveal();
function initActiveNavigation() {
  if (!navigation) {
    return;
  }
  const links = Array.from(navigation.querySelectorAll('a[href^="#"]'));
  const targets = links
    .map((link) => {
      const id = link.getAttribute("href").slice(1);
      const element = document.getElementById(id);
      return element ? { link, element, id } : null;
    })
    .filter(Boolean);

  if (!targets.length) {
    return;
  }

  const updateActiveLink = () => {
    const scrollBottom = window.scrollY + window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;
    let activeId = targets[0].id;

    if (scrollBottom >= docHeight - 24) {
      activeId = targets[targets.length - 1].id;
    } else {
      const marker = window.scrollY + 140;
      for (const target of targets) {
        if (target.element.offsetTop <= marker) {
          activeId = target.id;
        }
      }
    }

    links.forEach((link) => {
      if (link.getAttribute("href") === `#${activeId}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  window.addEventListener("scroll", updateActiveLink, { passive: true });
  window.addEventListener("resize", updateActiveLink, { passive: true });
  updateActiveLink();
}

/* Project Visual Previews */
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

function buildUiPreview(project) {
  const wrapper = document.createElement("div");
  wrapper.className = "ui-preview";
  wrapper.setAttribute("aria-hidden", "true");

  const bar = document.createElement("div");
  bar.className = "ui-preview-bar";
  const dots = document.createElement("div");
  dots.className = "ui-preview-dots";
  dots.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));
  const barLabel = document.createElement("span");
  barLabel.textContent = project.url && project.url.startsWith("/") ? project.url : (project.icon || "APP");
  bar.append(dots, barLabel);

  const body = document.createElement("div");
  body.className = "ui-preview-body";

  const icon = (project.icon || "").toUpperCase();
  if (icon === "ENRL" || icon === "SHOP") {
    const stats = document.createElement("div");
    stats.className = "ui-preview-stats";
    const items = icon === "ENRL"
      ? [["Students", "3"], ["Courses", "4"], ["Active", "5"]]
      : [["Catalog", "Products"], ["Orders", "Live"], ["Status", "Synced"]];
    items.forEach(([label, value]) => {
      const stat = document.createElement("div");
      stat.className = "ui-preview-stat";
      const l = document.createElement("span");
      l.textContent = label;
      const v = document.createElement("strong");
      v.textContent = value;
      stat.append(l, v);
      stats.append(stat);
    });
    const row = document.createElement("div");
    row.className = "ui-preview-row";
    const rowText = document.createElement("span");
    rowText.textContent = icon === "ENRL" ? "WEB101 · Web Development" : "Dashboard · Inventory & Sales";
    const rowPill = document.createElement("span");
    rowPill.className = "ui-preview-pill";
    rowPill.textContent = "Preview";
    row.append(rowText, rowPill);
    body.append(stats, row);
  } else if (icon === "STU") {
    const rows = [
      ["Full Name", "Validated"],
      ["Student ID", "Formatted"],
      ["Year Level", "1st – 4th Year"]
    ];
    rows.forEach(([field, badge]) => {
      const row = document.createElement("div");
      row.className = "ui-preview-row";
      const f = document.createElement("span");
      f.textContent = field;
      const b = document.createElement("span");
      b.className = "ui-preview-pill";
      b.textContent = badge;
      row.append(f, b);
      body.append(row);
    });
  } else {
    const rows = [
      [icon === "FIRE" ? "Firebase Collection" : "MySQL Session Store", "CREATE"],
      ["Structured Records", "READ / UPDATE"],
      ["CSRF & Validation", "DELETE"]
    ];
    rows.forEach(([label, method]) => {
      const row = document.createElement("div");
      row.className = "ui-preview-row";
      const l = document.createElement("span");
      l.textContent = label;
      const m = document.createElement("span");
      m.className = "ui-preview-pill";
      m.textContent = method;
      row.append(l, m);
      body.append(row);
    });
  }

  wrapper.append(bar, body);
  return wrapper;
}

function openImageLightbox(src, title, description) {
  if (!imageLightbox || !src) {
    return;
  }
  imageLightboxTitle.textContent = title || "Project Preview";
  imageLightboxDescription.textContent = description || "";
  imageLightboxImage.src = src;
  imageLightboxImage.alt = description || title || "Project preview";
  imageLightbox.showModal();
}

function createProjectCard(project, index) {
  const card = document.createElement("article");
  card.className = "project-card card-reveal";

  const visual = document.createElement("div");
  visual.className = "project-visual";

  if ((project.icon || "").toUpperCase() === "ACAD" || /academic records/i.test(project.title)) {
    const photoBtn = document.createElement("button");
    photoBtn.type = "button";
    photoBtn.className = "project-photo-button";
    photoBtn.setAttribute("aria-label", `Enlarge ${project.title} capstone presentation photo`);

    const img = document.createElement("img");
    img.src = "/images/journey/team-sb-capstone.jpg";
    img.alt = "Team SB presenting the Academic Records Database System capstone project.";
    img.width = 2048;
    img.height = 1542;
    img.loading = "lazy";
    img.decoding = "async";

    const badge = document.createElement("span");
    badge.className = "project-photo-badge";
    badge.textContent = "View Photo ↗";

    photoBtn.append(img, badge);
    photoBtn.addEventListener("click", () => {
      openImageLightbox(
        "/images/journey/team-sb-capstone.jpg",
        project.title,
        "Team SB during the Academic Records Database System capstone presentation for Talisay Integrated School."
      );
    });
    visual.append(photoBtn);
  } else {
    visual.append(buildUiPreview(project));
  }

  const body = document.createElement("div");
  body.className = "project-body";

  const kicker = document.createElement("p");
  kicker.className = "project-kicker";
  kicker.textContent = `Project ${String(index + 1).padStart(2, "0")}`;

  const title = document.createElement("h3");
  title.textContent = project.title;

  const description = document.createElement("p");
  description.className = "project-description";
  description.textContent = project.description;

  const technologies = document.createElement("div");
  technologies.className = "project-meta";
  technologies.setAttribute("aria-label", "Technologies used");

  const techList = (project.technologies || "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item && item.toLowerCase() !== "stack not specified");

  if (techList.length) {
    techList.forEach((tech) => {
      const tag = document.createElement("span");
      tag.className = "project-tech";
      tag.textContent = tech;
      technologies.append(tag);
    });
  } else {
    const tag = document.createElement("span");
    tag.className = "project-tech";
    tag.textContent = index === 0 ? "Academic Capstone" : "Coursework";
    technologies.append(tag);
  }

  const footer = document.createElement("div");
  footer.className = "project-card-footer";

  const hasValidDemo = canOpenProjectUrl(project.url);
  if (hasValidDemo) {
    const demoLink = document.createElement("a");
    demoLink.className = "project-link";
    demoLink.href = project.url;
    demoLink.target = "_blank";
    demoLink.rel = "noopener noreferrer";
    demoLink.textContent = "Live Demo ↗";
    footer.append(demoLink);
  }

  if (project.url && project.url.startsWith("/apps/")) {
    const repoLink = document.createElement("a");
    repoLink.className = "project-link";
    repoLink.href = GITHUB_REPO_URL;
    repoLink.target = "_blank";
    repoLink.rel = "noopener noreferrer";
    repoLink.textContent = "GitHub ↗";
    footer.append(repoLink);
  } else if (!hasValidDemo) {
    const note = document.createElement("span");
    note.className = "project-unavailable";
    note.textContent = index === 0 ? "Academic Capstone · Team SB" : "Coursework Build";
    footer.append(note);
  }

  body.append(kicker, title, description, technologies, footer);
  card.append(visual, body);
  return card;
}

async function loadProjects() {
  if (!projectList || !projectStatus) {
    return;
  }
  try {
    const response = await fetch("/api/projects");
    if (!response.ok) {
      throw new Error("Live project endpoint returned non-OK status.");
    }
    const projects = await response.json();
    if (!Array.isArray(projects) || projects.length === 0) {
      throw new Error("Project list is empty or invalid.");
    }
    const cards = projects.map((project, index) => {
      const card = createProjectCard(project, index);
      card.style.animationDelay = `${index * 80}ms`;
      card.style.animation = "fadeInUp 600ms var(--ease) both";
      return card;
    });
    projectList.replaceChildren(...cards);
    projectStatus.textContent = "";
  } catch {
    const cards = fallbackProjects.map((project, index) => {
      const card = createProjectCard(project, index);
      card.style.animationDelay = `${index * 80}ms`;
      card.style.animation = "fadeInUp 600ms var(--ease) both";
      return card;
    });
    projectList.replaceChildren(...cards);
    projectStatus.textContent = "";
  }
}

/* Certifications */
function formatCredentialDate(date) {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return date;
  }
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  }).format(parsed);
}

function openCredentialModal(credential) {
  if (!credentialPreview) {
    return;
  }
  credentialPreviewIssuer.textContent = credential.issuer;
  credentialPreviewTitle.textContent = credential.title;
  credentialPreviewDate.textContent = `Completed ${formatCredentialDate(credential.issuedDate)}`;
  credentialPreviewDescription.textContent = credential.description;
  credentialPreviewImage.src = credential.badgeImage;
  credentialPreviewImage.alt = `${credential.title} badge from ${credential.issuer}`;
  credentialPreviewDocument.title = `${credential.title} certificate PDF`;
  credentialPreviewDocument.src = `${credential.certificateFile}#toolbar=0&navpanes=0`;
  credentialPreviewPdf.href = credential.certificateFile;

  if (credential.verificationUrl) {
    credentialPreviewVerify.hidden = false;
    credentialPreviewVerify.href = credential.verificationUrl;
  } else {
    credentialPreviewVerify.hidden = true;
    credentialPreviewVerify.removeAttribute("href");
  }

  credentialPreview.showModal();
}

function createCredentialCard(credential) {
  const card = document.createElement("article");
  card.className = "credential-card card-reveal";

  const top = document.createElement("div");
  top.className = "credential-card-top";

  const badgeBtn = document.createElement("button");
  badgeBtn.type = "button";
  badgeBtn.className = "credential-badge-btn";
  badgeBtn.setAttribute("aria-label", `Preview ${credential.title} certificate and badge`);
  badgeBtn.addEventListener("click", () => openCredentialModal(credential));

  const badgeImg = document.createElement("img");
  badgeImg.src = credential.badgeImage;
  badgeImg.alt = `${credential.title} digital badge`;
  badgeImg.width = 68;
  badgeImg.height = 68;
  badgeImg.loading = "lazy";
  badgeImg.decoding = "async";
  badgeBtn.append(badgeImg);

  const headingGroup = document.createElement("div");
  const issuer = document.createElement("p");
  issuer.className = "credential-issuer";
  issuer.textContent = credential.issuer;

  const title = document.createElement("h3");
  title.textContent = credential.title;
  headingGroup.append(issuer, title);

  top.append(badgeBtn, headingGroup);

  const date = document.createElement("p");
  date.className = "credential-date";
  date.textContent = `Issued ${formatCredentialDate(credential.issuedDate)}`;

  const description = document.createElement("p");
  description.className = "credential-description";
  description.textContent = credential.description;

  const skillsList = document.createElement("ul");
  skillsList.className = "credential-skills";
  skillsList.setAttribute("aria-label", "Skills covered");
  credential.skills.forEach((skill) => {
    const li = document.createElement("li");
    li.textContent = skill;
    skillsList.append(li);
  });

  const actions = document.createElement("div");
  actions.className = "credential-actions";

  const previewButton = document.createElement("button");
  previewButton.type = "button";
  previewButton.className = "credential-preview-trigger";
  previewButton.textContent = "Preview Certificate";
  previewButton.addEventListener("click", () => openCredentialModal(credential));

  const pdfLink = document.createElement("a");
  pdfLink.className = "credential-text-link";
  pdfLink.href = credential.certificateFile;
  pdfLink.target = "_blank";
  pdfLink.rel = "noopener noreferrer";
  pdfLink.textContent = "PDF ↗";

  actions.append(previewButton, pdfLink);

  if (credential.verificationUrl) {
    const verifyLink = document.createElement("a");
    verifyLink.className = "credential-text-link";
    verifyLink.href = credential.verificationUrl;
    verifyLink.target = "_blank";
    verifyLink.rel = "noopener noreferrer";
    verifyLink.textContent = "Verify ↗";
    actions.append(verifyLink);
  }

  card.append(top, date, description, skillsList, actions);
  return card;
}

async function loadCredentials() {
  if (!credentialGrid || !credentialStatus) {
    return;
  }
  try {
    const response = await fetch("/credentials.json");
    if (!response.ok) {
      throw new Error("Could not load certifications.");
    }
    const loadedCredentials = await response.json();
    if (!Array.isArray(loadedCredentials) || !loadedCredentials.length) {
      throw new Error("No certifications found.");
    }
    const validCredentials = loadedCredentials.filter(
      (item) => item && item.title && item.issuer && item.issuedDate && item.badgeImage && item.certificateFile
    );
    if (!validCredentials.length) {
      throw new Error("Certification entries are incomplete.");
    }
    const cards = validCredentials.map((credential, index) => {
      const card = createCredentialCard(credential);
      card.style.animationDelay = `${index * 80}ms`;
      card.style.animation = "fadeInUp 600ms var(--ease) both";
      return card;
    });
    credentialGrid.replaceChildren(...cards);
    credentialStatus.textContent = "";
  } catch (error) {
    credentialStatus.textContent = "Certifications are temporarily unavailable.";
    console.error("Failed to load certifications:", error);
  }
}

if (credentialPreview && credentialPreviewClose) {
  credentialPreviewClose.addEventListener("click", () => credentialPreview.close());
  credentialPreview.addEventListener("click", (event) => {
    if (event.target === credentialPreview) {
      credentialPreview.close();
    }
  });
  credentialPreview.addEventListener("close", () => {
    credentialPreviewDocument.removeAttribute("src");
  });
}

if (imageLightbox && imageLightboxClose) {
  imageLightboxClose.addEventListener("click", () => imageLightbox.close());
  imageLightbox.addEventListener("click", (event) => {
    if (event.target === imageLightbox) {
      imageLightbox.close();
    }
  });
}

/* Contact Form */
if (contactForm && contactStatus) {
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

      let result = {};
      try {
        result = await response.json();
      } catch {
        result = {};
      }

      if (!response.ok) {
        throw new Error(result.error || "Your message could not be sent right now. Please email me directly.");
      }

      contactStatus.textContent = result.message || "Thanks! Your message has been sent.";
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
}

const currentYearEl = document.querySelector("#current-year");
if (currentYearEl) {
  currentYearEl.textContent = new Date().getFullYear();
}

initActiveNavigation();
loadProjects();
loadCredentials();
