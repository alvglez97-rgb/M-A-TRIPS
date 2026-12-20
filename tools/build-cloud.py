#!/usr/bin/env python3
"""Genera f/index.html (la app de una carpeta guardada en Supabase) a partir de ma-trips/index.html.
   python3 tools/build-cloud.py
   Así las mejoras de la app de M&A pasan también a todas las carpetas nuevas."""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(ROOT, 'ma-trips', 'index.html'), encoding='utf-8').read()

def rep(a, b, cnt=1):
    global s
    n = s.count(a)
    assert n == cnt, (a[:70], n)
    s = s.replace(a, b)

# recursos: un nivel más abajo que la raíz, igual que ma-trips
rep('<link rel="manifest" href="manifest.webmanifest">', '')
rep('<link rel="apple-touch-icon" href="apple-touch-icon.png">', '<link rel="apple-touch-icon" href="../portal/apple-touch-icon.png">')
rep('<link rel="icon" type="image/png" sizes="32x32" href="img/favicon-32.png">', '<link rel="icon" type="image/png" sizes="32x32" href="../portal/favicon-32.png">')
rep('<meta name="apple-mobile-web-app-title" content="M&amp;A Trips">', '<meta name="apple-mobile-web-app-title" content="Wayfold">')
rep('<title>M&amp;A Trips</title>', '<title>Wayfold</title>')
s = s.replace("'lib/html2canvas.min.js'", "'../ma-trips/lib/html2canvas.min.js'").replace("'lib/jspdf.umd.min.js'", "'../ma-trips/lib/jspdf.umd.min.js'")
assert "../ma-trips/lib/jspdf" in s

# configuración de la carpeta
rep("const FOLDER='ma-trips',FOLDER_NAME='M&A TRIPS',SEALED=false;",
    "const FID=new URLSearchParams(location.search).get('c')||'',FOLDER='wf-'+FID,SEALED=false;let FOLDER_NAME='Wayfold',FMETA={},W=null,RAW={};\n"
    "const PEOPLE=()=>FMETA.people||[];const WHO=()=>PEOPLE().map(p=>p.name).join(' y ');\n"
    "const pn=t=>{const P=PEOPLE();return String(t).replace(/Maria/g,(P[0]||{}).name||'').replace(/Alvaro/g,(P[1]||{}).name||'')};")
s = re.sub(r"const AVI=\{[^}]*\};const AV=\{\};Object\.keys\(AVI\)[^\n]*?\}\)\);",
    "const AV={get mf(){return IMG((PEOPLE()[0]||{}).face)},get af(){return IMG((PEOPLE()[1]||{}).face)},get maria(){return IMG((PEOPLE()[0]||{}).full)},get alvaro(){return IMG((PEOPLE()[1]||{}).full)}};\n"
    "const duo=c=>{const a=[AV.maria,AV.alvaro].filter(Boolean);return a.length?`<div class=\"${c}\" aria-hidden=\"true\">${a.map(u=>`<img src=\"${u}\" alt=\"\">`).join('')}</div>`:''};", s, count=1)
assert 'get mf()' in s
rep("const stk=(who,e,txt)=>{", "const stk=(who,e,txt)=>{if(!AV.mf||(who!=='m'&&!AV.af))return '';txt=pn(txt);")
rep('<div class="duo" aria-hidden="true"><img src="${AV.maria}" alt=""><img src="${AV.alvaro}" alt=""></div>', "${duo('duo')}")
rep('<div class="pduo" aria-hidden="true"><img src="${AV.maria}" alt=""><img src="${AV.alvaro}" alt=""></div>', "${duo('pduo')}")
rep('<h1>M&amp;A<span>TRIPS</span></h1><p>Los viajes de Maria y Alvaro: todo lo que planeamos, dónde dormimos, lo que vemos y lo que recordamos.</p>',
    "<h1>${esc(FMETA.mono||FOLDER_NAME)}<span>${esc(FMETA.sub||'')}</span></h1><p>${esc(FMETA.tagline||(WHO()?WHO()+': todo':'Todo')+' lo que planeamos, dónde dormimos, lo que vemos y lo que recordamos.')}</p>")
s = s.replace("${stk('m','🗺️','Maria lleva el mapa')}</p></div>${sk(t,'see','ssk')||`<img class=\"peek\" src=\"${AV.maria}\" alt=\"\">`}", "${stk('m','🗺️','Maria lleva el mapa')}</p></div>${sk(t,'see','ssk')||(AV.maria?`<img class=\"peek\" src=\"${AV.maria}\" alt=\"\">`:'')}")
rep('M&amp;A</b> · Los Viajes de Maria y Alvaro', "${esc(FOLDER_NAME)}</b>${WHO()?' · '+esc(WHO()):''}", 2)
rep('Maria y Alvaro · M&amp;A trips', '${esc(WHO()||FOLDER_NAME)}')
for a in ['Maria y Alvaro · ${esc(t.name)}', ' · Maria y Alvaro</div>']:
    rep(a, a.replace('Maria y Alvaro', '${esc(WHO()||FOLDER_NAME)}'))
