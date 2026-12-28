// Keeps the app working offline, and makes updates small.
// FILES lists every file the app needs with a fingerprint of its contents (tools/stamp-sw.py writes it).
// An update downloads only the files whose fingerprint changed; the rest are reused from the phone.
// Every page and script is served with the headers that make the page "cross-origin isolated",
// which lets the voice engine use several processor cores at once.
// The voice model itself is stored by the voice engine, so its large files are not stored here.
const CACHE = 'read-aloud-files';
const FILES = {"index.html":"8e5590216d8d","manifest.webmanifest":"dcd139c2226d","icon-192.png":"e3a819c48036","icon-512.png":"34698b1e965d","icon-maskable-512.png":"6455787280e7","apple-touch-icon.png":"0cdfbf372711","k/worker.js":"2d1bc9aa50c9","k/kokoro.js":"89c9b478aa69","k/g2p.js":"85dd32934fea","k/lexicon/us_gold.json":"363673890e89","k/lexicon/us_silver.json":"01e066a4af73","k/ort.js":"08fb86ec433c","k/ort.wasm.gz":"003ed883b9e4","k/lame.js":"15d285e2587b","k/jszip.js":"acc7e41455a8","k/pdf.js":"5b5799e6f8c6","k/pdf.worker.js":"feabdf309770","k/model/config.json":"df34b4f930b2","k/model/tokenizer.json":"77a02c8e1644","k/model/tokenizer_config.json":"be1cb066d6ef"};
const SCOPE = new URL(self.registration.scope);
const keyOf = (path, hash) => new URL(path + '?h=' + hash, SCOPE).href;

async function sha(buf) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  return [...d.slice(0, 6)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// a copy of this file already on the phone with the right contents (from this cache or an older one)
async function reuse(path, hash) {
  for (const name of await caches.keys()) {
    if (!name.startsWith('read-aloud-')) continue;
    const c = await caches.open(name);
    const hits = await c.matchAll(new URL(path, SCOPE).href, { ignoreSearch: true });
    for (const r of hits) {
      const buf = await r.clone().arrayBuffer();
      if (await sha(buf) === hash) return new Response(buf, { headers: r.headers });
    }
  }
  return null;
}

async function fill(path, hash, cache) {
  const key = keyOf(path, hash);
  if (await cache.match(key)) return;
  let r = await reuse(path, hash);
  if (!r) {
    for (const mode of ['no-cache', 'reload']) {
      const n = await fetch(new URL(path, SCOPE).href, { cache: mode });
      if (!n.ok) throw new Error(path + ': ' + n.status);
      const buf = await n.arrayBuffer();
      if (await sha(buf) === hash) { r = new Response(buf, { headers: n.headers }); break; }
    }
    if (!r) throw new Error(path + ': the server sent an older copy');
  }
  await cache.put(key, r);
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const todo = Object.entries(FILES);
    // a few at a time
    await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = todo.shift());) await fill(f[0], f[1], cache); }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('read-aloud-app-')) await caches.delete(name);
    const cache = await caches.open(CACHE), keep = new Set(Object.entries(FILES).map(([p, h]) => keyOf(p, h)));
    for (const req of await cache.keys()) {
      const u = new URL(req.url);
      if (u.origin === SCOPE.origin && !keep.has(req.url)) await cache.delete(req);
    }
    await self.clients.claim();
  })());
});

function isolate(r) {
  if (!r || r.type === 'opaque' || r.status === 0) return r;
  const h = new Headers(r.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  h.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === SCOPE.origin) {
    if (!url.pathname.startsWith(SCOPE.pathname)) return;
    let path = url.pathname.slice(SCOPE.pathname.length);
    if (/^(narrator|dm)(\/|$)/.test(path)) return; // the Narrator page and the Dungeon Master HUD are separate from this app
    if (/^k\/model\/m\d\.bin(\.gz)?$/.test(path) || /^k\/voices\//.test(path)) return; // large voice files: straight from the network
    if (req.mode === 'navigate' || path === '') path = 'index.html';
    const hash = FILES[path];
    e.respondWith((async () => {
      if (hash) {
        const hit = await caches.match(keyOf(path, hash), { cacheName: CACHE });
        if (hit) return isolate(hit);
      }
      try { return isolate(await fetch(req)); }
      catch (err) {
        const any = await caches.match(new URL(path, SCOPE).href, { cacheName: CACHE, ignoreSearch: true });
        if (any) return isolate(any);
        throw err;
      }
    })());
    return;
  }
  // the app's fonts, kept for offline use
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
      return r;
    })));
  }
});
