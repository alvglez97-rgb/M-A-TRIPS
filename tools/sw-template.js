/* __NAME__: guarda la carpeta entera en el móvil para usarla sin cobertura.
   La lista y la versión las escribe tools/publish.mjs en cada publicación. */
const VERSION='__VERSION__';
const PREFIX='__PREFIX__-';
const CORE=PREFIX+VERSION;
const FONTS='wayfold-fonts';
const FILES=__FILES__;
const LIVE=['/data/trips.json','/data/vault.json','/data/lock.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
/* solo borra las versiones viejas de esta carpeta, nunca las de otras carpetas */
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith(PREFIX)&&k!==CORE)||k==='ma-trips-fonts').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(FONTS).then(async c=>{const hit=await c.match(req);if(hit)return hit;try{const r=await fetch(req);c.put(req,r.clone());return r}catch(err){return new Response('',{status:504})}}));return}
  if(u.origin!==location.origin)return;
  /* datos del viaje: primero la red (para ver cambios), si no hay cobertura, lo guardado */
  if(LIVE.some(p=>u.pathname.endsWith(p))){
    e.respondWith(fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(CORE).then(c=>c.put(u.pathname,cp))}return r}).catch(()=>caches.match(u.pathname)));return}
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).catch(()=>req.mode==='navigate'?caches.match('index.html'):Response.error())));
});
