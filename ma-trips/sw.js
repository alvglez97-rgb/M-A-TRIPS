/* ma-trips: guarda la carpeta entera en el móvil para usarla sin cobertura.
   La lista y la versión las escribe tools/publish.mjs en cada publicación. */
const VERSION='c7e2a61587';
const PREFIX='wf-ma-trips-';
const CORE=PREFIX+VERSION;
const FONTS='wayfold-fonts';
const FILES=[
 "./",
 "apple-touch-icon.png",
 "data/trips.json",
 "img/0024070f8d7e87f8c7b7e656890c4d3d.png",
 "img/02aa490b38c7943efe8a8bcd034288c9.jpg",
 "img/060300bdbe86937e775d2c2ef8a0cfdc.png",
 "img/1883a1548c572b1a8346eb66c12e09ae.jpg",
 "img/36c343353f1256d0d040375ba192d5ed.png",
 "img/5b40e86e096918a23fab3c94769fe18e.png",
 "img/5fdca4e974c782d61fc24f8f1e60f787.png",
 "img/6ba9bfa965940af32abd836b96662c85.jpg",
 "img/7c2a95efa409b7a6eb8bec5c16942f33.png",
 "img/7e743ca0b554a83d4f056766fb4c534d.jpg",
 "img/7ea1c351b123468dc0fc57b8535b9862.jpg",
 "img/806f674d3e21df0fcbf6ce9bcd5ffacf.png",
 "img/80d8b8ba002cafeaf39af69b15d0691f.png",
 "img/84add242ea2da5274e07aff59f2e27c1.png",
 "img/888f4116357c6743d57f7d871a44c537.jpg",
 "img/8e9ba9110f3d6eed99690b3f58a920dc.jpg",
 "img/a69d6c15d44cdb1682bea00bba50e1e7.png",
 "img/ae31015d940747294849b5dc02a83a84.png",
 "img/b24760dc3d21c817f8d39f315fdd338f.png",
 "img/ca8972d03f8bda546e046c55ad957819.png",
 "img/ca8a9a60d15bd5ba6cc059f9b0eafdc8.png",
 "img/d2cf62a658072942b75b85e852f4b7a9.png",
 "img/da45c4a3831f0d484613ac4abeb5a4aa.jpg",
 "img/dd15061c7f87f9595fc05bfe073fabee.jpg",
 "img/e7478d6960ba2ec7e1f9773d25ddd417.png",
 "img/ee7e50cdbb64183da475020984cc40a9.jpg",
 "img/f3cf68b8f2528ffb6b4278fb201df433.jpg",
 "img/favicon-32.png",
 "img/icon-192.png",
 "img/icon-512.png",
 "index.html",
 "lib/html2canvas.min.js",
 "lib/jspdf.umd.min.js",
 "manifest.webmanifest",
 "../shared/wf-lock.js"
];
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
