const CACHE_NAME = "bhajiwala-partner-static-v1";
const OFFLINE_URL = "/offline.html";
const REQUIRED_ASSETS = [OFFLINE_URL, "/manifest.webmanifest", "/icons/partner-192.png", "/icons/partner-512.png"];
const STATIC_PATH = /^\/_next\/static\//;
const PUBLIC_ASSET = /\.(?:css|js|png|jpe?g|webp|svg|ico|woff2?)$/i;
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(REQUIRED_ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("bhajiwala-partner-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
    .then(() => caches.open(CACHE_NAME))
    .then(async (cache) => {
      const required = new Set(REQUIRED_ASSETS);
      const entries = await cache.keys();
      await Promise.all(entries.filter((request) => !required.has(new URL(request.url).pathname)).map((request) => cache.delete(request)));
      await cache.addAll(REQUIRED_ASSETS);
    })
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/socket.io/")) return;
  if (STATIC_PATH.test(url.pathname) || PUBLIC_ASSET.test(url.pathname)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok && response.type === "basic") caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
      return response;
    })));
    return;
  }
  if (request.mode === "navigate") event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
});
