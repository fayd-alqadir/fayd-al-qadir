/* فيض القدير — service worker
   VERSION يتغيّر مع كل نشر: تغييره يمسح الكاش القديم ويجيب الجديد.
   السياسة: الشبكة أولًا لكل طلب، والكاش بديل عند انقطاع النت.
   كده أي نشر جديد يبان فورًا، والموقع يفتح من غير نت بعد أول زيارة. */
const VERSION = 'v10';
const CACHE = 'fayd-' + VERSION;
const CORE = [
  './',
  './index.html',
  './styles-v5.css',
  './pwa.js',
  './symbols.js',
  './app-v13.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './kitabs-v4.json',
  './asl-index-v1.json',
  './asl-where-v1.json'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE && k.startsWith('fayd-')).map(k => caches.delete(k)));
    await self.clients.claim();
    warm();
  })());
});

/* تحميل بيانات كتب الفقه في الخلفية بعد التثبيت حتى تعمل من غير نت */
async function warm() {
  try {
    const res = await fetch('kitabs-v4.json', { cache: 'reload' });
    if (!res.ok) return;
    const list = await res.json();
    const c = await caches.open(CACHE);
    for (const k of list) {
      if (k && k.file) await c.add(new Request(k.file, { cache: 'reload' })).catch(() => {});
    }
  } catch (_) {}
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) cache.put(req, fresh.clone()).catch(() => {});
      return fresh;
    } catch (_) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const idx = await cache.match('./index.html');
        if (idx) return idx;
      }
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
