/* CityPulse service worker: app-shell and static asset caching only.
   API responses are never cached here, so stale live readings are not served as current. */
const CACHE_NAME = "citypulse-shell-v2";
// Derived from the registration path so the worker also works under a GitHub Pages project path.
const SCOPE = new URL(self.registration.scope);
const BASE = SCOPE.pathname.replace(/\/$/, "");
const scoped = (path) => `${BASE}${path}`;
const CORE_ASSETS = [
  scoped("/"),
  scoped("/offline.html"),
  scoped("/favicon.svg"),
  scoped("/icons/icon-192.png"),
  scoped("/icons/icon-512.png"),
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key.startsWith("citypulse-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(`${BASE}/`)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && url.pathname === scoped("/")) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(scoped("/"), copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (url.pathname === scoped("/") ? await cache.match(scoped("/")) : undefined) ||
            (await cache.match(scoped("/offline.html"))) ||
            new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } })
          );
        }),
    );
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith(scoped("/_next/static/")) ||
    url.pathname.startsWith(scoped("/icons/")) ||
    url.pathname === scoped("/favicon.svg");

  if (!isStaticAsset) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) cache.put(request, response.clone());
      return response;
    }),
  );
});
