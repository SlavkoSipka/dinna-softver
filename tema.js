// Pre prvog crtanja, da noću ne blesne belo. Ostalo radi src/lib/tema.ts
try {
  var t = localStorage.getItem('dinna.tema')
  if (t === 'tamna' || (t === 'uredjaj' && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.dataset.tema = 'tamna'
} catch (e) { /* privatni prozor */ }
