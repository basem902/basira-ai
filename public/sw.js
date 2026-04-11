// Basira AI — minimal service worker
// Network-first strategy with a runtime cache fallback for navigation failures.
// Replace with a richer strategy (e.g. Workbox) when offline support matters.

const CACHE_VERSION = "basira-v1";
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

self.addEventListener("install", (event) => {
  // Activate immediately
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("basira-") && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Only handle GET
  if (request.method !== "GET") return;
  // Only same-origin
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Skip server actions + API routes + Next.js internals
  if (url.pathname.startsWith("/_next/data/")) return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.startsWith("/auth/callback")) return;
  if (request.headers.get("next-action")) return;

  event.respondWith(
    (async () => {
      try {
        const fresh = await fetch(request);
        // Cache static assets only
        if (
          fresh.ok &&
          (url.pathname.startsWith("/_next/static/") ||
            url.pathname.match(/\.(png|jpg|jpeg|svg|webp|ico|woff2?|css|js)$/))
        ) {
          const cache = await caches.open(RUNTIME_CACHE);
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch (err) {
        const cached = await caches.match(request);
        if (cached) return cached;
        // Navigation fallback — return a minimal offline page
        if (request.mode === "navigate") {
          return new Response(
            "<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><title>غير متصل</title><style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#0f0f0f;color:#fff}.c{text-align:center}</style><div class='c'><h1>غير متصل</h1><p>لا يوجد اتصال بالشبكة حالياً. حاول مجدداً.</p></div></html>",
            { headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        }
        throw err;
      }
    })()
  );
});
