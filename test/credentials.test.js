const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const publicRoot = path.join(__dirname, "..", "public");
const credentials = JSON.parse(fs.readFileSync(path.join(publicRoot, "credentials.json"), "utf8"));

test("Cisco credentials list only the three earned courses and includes local assets", () => {
  const expectedTitles = [
    "Computer Hardware Basics",
    "Digital Awareness",
    "Introduction to Cybersecurity"
  ];
  assert.deepEqual(credentials.map((credential) => credential.title).sort(), expectedTitles);
  assert.equal(new Set(credentials.map((credential) => credential.title)).size, credentials.length);

  credentials.forEach((credential) => {
    assert.equal(credential.issuer, "Cisco Networking Academy");
    assert.match(credential.issuedDate, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(credential.description);
    assert.ok(credential.skills.length > 0);
    assert.match(credential.verificationUrl, /^https:\/\/www\.credly\.com\/badges\/[a-f0-9-]+$/);

    [credential.badgeImage, credential.certificateFile].forEach((assetPath) => {
      const localPath = path.join(publicRoot, assetPath.replace(/^\//, ""));
      assert.ok(fs.statSync(localPath).size > 0, `${assetPath} should exist and be non-empty`);
    });
  });
});
