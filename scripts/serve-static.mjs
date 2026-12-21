// Serves the static export the way GitHub Pages project sites do:
// the artifact root (out/) is mounted at /Frontend-Project-CityPulse/.
// Usage: node scripts/serve-static.mjs [port]
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const PORT = Number(process.argv[2] ?? process.env.STATIC_PORT ?? 4173);
const BASE = "/Frontend-Project-CityPulse";
const ROOT = resolve("out");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

/**
 * GitHub Pages flattens a request path such as
 *   /explore/__next.explore.__PAGE__.txt  ->  <root>/explore/__next.explore.__PAGE__.txt
 * which does not exist in the export because Next.js writes that payload to
 *   <root>/explore/__next.explore/__PAGE__.txt
 * So the prefetched RSC payload 404s in production. Resolve that shape here to
 * reproduce the public hosting behaviour accurately.
 */
function resolveFile(pathname) {
  const relative = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, "");
  if (relative.startsWith("..")) return null;
  const candidate = join(ROOT, relative);
  if (!candidate.startsWith(ROOT)) return null;
  if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  // Dynamic segment payloads use literal "$d$id" directory names in the export, e.g.
  //   transit/metro-m6/__next.transit.$d$id.__PAGE__.txt -> transit/metro-m6/__next.transit/$d$id/__PAGE__.txt
  const rscFlat = candidate.match(/^(.*[\\/])(__next\.[A-Za-z0-9_$.-]+?)\.(__PAGE__|_tree)\.txt$/);
  if (rscFlat) {
    const nested = join(rscFlat[1], rscFlat[2], `${rscFlat[3]}.txt`);
    if (existsSync(nested) && statSync(nested).isFile()) return nested;
  }
  // Next writes dynamic segment payloads under a literal "$d$id" folder, while the
  // client requests them flattened as "__next.transit.$d$id.__PAGE__.txt".
  const rscDynamic = candidate.match(/^(.*[\\/])(__next\.[A-Za-z0-9_.]+?)\.(\$d\$[A-Za-z0-9_]+?)\.(__PAGE__|_tree)\.txt$/);
  if (rscDynamic) {
    const nested = join(rscDynamic[1], rscDynamic[2], rscDynamic[3], `${rscDynamic[4]}.txt`);
    if (existsSync(nested) && statSync(nested).isFile()) return nested;
  }
  const index = join(candidate, "index.html");
  if (existsSync(index)) return index;
  return null;
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const { pathname } = url;

  if (pathname === "/" || pathname === BASE) {
    res.writeHead(302, { Location: `${BASE}/` });
    res.end();
    return;
  }
  if (!pathname.startsWith(`${BASE}/`)) {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end("<h1>404</h1><p>Not under the project base path.</p>");
    return;
  }

  const file = resolveFile(pathname.slice(BASE.length));
  if (!file) {
    const notFound = join(ROOT, "404.html");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    if (existsSync(notFound)) createReadStream(notFound).pipe(res);
    else res.end("Not found");
    return;
  }
  res.writeHead(200, { "Content-Type": MIME[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
}).listen(PORT, () => {
  console.log(`Serving out/ at http://localhost:${PORT}${BASE}/`);
});
