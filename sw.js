// refacelink: offline service worker. The app is one self-contained index.html (JS, CSS, worklet and
// WASM inlined), so caching it plus the manifest and icons is enough. Network first for the page so an
// update shows up on the next start; cache first for everything else.
var CACHE = 'refacelink-d88bf573dc';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    // a good answer is kept for later; without one, or when the network takes longer than 3 s, the kept page starts
    var net = fetch(r).then(function (res) {
      if (!res.ok || res.redirected) throw new Error('no page');
      var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }); return res;
    });
    var kept = function () { return caches.match('./index.html'); };
    e.respondWith(Promise.race([net, new Promise(function (ok, no) { setTimeout(no, 3000); })]).catch(function () { return kept().then(function (p) { return p || net; }); }));
    return;
  }
  e.respondWith(caches.match(r).then(function (hit) { return hit || fetch(r); }));
});
