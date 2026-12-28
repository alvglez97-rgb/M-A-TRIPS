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
rep('family=Instrument+Sans:wght@400;500;600;700&', 'family=Instrument+Sans:wght@400;500;600;700&family=Inter:wght@900&family=Fraunces:opsz,wght,SOFT@144,900,100&')
rep('<link rel="icon" type="image/png" sizes="32x32" href="img/favicon-32.png">', '<link rel="icon" type="image/svg+xml" href="../shared/marca/favicon.svg"><link rel="alternate icon" type="image/png" sizes="32x32" href="../portal/favicon-32.png">')
rep('<meta name="theme-color" content="#111111">', '<meta name="theme-color" content="#FAF9F6">')
rep('<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">', '<meta name="apple-mobile-web-app-status-bar-style" content="default">')
s = re.sub(r'<meta name="claude:search"[^>]*>\n', '', s, count=1)
rep('<meta name="apple-mobile-web-app-title" content="M&amp;A Trips">', '<meta name="apple-mobile-web-app-title" content="Wayfold">')
rep('<title>M&amp;A Trips</title>', '<title>Wayfold</title>')
s = s.replace("'lib/html2canvas.min.js'", "'../ma-trips/lib/html2canvas.min.js'").replace("'lib/jspdf.umd.min.js'", "'../ma-trips/lib/jspdf.umd.min.js'")
assert "../ma-trips/lib/jspdf" in s

# configuración de la carpeta
rep("const FOLDER='ma-trips',FOLDER_NAME='M&A TRIPS',SEALED=false;",
    "const FID=new URLSearchParams(location.search).get('c')||'',FOLDER='wf-'+FID,SEALED=false;let FOLDER_NAME='Wayfold',FMETA={},W=null,IC=null,RAW={};\n"
    "const PEOPLE=()=>FMETA.cast||FMETA.people||[];const WHO=()=>FMETA.who||(FMETA.people||[]).map(p=>p.name).join(', ').replace(/, ([^,]*)$/,' y $1');\n"
    "const pn=t=>{const P=PEOPLE();return String(t).replace(/Maria/g,(P[0]||{}).name||'').replace(/Alvaro/g,(P[1]||{}).name||'')};")
s = re.sub(r"const AVI=\{[^}]*\};const AV=\{\};Object\.keys\(AVI\)[^\n]*?\}\)\);",
    "const AV={get mf(){return IMG((PEOPLE()[0]||{}).face)},get af(){return IMG((PEOPLE()[1]||{}).face)},get maria(){return IMG((PEOPLE()[0]||{}).full)},get alvaro(){return IMG((PEOPLE()[1]||{}).full)}};\n"
    "const duo=c=>{const a=[AV.maria,AV.alvaro].filter(Boolean);return a.length?`<div class=\"${c}\" aria-hidden=\"true\">${a.map(u=>`<img src=\"${u}\" alt=\"\">`).join('')}</div>`:''};", s, count=1)
assert 'get mf()' in s
rep("const stk=(who,e,txt)=>{", "const stk=(who,e,txt)=>{if(OFFS().stk)return '';if(!AV.mf||(who!=='m'&&!AV.af))return '';txt=pn(txt);")
rep('<div class="duo" aria-hidden="true"><img src="${AV.maria}" alt=""><img src="${AV.alvaro}" alt=""></div>', "${duo('duo')}")
rep('<div class="pduo" aria-hidden="true"><img src="${AV.maria}" alt=""><img src="${AV.alvaro}" alt=""></div>', "${duo('pduo')}")
rep('<h1>M&amp;A<span>TRIPS</span></h1><p>Los viajes de Maria y Alvaro: todo lo que planeamos, dónde dormimos, lo que vemos y lo que recordamos.</p>',
    "${coverHead()}<p>${esc(FMETA.tagline||(WHO()?WHO()+': todo':'Todo')+' lo que planeamos, dónde dormimos, lo que vemos y lo que recordamos.')}</p>")
s = s.replace("${stk('m','🗺️','Maria lleva el mapa')}</p></div>${sk(t,'see','ssk')||`<img class=\"peek\" src=\"${AV.maria}\" alt=\"\">`}", "${stk('m','🗺️','Maria lleva el mapa')}</p></div>${sk(t,'see','ssk')||(AV.maria?`<img class=\"peek\" src=\"${AV.maria}\" alt=\"\">`:'')}")
rep('M&amp;A</b> · Los Viajes de Maria y Alvaro', "${esc(FOLDER_NAME)}</b>${WHO()?' · '+esc(WHO()):''}", 2)
rep('Maria y Alvaro · M&amp;A trips', '${esc(WHO()||FOLDER_NAME)}')
for a in ['Maria y Alvaro · ${esc(t.name)}', ' · Maria y Alvaro</div>']:
    rep(a, a.replace('Maria y Alvaro', '${esc(WHO()||FOLDER_NAME)}'))
rep("document.title='M&A trips';", "document.title=FOLDER_NAME;")
rep("$('#app').innerHTML=portalHTML();document.title=FOLDER_NAME;return}", "$('#app').innerHTML=portalHTML();document.title=FOLDER_NAME;applyView();return}")
rep("document.title=(t.name||'Viaje')+' · M&A trips';", "document.title=(t.name||'Viaje')+' · '+FOLDER_NAME;")
rep("const PKG=['Todo el viaje','Arenal','Papagayo'];", "const PKG=['Todo el viaje'];")
rep('<span class="faces"><img data-av="mf" alt="Maria"><img data-av="af" alt="Alvaro"></span>Los Viajes de Maria y Alvaro</span>', '<span class="faces" id="faces"></span><span id="bname">Wayfold</span></span>')
rep('<button class="tchip" id="wfLock" type="button" hidden', '<button class="tchip" id="wfSet" type="button" hidden>Ajustes</button><button class="tchip" id="wfLock" type="button" hidden')
rep("function paintFaces(){document.querySelectorAll('[data-av]').forEach(i=>i.src=AV[i.dataset.av])}",
    "function paintFaces(){$('#bname').textContent=FOLDER_NAME;$('#faces').innerHTML=[AV.mf,AV.af].filter(Boolean).map(u=>`<img src=\"${u}\" alt=\"\">`).join('')}")
rep("const r=await fetch('/_blob/'+f.asset);if(!r.ok)throw new Error('descarga');const ct=(await r.text()).trim();", "const ct=(await (await assets.get(f.asset)).text()).trim();")
rep("const IMG=a=>a?(BLOBS&&BLOBS[a]||'img/'+a):'';", "const IMG=a=>a&&BLOBS&&BLOBS[a]||'';")

