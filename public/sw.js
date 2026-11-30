const VERSION = "v2";
const CACHE = `parakh-${VERSION}`;
const OFFLINE_URL = "/offline";
const ENCYCLOPEDIA_PATHS = /^\/(crafts|gi)(\/|$)/;
const SHELL = [
  "/",
  "/crafts",
  "/gi",
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.allSettled(SHELL.map((path) => cache.add(new Request(path, { cache: "reload" })))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function canCache(response) {
  return response.ok && response.type === "basic";
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);

  try {
    const response = await fetch(request);
    if (canCache(response)) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) {
      return cached;
    }

    if (request.mode === "navigate") {
      const offline = await cache.match(OFFLINE_URL);
      if (offline) {
        return offline;
      }
    }

    throw new Error("No cached response.");
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);

  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (canCache(response)) {
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/console") ||
    url.pathname.startsWith("/inspections") ||
    url.pathname.startsWith("/account") ||
    url.pathname.startsWith("/sign-in")
  ) {
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (
    request.mode === "navigate" &&
    (url.pathname === "/" || ENCYCLOPEDIA_PATHS.test(url.pathname))
  ) {
    event.respondWith(networkFirst(request));
  }
});
