const CACHE_VERSION = "v1.0.0";
const STATIC_CACHE = `hp-static-${CACHE_VERSION}`;
const FONT_CACHE = `hp-fonts-${CACHE_VERSION}`;
const IMAGE_CACHE = `hp-images-${CACHE_VERSION}`;
const OFFLINE_CACHE = `hp-offline-${CACHE_VERSION}`;

const ACTIVE_CACHES = new Set([
  STATIC_CACHE,
  FONT_CACHE,
  IMAGE_CACHE,
  OFFLINE_CACHE,
]);

const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/logo/logo.png",
];

const MAX_IMAGE_ENTRIES = 60;

const SENSITIVE_PATH_PREFIXES = [
  "/api/",
  "/v1/",
  "/auth/",
  "/logout",
  "/refresh-token",
  "/profile",
  "/financial",
  "/billing",
  "/payment",
];

const FONT_ORIGINS = new Set([
  "https://fonts.googleapis.com",
  "https://fonts.gstatic.com",
]);

function isSensitiveOrApiRequest(request, url) {
  if (request.headers.has("authorization")) {
    return true;
  }

  const pathname = url.pathname.toLowerCase();
  if (SENSITIVE_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }

  // Bypass Next.js RSC payloads, Server Actions, and HMR dev streams
  if (
    request.headers.get("rsc") === "1" ||
    request.headers.get("next-action") !== null ||
    url.searchParams.has("_rsc") ||
    pathname.startsWith("/_next/webpack-hmr") ||
    pathname.includes("hot-update")
  ) {
    return true;
  }

  return false;
}

function isSafeStaticImage(url) {
  const pathname = url.pathname;

  if (pathname === "/_next/image") {
    const target = url.searchParams.get("url") || "";
    return (
      target.startsWith("/_next/static/") ||
      target.startsWith("/icons/") ||
      target.startsWith("/logo/") ||
      target.startsWith("/images/")
    );
  }

  if (
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/logo/") ||
    pathname.startsWith("/images/") ||
    pathname === "/favicon.ico"
  ) {
    return true;
  }

  return /\.(?:png|jpg|jpeg|webp|svg|ico)$/i.test(pathname);
}

function isFontRequest(url) {
  if (FONT_ORIGINS.has(url.origin)) {
    return true;
  }
  return /\.(?:woff2?|ttf|otf|eot)$/i.test(url.pathname);
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.length - maxEntries;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

async function cacheFirst(request, cacheName, { onlyIfImmutable = false } = {}) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (response && response.ok && response.type !== "opaque") {
    const cacheControl = response.headers.get("cache-control") || "";
    if (!onlyIfImmutable || cacheControl.includes("immutable")) {
      await cache.put(request, response.clone());
    }
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then(async (response) => {
      if (response && (response.ok || response.type === "opaque")) {
        await cache.put(request, response.clone());
        if (maxEntries) {
          await trimCache(cacheName, maxEntries);
        }
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }

  return new Response("", { status: 504, statusText: "Offline" });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(OFFLINE_CACHE);
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) => {
          const response = await fetch(url, { cache: "reload" });
          if (response.ok) {
            await cache.put(url, response);
          }
        })
      );

      // Activate immediately on initial install; wait for user confirmation on updates
      if (!self.registration.active) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => !ACTIVE_CACHES.has(name))
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET requests (POST/PUT/PATCH/DELETE mutations)
  if (request.method !== "GET") {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return;
  }

  const isSameOrigin = url.origin === self.location.origin;

  // Allow cross-origin requests ONLY for Google Fonts; bypass all external APIs
  if (!isSameOrigin) {
    if (FONT_ORIGINS.has(url.origin)) {
      event.respondWith(staleWhileRevalidate(request, FONT_CACHE));
    }
    return;
  }

  // Never cache authenticated, API, RSC, or HMR requests
  if (isSensitiveOrApiRequest(request, url)) {
    return;
  }

  // Document navigation: network-first with offline fallback (never cache protected HTML)
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const offlineCache = await caches.open(OFFLINE_CACHE);
          const fallback = await offlineCache.match(OFFLINE_URL);
          if (fallback) {
            return fallback;
          }
          return new Response("Offline", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      })()
    );
    return;
  }

  // Next.js static bundles (cached only when immutable in production builds)
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      cacheFirst(request, STATIC_CACHE, { onlyIfImmutable: true })
    );
    return;
  }

  // Local fonts
  if (isFontRequest(url)) {
    event.respondWith(cacheFirst(request, FONT_CACHE));
    return;
  }

  // Web manifest
  if (url.pathname === "/manifest.webmanifest") {
    event.respondWith(staleWhileRevalidate(request, OFFLINE_CACHE));
    return;
  }

  // Safe static images and icons
  if (isSafeStaticImage(url)) {
    event.respondWith(
      staleWhileRevalidate(request, IMAGE_CACHE, MAX_IMAGE_ENTRIES)
    );
  }
});

// Web Push Notification handler
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload = {
    title: "HP Job Reporting",
    body: "You have a new notification.",
    icon: "/icons/icon-192x192.png",
    badge: "/icons/icon-192x192.png",
    url: "/job-reporting",
    tag: undefined,
    data: {},
  };

  try {
    const parsed = event.data.json();
    payload = {
      ...payload,
      ...parsed,
      data: {
        url: parsed.url || "/job-reporting",
        ...(parsed.data || {}),
      },
    };
  } catch {
    payload.body = event.data.text() || payload.body;
    payload.data = { url: "/job-reporting" };
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      badge: payload.badge,
      tag: payload.tag,
      vibrate: [100, 50, 100],
      data: payload.data,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) ||
    "/job-reporting";

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of allClients) {
        if (
          client.url.startsWith(self.location.origin) &&
          "focus" in client
        ) {
          await client.focus();
          if ("navigate" in client && client.url !== targetUrl) {
            await client.navigate(targetUrl);
          }
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});
