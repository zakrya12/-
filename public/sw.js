const CACHE_NAME = "kingdom-gems-pwa-v4";
const APP_SHELL = ["/", "/manifest.json", "/logo.webp"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("kingdom-gems-pwa-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Always prefer the newly published version. Keep a cached copy only for offline use.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request, { cache: "no-store" });
      if (response && response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
        if (request.mode === "navigate") await cache.put("/", response.clone());
      }
      return response;
    } catch {
      return (await cache.match(request)) ||
        (request.mode === "navigate" ? await cache.match("/") : null) ||
        Response.error();
    }
  })());
});
