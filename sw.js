// RA Coach · service worker: app disponible sin internet (los datos los maneja Firebase).
const CACHE = 'ra-coach-v1';
const ASSETS = ['./', './index.html', './app.js', './config.js', './manifest.json', './icon-192.png', './icon-512.png', './brand/logo-mark.png', './brand/logo-full.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
// Primero la red (para que siempre llegue la última versión), y si no hay conexión, lo guardado.
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => { if (res && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); } return res; }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
});
