
const CACHE_NAME = "nova-offline-v1";
const BASE = "/nova.epnu/";

const APP_FILES = [
  BASE,
  BASE + "index.html",
  BASE + "manifest.webmanifest",
  BASE + "logo.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("nova-offline-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  if (
    url.pathname.includes("/auth/") ||
    url.pathname.includes("/rest/") ||
    url.pathname.includes("/storage/")
  ) return;

  const isPDF = url.pathname.toLowerCase().endsWith(".pdf");

  if (isPDF) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        const saved = await cache.match(request);

        if (saved) return saved;

        try {
          const response = await fetch(request);

          if (response.ok) {
            await cache.put(request, response.clone());
          }

          return response;
        } catch {
          return new Response("This lecture is not saved offline yet.", {
            status: 503,
            headers: { "Content-Type": "text/plain" }
          });
        }
      })
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        return await caches.match(BASE + "index.html") ||
          await caches.match(BASE);
      })
    );
  }
});
