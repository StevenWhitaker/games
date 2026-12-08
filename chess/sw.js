/*
 * Service worker: caches the whole app so it works offline.
 * When you change any file, bump CACHE_VERSION so phones pick up the update.
 */
var CACHE_PREFIX = 'ch-';
var CACHE_VERSION = CACHE_PREFIX + 'v1.1.0';
var ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './engine.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './pieces/wK.svg',
  './pieces/wQ.svg',
  './pieces/wR.svg',
  './pieces/wB.svg',
  './pieces/wN.svg',
  './pieces/wP.svg',
  './pieces/bK.svg',
  './pieces/bQ.svg',
  './pieces/bR.svg',
  './pieces/bB.svg',
  './pieces/bN.svg',
  './pieces/bP.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(function (cache) {
        // cache: 'reload' skips the browser's HTTP cache so updates are never stale.
        return cache.addAll(ASSETS.map(function (url) { return new Request(url, { cache: 'reload' }); }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        // Only touch this game's caches: other games on the same site have their own.
        if (k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_VERSION) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(event.request);
    })
  );
});
