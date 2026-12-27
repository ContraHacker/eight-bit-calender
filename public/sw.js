const cache_name = "calendar-v1";

const font_url =
  "https://fonts.gstatic.com/s/pressstart2p/v15/e3t4euO8T-267oIAQAu6jDQyK3nVivM.woff2";

// save the page, its built assets and the font so the calendar works offline
async function precache() {
  const cache = await caches.open(cache_name);
  const page = await fetch("/", { cache: "no-cache" });
  const html = await page.clone().text();
  const assets = html.match(/\/assets\/[^"]+/g) || [];

  await cache.addAll(assets);
  await cache.put("/", page);

  // the calendar still works with a fallback font
  await cache.add(font_url).catch(() => {});
}

async function remove_old_caches() {
  const names = await caches.keys();

  await Promise.all(
    names.filter((name) => name !== cache_name).map((name) => caches.delete(name)),
  );
}

// always prefer the latest page and only use the saved one while offline
async function get_page(request) {
  const cache = await caches.open(cache_name);

  try {
    const response = await fetch(request);

    if (response.ok) await cache.put("/", response.clone());

    return response;
  } catch (error) {
    const saved = await cache.match("/");

    if (saved) return saved;
    throw error;
  }
}

// built assets have a unique name per version, so a saved copy is never stale
async function get_asset(request) {
  const cache = await caches.open(cache_name);
  const saved = await cache.match(request.url);

  if (saved) return saved;

  const response = await fetch(request);

  if (response.ok) await cache.put(request.url, response.clone());

  return response;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(precache());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(remove_old_caches().then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const is_local = url.origin === self.location.origin;

  if (request.method !== "GET") return;

  if (request.mode === "navigate" && url.pathname === "/") {
    event.respondWith(get_page(request));
  } else if (
    (is_local && url.pathname.startsWith("/assets/")) ||
    request.url === font_url
  ) {
    event.respondWith(get_asset(request));
  }
});
