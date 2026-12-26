// Offline cache. Bump VERSION when files change so phones pick up the new build.
const VERSION = 'v16';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/fsrs.js', 'js/czech.js', 'js/pron.js', 'js/aspect.js', 'js/translate.js', 'js/ortho.js', 'js/exphr.js', 'js/texts.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-180.png', 'data/words.json', 'data/sentences.json', 'data/cloze.json', 'data/phrases.json', 'data/pairs.json', 'data/valency.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
