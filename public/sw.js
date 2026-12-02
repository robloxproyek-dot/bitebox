// Service worker BiteBox: cache shell aplikasi agar bisa dipasang dan terbuka cepat.
// Data (Supabase, tile peta, foto) TIDAK pernah di-cache di sini.
const VERSION = "bitebox-v1";
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/images/bitebox-logo.png", "/images/bitebox-lockup.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(VERSION).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  // Navigasi: jaringan dulu, jatuh ke shell tersimpan saat offline
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put("/index.html", copy));
          return res;
        })
        .catch(() => caches.match("/index.html").then((r) => r || caches.match("/")))
    );
    return;
  }

  // Aset berhash & gambar statis: cache dulu, perbarui di belakang layar
  if (/^\/(assets|images)\//.test(url.pathname) || /\/icon-|apple-touch|favicon|manifest/.test(url.pathname)) {
    e.respondWith(
      caches.open(VERSION).then(async (c) => {
        const hit = await c.match(req);
        const net = fetch(req)
          .then((res) => {
            if (res.ok) c.put(req, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || net;
      })
    );
  }
});