rep("document.title='M&A trips';", "document.title=FOLDER_NAME;")
rep("document.title=(t.name||'Viaje')+' · M&A trips';", "document.title=(t.name||'Viaje')+' · '+FOLDER_NAME;")
rep("const PKG=['Todo el viaje','Arenal','Papagayo'];", "const PKG=['Todo el viaje'];")
rep('<span class="faces"><img data-av="mf" alt="Maria"><img data-av="af" alt="Alvaro"></span>Los Viajes de Maria y Alvaro</span>', '<span class="faces" id="faces"></span><span id="bname">Wayfold</span></span>')
rep("function paintFaces(){document.querySelectorAll('[data-av]').forEach(i=>i.src=AV[i.dataset.av])}",
    "function paintFaces(){$('#bname').textContent=FOLDER_NAME;$('#faces').innerHTML=[AV.mf,AV.af].filter(Boolean).map(u=>`<img src=\"${u}\" alt=\"\">`).join('')}")
rep("const r=await fetch('/_blob/'+f.asset);if(!r.ok)throw new Error('descarga');const ct=(await r.text()).trim();", "const ct=(await (await assets.get(f.asset)).text()).trim();")
rep("const IMG=a=>a?(BLOBS&&BLOBS[a]||'img/'+a):'';", "const IMG=a=>a&&BLOBS&&BLOBS[a]||'';")

rep('<option>Maria</option><option>Alvaro</option><option>Los dos</option>', "${PEOPLE().map(p=>`<option>${esc(p.name)}</option>`).join('')}${PEOPLE().length>1?'<option>Todos</option>':''}")
rep('placeholder="Ej.: Pasaporte de Maria"', 'placeholder="Ej.: Pasaporte"')
# escena por defecto sin Costa Rica: el degradado de la carpeta con la ruta y el avión
rep("function scene(id){", """function scene(id){const g=FMETA.g||['#ff4470','#ff7a25 50%','#ffb81c'],st=g.map((c,i)=>{const[col,pos]=c.split(' ');return `<stop offset="${pos?parseFloat(pos)/100:i/(g.length-1)}" stop-color="${col}"/>`}).join('');
 return `<svg viewBox="0 0 1200 520" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><linearGradient id="wg${id}" x1="0" y1="0" x2="1" y2="1">${st}</linearGradient></defs><rect width="1200" height="520" fill="url(#wg${id})"/><circle cx="930" cy="150" r="230" fill="#fff" opacity=".08"/><circle cx="930" cy="150" r="140" fill="#fff" opacity=".08"/><path d="M160 560 C220 420 470 420 640 360 C850 290 950 220 1000 90" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="7" stroke-linecap="round" stroke-dasharray="18 20"/><text x="1000" y="80" font-size="96" transform="rotate(-22 1000 80)" text-anchor="middle" dominant-baseline="middle" font-family="Apple Color Emoji,Noto Color Emoji,sans-serif">✈️</text></svg>`}
function sceneCR(id){""")
# arranque: carpeta en Supabase
a = s.index(" vDoc=null;\n let remote=null;")
b = s.index(" useLocal=true;persist();pick();status('');render();\n})();") + len(" useLocal=true;persist();pick();status('');render();\n})();")
s = s[:a] + r""" try{W=await import('../shared/wayfold.js')}catch(e){status('No se pudo cargar Wayfold.');return}
 if(!W.ready){status('Wayfold aún no está conectado a su base de datos.');return}
 if(!await W.session()){location.href='../?next='+encodeURIComponent(location.pathname+location.search);return}
 if(!FID){location.href='../';return}
 try{FMETA=await W.folder(FID);RAW=await W.trips(FID)}catch(e){status(e.message||'No se pudo abrir la carpeta.');return}
 FOLDER_NAME=FMETA.name||'Wayfold';document.title=FOLDER_NAME;
 if(FMETA.g)document.documentElement.style.setProperty('--wfg',`linear-gradient(135deg,${FMETA.g.join(',')})`);
 db={doc:p=>{const[c,i]=p.split('/'),tid=c==='vault'?'__vault':i;return{set:async o=>{RAW[tid]=o;await W.saveTrip(FID,tid,o)},get:async()=>RAW[tid]||null}}};
 assets={upload:async b=>{const id=await W.uploadImg(FID,b);BLOBS[id]=URL.createObjectURL(b);return{id}},delete:a=>W.deleteImg(FID,a),get:a=>W.img(FID,a)};
 trips={};for(const k in RAW)if(k!=='__vault'){trips[k]=RAW[k];trips[k].id=k}
 BLOBS={};const want=new Set();JSON.stringify([trips,FMETA.people||[]]).replace(/[0-9a-f]{32}\.(png|jpe?g|webp|gif)/g,m=>{want.add(m)});
 if(want.size)status('Cargando fotos…');
 await Promise.all([...want].map(async a=>{try{BLOBS[a]=URL.createObjectURL(await W.img(FID,a))}catch(e){}}));
 $('#wfLock').hidden=false;paintFaces();useLocal=false;readOnly=false;pick();status('');render();
})();""" + s[b:]
s = s.replace("if(!SEALED)paintFaces();", "")
rep("document.addEventListener('click',async e=>{if(!e.target.closest('#wfLock'))return;const L=await import('../shared/wf-lock.js');await L.logout();location.href='../'});",
    "document.addEventListener('click',async e=>{if(!e.target.closest('#wfLock'))return;if(W)await W.logout();location.href='../'});")
# sin service worker ni copia local: los datos viven en Supabase
s = re.sub(r"if\('serviceWorker'in navigator\)window\.addEventListener\('load'.*?\n", "", s, count=1)
s = s.replace('<script>\n{', '<script src="../shared/lib/supabase.js"></script>\n<script>\n{', 1)
open(os.path.join(ROOT, 'f', 'index.html'), 'w', encoding='utf-8').write(s)
print('f/index.html', len(s))
