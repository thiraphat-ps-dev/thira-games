/* Horde Breaker service worker: plays offline after the first visit.
   Bump VER on every deploy that changes a cached file. The new worker caches everything again under the new name and deletes the old caches.
   The page itself is network first (a new deploy shows on the next online load) with the cache as the offline fallback. Everything else
   (icons, three.js, the Google Fonts CSS and font files) is cache first, filled at install and topped up as it is fetched.
   Paths stay relative: the site lives under /thira-games/ on GitHub Pages. */
const VER = 'hb-v3';
const CORE = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '../../shared/lang.js'];
const CDN = [
  'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js',
  'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;800&display=swap'
];
const FONT_CSS = CDN[1];

async function precache() {
  const c = await caches.open(VER);
  await c.addAll(CORE);
  /* CDN files are best effort: a failed one is fetched again on the next online load */
  await Promise.all(CDN.map(async u => {
    try {
      const r = await fetch(u, { mode: 'cors', credentials: 'omit' });
      if (!r.ok) return;
      await c.put(u, r.clone());
      if (u === FONT_CSS) {
        const css = await r.text();
        const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
        await Promise.all(urls.map(f => fetch(f, { mode: 'cors', credentials: 'omit' }).then(x => x.ok && c.put(f, x)).catch(() => {})));
      }
    } catch (e) {}
  }));
}

self.addEventListener('install', e => { e.waitUntil(precache().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hb-') && k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const cacheable = u => u.origin === self.location.origin || /^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);

self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || !cacheable(u)) return;
  if (q.mode === 'navigate') {
    /* the page: network first, so a new deploy shows when online; the cached copy when offline */
    e.respondWith(fetch(q).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(VER).then(x => x.put('./', c)); }
      return r;
    }).catch(() => caches.match('./', { ignoreVary: true }).then(r => r || Response.error())));
    return;
  }
  e.respondWith(caches.match(q, { ignoreVary: true }).then(hit => hit || fetch(q).then(r => {
    if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VER).then(x => x.put(q, c)); }
    return r;
  })));
});