rep('<option>Maria</option><option>Alvaro</option><option>Los dos</option>', "${(FMETA.people||[]).map(p=>`<option>${esc(p.name)}</option>`).join('')}${(FMETA.people||[]).length>1?'<option>Todos</option>':''}")
rep('placeholder="Ej.: Pasaporte de Maria"', 'placeholder="Ej.: Pasaporte"')
rep('<section class="portal-h">', '<section class="portal-h" style="${esc(coverStyle())}">')
# escena por defecto sin Costa Rica: papel plegado en el color de la carpeta (tools/cloud-extras.js)
rep("function scene(id){", """function scene(id){return foldSVG(id)}
function sceneCR(id){""")
# documentos: en una carpeta en la nube ya van cifrados con la clave de la carpeta, sin segunda contraseña
rep("function vLock(msg){", "function vLock(msg){return;")
rep("${vKey?'<button class=\"btn\" type=\"button\" data-vlock>Cerrar caja fuerte</button>':''}", "")
rep("<p>Pasaportes, carnets y reservas, cifrados en vuestro dispositivo con una clave que solo sabéis vosotros. Sin la clave nadie puede leerlos. Nunca salen en el PDF.</p>", "<p>Pasaportes, carnets, billetes y reservas. Van cifrados: solo los miembros de la carpeta pueden verlos. Nunca salen en el PDF.</p>")
# monedas: cualquier moneda con su cambio en el presupuesto
s_cur = "function toEur(t,amt,c){const r=(t.budget||{}).rates||{};return c==='EUR'?amt:c==='USD'?amt/(+r.USD||1.17):amt/(+r.CRC||590)}"
rep(s_cur, "function toEur(t,amt,c){const r=(t.budget||{}).rates||{};return c==='EUR'?amt:amt/(+r[c]||({USD:1.17,CRC:590,JPY:177,GBP:.86}[c])||1)}")
rep("o.textContent=`${money(e,'EUR')} = ${money(e*(+r.USD||1.17),'USD')} = ${money(e*(+r.CRC||590),'CRC')}`", "o.textContent=[money(e,'EUR'),...Object.keys(r).map(c=>money(e*(+r[c]||0),c))].join(' = ')")
rep("const CURS=['EUR','USD','CRC'];", "const CURS=['EUR','JPY','USD','GBP','CRC'];")
# pegatinas: si el viaje no tiene las suyas, se reparten las de los Ajustes de la carpeta
rep("const DECO=t=>t.deco||{},", "const DECO=t=>{const d=t.deco||{},L=(FMETA.stickers||[]).filter(x=>(FMETA.stickerFor||{})[x]===t.id);if(!L.length||d.stk)return d;const ks=['hero','see','map','food','hist','tips','pics','end'],stk={};ks.forEach((k,i)=>stk[k]=L[i%L.length]);const days={};let n=ks.length;const a=pd(t.start),b=pd(t.end);for(let x=new Date(a);x<=b&&n<200;x.setDate(x.getDate()+1)){const k=iso(x);days[k]=Object.assign({stk:[L[n++%L.length]]},(d.days||{})[k]||{})}return Object.assign({},d,{stk,days})},")
# extras: cuentas del grupo, tiempo y nieve, modo «ahora» (código en tools/cloud-extras.js)
rep("${hz}\n<section class=\"band\" id=\"cal\">", "${hz}${wxHTML(t)}\n<section class=\"band\" id=\"cal\">")
rep("${prepHTML(t)}${docsHTML()}${moneyHTML(t)}${contHTML(t)}", "${prepHTML(t)}${guiasHTML(t)}${docsHTML()}${moneyHTML(t)}${splitHTML(t)}${contHTML(t)}")
rep(" drawMap();cvUpdate();rmInit();navSpy();\n}", " drawMap();cvUpdate();rmInit();navSpy();applyView();wxPaint();autoPics(T());\n}")
# tira de fotos debajo de cada plan (tools/cloud-extras.js)
rep("<p>${esc(o.more)}</p></details>`:''}${aL(itemLink(t,o))}", "<p>${esc(o.more)}</p></details>`:''}${tiraHTML(o)}${aL(itemLink(t,o))}")
rep("<small>${h?'Noche en '+esc(h.name):''}</small>", "<small>${h?'Noche en '+esc(h.name):''}</small><span class=\"wxday\" data-wxd=\"${d}\"></span>")
rep("<button type=\"button\" class=\"tocb\" data-toc aria-label=\"Índice\">☰</button>", "<button type=\"button\" class=\"tocb\" data-toc aria-label=\"Índice\">☰</button><button type=\"button\" class=\"nowb\" data-now>⚡ Ahora</button>")
rep("[[hasHoy?'hoy':'cal','Resumen'],['map','Mapa'],", "[[hasHoy?'hoy':'cal','Resumen'],['wx','Tiempo'],['map','Mapa'],")
rep("['money','Presupuesto'],['cont','Contactos']", "['money','Presupuesto'],['split','Cuentas'],['cont','Contactos']")
rep("['hoy','cal','map','see','stay','log','food','prep','docs','money','cont','pics','hist','info','tips'].includes(i)", "['hoy','cal','map','see','stay','log','food','prep','docs','money','split','cont','pics','hist','info','tips'].includes(i)||i==='wx'&&wxSpots(t).length>0")
rep("/* ---------- events ---------- */", open(os.path.join(ROOT, 'tools', 'cloud-extras.js'), encoding='utf-8').read() + open(os.path.join(ROOT, 'tools', 'cloud-viaje.js'), encoding='utf-8').read() + open(os.path.join(ROOT, 'tools', 'cloud-guias.js'), encoding='utf-8').read() + "\n/* ---------- events ---------- */")
rep("</style>\n</head>", open(os.path.join(ROOT, 'tools', 'cloud-extras.css'), encoding='utf-8').read() + "</style>\n</head>")
rep("const pic=(k,o)=>o.img?`<img src=\"${esc(IMG(o.img))}\" alt=\"\" loading=\"lazy\">`:artSVG(defArt(k,o));", "const pic=(k,o)=>o.img?`<img src=\"${esc(IMG(o.img))}\" alt=\"\" loading=\"lazy\">${o.imgBy?`<small class=\"wcr\">${esc(o.imgBy)}</small>`:''}`:foldSVG(o.id);")
rep("const pic=(k,o)=>o.img?", "const pic=(k,o)=>o.img&&fotoOK(o)?")
rep('<figure class="stay-hero"><img src="${esc(IMG(im[0].id))}" alt="${esc(im[0].c||h.name)}">', '<figure class="stay-hero"><img src="${esc(IMG(im[0].id))}" alt="${esc(im[0].c||h.name)}">${h.imgBy&&im[0].id===h.img?`<small class="wcr">${esc(h.imgBy)}</small>`:\'\'}')
rep("data.img=a.id}catch(err){toast('La foto no se pudo subir.')}", "data.img=a.id;data.imgBy='';data.imgSrc=''}catch(err){toast('La foto no se pudo subir.')}")
# cabecera con iconos en vez de cajas
SV=lambda d:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'
IC={'grid':'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
 'plus':'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>','home':'<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
 'set':'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>','out':'<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h11"/>'}
