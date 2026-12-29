/* Jom Jalan v8.6 Web App — service worker.
   Deploy ke app/web/: salin fail ini ke root app (app/web/sw.js) supaya scope
   meliputi halaman utama; dalam artifact ia duduk di assets/ dan scope-nya
   terhad kepada assets/ sahaja. Semua laluan relatif kepada lokasi SW. */
var CACHE = "jom-jalan-v8.6";
var inAssets = self.location.pathname.indexOf("/assets/") !== -1;
var BASE = inAssets ? "../" : "./";
var ASSETS = inAssets ? "./" : "./assets/";
var CORE = [
  BASE,
  BASE + "index.html",
  ASSETS + "manifest.webmanifest",
  ASSETS + "icon-192.png",
  ASSETS + "icon-512.png",
  ASSETS + "react.production.min.js",
  ASSETS + "react-dom.production.min.js",
  ASSETS + "htm.umd.js",
  ASSETS + "three.min.js",
  ASSETS + "poster-real.jpg"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* radio strim: terus ke rangkaian */

  if (req.mode === "navigate") {
    /* halaman: rangkaian dahulu supaya versi baharu sentiasa sampai */
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(BASE + "index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match(BASE + "index.html").then(function (hit) {
          return hit || caches.match(BASE);
        });
      })
    );
    return;
  }

  /* aset: cache dahulu, kemas kini di latar */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
