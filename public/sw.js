/*
 * Mizan service worker.
 *
 * Privacy rule: pages and API responses inside an account carry someone's
 * finances, so they are never cached. What is stored: content-hashed build
 * assets, icons, the static /offline page, and the home page and public
 * beginner pages (the same for everyone, in each language) once someone has
 * opened them, so they still open with a weak or no signal, as does the
 * home-screen app. A signed-in visitor's home page is a redirect to their
 * ledger, and redirects are never kept. Any other navigation that fails
 * offline shows /offline, at the address that was asked for: the page reads
 * its language from there, and "Try again" goes back to it.
 *
 * A phone fetches /offline again only when this file has changed. Change it
 * with that page (TroublePage and its words), the date here at least:
 * offline page of 2026-12-23.
 */
const VERSION = "mizan-v1";
const STATIC_CACHE = `${VERSION}-static`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const OFFLINE_URL = "/offline";
const PRECACHE = [
  OFFLINE_URL,
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/manifest.webmanifest",
];
const RUNTIME_LIMIT = 120;
const PAGE_CACHE = `${VERSION}-pages`;

/** Public pages that read the same for everyone, with or without a language prefix. */
const PUBLIC_PAGE =
  /^(?:\/(?:ar|ur|bn|id|ms|tr|fr))?(?:\/(?:guide|calculator|who-can-receive|what-counts|missed-years|ask|worksheet|my|fasts|debts|ramadan|give|interest|sadaqah|quiz|family|shop|farm|zakat-al-fitr|sources|nisab(?:\/[a-z]{3})?))?$/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await cache.addAll(PRECACHE);
      // The offline page needs its CSS and scripts too; pull the hashed asset
      // URLs out of its HTML so it renders styled with no network.
      try {
        const html = await (await cache.match(OFFLINE_URL)).text();
        const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)]+/g) || [])];
        await cache.addAll(assets);
      } catch {
        /* the page still works unstyled */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - RUNTIME_LIMIT))) {
    await cache.delete(key);
  }
}

/** Hashed build output never changes for a given URL, so cache-first is safe. */
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
    trim(cache);
  }
  return response;
}

async function navigate(request) {
  const path = new URL(request.url).pathname;
  const keep = path === "/" || PUBLIC_PAGE.test(path);
  try {
    const response = await fetch(request);
    // Only the page itself: never a redirect's target, which could be private.
    if (
      keep &&
      response.ok &&
      response.type === "basic" &&
      !response.redirected &&
      new URL(response.url).pathname === path
    ) {
      const cache = await caches.open(PAGE_CACHE);
      await cache.put(path, response.clone());
    }
    return response;
  } catch {
    const saved = keep ? await caches.match(path) : undefined;
    return saved || (await caches.match(OFFLINE_URL)) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(navigate(request));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request));
  }
  // Everything else (API calls, RSC payloads, images) goes straight to the
  // network and is never stored.
});

/**
 * A reminder from Mizan (a week before Ramadan, or the zakat day): a title,
 * a line and a page to open, in the phone's language. Never an amount.
 */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    /* not JSON: show the name alone */
  }
  const text = (value) => (typeof value === "string" ? value.slice(0, 300) : "");
  event.waitUntil(
    self.registration.showNotification(text(data.title) || "Mizan", {
      body: text(data.body),
      icon: "/icons/icon-192.png",
      tag: text(data.tag) || "mizan",
      data: { url: text(data.url) || "/" },
    }),
  );
});

/** A tap opens the page, in a Mizan window already open if there is one. Only Mizan's own pages. */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((client) => new URL(client.url).origin === target.origin);
      if (open) {
        await open.focus();
        if ("navigate" in open) await open.navigate(target.href).catch(() => {});
        return;
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
