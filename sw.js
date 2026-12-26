// Network first, saved copy when offline. Only ever touches this app's own caches.
const PREFIX = "rainbowkeys-",
  OWN = PREFIX + "v1";
const SHELL = [
  "./",
  "style.css",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  ...["glyphs", "music", "songs", "sound", "draw", "app"].map((f) => `js/${f}.js`),
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(OWN)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) =>
        Promise.all(k.filter((n) => n.startsWith(PREFIX) && n !== OWN).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url),
    font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== "GET" || !(font || u.href.startsWith(self.registration.scope))) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok || r.type === "opaque") {
          const copy = r.clone();
          e.waitUntil(caches.open(OWN).then((c) => c.put(e.request, copy)));
        }
        return r;
      })
      .catch(() =>
        caches
          .open(OWN)
          .then((c) => c.match(e.request, { ignoreSearch: !font }))
          .then((r) => r || Response.error()),
      ),
  );
});