ib=lambda k,lab:SV(IC[k])+'<span>'+lab+'</span>'
rep('<span id="tlist" style="display:contents"></span><button class="tchip" id="newTrip" type="button">+ Nuevo viaje</button><span class="wfnav">', '<span class="wfnav"><span id="tlist" style="display:contents"></span><button class="ib" id="newTrip" type="button" title="Nuevo viaje" aria-label="Nuevo viaje">'+ib('plus','Nuevo')+'</button>')
rep('<a class="tchip" href="../" title="Volver a Wayfold, el portal de carpetas">Wayfold</a>', '')
rep('<header class="top" id="top">', '<header class="top" id="top"><a class="wfhome" href="../#travel" title="Volver a Mis carpetas" aria-label="Volver a Mis carpetas"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12H3.5M10 5l-7 7 7 7"/></svg><img src="../shared/marca/travel-simbolo.svg" alt="Wayfold Travel" width="96" height="96"></a>')
rep('<button class="tchip" id="wfSet" type="button" hidden>Ajustes</button>', '<button class="ib" id="wfSet" type="button" hidden title="Ajustes de la carpeta" aria-label="Ajustes">'+ib('set','Ajustes')+'</button>')
rep('<button class="tchip" id="wfLock" type="button" hidden title="Cerrar sesión en este dispositivo">Salir</button>', '<button class="ib" id="wfLock" type="button" hidden title="Cerrar sesión en este dispositivo" aria-label="Salir">'+ib('out','Salir')+'</button>')
rep("$('#tlist').innerHTML=home?'':`<button class=\"backhome\" type=\"button\" data-home>← Todos los viajes</button>`+list.map(t=>`<button class=\"tchip\" type=\"button\" data-trip=\"${esc(t.id)}\" aria-current=\"${t.id===cur}\">${esc(t.name||'Viaje')}</button>`).join('');", "$('#tlist').innerHTML='';")
rep("</style>\n</head>", """.top{display:flex;flex-wrap:nowrap;gap:12px;align-items:center}.top .brand{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:1 1 auto}
.wfnav{margin-left:auto;display:flex;gap:8px;flex:none}#newTrip{display:none}
.ib{position:relative;display:inline-grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:12px;background:#ffffff1c;color:#fff;text-decoration:none;cursor:pointer;transition:background .15s}
.ib:hover,.ib:focus-visible{background:#ffffff38}.ib[hidden]{display:none}.ib svg{display:block}.ib span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media(max-width:560px){.top{gap:8px}.wfnav{gap:6px}.ib{width:40px;height:40px;border-radius:10px}.top .brand{font-size:20px}.top .faces img{width:30px;height:30px}}
</style>
</head>""")
# página de la carpeta: arriba el próximo viaje, abajo el historial completo con opción de borrar
rep("""${up.length>1?`<h3 class="lg">Próximos</h3><div class="tgrid" style="margin-bottom:28px">${up.slice(1).map(card).join('')}</div>`:''}
${past.length?`<h3 class="lg">Ya vividos</h3><div class="tgrid" style="margin-bottom:28px">${past.map(card).join('')}</div>`:''}
<div class="tgrid">${up.length===1&&!past.length?card(up[0]):''}<button type="button" class="tcard new" data-newtrip>+ Nuevo viaje</button></div></div></section>`}""",
"""${histHTML(up,past)}</div></section>`}""")
rep("<h2>Nuestros viajes</h2>${stk('b','🧭','Los dos, eligiendo destino')}<p>Elige un viaje para verlo, o empieza uno nuevo.</p>", "<h2>Historial</h2>${stk('b','🧭','Los dos, eligiendo destino')}<p>Todos los viajes de la carpeta. Toca uno para abrirlo.</p></div><button type=\"button\" class=\"btn\" data-newtrip>+ Nuevo viaje</button><div style=\"display:none\">")
# si hay una versión nueva publicada, recargar una vez (el móvil guarda la vieja hasta 10 minutos)
import hashlib
rep("const FID=new URLSearchParams", "(()=>{const B='@@BUILD@@',k='wf-build-reload';fetch(location.pathname+'?v='+Date.now(),{cache:'no-store'}).then(r=>r.text()).then(t=>{const m=t.match(/const B='([0-9a-f]{12})'/);if(m&&m[1]!==B&&sessionStorage.getItem(k)!==m[1]){sessionStorage.setItem(k,m[1]);location.reload()}}).catch(()=>{})})();\nconst FID=new URLSearchParams")
# avisos en el calendario (.ics): el móvil avisa antes de cada vuelo, reserva y entrada al hotel
rep("const add=(uid,sum,start,end,loc,desc,allDay)=>{ev.push(['BEGIN:VEVENT',", "const add=(uid,sum,start,end,loc,desc,allDay,al)=>{ev.push(['BEGIN:VEVENT',")
rep("desc?'DESCRIPTION:'+icsTxt(desc):'','END:VEVENT'].filter(Boolean)", "desc?'DESCRIPTION:'+icsTxt(desc):'',...(al||[]).flatMap(tr=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsTxt(sum),'TRIGGER:'+tr,'END:VALARM']),'END:VEVENT'].filter(Boolean)")
rep("[f.conf&&'Localizador '+f.conf,f.notes].filter(Boolean).join('\\n'))});", "'',false,['-PT24H','-PT3H'])});")
rep("add('r-'+r.id+'-'+t.id,'🍽️ '+r.name,s,addMin(s,90),[r.name,r.city].filter(Boolean).join(', '),r.notes)", "add('r-'+r.id+'-'+t.id,'🍽️ '+r.name,s,addMin(s,90),[r.name,r.city].filter(Boolean).join(', '),'',false,['-PT2H'])")
rep("[h.conf&&'Reserva '+h.conf,h.room,h.board,h.notes].filter(Boolean).join('\\n'),true)", "[h.room,h.board].filter(Boolean).join('\\n'),true,['-PT6H'])")
# la copia del calendario sale del cifrado: sin notas ni localizadores
rep("[v.notes,route].filter(Boolean).join('\\n')", "route")
rep("v.place,v.notes,true)", "v.place,'',true)")
rep("'X-WR-CALNAME:'+icsTxt('M&A trips · '+(t.name||'Viaje'))", "'X-WR-CALNAME:'+icsTxt(FOLDER_NAME+' · '+(t.name||'Viaje'))")
# idioma: fechas y moneda en inglés si se elige English
rep("const MES=['enero',", "const EN=!!(window.WFI18N&&WFI18N.lang()==='en');\nconst MES=EN?['January','February','March','April','May','June','July','August','September','October','November','December']:['enero',")
rep("const DIA=['domingo',", "const DIA=EN?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']:['domingo',")
rep("const fmt=s=>{const d=pd(s);return `${d.getDate()} de ${MES[d.getMonth()]}`};", "const fmt=s=>{const d=pd(s);return EN?`${d.getDate()} ${MES[d.getMonth()]}`:`${d.getDate()} de ${MES[d.getMonth()]}`};")
rep("const range=t=>{const a=pd(t.start),b=pd(t.end);return ", "const range=t=>{const a=pd(t.start),b=pd(t.end);if(EN)return `${fmt(t.start)} – ${fmt(t.end)} ${b.getFullYear()}`;return ")
rep("new Intl.NumberFormat('es-ES',", "new Intl.NumberFormat(EN?'en-GB':'es-ES',")

