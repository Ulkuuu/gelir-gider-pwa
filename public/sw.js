// Çevrimdışı destek. Yalnızca uygulamanın kabuğu saklanır: sayfaların HTML'i, derlenmiş
// JS/CSS ve ikonlar. Kullanıcı verileri Supabase'den (farklı origin) gelir ve buraya girmez.
const VERSION = "v5";
const PAGES = `gelir-gider-sayfalar-${VERSION}`;
const ASSETS = `gelir-gider-dosyalar-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/manifest.json", "/icon-192.png", "/icon-512.png"];

// Oturum ve davet adresleri (kod taşırlar) önbelleğe yazılmaz.
const cacheablePage = (pathname) => !pathname.startsWith("/auth/") && pathname !== "/davet";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(ASSETS)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// Giriş ekranına yapılan yönlendirmeler sayfanın kendisi diye saklanmasın.
const storable = (response) => response.ok && !response.redirected;

// Sayfalar sorgu kısmı olmadan saklanır: /gruplar/detay?id=... hep aynı kabuktur.
async function page(event, url) {
  const key = url.origin + url.pathname;
  try {
    const response = await fetch(event.request);
    if (storable(response) && cacheablePage(url.pathname)) {
      const copy = response.clone();
      event.waitUntil(caches.open(PAGES).then((cache) => cache.put(key, copy)));
    }
    return response;
  } catch {
    const cached = await caches.match(key, { cacheName: PAGES, ignoreVary: true });
    return cached ?? (await caches.match(OFFLINE_URL)) ?? Response.error();
  }
}

// /_next/static/ altındaki dosya adları içerik değişince değişir: önce önbellek güvenlidir.
async function staticFile(event) {
  const cached = await caches.match(event.request, { cacheName: ASSETS, ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(event.request);
  if (storable(response)) {
    const copy = response.clone();
    event.waitUntil(caches.open(ASSETS).then((cache) => cache.put(event.request, copy)));
  }
  return response;
}

async function networkFirst(event) {
  try {
    return await fetch(event.request);
  } catch {
    return (await caches.match(event.request, { cacheName: ASSETS })) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") event.respondWith(page(event, url));
  else if (url.pathname.startsWith("/_next/static/")) event.respondWith(staticFile(event));
  else if (PRECACHE.includes(url.pathname)) event.respondWith(networkFirst(event));
});

// İlk ziyarette sayfa ve dosyaları, service worker devreye girmeden önce yüklenmiş olur.
// Uygulama bunları bildirir ki ilk açılıştan sonra da çevrimdışı açılabilsin.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "onbellege-al") return;
  const { page: pathname, assets } = event.data;
  event.waitUntil(
    (async () => {
      const assetCache = await caches.open(ASSETS);
      await Promise.allSettled(
        assets.map(async (href) => {
          const url = new URL(href);
          if (url.origin !== self.location.origin || !url.pathname.startsWith("/_next/static/")) return;
          if (await assetCache.match(href, { ignoreVary: true })) return;
          const response = await fetch(href);
          if (storable(response)) await assetCache.put(href, response);
        }),
      );
      if (!cacheablePage(pathname)) return;
      const key = new URL(pathname, self.location.origin);
      if (key.origin !== self.location.origin) return;
      const pageCache = await caches.open(PAGES);
      if (await pageCache.match(key.href, { ignoreVary: true })) return;
      const response = await fetch(key.href).catch(() => null);
      if (response && storable(response)) await pageCache.put(key.href, response);
    })(),
  );
});
