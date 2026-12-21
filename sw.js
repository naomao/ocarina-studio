// Service worker : le site marche aussi sans connexion.
// Fichiers du site : on prend toujours la version en ligne si possible (pour avoir les mises à jour),
// sinon la copie gardée. Sons des instruments : copie gardée d'abord (ils ne changent pas).
const VERSION = "23";
const CACHE_SITE = "site-v" + VERSION;
const CACHE_SONS = "sons-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_SITE).then((c) => c.addAll(["./", "./index.html"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith("site-") && n !== CACHE_SITE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "paulrosen.github.io") {
    e.respondWith(
      caches.open(CACHE_SONS).then(async (c) => {
        const garde = await c.match(req);
        if (garde) return garde;
        const rep = await fetch(req);
        if (rep.ok) c.put(req, rep.clone());
        return rep;
      }),
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((rep) => {
        if (rep.ok) caches.open(CACHE_SITE).then((c) => c.put(req, rep.clone()));
        return rep;
      })
      .catch(async () => (await caches.match(req)) || (req.mode === "navigate" ? caches.match("./index.html") : Response.error())),
  );
});