# carpeta sin viajes: primer viaje guiado o viaje de ejemplo
rep("if(!t){$('#app').innerHTML=`<section class=\"band\"><div class=\"wrap\"><h2>Tu primer viaje</h2><p class=\"empty\">Aún no hay viajes guardados. Pulsa “Nuevo viaje” arriba para empezar.</p></div></section>`;return}",
    "if(!t){if(!FMETA.name){$('#app').innerHTML='';return}$('#app').innerHTML=`<section class=\"portal-h\" style=\"${esc(coverStyle())}\">${coverHead()}<p>${esc(FMETA.tagline||(WHO()?WHO()+': todo':'Todo')+' lo que planeamos, dónde dormimos, lo que vemos y lo que recordamos.')}</p>${duoAll('pduo')}</section><section class=\"band\"><div class=\"wrap\">${histHTML([],[])}</div></section>`;applyView();return}")

# textos personales de M&A que no deben salir en otras carpetas
rep("font-size:22px\">Los Viajes de Maria y Alvaro</span>", "font-size:22px\">${esc(FOLDER_NAME)}</span>")
rep("Todavía no hay fotos. Alvaro ya tiene la cámara preparada: las del viaje irán aquí.", "Todavía no hay fotos: las del viaje irán aquí.")

# PDF y descargas: al terminar se enseña un botón para guardar (iPhone no deja descargar tras esperar)
s = re.sub(r" downloads=\{save:async\(\{filename,data\}\)=>\{const f=new File.*?return\{status:'saved'\}\}\};", " downloads=WFDL;", s, count=1, flags=re.S)
assert " downloads=WFDL;" in s
# pegatinas y cuerpos de todos los miembros
s = re.sub(r"const stk=\(who,e,txt\)=>\{.*?\};", "const stk=(who,e,txt)=>stkAll(who,e,txt);", s, count=1, flags=re.S)
assert "const stk=(who,e,txt)=>stkAll" in s
rep("get maria(){return IMG((PEOPLE()[0]||{}).full)},get alvaro(){return IMG((PEOPLE()[1]||{}).full)}", "get maria(){return bodyAt(0)},get alvaro(){return bodyAt(1)}")
rep("const duo=c=>{const a=[AV.maria,AV.alvaro].filter(Boolean);return a.length?`<div class=\"${c}\" aria-hidden=\"true\">${a.map(u=>`<img src=\"${u}\" alt=\"\">`).join('')}</div>`:''};", "const duo=c=>duoAll(c);")
rep("$('#faces').innerHTML=[AV.mf,AV.af].filter(Boolean).map(", "$('#faces').innerHTML=[facesHTML()].map(")
rep("$('#faces').innerHTML=[facesHTML()].map(u=>`<img src=\"${u}\" alt=\"\">`).join('')", "$('#faces').innerHTML=facesHTML()")
rep("function render(){", "function render(){STKN=0;")
# mapa real de cada viaje
rep("const BM=t=>t.basemap&&t.basemap.asset?t.basemap:null;", "const BM=t=>autoBM(t)||(t.basemap&&t.basemap.asset?t.basemap:null);")
rep("add(t.places,'places');add(t.hotels", "add((t.places||[]).filter(p=>!isAirport(p)),'places');add(t.hotels")
rep("<div class=\"see\">${(t.places||[]).map(p=>", "<div class=\"see\">${(t.places||[]).filter(p=>!isAirport(p)).map(p=>")
rep("const route=(t.places||[]).filter(p=>isFinite(parseFloat(p.lat)))", "const route=(t.places||[]).filter(p=>!isAirport(p)&&isFinite(parseFloat(p.lat)))", 2)
rep('<img src="${esc(IMG(b.asset))}" alt="Mapa de la ruta" draggable="false" style="width:100%;height:100%">', '${b.tiles?tilesHTML(b):`<img src="${esc(IMG(b.asset))}" alt="Mapa de la ruta" draggable="false" style="width:100%;height:100%">`}')
rep('<img src="${esc(IMG(b.asset))}" style="width:100%;height:100%;display:block">', '${b.tiles?tilesHTML(b).replace(/ loading="lazy"/g,""):`<img src="${esc(IMG(b.asset))}" style="width:100%;height:100%;display:block">`}')
# documentos por apartados
i=s.index('body=`<div class="vgrid">${vItems.map(x=>{const m=x.m,');j=s.index("}).join('')||'<p class=\"empty\">Todavía no hay documentos. Añadid el primero abajo.</p>'}</div>",i)
s=s[:i]+'const vCard=x=>{'+s[i+len('body=`<div class="vgrid">${vItems.map(x=>{'):j]+"};body=`${vGroups(vCard)}"+s[j+len("}).join('')||'<p class=\"empty\">Todavía no hay documentos. Añadid el primero abajo.</p>'}"):]
assert 'vGroups(vCard)' in s
# álbum con estilo según el destino
rep("const HAND=\"'Caveat',cursive\",MARK=\"'Permanent Marker',cursive\";", "let HAND=\"'Caveat',cursive\",MARK=\"'Permanent Marker',cursive\",AA=null;")
rep("const PAPER='background:#efe4cf;", "let PAPER='background:#efe4cf;")
rep("const TAPES=['#f4c06c','#9fd6c8','#f29bb0','#b9c7f2','#cde58f'];", "let TAPES=['#f4c06c','#9fd6c8','#f29bb0','#b9c7f2','#cde58f'];")
a0=s.index("function albumPages(t){");a1=s.index("function albumOpen(){")
blk=s[a0:a1]
blk=blk.replace("function albumPages(t){","function albumPages(t){AA=ALB[albKey(t)];HAND=AA.hand;MARK=AA.mark;PAPER=AA.paper;TAPES=AA.tapes;",1)
blk=blk.replace("#1f3b2d","${AA.ink}").replace("#b8336a","${AA.acc}").replace("border:5px dashed #d6336c","border:5px dashed ${AA.stamp}").replace("color:#d6336c;font-size:30px","color:${AA.stamp};font-size:30px").replace("PURA<br>VIDA<br>${esc(yr)}","${albStamp(t)}")
blk=blk.replace("dood(['heart','sun','palm','wave','star','arrow'][i%6]","dood(AA.dood[i%6]").replace("dood('palm',650,700,80,6)","dood(AA.dood[2],650,700,80,6)")
blk=blk.replace('<img src="${AV.maria}" style="position:absolute;left:40px;bottom:40px;height:250px"><img src="${AV.alvaro}" style="position:absolute;left:190px;bottom:40px;height:254px">','${CASTB().slice(0,3).map((m,k)=>`<img src="${IMG(m.full)}" style="position:absolute;left:${40+k*150}px;bottom:40px;height:${250+k*4}px">`).join(\'\')}')
s=s[:a0]+blk+s[a1:]
rep('<span class="alb-n">1 / ${ps.length}</span><button type="button" class="btn sun" data-albpdf>', '<span class="alb-n">1 / ${ps.length}</span><label class="alb-th">Estilo <select data-albtheme><option value="">Automático (${esc(ALB[albAuto(t)].n)})</option>${Object.entries(ALB).map(([k,v])=>`<option value="${k}"${t.albumTheme===k?\' selected\':\'\'}>${esc(v.n)}</option>`).join(\'\')}</select></label><button type="button" class="btn sun" data-albpdf>')
rep('<button type="button" class="btn sun" data-album>Abrir el álbum</button></div>', '<button type="button" class="btn sun" data-album>Abrir el álbum</button></div><div class="albcta"><div><b>📱 Stories para Instagram</b><span class="meta">Una imagen vertical por día con vuestras fotos y el estilo del álbum, lista para subir a tu historia.</span></div><button type="button" class="btn" data-stories>Preparar stories</button></div><div class="albcta"><div><b>✨ Resumen del viaje</b><span class="meta">Días, kilómetros, cuentas y vuestros mejores momentos en un carrusel para Instagram.</span></div><button type="button" class="btn" data-recap>Ver resumen</button></div>')
rep("family=Inter:wght@900&family=Fraunces", "family=Inter:wght@900&family=Amatic+SC:wght@700&family=Shippori+Mincho:wght@600&family=Playfair+Display:ital,wght@0,700;1,400;1,700&family=Pinyon+Script&family=Fraunces")

