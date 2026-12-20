/* Antes la app de M&A vivía en la raíz. Este service worker borra esa copia vieja del móvil
   y se retira, para que la raíz muestre el portal Wayfold. Cada carpeta tiene su propio sw.js. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const ks=await caches.keys();
  await Promise.all(ks.filter(k=>/^ma-trips-/.test(k)).map(k=>caches.delete(k)));
  await self.registration.unregister();
  for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url);
})()));
