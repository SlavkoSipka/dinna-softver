// Drži sam softver (ne podatke) na uređaju, da se otvori odmah i kad je internet slab.
// Podaci iz baze nikad ne prolaze ovuda: sve što nije naša adresa se preskače.
const VERZIJA = 'dinna-softver-241d0d284849'
const FAJLOVI = ["./","assets/index-CUEMkl1U.js","assets/index-DYIHZ3RU.css","assets/supabase-digS8yua.js","dinna-logo-bela.svg","dinna-logo-ljubicasta.svg","dinna-znak-bela.svg","dinna-znak-ljubicasta.svg","fonts/nunito-latin-ext.woff2","fonts/nunito-latin.woff2","ikona-180.png","ikona-192.png","ikona-512.png","ikona.svg","manifest.webmanifest","tema.js"]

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

// Obaveštenje sa servera. Sadržaj pravi supabase/functions/obavestenja-slanje: { naslov, tekst, put, oznaka, broj, uSoftveru }
self.addEventListener('push', (e) => {
  let p = {}
  try { p = e.data.json() } catch { /* prikaže se bar da nešto čeka */ }
  e.waitUntil((async () => {
    if (navigator.setAppBadge) await (p.broj ? navigator.setAppBadge(p.broj) : navigator.clearAppBadge()).catch(() => {})
    // Dok gledaš softver, nov upit i greška već stoje preko ekrana, pa Chrome ne mora da javi još jednom.
    // Apple traži da se svako obaveštenje pokaže, inače ugasi uređaj. Zato se tamo uvek pokaže.
    if (p.uSoftveru && navigator.userAgentData && (await clients.matchAll({ type: 'window' })).some((c) => c.focused)) return
    // silent: false mora da piše. Safari na Mac-u bez toga ne pušta zvuk, a iPhone ga pušta i sam.
    await self.registration.showNotification(p.naslov || 'DINNA', {
      body: p.tekst || 'Otvori softver.', tag: p.oznaka || 'dinna', renotify: true, silent: false, lang: 'sr-Latn', icon: './ikona-192.png', data: { put: p.put || 'pocetna' },
    })
  })())
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const put = (e.notification.data && e.notification.data.put) || 'pocetna'
  e.waitUntil((async () => {
    const prozori = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((c) => c.url.startsWith(self.registration.scope))
    const otvoren = prozori.find((c) => c.focused) || prozori.find((c) => c.visibilityState === 'visible') || prozori[0]
    if (!otvoren) return clients.openWindow(`./#/${put}`)
    otvoren.postMessage({ idi: put })
    return otvoren.focus()
  })())
})
