// Keeps the app working offline. The voice model itself is stored by the voice engine
// (in its own caches), so the large model files are not stored a second time here.
const V = 'read-aloud-app-v4';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
  'k/worker.js', 'k/kokoro.js', 'k/g2p.js', 'k/lexicon/us_gold.json', 'k/lexicon/us_silver.json', 'k/ort.js', 'k/ort.wasm', 'k/lame.js', 'k/jszip.js',
  'k/pdf.js', 'k/pdf.worker.js', 'k/model/config.json', 'k/model/tokenizer.json', 'k/model/tokenizer_config.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('read-aloud-app-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  if (same && /\/k\/model\/m\d\.bin$/.test(url.pathname)) return; // large model parts: network only
  if (same && /\/k\/voices\//.test(url.pathname)) return;           // voices: stored by the voice engine
  const fonts = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  if (!same && !fonts) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(V).then(x => x.put('index.html', c)); return r; })
      .catch(() => caches.match('index.html', { cacheName: V })));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: V }).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); }
    return r;
  })));
});
