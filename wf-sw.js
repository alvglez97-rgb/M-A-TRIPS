/* Wayfold · copia de la web en el dispositivo para abrirla sin conexión.
   Siempre intenta la red primero (así llegan las versiones nuevas) y, si no hay, usa la copia.
   Los datos de los viajes no pasan por aquí: los guarda cifrados la propia web. */
/* La cambia tools/version.py. Los .js y .css se piden con ?v=N, igual que en las páginas. */
const N = 81, V = 'wf-shell-' + N, FONTS = 'wf-fonts-1';
const SHELL = ['./', 'f/', 'crear/', 'v/', 'privacidad/', 'shared/wayfold.js', 'shared/wf-lock.js', 'shared/unir.js', 'shared/config.js', 'shared/cover.js', 'shared/map.js', 'shared/inicio.js', 'shared/perfil.js', 'shared/stickers.js', 'shared/usuarios.js', 'shared/inicio.css', 'shared/inicio/costa-1600.webp', 'shared/inicio/travel.svg', 'shared/inicio/plans.svg', 'shared/inicio/dining.svg', 'shared/inicio/directory.svg', 'shared/inicio/community.svg', 'shared/inicio/talks.svg', 'shared/inicio/travel-m.svg', 'shared/inicio/plans-m.svg', 'shared/inicio/dining-m.svg', 'shared/inicio/directory-m.svg', 'shared/inicio/community-m.svg', 'shared/inicio/talks-m.svg', 'shared/wayfold.css', 'shared/marca/wayfold-negro.svg', 'shared/marca/mapa-negro.svg', 'shared/marca/travel-simbolo.svg', 'shared/marca/mapa-blanco.svg', 'shared/marca/ma-blanco.svg', 'shared/marca/vx-blanco.svg', 'shared/marca/favicon.svg', 'shared/fuentes/DMSans_400Regular.woff', 'shared/fuentes/DMSans_700Bold.woff', 'shared/fuentes/Jost_latin.woff2', 'shared/fondos/petroleo.webp', 'shared/fondos/terracota.webp', 'shared/fondos/oliva.webp', 'shared/fondos/azul.webp', 'shared/fondos/ciruela.webp', 'shared/fondos/arena.webp', 'shared/i18n.js', 'shared/lib/supabase.js', 'manifest.webmanifest', 'portal/icon-192.png', 'portal/icon-512.png', 'portal/apple-touch-icon.png', 'portal/favicon-32.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(new Request(/\.(js|css)$/.test(u) ? u + '?v=' + N : u, { cache: 'reload' })).catch(() => {})).concat(['shared/wayfold.css?v=80','shared/i18n.js?v=80'].map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))))) });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V && k !== FONTS) await caches.delete(k);
  await self.clients.claim();
})()));
const timeout = (p, ms) => new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('timeout')), ms); p.then(r => { clearTimeout(t); ok(r) }, e => { clearTimeout(t); ko(e) }) });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async c => { const hit = await c.match(r); const net = fetch(r).then(x => { if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x }).catch(() => hit); return hit || net }));
    return;
  }
  if (u.origin !== location.origin || u.pathname.startsWith('/imports/')) return;
  e.respondWith((async () => {
    const c = await caches.open(V);
    /* Un .js o .css con versión no cambia nunca: vale la copia exacta, y jamás la de otra versión */
    if (/\.(js|css)$/.test(u.pathname) && u.searchParams.has('v')) {
      const hit = await c.match(r.url); if (hit) return hit;
      const x = await fetch(r); if (x.ok) c.put(r.url, x.clone()); return x;
    }
    try {
      const x = await timeout(fetch(r), 6000);
      if (x.ok && !u.searchParams.has('v')) c.put(r.mode === 'navigate' ? new Request(u.origin + u.pathname) : r, x.clone());
      return x;
    } catch (err) {
      const hit = await c.match(r.mode === 'navigate' ? u.origin + u.pathname : r, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
