"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const FRONTEND = path.join(ROOT, "frontend");
const DIST = path.join(ROOT, "dist");
const CANONICAL_URL = "https://rasheed-masud.github.io/SE-Project/";

const SCRIPT_FILES = [
  "mock-data.js",
  "api.js",
  "sounds.js",
  "device.js",
  "app.js"
];

function readUtf8(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>~])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

function escapeInlineScript(code) {
  return code.replace(/<\/script/gi, "<\\/script");
}

function buildFaviconDataUri() {
  const svg = readUtf8(path.join(FRONTEND, "favicon.svg"))
    .replace(/\s+/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
  return "data:image/svg+xml;base64," + Buffer.from(svg, "utf8").toString("base64");
}

function buildManifestDataUri(faviconDataUri) {
  const raw = JSON.parse(readUtf8(path.join(FRONTEND, "manifest.json")));
  raw.start_url = CANONICAL_URL;
  raw.scope = CANONICAL_URL;
  raw.icons = [
    {
      src: faviconDataUri,
      sizes: "any",
      type: "image/svg+xml",
      purpose: "any maskable"
    }
  ];
  return "data:application/manifest+json;base64," + Buffer.from(JSON.stringify(raw), "utf8").toString("base64");
}

function buildRedirect404() {
  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="UTF-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
    `  <meta http-equiv="refresh" content="0; url=${CANONICAL_URL}">`,
    `  <link rel="canonical" href="${CANONICAL_URL}">`,
    "  <title>Redirecting…</title>",
    `  <script>window.location.replace(${JSON.stringify(CANONICAL_URL)});</script>`,
    "</head>",
    "<body>",
    `  <p>Redirecting to <a href="${CANONICAL_URL}">${CANONICAL_URL}</a>…</p>`,
    "</body>",
    "</html>",
    ""
  ].join("\n");
}

function main() {
  const faviconDataUri = buildFaviconDataUri();
  const manifestDataUri = buildManifestDataUri(faviconDataUri);
  const css = minifyCss(readUtf8(path.join(FRONTEND, "style.css")));

  const combinedJs = SCRIPT_FILES
    .map((file) => readUtf8(path.join(FRONTEND, file)))
    .join("\n;\n");

  // Validate combined JS parses cleanly before publishing.
  new vm.Script(combinedJs, { filename: "bundle.js" });

  let html = readUtf8(path.join(FRONTEND, "index.html"));

  // Inline favicon and apple-touch-icon.
  html = html
    .replace(
      '<link rel="icon" type="image/svg+xml" href="favicon.svg">',
      `<link rel="icon" type="image/svg+xml" href="${faviconDataUri}">`
    )
    .replace(
      '<link rel="apple-touch-icon" href="favicon.svg">',
      `<link rel="apple-touch-icon" href="${faviconDataUri}">`
    )
    .replace(
      '<link rel="manifest" href="manifest.json">',
      `<link rel="manifest" href="${manifestDataUri}">`
    );

  // Inline CSS.
  const styleTag = '<link rel="stylesheet" href="style.css">';
  if (!html.includes(styleTag)) {
    throw new Error("Expected stylesheet link not found in frontend/index.html");
  }
  html = html.replace(styleTag, `<style>${css}</style>`);

  // Replace the ordered script tags with a single inline script block.
  const scriptBlockPattern =
    /<!--\s*Load mock data first[\s\S]*?<script src="app\.js"><\/script>/;
  if (!scriptBlockPattern.test(html)) {
    throw new Error("Expected script tags block not found in frontend/index.html");
  }
  html = html.replace(
    scriptBlockPattern,
    () => `<script>${escapeInlineScript(combinedJs)}</script>`
  );

  // Ensure no relative local script/style/manifest references leaked into dist.
  for (const asset of [...SCRIPT_FILES, "style.css", "favicon.svg", "manifest.json"]) {
    if (html.includes(`"${asset}"`) || html.includes(`'${asset}'`)) {
      throw new Error(`Un-inlined local asset reference remains: ${asset}`);
    }
  }

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, "index.html"), html, "utf8");
  fs.writeFileSync(path.join(DIST, "404.html"), buildRedirect404(), "utf8");

  const files = fs.readdirSync(DIST).sort();
  console.log("Bundled GitHub Pages output:", files.join(", "));
  for (const f of files) {
    const size = fs.statSync(path.join(DIST, f)).size;
    console.log(`  ${f}: ${size} bytes`);
  }
}

main();
