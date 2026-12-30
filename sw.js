// Drži sam softver (ne podatke) na uređaju, da se otvori odmah i kad je internet slab.
// Podaci iz baze nikad ne prolaze ovuda: sve što nije naša adresa se preskače.
const VERZIJA = 'dinna-softver-e3b79c54b275'
const FAJLOVI = ["./","assets/index-8N5Nls_G.js","assets/index-mqFF8YBg.css","assets/supabase-BBJI6Jgm.js","dinna-logo-bela.svg","dinna-logo-ljubicasta.svg","dinna-znak-bela.svg","dinna-znak-ljubicasta.svg","fonts/nunito-latin-ext.woff2","fonts/nunito-latin.woff2","ikona-180.png","ikona-192.png","ikona-512.png","ikona.svg","manifest.webmanifest","tema.js"]

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERZIJA)
    .then((c) => c.addAll(FAJLOVI.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  // Na istoj adresi mogu da stoje i druge stranice, zato brišemo samo svoje stare verzije
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((x) => x.startsWith('dinna-softver-') && x !== VERZIJA).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location.href).pathname)) return
  if (e.request.mode === 'navigate') {
    // Prvo sa interneta, da uvek bude najnovija verzija; bez interneta ona sa uređaja
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', signal: AbortSignal.timeout(5000) })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r })
      .catch(async () => (await caches.match(new URL('./', location.href).href, { cacheName: VERZIJA })) ?? Response.error()))
    return
  }
  e.respondWith(caches.match(e.request, { cacheName: VERZIJA, ignoreSearch: true }).then((r) => r ?? fetch(e.request)))
})