# arranque: carpeta en Supabase
a = s.index(" vDoc=null;\n let remote=null;")
b = s.index(" useLocal=true;persist();pick();status('');render();\n})();") + len(" useLocal=true;persist();pick();status('');render();\n})();")
s = s[:a] + r""" try{W=await import('../shared/wayfold.js')}catch(e){status('No se pudo cargar Wayfold.');return}
 try{IC=await import('../shared/cover.js')}catch(e){}
 if(!W.ready){status('Wayfold aún no está conectado a su base de datos.');return}
 if(!await W.session()){location.href='../?next='+encodeURIComponent(location.pathname+location.search);return}
 if(!FID){location.href='../';return}
 try{FMETA=await W.folder(FID);RAW=await W.trips(FID)}catch(e){status(e.message||'No se pudo abrir la carpeta.');return}
 FOLDER_NAME=FMETA.name||'Wayfold';document.title=FOLDER_NAME;
 coverTheme();
 db={doc:p=>{const[c,i]=p.split('/'),tid=c==='vault'?'__vault':i;return{set:o=>guardaViaje(tid,o),get:async()=>RAW[tid]||null}}};
 assets={upload:async b=>{const id=await W.uploadImg(FID,b);BLOBS[id]=URL.createObjectURL(b);return{id}},delete:a=>W.deleteImg(FID,a),get:a=>W.img(FID,a)};
 ME=await W.session();trips={};SH={};for(const k in RAW){if(/^__[pvx]\./.test(k))SH[k]=RAW[k];else if(!k.startsWith('__')){trips[k]=RAW[k];trips[k].id=k}}
 BLOBS={};const want=new Set();JSON.stringify([trips,FMETA]).replace(/[0-9a-f]{32}\.(png|jpe?g|webp|gif)/g,m=>{want.add(m)});
 if(want.size)status('Cargando fotos…');
 await Promise.all([...want].map(async a=>{try{BLOBS[a]=URL.createObjectURL(await W.img(FID,a))}catch(e){}}));
 try{vKey=await W.docKey(FID);vDoc=RAW.__vault&&RAW.__vault.items?RAW.__vault:{v:2,items:[]};vItems=[];for(const it of vDoc.items){try{vItems.push({id:it.id,m:await vDecJ(vKey,it)})}catch(e){}}}catch(e){vDoc=null}
 $('#wfLock').hidden=false;$('#wfSet').hidden=false;paintFaces();useLocal=false;readOnly=false;pick();status('');render();mstLoad();autoMe();
 /* ?ajustes: se llega desde el portal para cambiar los de esta carpeta */
 const qs=new URLSearchParams(location.search);if(qs.has('ajustes')){qs.delete('ajustes');history.replaceState(null,'',location.pathname+'?'+qs+location.hash);setOpen('')}
})();""" + s[b:]
s = s.replace("if(!SEALED)paintFaces();", "")
rep("document.addEventListener('click',async e=>{if(!e.target.closest('#wfLock'))return;const L=await import('../shared/wf-lock.js');await L.logout();location.href='../'});",
    "document.addEventListener('click',async e=>{if(e.target.closest('#wfLock')){salirAsk();return}if(!e.target.closest('[data-salir]'))return;if(W)await W.logout();location.href='../'});")
