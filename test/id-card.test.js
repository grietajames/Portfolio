const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("profile card uses the supplied portrait and only existing public identity details", () => {
  const publicRoot = path.join(__dirname, "..", "public");
  const html = fs.readFileSync(path.join(publicRoot, "id-card.html"), "utf8");
  const css = fs.readFileSync(path.join(publicRoot, "id-card.css"), "utf8");
  const portfolioCss = fs.readFileSync(path.join(publicRoot, "styles.css"), "utf8");
  const script = fs.readFileSync(path.join(publicRoot, "id-card.js"), "utf8");
  const portraitPath = path.join(publicRoot, "images", "profile-card-portrait.png");

  assert.match(html, /James Young<br><em>G\. Ellio<\/em>/);
  assert.match(html, /Aspiring Software Developer/);
  assert.match(html, /Dalubhasaan ng Lungsod ng San Pablo/);
  assert.match(html, /elliojames01@gmail\.com/);
  assert.match(html, /src="\/images\/profile-card-portrait\.png"/);
  assert.match(html, /NOT AN OFFICIAL INSTITUTIONAL ID/);
  assert.match(html, /data-swing-card/);
  assert.match(html, /aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"/);
  assert.ok(fs.statSync(portraitPath).size > 0, "supplied portrait asset should be present");
  assert.match(css, /@media \(max-width: 420px\)/);
  assert.match(css, /@media print/);
  assert.match(portfolioCss, /touch-action: none/);
  assert.match(script, /pointerdown/);
  assert.match(script, /pointermove/);
  assert.match(script, /pointerup/);
  assert.match(script, /requestAnimationFrame/);
  assert.match(script, /prefers-reduced-motion/);
  assert.match(script, /window\.print\(\)/);

  const portfolioHtml = fs.readFileSync(path.join(publicRoot, "index.html"), "utf8");
  assert.match(portfolioHtml, /href="\/id-card\.html">Profile card<\/a>/);
  assert.match(portfolioHtml, /class="about-portrait-swing swing-card"/);
  assert.match(portfolioHtml, /data-swing-surface="\.about-portrait"/);
  assert.match(portfolioHtml, /src="\/id-card\.js" defer/);
});
