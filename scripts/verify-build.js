const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const publicRoot = path.join(root, "public");

const rootHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
const publicHtml = fs.readFileSync(path.join(publicRoot, "index.html"), "utf8");

if (rootHtml !== publicHtml) {
  throw new Error("Build check failed: index.html and public/index.html are out of sync.");
}

const requiredAssets = [
  "styles.css",
  "portfolio.js",
  "credentials.json",
  "profile-image.png",
  "favicon.svg",
  "id-card.html",
  "admin.html"
];

for (const asset of requiredAssets) {
  const fullPath = path.join(publicRoot, asset);
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).size === 0) {
    throw new Error(`Build check failed: missing or empty public/${asset}`);
  }
}

const credentials = JSON.parse(fs.readFileSync(path.join(publicRoot, "credentials.json"), "utf8"));
if (!Array.isArray(credentials) || credentials.length === 0) {
  throw new Error("Build check failed: public/credentials.json must contain credentials.");
}

for (const credential of credentials) {
  for (const fileRef of [credential.badgeImage, credential.certificateFile]) {
    const target = path.join(publicRoot, fileRef.replace(/^\//, ""));
    if (!fs.existsSync(target) || fs.statSync(target).size === 0) {
      throw new Error(`Build check failed: missing credential asset ${fileRef}`);
    }
  }
}

JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
console.log("Production build verification passed: HTML, assets, credentials, and Vercel config are valid.");
