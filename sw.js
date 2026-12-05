/* QueryCraft offline helper (service worker).
   After the first visit it keeps a copy of the whole site in this browser, so lessons,
   the SQL playground, exercises and labs keep working with no internet.
   Strategy: network first (you always get the newest files when online),
   the saved copy when offline. Fonts: saved copy first. */
const CACHE = 'querycraft-v2';
const FONTS = 'qc-fonts';
const CORE = [
  'index.html', 'css/style.css',
  'vendor/sql-wasm.js', 'vendor/sql-wasm.wasm',
  'js/engine.js', 'js/datasets.js',
  'js/content/helpers.js', 'js/content/days-1-3.js', 'js/content/days-4-6.js', 'js/content/days-7-9.js',
  'js/content/extras.js', 'js/content/glossary.js',
  'js/checker.js', 'js/widgets.js', 'js/app.js',
];
const EXTRA = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Fira+Code:wght@400;500;700&display=swap';
const WAIT_MS = 6000; // on a very slow connection, use the saved copy after this long

async function save(cache, url, required) {
  try {
    const res = await fetch(new Request(url, { cache: 'reload' }));
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    await cache.put(url, res);
  } catch (err) {
    if (required) throw err;
  }
}

/* save the Latin font files too, so the site looks the same offline (best effort) */
async function saveFonts() {
  const c = await caches.open(FONTS);
  if (await c.match(FONT_CSS, { ignoreVary: true })) return;
  const res = await fetch(FONT_CSS, { mode: 'cors', credentials: 'omit' });
  if (!res.ok) return;
  const css = await res.clone().text();
  await c.put(FONT_CSS, res);
  const urls = new Set();
  const re = /\/\*\s*(latin|latin-ext)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const u = /url\((https:[^)]+)\)/.exec(m[2]);
    if (u) urls.add(u[1]);
  }
  await Promise.all([...urls].map((u) => fetch(u, { mode: 'cors', credentials: 'omit' }).then((r) => (r.ok ? c.put(u, r) : null)).catch(() => null)));
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map((u) => save(c, u, true)));
    await Promise.all(EXTRA.map((u) => save(c, u, false)));
    await Promise.race([saveFonts().catch(() => null), new Promise((ok) => setTimeout(ok, 10000))]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('querycraft-v') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

function networkFirst(e, key) {
  let done = () => null;
  e.waitUntil(new Promise((r) => { done = r; })); // keep running until the fresh copy is saved
  const cacheP = caches.open(CACHE);
  const net = fetch(e.request).then((res) => {
    if (res.ok && res.type === 'basic') {
      const copy = res.clone();
      cacheP.then((c) => c.put(key, copy)).catch(() => null).then(done);
    } else done();
    return res;
  }, (err) => { done(); throw err; });
  return cacheP.then((c) => c.match(key, { ignoreSearch: true })).then((saved) => {
    if (!saved) return net;
    net.catch(() => null);
    const slow = new Promise((ok) => setTimeout(() => ok(saved), WAIT_MS));
    return Promise.race([net, slow]).catch(() => saved); // offline: use the saved copy
  });
}

async function fontsFirst(e) {
  const c = await caches.open(FONTS);
  const hit = await c.match(e.request, { ignoreVary: true });
  if (hit) return hit;
  let res;
  try {
    // ask for the stylesheet in CORS mode so it can be saved (no-cors copies are opaque)
    res = e.request.mode === 'no-cors' ? await fetch(e.request.url, { mode: 'cors', credentials: 'omit' }) : await fetch(e.request);
  } catch (err) {
    try { return await fetch(e.request); } catch (err2) { return Response.error(); }
  }
  if (res.ok) e.waitUntil(c.put(e.request.url, res.clone()).catch(() => null));
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const scope = self.registration.scope;
  if (req.url.startsWith(scope)) {
    const rel = req.url.slice(scope.length).split(/[?#]/)[0];
    const shell = req.mode === 'navigate' && (rel === '' || rel === 'index.html');
    e.respondWith(networkFirst(e, shell ? 'index.html' : req));
  } else if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(req.url)) {
    e.respondWith(fontsFirst(e));
  }
});
