/* 有话可说 PWA service worker */
const CACHE_VERSION = "youhuakeshuo-pwa-v1";
const APP_SCOPE = new URL(self.registration.scope);
const APP_ROOT = APP_SCOPE.href;
const OFFLINE_URL = new URL("offline.html", APP_SCOPE).href;
const PRECACHE_URLS = [
  APP_ROOT,
  OFFLINE_URL,
  new URL("manifest.webmanifest", APP_SCOPE).href,
  new URL("icons/icon-192.png", APP_SCOPE).href,
  new URL("icons/icon-512.png", APP_SCOPE).href,
];

async function precacheAppShell() {
  const cache = await caches.open(CACHE_VERSION);
  await cache.addAll(PRECACHE_URLS);
  try {
    const response = await fetch(APP_ROOT);
    const html = await response.clone().text();
    await cache.put(APP_ROOT, response);
    const assetUrls = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
      .map((match) => new URL(match[1], APP_SCOPE))
      .filter((url) => url.origin === self.location.origin && url.pathname.includes("/_next/static/"))
      .map((url) => url.href);
    await Promise.allSettled([...new Set(assetUrls)].map((url) => cache.add(url)));
  } catch {
    // The explicit offline page remains available even if an optional asset fails.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheAppShell());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

async function remember(cache, request, response) {
  if (response.ok && response.type === "basic") await cache.put(request, response.clone());
  return response;
}

async function navigationResponse(request) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    return await remember(cache, request, await fetch(request));
  } catch {
    return (await cache.match(request))
      || (await cache.match(APP_ROOT))
      || (await cache.match(OFFLINE_URL))
      || new Response("暂时无法离线打开此页面。", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}

async function assetResponse(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const cache = await caches.open(CACHE_VERSION);
  return remember(cache, request, await fetch(request));
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(navigationResponse(request));
    return;
  }
  if (["script", "style", "image", "font", "manifest"].includes(request.destination) || url.pathname.includes("/_next/static/")) {
    event.respondWith(assetResponse(request));
  }
});
