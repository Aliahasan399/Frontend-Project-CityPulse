// Verifies the GitHub Pages static export in ./out before it is uploaded.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const BASE = "/Frontend-Project-CityPulse";
const STATIC_ROUTES = [
  "",
  "explore",
  "journeys",
  "transit",
  "traffic",
  "environment",
  "weather",
  "alerts",
  "nearby",
  "analytics",
  "my-city",
  "settings",
  "sources",
  "about",
];
const TRANSIT_IDS = ["metro-m6", "bus-6", "bus-2", "bus-8", "bus-41", "train-r1"];

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const read = (file) => readFileSync(join(OUT, file), "utf8");

// Entry points and PWA files at the artifact root.
for (const file of [
  "index.html",
  "404.html",
  "offline.html",
  "manifest.webmanifest",
  "sw.js",
  "favicon.svg",
  "robots.txt",
  "sitemap.xml",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-512-maskable.png",
]) {
  check(existsSync(join(OUT, file)) && statSync(join(OUT, file)).size > 0, `missing ${file}`);
}

// Directory-style HTML for every route.
for (const route of STATIC_ROUTES) {
  const file = route ? `${route}/index.html` : "index.html";
  check(existsSync(join(OUT, file)), `missing route HTML: ${file}`);
}
for (const id of TRANSIT_IDS) {
  check(existsSync(join(OUT, `transit/${id}/index.html`)), `missing transit detail: ${id}`);
}

const manifest = JSON.parse(read("manifest.webmanifest"));
check(manifest.start_url === `${BASE}/`, `manifest start_url: ${manifest.start_url}`);
check(manifest.scope === `${BASE}/`, `manifest scope: ${manifest.scope}`);
for (const icon of manifest.icons) {
  check(icon.src.startsWith(`${BASE}/`), `icon outside base path: ${icon.src}`);
  check(existsSync(join(OUT, icon.src.slice(BASE.length))), `icon file missing: ${icon.src}`);
}
for (const shortcut of manifest.shortcuts ?? []) {
  check(shortcut.url.startsWith(`${BASE}/`), `shortcut outside base path: ${shortcut.url}`);
}

// Every local href/src in every HTML file must be under the base path and resolve to a real file.
const htmlFiles = [
  "index.html",
  ...STATIC_ROUTES.filter(Boolean).map((r) => `${r}/index.html`),
  ...TRANSIT_IDS.map((id) => `transit/${id}/index.html`),
  "404.html",
  "offline.html",
];
let checked = 0;
for (const file of htmlFiles) {
  const html = read(file);
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (/^(?:https?:|mailto:|tel:|data:|blob:|#)/.test(ref) || ref === "./") continue;
    if (!ref.startsWith("/")) {
      failures.push(`${file}: relative reference ${ref}`);
      continue;
    }
    if (!ref.startsWith(`${BASE}/`)) {
      failures.push(`${file}: root-relative reference outside base path: ${ref}`);
      continue;
    }
    const clean = ref.slice(BASE.length).split("#")[0].split("?")[0];
    const candidates = clean.endsWith("/")
      ? [join(OUT, clean, "index.html")]
      : [join(OUT, clean), join(OUT, clean, "index.html")];
    check(candidates.some((candidate) => existsSync(candidate)), `${file}: unresolved local reference ${ref}`);
    checked += 1;
  }
}

const home = read("index.html");
check(home.includes(`${BASE}/_next/static/`), "homepage does not reference prefixed /_next/static assets");
check(!/(?:href|src)="\/_next\//.test(home), "homepage contains unprefixed /_next/ reference");
check(home.includes(`href="${BASE}/manifest.webmanifest"`), "manifest link is not prefixed");
check(home.includes(`<link rel="canonical" href="https://aliahasan399.github.io${BASE}/"/>`), "home canonical is not the production URL");
check(read("explore/index.html").includes(`<link rel="canonical" href="https://aliahasan399.github.io${BASE}/explore/"/>`), "explore canonical is wrong");
check(read("transit/metro-m6/index.html").includes(`<link rel="canonical" href="https://aliahasan399.github.io${BASE}/transit/metro-m6/"/>`), "transit detail canonical is wrong");

// The client bundle must register the worker under the base path, not at the domain root.
const chunkDir = join(OUT, "_next/static/chunks");
const bundle = readdirSync(chunkDir)
  .filter((name) => name.endsWith(".js"))
  .map((name) => readFileSync(join(chunkDir, name), "utf8"))
  .join("\n");
check(bundle.includes(`"${BASE}"`), "client bundle does not contain the base path");
check(/serviceWorker\.register\(/.test(bundle), "client bundle does not register a service worker");
check(!/register\("\/sw\.js"/.test(bundle), "client bundle registers /sw.js at the domain root");

const sw = read("sw.js");
check(sw.includes("self.registration.scope"), "service worker does not derive its scope");
check(!/^\s*const CORE_ASSETS = \[\s*"\/",/m.test(sw), "service worker precache is hard-coded to the domain root");
check(sw.includes("citypulse-shell-v2"), "service worker cache version missing");

const robots = read("robots.txt");
check(robots.includes(`${BASE}/sitemap.xml`), "robots.txt sitemap is not under the project path");
const sitemap = read("sitemap.xml");
check(sitemap.includes(`https://aliahasan399.github.io${BASE}/`), "sitemap is missing the production URL");
check(!sitemap.includes("<loc>https://aliahasan399.github.io/</loc>"), "sitemap contains a root-domain URL");

if (failures.length > 0) {
  console.error(`Static export verification failed (${failures.length}):`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log(`Static export verified: ${htmlFiles.length} HTML files, ${checked} local references, manifest, service worker, robots and sitemap.`);