# tocar fuera de un formulario con cambios no lo cierra, y guardar no falla si otra persona ha borrado ese elemento
rep("if(e.target.id==='ov'||e.target.closest('[data-close]')){newMode=false;closeEd()}", "if(e.target.closest('[data-close]')||e.target.id==='ov'&&!sinGuardar($('#ov'))){newMode=false;closeEd()}")
rep("if(e.key==='Escape'&&edit){", "if(e.key==='Escape'&&edit&&!sinGuardar($('#ov'))){")
rep("else Object.assign(t[edit.k].find(x=>x.id===edit.id),data)}", "else{const x=t[edit.k].find(x=>x.id===edit.id);if(x)Object.assign(x,data);else t[edit.k].push(Object.assign({id:edit.id},data))}}")
# ajustes de la carpeta: personajes (para las pegatinas con caras) y pegatinas
rep("function persist(){", r"""/* Tu cara y tu cuerpo salen solos arriba en las carpetas en las que aún no estás */
async function autoMe(){let n=0;try{if(await W.avatarToFolder(FID,()=>{},true))n++}catch(e){}try{if(await W.imagenesDeOtras(FID))n++}catch(e){}
 if(!n)return;try{const m=await W.folder(FID);await Promise.all((m.cast||[]).flatMap(c=>[c.face,c.full]).filter(a=>a&&!BLOBS[a]).map(async a=>{try{BLOBS[a]=URL.createObjectURL(await W.img(FID,a))}catch(e){}}));
  FMETA=m;paintFaces();if(setD&&setD.open)setPaint();else render()}catch(e){}}
/* ---------- Ajustes de la carpeta ----------
   Dentro de un viaje se abren los del viaje; los de la carpeta van aparte, por apartados.
   SETA: '' índice de la carpeta · clave de APC · 'viaje' */
let setD=null,SETA='';
const APC={portada:['Nombre y portada','Nombre, frase, color y foto',1],miembros:['Miembros','Quién puede abrir la carpeta'],personajes:['Personajes','La cara y el cuerpo de cada miembro',1],tuyos:['Solo para ti','Stickers, «Ahora» y animaciones en esta carpeta']};
const APCH={
 portada:()=>`<div class="wfs-f"><label>Nombre<input value="${esc(FMETA.name||'')}" data-fname maxlength="60"></label><label>Frase de portada<input value="${esc(FMETA.tagline||'')}" data-ftag maxlength="140" placeholder="Lo que planeamos, dónde dormimos y lo que recordamos."></label>
 <b class="wfs-l">Portada</b><div class="wf-card" id="wfsIc" aria-hidden="true" style="${esc(coverStyle())}">${IC?IC.coverFace(FMETA):''}</div>
 <div class="wfs-col" role="group" aria-label="Color de portada">${IC?IC.swatchesHTML(FMETA.coverImg?'':IC.coverKey(FMETA),(k,c,on)=>`<button type="button" data-fcol="${k}" title="${c.name}" aria-label="${c.name}" aria-pressed="${on}" style="background:${c.hex}">${on?IC.CHECK:''}</button>`):''}</div>
 <div class="wfs-row" style="justify-content:flex-start;gap:8px"><label class="btn alt">${FMETA.coverImg?'Cambiar la foto':'Subir una foto'}<input type="file" accept="image/*" data-fphoto class="wfs-file"></label>${FMETA.coverImg?'<button type="button" class="btn alt" data-fphx>Quitar la foto</button>':''}</div></div>`,
 miembros:()=>membersHTML(),
 personajes:()=>castHTML(),
 tuyos:()=>`<p class="meta">Solo cambia lo que ves tú en esta carpeta, en este dispositivo. Lo que no toques sigue tus Ajustes generales.</p>
 <div class="wfs-sws">${[['stickers','Mis stickers','Junto a los planes que encajen'],['autonow','Abrir «Ahora» solo','Al entrar durante un viaje'],['motion','Animaciones y transiciones','']].map(([k,l,d])=>`<label class="wfs-sw"><input type="checkbox" data-fpref="${k}"${FPREF(k)?' checked':''}><span><b>${l}</b>${d?`<small>${d}</small>`:''}</span></label>`).join('')}</div>
 ${['stickers','autonow','motion'].some(k=>localStorage.getItem(FPK(k)))?'<button type="button" class="btn alt" data-fprefx style="margin-top:14px">Usar mis Ajustes generales</button>':''}`};
const CHV='<svg class="wfs-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',BCK='<svg class="wfs-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3.5M10 5l-7 7 7 7"/></svg>';
function setHTML(){const tr=CUR(),end='<p class="wfs-msg" id="wfsMsg" role="status"></p><div class="wfs-row"><button type="button" class="btn" data-sclose>Hecho</button></div></div>';
 if(SETA==='viaje'&&tr)return `<div class="wfs">${tsHTML(tr)}<button type="button" class="wfs-go" data-seta=""><span><b>Ajustes de la carpeta</b><small data-noi18n>${esc(FOLDER_NAME)}</small></span>${CHV}</button>${end}`;
 const a=APC[SETA]&&(!APC[SETA][2]||FADM())?SETA:'';
 if(a)return `<div class="wfs"><button type="button" class="wfs-bk" data-seta="">${BCK}Ajustes de la carpeta</button><h3 tabindex="-1" autofocus>${APC[a][0]}</h3>${APCH[a]()}${end}`;
 return `<div class="wfs">${tr?`<button type="button" class="wfs-bk" data-seta="viaje">${BCK}Ajustes del viaje</button>`:''}<h3 tabindex="-1" autofocus>Ajustes de ${esc(FOLDER_NAME)}</h3><p class="meta">Solo valen para esta carpeta. Tu nombre, tu correo, el idioma y la contraseña son comunes a todas y están en <a href="../#perfil">Ajustes generales</a>.</p>
 <div class="wfs-ap">${Object.entries(APC).filter(([,x])=>!x[2]||FADM()).map(([k,[t,d]])=>`<button type="button" class="wfs-go" data-seta="${k}"><span><b>${t}</b><small>${d}</small></span>${CHV}</button>`).join('')}</div>${FADM()?'':'<p class="meta" style="margin-top:14px">El nombre, la portada y los personajes los cambian los administradores de la carpeta.</p>'}${end}`}
function setGo(a){SETA=a;CPICK=-1;setPaint();setD.scrollTop=0;const h=setD.querySelector('[autofocus]');h&&h.focus({preventScroll:true})}
function setOpen(a){if(!setD){setD=document.createElement('dialog');setD.className='wfsd';document.body.appendChild(setD);setD.addEventListener('close',()=>{paintFaces();render()})}if(!setD.open)setD.showModal();setGo(a)}
async function setSave(msg){const{id:_i,owner:_o,...meta}=FMETA;$('#wfsMsg').textContent='Guardando…';try{await W.updateFolder(FID,meta);$('#wfsMsg').textContent=msg||'Guardado.'}catch(e){$('#wfsMsg').textContent=e.message}}
function setPaint(){setD.innerHTML=setHTML()}
async function upPlain(f){const id=await W.uploadImg(FID,f);BLOBS[id]=URL.createObjectURL(f);return id}
document.addEventListener('click',async e=>{
 if(e.target.closest('#wfSet')){setOpen(CUR()?'viaje':'');return}
 if(!setD||!setD.contains(e.target))return;
 if(e.target.closest('[data-sclose]')){setD.close();return}
 const sg=e.target.closest('[data-seta]');if(sg){setGo(sg.dataset.seta);return}
 if(e.target.closest('[data-fprefx]')){['stickers','autonow','motion'].forEach(k=>localStorage.removeItem(FPK(k)));setPaint();mstSync();$('#wfsMsg').textContent='Guardado.';return}
 if(e.target.closest('[data-cadd]')){FMETA.cast=(FMETA.cast||[]).concat({name:'Nuevo'});setPaint();await setSave();return}
 const fc=e.target.closest('[data-fcol]');if(fc&&IC){await coverSave({cover:fc.dataset.fcol,coverImg:null,coverShade:null});return}
 if(e.target.closest('[data-fphx]')){await coverSave({coverImg:null,coverShade:null});return}
 const cd=e.target.closest('[data-cdel]');if(cd){FMETA.cast.splice(+cd.dataset.cdel,1);setPaint();await setSave();return}
 const sd=e.target.closest('[data-sdel]');if(sd){const[a]=FMETA.stickers.splice(+sd.dataset.sdel,1);setPaint();await setSave();if(!enUso(a))W.deleteImg(FID,a).catch(()=>{});return}
});
document.addEventListener('change',async e=>{if(!setD||!setD.contains(e.target))return;const t=e.target;
 if(t.dataset.sadm!==undefined){if(!FMETA.owner)return;const u=t.dataset.sadm;FMETA.admins=(FMETA.admins||[]).filter(x=>x!==u);if(t.checked)FMETA.admins.push(u);await setSave(t.checked?'Ahora es administrador.':'Ya no es administrador.');return}
 if(t.dataset.fpref!==undefined){localStorage.setItem(FPK(t.dataset.fpref),t.checked?'on':'off');const k=t.dataset.fpref;setPaint();setD.querySelector(`[data-fpref="${k}"]`).focus({preventScroll:true});mstSync();$('#wfsMsg').textContent='Guardado.';return}
 if(t.dataset.fname!==undefined){const n=t.value.trim();if(!n)return;FMETA.name=n;delete FMETA.mono;delete FMETA.sub;FOLDER_NAME=n;document.title=n;paintFaces();$('#wfsIc').innerHTML=IC?IC.coverFace(FMETA):'';await setSave('Nombre cambiado.');return}
 if(t.dataset.fphoto!==undefined&&t.files[0]){const file=t.files[0];t.value='';$('#wfsMsg').textContent='Preparando la foto…';try{const r=await IC.preparePhoto(file);$('#wfsMsg').textContent='Subiendo la foto…';const id=await upPlain(r.blob);await coverSave({coverImg:id,coverShade:r.shade},'Foto de portada guardada.')}catch(err){$('#wfsMsg').textContent=err.message||String(err)}return}
 if(t.dataset.ftag!==undefined){FMETA.tagline=t.value.trim();await setSave();return}
 if(t.dataset.sfor!==undefined){FMETA.stickerFor=FMETA.stickerFor||{};if(t.value)FMETA.stickerFor[t.dataset.sfor]=t.value;else delete FMETA.stickerFor[t.dataset.sfor];await setSave();return}
 if(t.dataset.cname!==undefined){FMETA.cast[+t.dataset.cname].name=t.value.trim()||'Sin nombre';await setSave();return}
 if(t.dataset.cface!==undefined&&t.files[0]){await castUp(t,'face');return}
 if(t.dataset.cfull!==undefined&&t.files[0]){await castUp(t,'full');return}
 if(t.dataset.sadd!==undefined&&t.files.length){const fs=[...t.files];FMETA.stickers=FMETA.stickers||[];let n=0;for(const f of fs){$('#wfsMsg').textContent=`Subiendo ${++n} de ${fs.length}…`;if(f.size>4*1048576)continue;FMETA.stickers.push(await upPlain(f))}setPaint();await setSave(`${n} pegatinas subidas.`)}
});
function persist(){""")
rep("</style>\n</head>", """.wfsd{border:0;border-radius:22px;padding:0;width:min(560px,calc(100% - 20px));max-height:90vh}.wfsd::backdrop{background:#000a}
.wfs{padding:24px}.wfs h3{margin:0 0 6px;font-size:28px}.wfs h4{margin:22px 0 4px;font-size:18px}.wfs .meta{margin:0 0 10px}
.wfs .btn.sm{min-height:36px;padding:6px 12px;font-size:14px;cursor:pointer}.wfs label.btn{display:inline-flex;align-items:center;cursor:pointer}
.wfs-stk{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px}.wfs-stk span{position:relative}.wfs-stk span{display:flex;flex-direction:column;gap:4px;width:96px}.wfs-stk select{font:inherit;font-size:12px;width:96px}.wfs-stk img{width:96px;height:84px;object-fit:contain;background:var(--panel);border-radius:10px}.wfs-stk .x{position:absolute;top:-6px;right:-6px}
.wfs-f{display:grid;gap:10px}.wfs-f label{display:grid;gap:4px;font-weight:600}.wfs-f input{font:inherit;font-weight:400;padding:9px 11px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--ink)}
.wfs-sws{display:grid;gap:2px}.wfs-sw{display:flex;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer}.wfs-sw input{width:22px;height:22px;flex:none;accent-color:var(--ink)}.wfs-sw span{display:flex;flex-direction:column}.wfs-sw small{color:var(--mute);font-size:13px}
.wfs-go{display:flex;align-items:center;gap:16px;width:100%;min-height:72px;padding:12px 0;border:0;border-bottom:1px solid var(--line);background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.wfs-go span{flex:1;min-width:0}.wfs-go b,.wfs-go small{display:block}.wfs-go small{font-size:14px;color:var(--mute)}.wfs-ap{border-top:1px solid var(--line)}
.wfs-bk{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0;margin:-8px 0 4px;border:0;background:none;color:inherit;font:inherit;cursor:pointer}.wfs-ch{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.wfs-msg{min-height:1.3em;color:var(--mute)}.wfs-row{display:flex;justify-content:flex-end}
</style>
</head>""")
# tipografía de la interfaz: DM Sans local. El dosier en PDF (.pg), el álbum y las stories conservan sus letras.
i=s.index('<style>');j=s.index('</style>',i);css=s[i:j].split('\n')
css=[l if l.startswith('.pg') else re.sub(r'''(["'])(?:Cormorant Garamond|Instrument Sans)\1[^;}!]*''','"DM Sans",system-ui,sans-serif',l) for l in css]
s=s[:i]+'\n'.join(css)+s[j:]
rep("</style>\n</head>", open(os.path.join(ROOT, 'tools', 'cloud-theme.css'), encoding='utf-8').read() + open(os.path.join(ROOT, 'tools', 'cloud-viaje.css'), encoding='utf-8').read() + open(os.path.join(ROOT, 'tools', 'cloud-guias.css'), encoding='utf-8').read() + "</style>\n</head>")
# textos: tocar enseña, no edita; y las frases no son siempre ticas
rep("<h3 style=\"margin-top:36px\">Habla como un tico</h3>", "<h3 style=\"margin-top:36px\">${/costa rica/i.test(t.name)?'Habla como un tico':'Frases para el viaje'}</h3>")
rep("Lo que conviene tener en cuenta. Edítalo desde “Editar datos del viaje”.", "Lo que conviene tener en cuenta.")
rep("</span>${esc(o.title)}</span>${tag(o.st)}<span class=\"s\">${esc(o.brief??o.sub)}</span>", "</span>${esc(o.title)}</span>${tag(o.st)}<span class=\"s\">${esc(o.brief??o.sub)}</span>${o.k==='restaurants'?pedirTop(o.o):''}")
rep("<span class=\"meta\">${esc(r.city||'')}${r.date?' · '+esc(fmt(r.date))+(r.time?' '+esc(r.time):''):''}</span><span>${esc(r.notes||'')}</span>", "<span class=\"meta\">${esc(r.city||'')}${r.date?' · '+esc(fmt(r.date))+(r.time?' '+esc(r.time):''):''}</span>${pedirTop(r)||`<span>${esc(r.notes||'')}</span>`}")
# el primer arranque limpia las notas de los enlaces de lectura
rep("sub:[f.airline,f.arr&&'llega '+f.arr,f.conf", "sub:[f.airline,llegaTxt(f),f.conf")
rep("brief:[f.airline,f.arr&&'llega '+f.arr]", "brief:[f.airline,llegaTxt(f)]")
# calendario: la zona de cada hora; si no se sabe, hora flotante (sin Z), que el móvil enseña tal cual
rep("const off=isFinite(+t.utcOffset)?+t.utcOffset:-6,now", "const now")
rep("function utcStamp(date,time,off){", "function utcStamp(date,time,off){if(off===null)return utcStamp(date,time,0).slice(0,-1);")
rep("+st.slice(11,13)+min));return x.toISOString().replace(/[-:]/g,'').replace(/\\.\\d+/,'')}", "+st.slice(11,13)+min));return x.toISOString().replace(/[-:]/g,'').replace(/\\.\\d+/,'').slice(0,/Z$/.test(st)?undefined:-1)}")
rep("const fo=(TZ_OFF[(f.from||'').toUpperCase()]||(()=>off))(f.date);", "const fo=aeroOff(f.from,f.date)??offDe(t,f.date,f.dep);")
rep("const plus=/\\+1/.test(f.arr)?1:0;const ad=iso(new Date(pd(f.date).getTime()+plus*864e5));const ao=(TZ_OFF[(f.to||'').toUpperCase()]||(()=>off))(ad);e=utcStamp(ad,f.arr.replace(/\\s*\\(.*\\)/,''),ao);if(e<=s)", "const ad=llegaEl(f),ao=aeroOff(f.to,ad)??tripOff(t);e=utcStamp(ad,f.arr.replace(/\\s*\\(.*\\)/,''),ao);if(e<=s||(fo===null)!==(ao===null))")
rep("const s=utcStamp(v.date,v.time,off);", "const s=utcStamp(v.date,v.time,offDe(t,v.date,v.time));")
rep("const s=utcStamp(r.date,r.time,off);", "const s=utcStamp(r.date,r.time,offDe(t,r.date,r.time));")
rep("render();mstLoad();autoMe();", "render();mstLoad();autoMe();limpiaEnlaces();")
# sin service worker ni copia local: los datos viven en Supabase
s = re.sub(r"if\('serviceWorker'in navigator\)window\.addEventListener\('load'.*?\n", "", s, count=1)
s = s.replace('<script>\n{', '<script src="../shared/lib/supabase.js"></script>\n<script>\n{', 1)
s = s.replace('<script src="../shared/lib/supabase.js"></script>', '<script src="../shared/i18n.js"></script>\n<script src="../shared/lib/supabase.js"></script>', 1)
s = s.replace('<link rel="apple-touch-icon" href="../portal/apple-touch-icon.png">', '<link rel="apple-touch-icon" href="../portal/apple-touch-icon.png"><link rel="manifest" href="../manifest.webmanifest">', 1)
# Wayfold Travel: the cloud trip dialog includes the optional welcome brief.
rep('  return `<label class="${full}" for="${idA}">${l}<input id="${idA}" name="${n}" type="${ty===\'number\'?\'text\':ty}" inputmode="${ty===\'number\'?\'decimal\':\'text\'}" value="${v}"${req?\' required\':\'\'}></label>`}).join(\'\')+\n', '  return `<label class="${full}" for="${idA}">${l}<input id="${idA}" name="${n}" type="${ty===\'number\'?\'text\':ty}" inputmode="${ty===\'number\'?\'decimal\':\'text\'}" value="${v}"${req?\' required\':\'\'}></label>`}).join(\'\')+(k===\'trip\'?wfWelcomeFields(o):\'\')+\n')
rep(" if(edit.k==='trip'){if(newMode){const id=(data.name||'viaje').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+(data.start||'').slice(0,4)||uid();trips[id]=Object.assign({id,events:[],flights:[],hotels:[],restaurants:[],places:[],photos:[]},data);cur=id;newMode=false;location.hash=id;closeEd();save(trips[id]);render();return}Object.assign(t,data)}\n", " if(edit.k==='trip'){if(e.target.elements.welcomeReason)Object.assign(data,wfWelcomeRead(e.target));if(newMode){const id=(data.name||'viaje').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+(data.start||'').slice(0,4)||uid();trips[id]=Object.assign({id,events:[],flights:[],hotels:[],restaurants:[],places:[],photos:[]},data);cur=id;newMode=false;location.hash=id;closeEd();save(trips[id]);render();return}Object.assign(t,data)}\n")
rep('  $(\'#dlgF\').innerHTML=sc.f.map(([n,l,ty,req])=>`<label class="${n===\'name\'||ty===\'textarea\'?\'full\':\'\'}" for="nt_${n}">${l}${ty===\'textarea\'?`<textarea id="nt_${n}" name="${n}"></textarea>`:`<input id="nt_${n}" name="${n}" type="${ty}"${req||ty===\'date\'?\' required\':\'\'}>`}</label>`).join(\'\')+\'<div class="acts"><button type="button" class="btn alt" data-close>Cancelar</button><button class="btn" type="submit">Crear viaje</button></div>\';$(\'#ov\').classList.add(\'on\')}\n', '  $(\'#dlgF\').innerHTML=sc.f.map(([n,l,ty,req])=>`<label class="${n===\'name\'||ty===\'textarea\'?\'full\':\'\'}" for="nt_${n}">${l}${ty===\'textarea\'?`<textarea id="nt_${n}" name="${n}"></textarea>`:`<input id="nt_${n}" name="${n}" type="${ty}"${req||ty===\'date\'?\' required\':\'\'}>`}</label>`).join(\'\')+wfWelcomeFields({})+\'<div class="acts"><button type="button" class="btn alt" data-close>Cancelar</button><button class="btn" type="submit">Crear viaje</button></div>\';$(\'#ov\').classList.add(\'on\')}\n')
# Transfer fields and route modes are part of the shared cloud trip.
rep("}).join('')+(k==='trip'?wfWelcomeFields(o):'')+", "}).join('')+(k==='trip'?wfWelcomeFields(o):k==='events'?wfTransferFields(o):'')+")
rep("const evLink=(t,o)=>{const r=String(o.route||'').split('>').map(x=>x.trim()).filter(Boolean);if(r.length>1)return{u:gmdir(r),l:'Cómo llegar'};", "const evLink=(t,o)=>{const r=String(o.route||'').split('>').map(x=>x.trim()).filter(Boolean);if(r.length>1)return{u:o.kind==='traslado'?wfTransferMap(o,r):gmdir(r),l:'Cómo llegar'};")
rep("brief:e.place||'',more:e.notes||'',st:e.status", "brief:[e.place,e.kind==='traslado'&&e.transferDuration?tx('Estimación','Estimate')+': '+e.transferDuration:''].filter(Boolean).join(' · '),more:e.notes||'',st:e.status")
rep(" if(edit.k==='trip'){if(e.target.elements.welcomeReason)", " if(edit.k==='events'&&data.kind==='traslado')Object.assign(data,wfTransferRead(e.target));\n if(edit.k==='trip'){if(e.target.elements.welcomeReason)")
s = s.replace('@@BUILD@@', hashlib.sha256(s.encode()).hexdigest()[:12])
open(os.path.join(ROOT, 'f', 'index.html'), 'w', encoding='utf-8').write(s)
print('f/index.html', len(s))
