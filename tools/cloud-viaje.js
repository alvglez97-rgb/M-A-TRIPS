/* ================= el viaje en cinco sitios: Ahora · Itinerario · Reservas · Explorar · Más =================
   Ahora cambia con el momento: antes de salir (portada, ruta y preparativos), durante el viaje (lo siguiente, el
   resto del día y el hotel) y a la vuelta (fotos, resumen y cuentas). */

/* ---------- la hora del viaje ----------
   tripNow da la hora que marca el reloj allí. Los planes se guardan con la hora del destino, así que todo lo que
   compara («en 40 min», qué día es hoy, dónde se duerme esta noche) usa esta y no la del móvil.
   Hasta que aterriza el último vuelo de ida vale la del móvil: la salida va con la hora de casa. */
const OFFW=(()=>{try{return JSON.parse(localStorage.getItem('wf.off')||'{}')}catch(e){return {}}})();
const OFFN={ja:9,ko:9,zh:8,th:7,vi:7};
function tripOff(t){if(t.utcOffset!=null&&t.utcOffset!==''&&isFinite(+t.utcOffset))return +t.utcOffset;
 const p=(t.hotels||[]).find(h=>isFinite(parseFloat(h.lat))&&isFinite(parseFloat(h.lng))),k=p?(+p.lat).toFixed(2)+','+(+p.lng).toFixed(2):'',s=k in OFFW?k:(wxSpots(t).map(x=>x.lat+','+x.lng).find(x=>x in OFFW)||'');
 if(s)return OFFW[s];const L=natOf(t);return L&&L[0] in OFFN?OFFN[L[0]]:null}
const masDias=(d,n)=>{const x=pd(d);x.setDate(x.getDate()+n);return iso(x)};
/* Zona de cada aeropuerto. Con las de salida y llegada se sabe cuánto falta de verdad para un vuelo, también en una escala */
const AEROS={};(()=>{const fija=(n,l)=>l.split(' ').forEach(a=>AEROS[a]=()=>n),eu=(n,l)=>l.split(' ').forEach(a=>AEROS[a]=d=>euDst(d)?n+1:n),us=(n,l)=>l.split(' ').forEach(a=>AEROS[a]=d=>usDst(d)?n+1:n);
 fija(9,'HND NRT KIX ITM NGO CTS FUK OKA HIJ KIJ SDJ ICN GMP PUS');fija(8,'PEK PKX PVG SHA CAN HKG TPE SIN KUL MNL DPS');fija(7,'BKK DMK HKT CNX SGN HAN DAD CGK');fija(5.5,'DEL BOM');fija(4,'DXB AUH');fija(3,'DOH IST SAW');fija(0,'KEF');fija(-5,'BOG LIM PTY CUN');fija(-3,'EZE GRU GIG');
 eu(1,'AGP SVQ VLC BIO PMI IBZ MAH ALC SCQ OVD SDR ZAZ GRX XRY LCG VGO CDG ORY NCE LYS MRS TLS FRA MUC BER DUS HAM FCO CIA MXP LIN BGY VCE NAP BLQ PSA CTA PMO AMS EIN BRU CRL ZRH GVA BSL VIE PRG BUD WAW KRK CPH ARN OSL MLA DBV ZAG LJU');eu(0,'LPA TFN TFS ACE FUE SPC OPO FAO FNC LGW STN LTN MAN EDI DUB');eu(2,'ATH SKG JTR JMK HEL OTP SOF RIX TLL VNO');
 us(-5,'BOS IAD DCA MCO PHL CLT YYZ YUL');us(-6,'ORD MSY AUS');us(-7,'DEN SLC');us(-8,'SFO SEA SAN LAS YVR')})();
const aeroOff=(a,d)=>{const k=String(a||'').trim().toUpperCase(),f=AEROS[k]||TZ_OFF[k];return f?f(d):null};
const enUTC=(d,h,off)=>{const[y,m,x]=d.split('-').map(Number),[a,b]=String(h).split(':').map(z=>parseInt(z,10)||0);return Date.UTC(y,m-1,x,a,b)-off*36e5};
/* Cuándo aterriza: el día escrito o, si falta, el primero en que se llega después de salir */
function llegaEl(f){if(f.arrDate||!f.dep||!f.arr)return f.arrDate||f.date;if(/\+1/.test(f.arr))return masDias(f.date,1);const a=aeroOff(f.from,f.date),b=aeroOff(f.to,f.date);
 if(a===null||b===null)return f.arr<f.dep?masDias(f.date,1):f.date;const n=enUTC(f.date,f.dep,a);let d=f.date;while(enUTC(d,f.arr,b)<=n)d=masDias(d,1);return d}
/* Los vuelos del viaje. Al que le falta la hora de llegada se le calcula una aproximada (est): sin ella no se sabría si ya habéis aterrizado */
const difer=(a,b)=>{let n=b-a;if(n>12)n-=24;if(n<-12)n+=24;return n};
const vuelos=t=>(t.flights||[]).map(f=>{if(!f.date||!f.dep||f.arr)return f;const a=aeroOff(f.from,f.date),b=aeroOff(f.to,f.date)??tripOff(t);if(a===null||b===null)return f;
 const l=new Date(Math.round(enUTC(f.date,f.dep,a)/36e5+3+1.3*Math.abs(difer(a,b))+b)*36e5).toISOString();return{...f,arr:l.slice(11,13)+':00',arrDate:l.slice(0,10),est:true}});
function ultimaIda(t){if(!t.start)return null;const h=(t.hotels||[]).map(x=>x.checkin).filter(Boolean).sort()[0]||t.start,max=masDias(t.start,2),lim=h<t.start?t.start:h>max?max:h,V=vuelos(t).filter(f=>f.date&&f.arr&&f.date<=max).sort((a,b)=>(a.date+(a.dep||'')).localeCompare(b.date+(b.dep||'')));
 return V.filter(f=>f.date<=lim).pop()||V[0]||null}
/* La zona en la que está escrita cada hora: hasta aterrizar, la de casa; luego, la del destino. null si no se sabe */
function offDe(t,d,h){const u=ultimaIda(t);if(u&&d+(h||'12:00')<llegaEl(u)+u.arr){const f=(t.flights||[]).filter(f=>f.date&&f.dep).sort((a,b)=>(a.date+a.dep).localeCompare(b.date+b.dep))[0],o=f&&aeroOff(f.from,d);return o??-pd(d).getTimezoneOffset()/60}return tripOff(t)}
const saleMs=f=>{const o=f.date&&f.dep?aeroOff(f.from,f.date):null;return o===null?null:enUTC(f.date,f.dep,o)};
const llegaMs=(t,f)=>{if(!f.date||!f.arr)return null;const d=llegaEl(f),o=aeroOff(f.to,d)??tripOff(t);return o===null?null:enUTC(d,f.arr,o)};
const volando=t=>{const n=Date.now();return vuelos(t).find(f=>{const a=saleMs(f),b=llegaMs(t,f);return a!==null&&b!==null&&a<=n&&n<b})||null};
/* Milisegundos que faltan de verdad para algo con hora, o null si no se puede saber */
function faltaMs(t,k,o,d){const h=k==='flights'?o.dep:o.time;if(!d||!h)return null;if(k==='flights'){const m=saleMs(o);return m===null?null:m-Date.now()}const z=offDe(t,d,h);return z===null?null:enUTC(d,h,z)-Date.now()}
/* La hora que marca el reloj donde estáis: el aeropuerto del último vuelo aterrizado o el destino */
function tripNow(t){const n=new Date(),u=ultimaIda(t),lu=u&&llegaMs(t,u);if(lu?n.getTime()<lu:t.start&&iso(n)<t.start)return n;
 const f=vuelos(t).map(f=>({f,m:llegaMs(t,f)})).filter(x=>x.m!==null&&x.m<=n.getTime()).sort((a,b)=>a.m-b.m).pop(),off=(f?aeroOff(f.f.to,llegaEl(f.f)):null)??tripOff(t);if(off===null)return n;
 const x=new Date(n.getTime()+off*36e5);return new Date(x.getUTCFullYear(),x.getUTCMonth(),x.getUTCDate(),x.getUTCHours(),x.getUTCMinutes(),x.getUTCSeconds())}
const todayT=t=>{const n=tripNow(t);return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const enCasa=t=>{const n=tripNow(t);return Math.abs(n-new Date())<6e4};
const momento=t=>{const td=iso(todayT(t));return !t.start||td<t.start?'antes':td>(t.end||t.start)&&!volando(t)?'despues':'durante'};
const faltan=t=>Math.round((pd(t.start)-todayT(t))/864e5);
const faltaTxt=t=>{const n=faltan(t);return n===1?'Mañana':`En ${n} días`};

/* ---------- campos nuevos, todos opcionales ---------- */
[['hotels','city'],['restaurants','city'],['places','kind']].forEach(([k,tras])=>{const f=SCHEMA[k].f,i=f.findIndex(x=>x[0]===tras)+1;const n=[];
 if(!f.some(x=>x[0]==='address'))n.push(['address','Dirección (de su web oficial)','text']);n.push(['local','Nombre en el idioma de allí','text']);f.splice(i,0,...n)});
SCHEMA.restaurants.f.splice(-1,0,['conf','Nº de reserva','text']);
SCHEMA.flights.f.splice(SCHEMA.flights.f.findIndex(x=>x[0]==='arr')+1,0,['arrDate','Día de llegada (si es otro)','date']);

/* ---------- fotos de fiar: una laguna no lleva la foto de un volcán ---------- */
const CLASES=[/^(laguna|lago|lake|lagoon)$/,/^(volcan|volcano)$/,/^(catarata|cascada|waterfall|falls)$/,/^(playa|beach)$/,/^(templo|temple|santuario|shrine)$/,/^(museo|museum)$/,/^(castillo|castle)$/,/^(puente|puentes|bridge)$/,/^(mercado|market)$/,/^(rio|river)$/];
const claseDe=s=>CLASES.findIndex(r=>keyW(s).some(w=>r.test(w)));
function fotoOK(o){const m=/^Wikipedia · (.+)$/.exec(o.imgBy||'');if(!m)return true;const a=claseDe(String(o.name).split(':')[0]),b=claseDe(m[1]);return a<0||b<0||a===b}

/* ---------- enseñar el destino a un taxista ----------
   Una tarjeta limpia: petición, nombre y dirección. Nunca lleva reservas, notas ni nombres de los viajeros. */
const LLEVA={es:'Lléveme aquí, por favor',ja:'ここまでお願いします',ko:'여기로 가 주세요',zh:'请带我去这里',th:'กรุณาพาไปที่นี่',vi:'Vui lòng đưa tôi đến đây',id:'Tolong antar saya ke sini',ar:'من فضلك خذني إلى هنا',tr:'Lütfen beni buraya götürün',el:'Παρακαλώ πηγαίνετέ με εδώ',ru:'Отвезите меня сюда, пожалуйста',cs:'Prosím, odvezte mě sem',pl:'Proszę mnie tu zawieźć',hu:'Kérem, vigyen el ide',nl:'Breng me hierheen, alstublieft',de:'Bitte bringen Sie mich hierher',it:'Mi porti qui, per favore',fr:"Emmenez-moi ici, s'il vous plaît",pt:'Leve-me aqui, por favor',en:'Please take me here'};
const PEDIMOS={es:'Querríamos pedir',ja:'注文をお願いします',ko:'주문할게요',zh:'我们想点',th:'ขอสั่งอาหาร',vi:'Chúng tôi muốn gọi món',id:'Kami ingin memesan',ar:'نود أن نطلب',tr:'Sipariş vermek istiyoruz',el:'Θα θέλαμε να παραγγείλουμε',ru:'Мы хотели бы заказать',cs:'Chtěli bychom si objednat',pl:'Chcielibyśmy zamówić',hu:'Szeretnénk rendelni',nl:'Wij willen graag bestellen',de:'Wir möchten gerne bestellen',it:'Vorremmo ordinare',fr:'Nous aimerions commander',pt:'Gostaríamos de pedir',en:'We would like to order'};
const LENG={es:'Español',en:'English',ja:'日本語',ko:'한국어',zh:'中文',th:'ไทย',vi:'Tiếng Việt',id:'Bahasa Indonesia',ar:'العربية',tr:'Türkçe',el:'Ελληνικά',ru:'Русский',cs:'Čeština',pl:'Polski',hu:'Magyar',nl:'Nederlands',de:'Deutsch',it:'Italiano',fr:'Français',pt:'Português'};
const lenguaDe=t=>{const L=natOf(t);return L?L[0]:'en'};
const lenguaVer=t=>{const v=localStorage.getItem('wf-tx-'+t.id);return LLEVA[v]?v:lenguaDe(t)};
/* A dónde lleva cada cosa. Un plan sin sitio propio busca el lugar, restaurante u hotel del mismo nombre */
function parte(s){const i=String(s).indexOf(',');return i<0?{name:String(s).trim(),address:''}:{name:String(s).slice(0,i).trim(),address:String(s).slice(i+1).trim()}}
function sitioDe(t,o){const a=nrm(o.place),b=nrm(o.title);const L=[...(t.places||[]),...(t.restaurants||[]),...(t.hotels||[])].filter(x=>x.name).sort((x,y)=>y.name.length-x.name.length);
 return a&&L.find(x=>nrm(x.name)===a)||L.find(x=>{const n=nrm(x.name);return n.length>4&&(a.includes(n)||b.includes(n))})||null}
function destino(t,k,id){const o=(t[k]||[]).find(x=>x.id===id);if(!o)return null;
 if(k==='flights'){const u=ultimaIda(t);if(u&&o.date+(o.dep||'')<=u.date+(u.dep||''))return null}/* a la ida, el aeropuerto está en casa */
 if(k==='flights')return /^[A-Z]{3}$/.test(o.from||'')?{name:`Airport ${o.from}`,address:'',aero:1}:o.from?{name:o.from,address:'',aero:1}:null;
 if(k!=='events')return{name:o.name,local:o.local||'',address:o.address||'',zona:o.city||'',o,k,aero:isAirport(o)};
 const r=String(o.route||'').split('>').map(x=>x.trim()).filter(Boolean);if(r.length>1)return parte(r[r.length-1]);
 const s=sitioDe(t,o);if(s){const k2=['places','restaurants','hotels'].find(x=>(t[x]||[]).includes(s));return destino(t,k2,s.id)}
 return o.place&&!/→|>/.test(o.place)?parte(o.place):null}
/* Tarjeta a pantalla completa, por encima de cualquier diálogo. Al cerrarla se vuelve al mismo punto */
function tarjeta(html,pie){const d=document.createElement('dialog');d.className='tj';d.innerHTML=`<div class="tj-in">${html}</div><div class="tj-pie">${pie||''}<button type="button" class="btn tj-x" data-tjx>Cerrar</button></div>`;
 d.addEventListener('click',e=>{if(e.target.closest('[data-tjx]'))d.close()});d.addEventListener('close',()=>d.remove());document.body.appendChild(d);d.showModal();return d}
const lenguas=t=>[...new Set([lenguaDe(t),'en','es'])];
const chipsL=(t,l)=>`<div class="tj-l" role="group" aria-label="Idioma">${lenguas(t).map(x=>`<button type="button" data-tjl="${x}" aria-pressed="${x===l}" lang="${x}" data-noi18n>${LENG[x]}</button>`).join('')}</div>`;
function conLengua(t,pinta){let l=lenguaVer(t);const d=tarjeta('');const ver=()=>{d.querySelector('.tj-in').innerHTML=pinta(l);const p=d.querySelector('.tj-l');if(p)p.remove();d.querySelector('.tj-pie').insertAdjacentHTML('afterbegin',chipsL(t,l))};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-tjl]');if(!b)return;l=b.dataset.tjl;localStorage.setItem('wf-tx-'+t.id,l);ver();d.querySelector(`[data-tjl="${l}"]`).focus()});ver();return d}
function destinoShow(t,x){if(!x)return;conLengua(t,l=>`<div data-noi18n class="tj-c"><p class="tj-p" lang="${l}">${esc(LLEVA[l])}</p>${x.local?`<b lang="${lenguaDe(t)}">${esc(x.local)}</b><span class="tj-n2">${esc(x.name)}</span>`:`<b>${esc(x.name)}</b>`}${x.address||x.zona?`<span class="tj-a">${esc(x.address||x.zona)}</span>`:''}</div>`)}
/* Elegir destino: la siguiente parada y el hotel de esta noche, arriba */
function destinos(t){const now=tripNow(t),td=iso(todayT(t)),L=[],ya=new Set();const pon=(g,k,id)=>{const x=destino(t,k,id);if(!x||!x.name)return;const n=nrm(x.name);if(ya.has(n))return;ya.add(n);L.push({g,k,id,x})};
 const sig=todo(t).filter(x=>x.at>=now&&!/^Check-out/.test(x.o.title));for(const x of sig){const n=L.length;pon('Siguiente parada',x.o.k,x.o.o.id);if(L.length>n)break}
 const h=sleep(t,td<t.start?t.start:td)||(td<t.start?(t.hotels||[]).slice().sort((p,q)=>(p.checkin||'').localeCompare(q.checkin||''))[0]:null);if(h)pon(momento(t)==='durante'?'Esta noche':'Primera noche','hotels',h.id);
 const r='Todos los sitios';(t.hotels||[]).forEach(o=>pon(r,'hotels',o.id));(t.restaurants||[]).forEach(o=>pon(r,'restaurants',o.id));(t.places||[]).forEach(o=>pon(r,'places',o.id));(t.events||[]).forEach(o=>pon(r,'events',o.id));(t.flights||[]).forEach(o=>pon(r,'flights',o.id));return L}
function destinosOpen(){const t=T();if(!t)return;const L=destinos(t);let g='';
 wfDlg(`<h3 tabindex="-1" autofocus>Enseñar destino</h3><p class="meta">Elige un sitio y enseña la pantalla. Funciona sin cobertura y no muestra reservas ni notas.</p>${L.length>6?'<input type="search" class="ds-q" data-dsq placeholder="Buscar un sitio" aria-label="Buscar un sitio">':''}
 <div class="ds">${L.map(d=>{const c=d.g!==g?`<h4>${d.g}</h4>`:'';g=d.g;const sub=d.x.address||(d.x.aero?'':'Falta la dirección'+(d.x.zona?' · '+d.x.zona:''));return `${c}<button type="button" class="ds-i" data-dest="${d.k}|${esc(d.id)}" data-n="${esc(nrm([d.x.name,d.x.local,d.x.zona].join(' ')))}"><span><b>${esc(d.x.name)}</b>${sub?`<small${d.x.address?'':' class="falta"'}>${esc(sub)}</small>`:''}</span>${CHEV}</button>`}).join('')||'<p class="meta">Añade el alojamiento, los restaurantes o los sitios del viaje y saldrán aquí.</p>'}</div>
 <div class="wfs-row" style="margin-top:14px"><button type="button" class="btn alt" data-dclose>Cerrar</button></div>`)}
document.addEventListener('input',e=>{if(!e.target.matches('[data-dsq]'))return;const q=nrm(e.target.value).trim();wfD.querySelectorAll('.ds-i').forEach(b=>b.hidden=!!q&&!b.dataset.n.includes(q));wfD.querySelectorAll('.ds h4').forEach(h=>h.hidden=!!q)});

/* ---------- qué pedir: los platos que nos han recomendado, guardados en cada restaurante ---------- */
const PSEL=new Set();
const pedirDe=r=>(r.pedir||[]).filter(x=>x&&x.txt);
const pedirTop=r=>{const L=pedirDe(r);return L.length?`<span class="pd-t"><span>Qué pedir</span> <b data-noi18n>${esc(L.slice(0,2).map(x=>x.txt).join(' · '))}</b></span>`:''};
let PED=null;
function pedirForm(r){const x=pedirDe(r).find(x=>x.id===PED)||{};return `<form class="wfs-f pd-f" data-pdform="${esc(r.id)}"><label>Plato o consejo<input name="txt" required maxlength="120" value="${esc(x.txt||'')}"></label><label>Nombre en la carta (opcional)<input name="local" maxlength="120" value="${esc(x.local||'')}"></label><label>Quién lo recomienda (opcional)<input name="by" maxlength="60" value="${esc(x.by||'')}"></label><p class="meta">El nombre de la carta es lo que verá el camarero. Quién lo recomienda no se enseña.</p><div class="wfs-row" style="gap:8px;justify-content:flex-start">${x.id?'<button type="button" class="btn alt" data-pdx>Quitar</button>':''}<button type="button" class="btn alt" data-pdc>Cancelar</button><button type="submit" class="btn">Guardar</button></div></form>`}
function pedirHTML(r){const L=pedirDe(r);return `<section class="pd" id="pd"><div class="pd-h"><h4>Qué pedir</h4>${ADM()&&PED===null?`<button type="button" class="av-l" data-pda>+ Añadir</button>`:''}</div>
 ${L.map(x=>PED===x.id?pedirForm(r):`<div class="pd-i"><label><input type="checkbox" data-pds="${esc(x.id)}"${PSEL.has(x.id)?' checked':''}><span data-noi18n><b>${esc(x.txt)}</b>${x.local?`<small>${esc(x.local)}</small>`:''}${x.by?`<small>${esc(x.by)}</small>`:''}</span></label>${ADM()?`<button type="button" class="av-l" data-pde="${esc(x.id)}" aria-label="Editar ${esc(x.txt)}">Editar</button>`:''}</div>`).join('')}${PED==='nuevo'?pedirForm(r):''}
 ${!L.length&&PED===null?'<p class="meta">Guarda los platos que os recomienden y enséñaselos al camarero en su idioma.</p>':''}
 ${L.length?`<button type="button" class="btn" data-pdm="${esc(r.id)}">Mostrar al camarero</button>`:''}</section>`}
const pedirPaint=()=>{const s=wfD&&wfD.querySelector('#pd'),r=FICHA&&((T()||{}).restaurants||[]).find(x=>x.id===FICHA[1]);if(s&&r)s.outerHTML=pedirHTML(r)};
document.addEventListener('submit',e=>{const f=e.target.closest("[data-pdform]");if(!f)return;e.preventDefault();const t=T(),r=(t.restaurants||[]).find(x=>x.id===f.dataset.pdform);if(!r||!ADM())return;
 const v={txt:f.txt.value.trim(),local:f.local.value.trim(),by:f.by.value.trim()};if(!v.txt)return;r.pedir=r.pedir||[];
 const ya=r.pedir.find(x=>x.id===PED),igualQ=r.pedir.find(x=>x!==ya&&nrm(x.txt)===nrm(v.txt));
 if(igualQ){toast('Ese plato ya está guardado.');return}
 if(ya)Object.assign(ya,v);else r.pedir.push({id:uid(),...v});PED=null;save(t);pedirPaint();CAMBIO=true});
function pedirOpen(){const t=T();if(!t)return;const L=(t.restaurants||[]).slice().sort((a,b)=>(pedirDe(b).length>0)-(pedirDe(a).length>0)||(a.date||'9').localeCompare(b.date||'9'));
 wfDlg(`<h3 tabindex="-1" autofocus>Qué pedir</h3><p class="meta">${L.length?'Elige el restaurante para ver o añadir recomendaciones.':'Añade un restaurante en Reservas y guarda ahí los platos que os recomienden.'}</p><div class="ds">${L.map(r=>{const p=pedirDe(r);return `<button type="button" class="ds-i" data-ficha="restaurants|${esc(r.id)}"><span><b>${esc(r.name)}</b><small>${p.length?`<span data-noi18n>${esc(p.map(x=>x.txt).join(' · '))}</span>`:'Sin recomendaciones todavía'}</small></span>${CHEV}</button>`}).join('')}</div><div class="wfs-row" style="margin-top:14px"><button type="button" class="btn alt" data-dclose>Cerrar</button></div>`)}

/* ---------- ficha de consulta: tocar algo lo enseña; editarlo es otro botón ---------- */
const FICHAS=['events','flights','hotels','restaurants','places'];let FICHA=null,CAMBIO=false;
const CHEV='<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const corta=d=>pd(d).toLocaleDateString(EN?'en-GB':'es-ES',{weekday:'short',day:'numeric',month:'short'}).replace(/[.,]/g,'');
const cuando=(d,h)=>[d&&corta(d),h].filter(Boolean).join(' · ');
const horaL=f=>String(f.arr).replace(/\s*\(?\+1\)?/,'');
const llegaTxt=f=>{const d=f.arr&&llegaEl(f);return f.arr?`llega ${horaL(f)}${d&&d!==f.date?` del ${fmt(d)}`:''}`:''};
function fichaFoto(t,k,o){const s=k==='events'?sitioDe(t,o):null;const id=k==='hotels'?(hImgs(o)[0]||{}).id:k==='events'?((o.imgs||[])[0]||{}).id||(s&&fotoOK(s)?s.img||(hImgs(s)[0]||{}).id:''):fotoOK(o)?o.img:'';return id&&IMG(id)?{u:IMG(id),by:(s||o).img===id?(s||o).imgBy:''}:null}
const enDia=(t,o)=>o.date?{d:o.date,h:o.time||''}:(()=>{const e=(t.events||[]).filter(e=>e.date&&sitioDe(t,e)===o).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))[0];if(e)return{d:e.date,h:e.time||''};for(const d in t.dayPlaces||{})if((t.dayPlaces[d]||[]).some(x=>x[1]===o.id))return{d,h:''};return null})();
function ficha(k,id){const t=T(),o=t&&(t[k]||[]).find(x=>x.id===id);if(!o)return;if(!FICHA||FICHA[1]!==id)PED=null;FICHA=[k,id];const x=destino(t,k,id),im=fichaFoto(t,k,o),dia=k==='places'?enDia(t,o):null;
 const it={k,o,title:o.title||o.name||''},l=itemLink(t,it),R=[];const fila=(a,b,c)=>b&&R.push(`<div><dt>${a}</dt><dd${c||''}>${b}</dd></div>`);
 if(k==='flights'){fila('Salida',esc(cuando(o.date,o.dep))+(o.from?' · '+esc(o.from):''));fila('Llegada',esc([o.arr&&o.date&&llegaEl(o)!==o.date?cuando(llegaEl(o)):'',o.arr&&horaL(o)].filter(Boolean).join(' · '))+(o.to?' · '+esc(o.to):''));fila('Vuelo',esc([o.airline,o.number].filter(Boolean).join(' ')));if(o.dep||o.arr)R.push('<p class="meta">Cada hora es la del aeropuerto que la acompaña.</p>')}
 else if(k==='hotels'){fila('Entrada',esc(cuando(o.checkin,o.inTime)));fila('Salida',esc(cuando(o.checkout,o.outTime)));fila('Habitación',esc([o.room,o.board].filter(Boolean).join(' · ')))}
 else if(dia||o.date)fila('Cuándo',esc(cuando((dia||o).d||o.date,dia?dia.h:o.time)));
 const conDir=['hotels','restaurants','places'].includes(k);if(conDir){fila('Nombre local',esc(o.local),' data-noi18n');fila('Dirección',o.address?esc(o.address):isAirport(o)?'':`<span class="falta">Falta la dirección</span>${o.city?' · '+esc(o.city):''}`)}else if(k==='events')fila('Dónde',esc(o.place));
 fila('Reserva',o.conf?`<b>${esc(o.conf)}</b>`:'');fila('Notas',o.notes?esc(o.notes).replace(/\n/g,'<br>'):'',' data-noi18n');
 const tt=k==='flights'?`${o.from||'¿?'} → ${o.to||'¿?'}`:it.title;
 wfDlg(`<div class="fi">${im?`<figure class="fi-f"><img src="${esc(im.u)}" alt="">${im.by?`<small class="wcr">${esc(im.by)}</small>`:''}</figure>`:''}<h3 tabindex="-1" autofocus data-noi18n>${esc(tt)}</h3>${o.status?`<p class="fi-s">${tag(o.status)}</p>`:''}
 <div class="fi-b">${l?`<a class="btn" href="${esc(l.u)}" target="_blank" rel="noopener">Cómo llegar</a>`:''}${x?`<button type="button" class="btn alt" data-dest="${k}|${esc(id)}">Enseñar destino</button>`:''}</div>
 <dl class="fi-d">${R.join('')}</dl>${k==='restaurants'?pedirHTML(o):''}
 <div class="fi-p">${httpsOk(o.url)?`<a class="av-l" href="${esc(o.url)}" target="_blank" rel="noopener">Web</a>`:''}${(dia||o.date)&&k!=='flights'?`<button type="button" class="av-l" data-verdia="${esc((dia||{}).d||o.date)}">Ver en el día</button>`:k==='places'&&!isAirport(o)&&ADM()?`<button type="button" class="av-l" data-aldia="${esc(id)}">Añadir a un día</button>`:''}${ADM()?`<button type="button" class="av-l" data-fed="${k}|${esc(id)}">Editar</button>`:''}<button type="button" class="btn alt" data-dclose>Cerrar</button></div></div>`);
 wfD.scrollTop=0;wfD.addEventListener('close',()=>{FICHA=null;PED=null;PSEL.clear();if(CAMBIO){CAMBIO=false;const y=scrollY;render();scrollTo(0,y)}},{once:true})}
function alDia(id){const t=T(),o=(t.places||[]).find(x=>x.id===id);if(!o)return;wfDlg(`<h3 tabindex="-1" autofocus>Añadir a un día</h3><p class="meta" data-noi18n>${esc(o.name)}</p><form class="wfs-f" data-aldf="${esc(id)}"><label>Día<select name="d">${days(t).map(d=>`<option value="${d}"${d===pickDay(t)?' selected':''}>${esc(cuando(d))}</option>`).join('')}</select></label><label>Hora (puede quedar pendiente)<input type="time" name="h"></label><div class="wfs-row" style="gap:8px"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="submit" class="btn">Añadir</button></div></form>`)}
document.addEventListener('submit',e=>{const f=e.target.closest('[data-aldf]');if(!f)return;e.preventDefault();const t=T(),o=(t.places||[]).find(x=>x.id===f.dataset.aldf);if(!o||!ADM())return;(t.events=t.events||[]).push({id:uid(),date:f.d.value,time:f.h.value,title:o.name,place:o.name,kind:'actividad',status:'pendiente'});save(t);wfD.close();const y=scrollY;render();scrollTo(0,y);toast('Añadido al itinerario.')});
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);let b;
 if((b=q('#app [data-k]'))&&FICHAS.includes(b.dataset.k)){e.stopImmediatePropagation();e.preventDefault();ficha(b.dataset.k,b.dataset.id);return}
 if((b=q('[data-ficha]'))){const[k,id]=b.dataset.ficha.split('|');ficha(k,id);return}
 if(q('[data-destinos]')){destinosOpen();return}
 if(q('[data-pedir]')){pedirOpen();return}
 if((b=q('[data-dest]'))){const t=T(),[k,id]=b.dataset.dest.split('|');destinoShow(t,destino(t,k,id));return}
 if((b=q('[data-fed]'))){const[k,id]=b.dataset.fed.split('|');wfD.close();openEd(k,id);return}
 if((b=q('[data-verdia]'))){const d=b.dataset.verdia;if(wfD&&wfD.open)wfD.close();if(VIEW!=='plan')irA('plan');DAYSEL=d;applyView();scrollTo(0,0);return}
 if((b=q('[data-aldia]'))){alDia(b.dataset.aldia);return}
 if(q('[data-pda]')){PED='nuevo';pedirPaint();const i=wfD.querySelector('.pd-f input');i&&i.focus();return}
 if((b=q('[data-pde]'))){PED=b.dataset.pde;pedirPaint();const i=wfD.querySelector('.pd-f input');i&&i.focus();return}
 if(q('[data-pdc]')){PED=null;pedirPaint();return}
 if(q('[data-pdx]')){const t=T(),r=(t.restaurants||[]).find(x=>FICHA&&x.id===FICHA[1]);if(r&&ADM()){r.pedir=(r.pedir||[]).filter(x=>x.id!==PED);PED=null;save(t);CAMBIO=true;pedirPaint()}return}
 if((b=q('[data-pdm]'))){const t=T(),r=(t.restaurants||[]).find(x=>x.id===b.dataset.pdm);if(!r)return;const L=pedirDe(r).filter(x=>PSEL.has(x.id));if(!L.length){toast('Marca antes los platos que quieres enseñar.');return}
  conLengua(t,l=>`<div data-noi18n class="tj-c"><p class="tj-p" lang="${l}">${esc(PEDIMOS[l])}</p><ul class="tj-u">${L.map(x=>`<li><b>${esc(x.local||x.txt)}</b>${x.local?`<span>${esc(x.txt)}</span>`:''}</li>`).join('')}</ul></div>`);return}
 if(q('[data-mtrip]')){openEd('trip');return}
 if(q('[data-portada]')){portadaEd();return}
},true);
document.addEventListener('change',e=>{const c=e.target.closest('[data-pds]');if(c)PSEL[c.checked?'add':'delete'](c.dataset.pds)});

/* ---------- portada compacta ---------- */
const quienSoy=L=>L.find(m=>m.p&&ME&&m.p.uid===ME.uid)||L[0];
function elencoHTML(t){if(t.coverCast==='no'||OFFS().stk)return '';const L=gente(),C=L.filter(m=>IMG(m.full));if(!C.length)return '';
 if(L.length<=2)return `<div class="av-c" aria-hidden="true">${C.map(m=>`<img src="${esc(IMG(m.full))}" alt="">`).join('')}</div>`;
 const y=quienSoy(C),r=L.filter(m=>m!==y&&IMG(m.face));return `<div class="av-c uno" aria-hidden="true"><img src="${esc(IMG(y.full))}" alt=""><span class="av-f">${r.slice(0,4).map(m=>`<img src="${esc(IMG(m.face))}" alt="">`).join('')}${r.length>4?`<i>+${r.length-4}</i>`:''}</span></div>`}
const focoDe=t=>{const f=t.coverFoc;return f&&isFinite(f.x)&&isFinite(f.y)?`object-position:${+f.x}% ${+f.y}%`:''};
const fechas=t=>{const a=pd(t.start),b=pd(t.end||t.start),l=EN?'en-GB':'es-ES';try{return new Intl.DateTimeFormat(l,{day:'numeric',month:'long',year:'numeric'}).formatRange(a,b)}catch(e){return range(t)}};
function portadaHTML(t,m){const n=PPL().length,w=String(t.name||'').length;
 return `<section class="av-h${t.cover?' foto':''}"><div class="av-bg">${t.cover?`<img src="${esc(IMG(t.cover))}" alt="" style="${focoDe(t)}">`:foldSVG(t.id)}</div>
 <span class="av-chip">${m==='antes'?faltaTxt(t):'Viaje completado'}</span>${elencoHTML(t)}
 <div class="av-t"><p class="av-k"><span data-noi18n>${esc(FOLDER_NAME)}</span>${n?` · <span>${n} ${n===1?'viajero':'viajeros'}</span>`:''}</p><h1 data-noi18n${w>22?' class="xl"':w>12?' class="l"':''}>${esc(t.name||'Viaje')}</h1><p class="av-d" data-noi18n>${esc(fechas(t))}</p>${m==='antes'?'<button type="button" class="btn av-go" data-view="plan">Ver itinerario</button>':'<button type="button" class="btn av-go" data-recap>Ver el resumen</button>'}</div></section>`}
/* Editar portada: foto, punto de interés y si salen los personajes. No se aplica nada hasta guardar */
let PE=null;
function portadaEd(){const t=T();if(!t||!ADM())return;PE={foc:t.coverFoc?{...t.coverFoc}:null,cast:t.coverCast!=='no',file:null,url:t.cover?IMG(t.cover):''};portadaEdPaint()}
function portadaEdPaint(){const f=PE.foc||{x:50,y:50};wfDlg(`<h3 tabindex="-1" autofocus>Editar portada</h3>${PE.url?`<div class="pe-f" data-pef><img src="${esc(PE.url)}" alt=""><i style="left:${f.x}%;top:${f.y}%"></i></div><p class="meta">Toca lo que no se debe cortar. La portada lo mantendrá a la vista en el móvil y en el ordenador.</p><div class="pe-v" aria-hidden="true"><div class="m"><img src="${esc(PE.url)}" alt="" style="object-position:${f.x}% ${f.y}%"></div><div class="o"><img src="${esc(PE.url)}" alt="" style="object-position:${f.x}% ${f.y}%"></div></div>`:'<p class="meta">Sin foto, la portada usa el pliegue en el color de la carpeta.</p>'}
 <label class="wfs-sw"><input type="checkbox" data-pec${PE.cast?' checked':''}><span><b>Mostrar los personajes</b><small>Apágalo si ya salen en la foto</small></span></label>
 <div class="wfs-row" style="gap:8px;justify-content:flex-start;flex-wrap:wrap;margin-top:14px"><label class="btn alt">${PE.url?'Cambiar la foto':'Elegir una foto'}<input type="file" accept="image/*" class="wfs-file" data-pei></label>${PE.foc?'<button type="button" class="btn alt" data-per>Encuadre automático</button>':''}</div>
 <p class="wfs-msg" id="peMsg" role="status"></p><div class="wfs-row" style="gap:8px"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="button" class="btn" data-pes>Guardar portada</button></div>`)}
document.addEventListener('click',async e=>{if(!PE||!wfD||!wfD.contains(e.target))return;const f=e.target.closest('[data-pef]');
 if(f){const r=f.getBoundingClientRect(),c=v=>Math.round(Math.max(0,Math.min(100,v)));PE.foc={x:c((e.clientX-r.left)/r.width*100),y:c((e.clientY-r.top)/r.height*100)};const y=wfD.scrollTop;portadaEdPaint();wfD.scrollTop=y;return}
 if(e.target.closest('[data-per]')){PE.foc=null;portadaEdPaint();return}
 const s=e.target.closest('[data-pes]');if(s){const t=T();s.disabled=true;try{if(PE.file){$('#peMsg').textContent=L10('Subiendo la foto…');t.cover=(await assets.upload(await shrink(PE.file))).id}}catch(x){s.disabled=false;$('#peMsg').textContent=L10('La foto no se pudo subir.');return}
  if(PE.foc)t.coverFoc=PE.foc;else delete t.coverFoc;if(PE.cast)delete t.coverCast;else t.coverCast='no';PE=null;save(t);wfD.close();render();toast('Portada guardada.')}});
document.addEventListener('change',e=>{if(!PE)return;if(e.target.matches('[data-pec]'))PE.cast=e.target.checked;if(e.target.matches('[data-pei]')&&e.target.files[0]){PE.file=e.target.files[0];PE.url=URL.createObjectURL(PE.file);PE.foc=null;portadaEdPaint()}});

/* ---------- Ahora ---------- */
const todo=t=>{const L=[];days(t).forEach(d=>dayItems(t,d).forEach(o=>L.push({d,o,at:itemTime(o,d)})));return L.sort((a,b)=>a.at-b.at)};
const ICV={coche:'<path d="M5 16V11l2-5h10l2 5v5M3.5 11h17M5 16h14M6.5 16v2.5M17.5 16v2.5M8 13.5h.01M16 13.5h.01"/>',mesa:'<path d="M7 3v7a2.5 2.5 0 0 0 0 0V21M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M17 21V3c-2.500 1.500-3.500 4-3.500 7.500V13H17"/>',doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',foto:'<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.500"/><path d="M8 6l1.500-2h5L16 6"/>',cue:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/>',avion:'<path d="M10.500 13.500 3 11.500V10l7.500-1V4.500a1.500 1.500 0 0 1 3 0V9l7.500 1v1.500l-7.500 2-.5 5 2 1.500v1L12 20l-3 1v-1l2-1.500z"/>',cama:'<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.800"/>'};
const icv=k=>`<svg class="icv" viewBox="0 0 24 24" aria-hidden="true">${ICV[k]}</svg>`;
function atajos(t,m){const O=OFFS(),A=m==='despues'?[]:[['data-destinos','coche','Enseñar destino','v']];if(m==='durante'&&ME&&!O.split&&PPL().length>1)A.push(['data-gasto','cue','Apuntar gasto','a']);
 if(m==='despues'&&!O.pics)A.push(['data-view="fot"','foto','Fotos','v']);if(m==='despues'&&!(O.split&&O.money))A.push(['data-view="cue"','cue','Cuentas','a']);
 return A.length?`<div class="av-q${A.length===1?' uno':''}" style="--n:${A.length}">${A.map(([d,i,l,c])=>`<button type="button" ${d} class="${c}">${icv(i)}<span>${l}</span></button>`).join('')}</div>`:''}
const avisosHTML=t=>(t.alerts||[]).filter(a=>!a.done).map(a=>`<div class="av-a"><div><b>${esc(a.title)}</b><p>${esc(a.text)}</p>${httpsOk(a.url)?`<a class="av-l" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.l||'Abrir')}</a>`:''}</div>${ADM()?`<button type="button" class="av-l" data-alok="${esc(a.id)}">Hecho</button>`:''}</div>`).join('');
const vienenHTML=(t,solo)=>{const L=remItems(t).filter(x=>!solo||x.k==='fly');return L.length?`<section class="av-s"><h2>En las próximas 48 horas</h2><ul class="av-v">${L.map(r=>`<li><b>${esc(r.txt)}</b>${r.sub?`<span>${esc(r.sub)}</span>`:''}</li>`).join('')}</ul></section>`:''};
function rutaHTML(t){const L=[...(t.flights||[]).filter(f=>f.date).map(f=>({s:f.date+(f.dep||'12:00'),k:'flights',o:f,b:`${f.from||'¿?'} → ${f.to||'¿?'}`,m:[corta(f.date),f.dep,f.airline].filter(Boolean).join(' · ')})),...(t.hotels||[]).filter(h=>h.checkin).map(h=>{const n=nightsOf(h);return{s:h.checkin+'23',k:'hotels',o:h,b:h.name,z:cityOf(h),m:[`${corta(h.checkin)}${n?' – '+corta(h.checkout):''}`,n?`${n} ${n===1?'noche':'noches'}`:''].filter(Boolean).join(' · ')}})].sort((a,b)=>a.s.localeCompare(b.s));
 const n=days(t).length;return `<section class="av-s av-r"><div class="av-sh"><h2>Tu ruta</h2><span>${n} ${n===1?'día':'días'}</span></div>${L.length?`<ul class="av-e">${L.map(x=>{const im=x.k==='hotels'?fichaFoto(t,'hotels',x.o):null;return `<li><button type="button" data-ficha="${x.k}|${esc(x.o.id)}"><span class="av-i">${im?`<img src="${esc(im.u)}" alt="" loading="lazy">`:icv(x.k==='flights'?'avion':'cama')}</span><span class="av-x"><b data-noi18n>${esc(x.z&&nrm(x.z)!==nrm(x.b)?x.z:x.b)}</b><small>${esc(x.m)}</small>${x.z&&nrm(x.z)!==nrm(x.b)?`<small data-noi18n>${esc(x.b)}</small>`:''}</span>${CHEV}</button></li>`}).join('')}</ul>`:`<p class="meta">Añade los vuelos y el alojamiento, y aquí verás el viaje por etapas.</p><button type="button" class="btn alt" data-view="res">Ir a Reservas</button>`}</section>`}
function porHacerHTML(t){if(OFFS().prep)return '';const L=t.todos||[],h=L.filter(x=>x.done).length,F=L.filter(x=>!x.done).slice(0,4);
 return `<section class="av-s av-p"><div class="av-sh"><h2>Preparativos</h2>${L.length?`<span class="av-n">${h} de ${L.length}</span>`:''}</div>${L.length?`<div class="av-b"><i style="width:${Math.round(h/L.length*100)}%"></i></div>${F.length?`<ul class="chk">${F.map(x=>`<li><label><input type="checkbox" data-lk="todos" data-id="${esc(x.id)}"><span data-noi18n>${esc(x.text)}</span></label></li>`).join('')}</ul>`:'<p class="meta">Está todo hecho.</p>'}<button type="button" class="av-l" data-view="prep">Ver todo y la maleta</button>`:`<p class="meta">Apunta lo que falta por reservar o preparar.</p><button type="button" class="btn alt" data-view="prep">Empezar la lista</button>`}</section>`}
/* ---------- Listo para salir ----------
   Qué se podrá abrir sin cobertura en este dispositivo. Solo se marca lo que se ha comprobado aquí (W.guardado).
   Sale en «Ahora» la semana antes de salir; en Más se abre siempre. LS es lo último que se comprobó. */
let LS=null,LSB='',LSM='';
const APARATO=matchMedia('(pointer:coarse)').matches?'este móvil':'este ordenador';
const paginaURL=()=>location.origin+location.pathname;
async function listoMira(t){const F=[...new Set(JSON.stringify(t).match(/[0-9a-f]{32}\.(png|jpe?g|webp|gif)/g)||[])],D=offOf(t).docs?[]:[...new Set(vItems.filter(x=>x.m.file).map(x=>x.m.file.asset))];
 try{const [g,pag]=await Promise.all([W.guardado(FID,[...new Set([...F,...D])]),window.caches?caches.match(paginaURL()):null]),no=new Set(g.faltan);
  LS={id:t.id,datos:g.viaje,pag:!!pag,F:[F.filter(a=>!no.has(a)).length,F.length],D:[D.filter(a=>!no.has(a)).length,D.length],faltan:g.faltan};LS.ok=LS.datos&&LS.pag&&!no.size}catch(e){LS=null}
 listoPinta()}
function listoPinta(){if(VIEW==='ahora')nowPaint();const d=$('#lsD'),t=T();if(d&&t)d.innerHTML=listoHTML(t,1)}
function listoHTML(t,todo){if(!LS||LS.id!==t.id)return '';
 const f=(ok,b,s)=>`<li${ok?'':' class="no"'}><i aria-hidden="true">${ok?'<svg viewBox="0 0 24 24"><path d="M5 12.500 10 17 19 7"/></svg>':'!'}</i><span><b>${b}</b><small>${s}</small></span></li>`,it=LS.datos&&LS.pag,msg=`<p class="meta" role="status">${LSM}</p>`;
 return `<h2>Listo para salir</h2><p class="meta">${LS.ok?`Lo que habéis subido se abre sin cobertura en ${APARATO}.`:`Lo que podrás abrir sin cobertura en ${APARATO}.`}</p>${LS.ok&&!todo?'':`<ul>${f(it,'Itinerario y reservas',it?'Guardado':'Sin guardar')}${LS.F[1]?f(LS.F[0]===LS.F[1],'Fotos',`${LS.F[0]} de ${LS.F[1]} guardadas`):''}${LS.D[1]?f(LS.D[0]===LS.D[1],'Documentos de la carpeta',`${LS.D[0]} de ${LS.D[1]} guardados`):''}</ul>`}${LS.ok?'':`<button type="button" class="btn"${todo?'':' id="lsY"'} data-listo-ya${LSB?' disabled':''}>${LSB||'Guardar lo que falta'}</button>`}${LSM?msg:''}${todo?'<p class="meta">El mapa y las fotos de internet necesitan conexión. Cada persona lo guarda en su propio dispositivo.</p>':''}`}
const listoCard=t=>{const h=t.start&&t.start<=masDias(iso(todayT(t)),7)?listoHTML(t):'';return h?`<section class="av-s ls${LS.ok?' ok':''}">${h}</section>`:''};
async function listoGuarda(t){if(LSB||!LS)return;const L=LS.faltan,n=L.length;let i=0,mal=0,e$=null;LSM='';
 try{if(navigator.onLine===false)throw{code:'net'};LSB='Guardando…';listoPinta();
  if(navigator.storage&&navigator.storage.persist&&APARATO==='este móvil')navigator.storage.persist().catch(()=>{});
  if(!LS.datos)await W.guardaCarpeta(FID);
  if(!LS.pag&&window.caches){await fetch(paginaURL());await new Promise(r=>setTimeout(r,400))}
  for(const a of L){LSB=`Guardando ${++i} de ${n}…`;listoPinta();try{await W.guardaImg(FID,a)}catch(e){if(e.code!=='falta')throw e;mal++}}
 }catch(e){e$=e}
 LSB='';LSM=e$?e$.code==='sitio'?`No queda espacio en ${APARATO}. Libera un poco y vuelve a probar.`:e$.code==='net'||W.isNetErr(e$)?'Ahora no hay conexión. Vuelve a probar con wifi o datos.':'No se ha podido guardar. Vuelve a probar.':mal?mal===1?'Hay 1 archivo que ya no está disponible.':`Hay ${mal} archivos que ya no están disponibles.`:'';
 await listoMira(t);if(!LSM&&LS&&!LS.ok){LSM='Algo ha quedado sin guardar. Cierra la web, ábrela con conexión y vuelve a probar.';listoPinta()}}
document.addEventListener('click',e=>{const t=T();if(!t)return;if(e.target.closest('[data-listo-ya]')){listoGuarda(t);return}
 if(!e.target.closest('[data-listo]'))return;LSM='';wfDlg(`<div id="lsD" class="ls">${listoHTML(t,1)}</div><button type="button" class="btn alt" style="margin-top:14px" data-dclose>Cerrar</button>`);listoMira(t)});
/* ---------- Adaptarse al destino ----------
   Horas de luz: tabla 2 de Waterhouse et al. (The Lancet, 2007), para quien duerme más o menos de 23:00 a 7:00. Hacia el
   este hasta 9 husos el reloj interno se adelanta 1 h al día; hacia el oeste, y desde 10 hacia el este, se retrasa 2 h al día.
   Lo de antes y durante el vuelo, de CDC (Yellow Book) y NHS. Los textos van en los dos idiomas aquí, con tx(). */
const tx=(es,en)=>EN?en:es;
const FUENTES=[['CDC, Yellow Book: jet lag','https://www.cdc.gov/yellow-book/hcp/travel-air-sea/jet-lag-disorder.html'],['NHS: jet lag','https://www.nhs.uk/conditions/jet-lag/'],['The Lancet, 2007 (PDF)','https://fatiguemanagersnetwork.org/wp-content/uploads/Waterhouse-et-al.2007_Jet-Lag-Trends-and-Coping-Strategies.pdf'],['CDC, Yellow Book: trombosis','https://www.cdc.gov/yellow-book/hcp/travel-air-sea/deep-vein-thrombosis-and-pulmonary-embolism.html']];
const hm=h=>{const m=Math.round(((h%24)+24)%24*60);return `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`};
/* n: horas que hay que sumar al reloj de salida. d, h: día y hora de llegada. Una fila por día hasta que ya no hace falta */
function luzDias(n,d,h){const este=n>0&&n<10,w=n>0?24-n:-n,L=[];if(h>=17){d=masDias(d,1);h=0}
 for(let k=0;k<9;k++){let ev,bu;if(este){if(n+3-k<=7)break;ev=[7,n+3-k];bu=[n+5-k,n+11-k]}else{if(5-w+2*k>=-1)break;ev=[29-w+2*k,23];bu=[21-w+2*k,27-w+2*k]}
  if(!k){ev=[Math.max(ev[0],h),ev[1]];bu=[Math.max(bu[0],h),bu[1]]}bu=[Math.max(bu[0],7),Math.min(bu[1],21)];
  L.push({d:masDias(d,k),ev:ev[1]-ev[0]>=.5?ev:null,bu:bu[1]-bu[0]>=.5?bu:null})}return L}
function adapta(t){if(!t.start)return null;const V=vuelos(t).filter(f=>f.date&&f.dep&&f.arr).sort((a,b)=>(a.date+a.dep).localeCompare(b.date+b.dep)),u=ultimaIda(t),i=u?V.findIndex(f=>f.id===u.id):-1;if(i<0)return null;
 const ida=V.slice(0,i+1).filter(f=>f.date>=masDias(u.date,-2)),a=aeroOff(ida[0].from,ida[0].date),d=llegaEl(u),b=aeroOff(u.to,d)??tripOff(t);if(a===null||b===null)return null;
 const n=difer(a,b),hora=f=>{const[x,y]=horaL(f).split(':').map(Number);return x+(y||0)/60},R={n,d,est:V.some(f=>f.est),sale:ida[0].date,llega:llegaMs(t,u),corto:Math.round((pd(t.end||t.start)-pd(d))/864e5)<=2};
 /* en cada vuelo, cuánto coincide con la noche del destino (de 23:00 a 7:00) */
 const noches=(L,d,b)=>L.map(f=>{const s=saleMs(f),l=llegaMs(t,f);let m=null;if(s!==null&&l!==null)for(let k=-3;k<=1;k++){const x=enUTC(masDias(d,k),'23:00',b),p=Math.max(x,s+36e5),q=Math.min(x+8*36e5,l-36e5);if(q-p>=54e5&&(!m||q-p>m[1]))m=[p-s,q-p]}return{f,m,poco:m&&m[1]<4*36e5&&l-s>8*36e5,sabe:s!==null&&l!==null}});
 R.ida=noches(ida,d,b);
 R.dias=R.corto?[]:luzDias(n,d,hora(u));
 const z=V[V.length-1];if(z!==u&&!R.corto){const dz=llegaEl(z),c=aeroOff(z.to,dz),o=aeroOff(z.from,z.date)??b;if(c!==null&&Math.abs(difer(c,a))<=1){R.vd=dz;const v=V.slice(i+1).filter(f=>f.date>=masDias(z.date,-1));R.vs=v[0].date;R.vIda=noches(v,dz,c);const est=Math.round((pd(z.date)-pd(d))/864e5);if(est>=Math.abs(n))R.vuelta=luzDias(difer(b,c),dz,hora(z))}}
 return R}
const horasTxt=ms=>{const h=Math.max(1,Math.round(ms/36e5));return tx(`${h} ${h===1?'hora':'horas'}`,`${h} ${h===1?'hour':'hours'}`)};
const antesTxt=A=>A.n>0&&A.n<10?tx('acuéstate y levántate 1 hora antes de lo normal','go to bed and get up 1 hour earlier than usual'):tx('acuéstate y levántate 1 hora más tarde de lo normal','go to bed and get up 1 hour later than usual');
const vueloTxt=(x,casa)=>!x.sabe?tx(`Duerme solo si ${casa?'en casa':'en el destino'} es de noche.`,`Sleep only if it is night ${casa?'at home':'at your destination'}.`):x.m?tx(`Intenta dormir unas ${horasTxt(x.m[1])}, desde ${horasTxt(x.m[0])} después de despegar: ${casa?'en casa':'en el destino'} será de noche.${x.poco?' Después, como mucho siestas de 20 o 30 minutos.':''}`,`Try to sleep for about ${horasTxt(x.m[1])}, starting ${horasTxt(x.m[0])} after take-off: it will be night ${casa?'at home':'at your destination'}.${x.poco?' After that, naps of 20 or 30 minutes at most.':''}`):tx(`Intenta aguantar despierto: ${casa?'en casa':'en el destino'} será de día. Si no puedes, duerme 20 o 30 minutos.`,`Try to stay awake: it will be daytime ${casa?'at home':'at your destination'}. If you can’t, sleep for 20 or 30 minutes.`);
const luzTxt=x=>[x.bu&&tx(`Busca la luz del día de ${hm(x.bu[0])} a ${hm(x.bu[1])}.`,`Get daylight from ${hm(x.bu[0])} to ${hm(x.bu[1])}.`),x.ev&&tx(`Evita la luz fuerte de ${hm(x.ev[0])} a ${hm(x.ev[1])}.`,`Avoid bright light from ${hm(x.ev[0])} to ${hm(x.ev[1])}.`)].filter(Boolean).join(' ');
/* En el itinerario, dentro del día de salida y del de la vuelta, que es cuando sirve. La víspera no está en el itinerario: esa va en «Ahora» */
const adaptaPlan=(h,x)=>`<section class="av-s ad" data-noi18n><h3>${h}</h3>${x}<button type="button" class="av-l" data-adapta>${tx('Ver el plan completo','See the full plan')}</button></section>`;
const vuelosTxt=(L,casa)=>L.map(x=>`<p><b>${esc(x.f.from||'')} → ${esc(x.f.to||'')}.</b> ${vueloTxt(x,casa)}</p>`).join('');
const llegarTxt=L=>L&&L.length?`<p><b>${tx('El ','')}${esc(corta(L[0].d))}.</b> ${luzTxt(L[0])}</p>`:'';
function adaptaDias(t){document.querySelectorAll('#cal .ad').forEach(x=>x.remove());const A=adapta(t);if(!A||Math.abs(A.n)<3)return;const D=days(t),pon=(d,h,x)=>{const tl=document.querySelector(`#d${d} .tl`);if(tl)tl.insertAdjacentHTML('afterbegin',adaptaPlan(h,x))};
 pon(D.includes(A.sale)?A.sale:t.start,tx('Para adaptarte al destino','To adjust to your destination'),A.corto?`<p>${tx('Es una estancia corta: seguid con vuestro horario de casa siempre que podáis.','It is a short stay: keep to your home schedule whenever you can.')}</p>`:vuelosTxt(A.ida)+llegarTxt(A.dias));
 if(A.vd)pon(D.includes(A.vs)?A.vs:t.end||t.start,tx('Para volver a tu hora','To get back to your own time'),vuelosTxt(A.vIda,1)+(llegarTxt(A.vuelta)||`<p>${tx('Al llegar, vuelve a tu horario desde el primer día y sal a la calle de día.','Once home, go back to your schedule from day one and get outside in daylight.')}</p>`))}
function adaptaCard(t){const A=adapta(t);if(!A||A.corto||Math.abs(A.n)<3)return '';const f=Math.round((pd(A.sale)-pd(iso(todayT(t))))/864e5);
 return f>0&&f<=3?`<section class="av-s ad" data-noi18n><h2>${tx('Para adaptarte','To help you adjust')}</h2><p>${tx('Esta noche, ','Tonight, ')}${antesTxt(A)}.</p><button type="button" class="av-l" data-adapta>${tx('Ver el plan completo','See the full plan')}</button></section>`:''}
const adaptaVer=t=>{const A=adapta(t);return A&&Math.abs(A.n)>=3&&(momento(t)!=='despues'||iso(new Date())<=masDias(t.end||t.start,7))?A:null};
function adaptaHTML(t,A){const sec=(h,x)=>`<section><h4>${h}</h4>${x}</section>`,ul=L=>`<ul>${L.filter(Boolean).map(x=>`<li>${x}</li>`).join('')}</ul>`,tabla=L=>`<ol>${L.map(x=>`<li><b>${esc(corta(x.d))}</b><span>${luzTxt(x)}</span></li>`).join('')}</ol>`,N=hm(Math.abs(A.n)).replace(/:00$/,''),mas=A.n>0;
 const W=[0,1,2].map(k=>wxOf(t,masDias(A.d,k))).filter(w=>w&&w.lo!=null&&w.hi!=null),lo=W.length?Math.round(Math.min(...W.map(w=>w.lo))):null,hi=W.length?Math.round(Math.max(...W.map(w=>w.hi))):null;
 return `<div class="adp" data-noi18n><h3 tabindex="-1" autofocus>${tx('Adaptarse al destino','Adjusting to your destination')}</h3><p class="meta">${tx(`Allí son ${N} horas ${mas?'más':'menos'} que en casa.`,`It is ${N} hours ${mas?'ahead of':'behind'} home.`)}</p>${A.est?`<p class="adx">${tx('Falta la hora de llegada de algún vuelo, así que está calculada de forma aproximada. Añádela en Reservas para afinar el plan.','A flight is missing its arrival time, so it has been estimated. Add it in Bookings to fine-tune the plan.')}</p>`:''}`
 +(A.corto?sec(tx('Estancia corta','Short stay'),`<p>${tx('En dos días el cuerpo no llega a cambiar de hora. Comed y dormid según el horario de casa siempre que podáis.','Your body clock can’t change in two days. Eat and sleep on home time whenever you can.')}</p>`):sec(tx('Antes de salir','Before you leave'),`<p>${tx('Las dos o tres noches anteriores','For the two or three nights before')}, ${antesTxt(A)}${tx('. Si solo queda una noche, también ayuda.','. Even one night helps.')}</p>`))
 +sec(tx('En el avión','On the plane'),`${A.corto?'':ul([tx('Pon el reloj en la hora del destino al subir.','Set your watch to destination time when you board.'),...A.ida.map(x=>`<b>${esc(x.f.from||'')} → ${esc(x.f.to||'')}.</b> ${vueloTxt(x)}`)])}${ul([tx('Bebe agua y no te pases con el alcohol ni el café.','Drink water, and go easy on alcohol and coffee.'),tx('Levántate de vez en cuando y mueve los gemelos.','Get up now and then and move your calves.')])}`)
 +(A.corto?'':sec(tx('Al llegar: la luz','On arrival: light'),`<p>${tx('Es lo que más ayuda a cambiar la hora del cuerpo. Horas del destino:','It is what helps your body clock most. Destination time:')}</p>${tabla(A.dias)}<p class="meta">${tx('Para evitarla, quédate en interiores o ponte gafas de sol, pero no si conduces y ves peor. Cuando anochece, ya no hay luz que buscar.','To avoid it, stay indoors or wear sunglasses, but not if you are driving and they make it harder to see. Once it is dark there is no daylight to get.')}</p>`)
 +sec(tx('Los primeros días','The first few days'),ul([tx('Come y acuéstate a la hora local desde el primer día.','Eat and go to bed on local time from day one.'),tx('Pon el despertador para no dormir de más.','Set an alarm so you don’t oversleep.'),tx('Si te vence el sueño, una siesta de 20 o 30 minutos.','If you can’t keep going, nap for 20 or 30 minutes.'),tx('El último café, seis horas antes de acostarte.','Last coffee six hours before bed.'),tx('Deja los planes largos y conducir para cuando hayas descansado.','Leave long plans and driving until you have rested.'),lo!==null&&(lo<=8||hi>=30)&&tx(`Los primeros días, entre ${lo} y ${hi} grados: ${hi>=30?'bebe a menudo y evita el sol del mediodía':'lleva ropa por capas'}.`,`${lo} to ${hi} degrees in the first days: ${hi>=30?'drink often and avoid the midday sun':'dress in layers'}.`)])))
 +(A.vd&&!A.corto?sec(tx('Al volver a casa','Back home'),vuelosTxt(A.vIda,1)+(A.vuelta?`<p>${tx('Lo mismo, con la hora de casa:','The same, on home time:')}</p>${tabla(A.vuelta)}`:`<p>${tx('Seguramente no te habrás adaptado del todo. Vuelve a tu horario desde el primer día y sal a la calle de día.','You probably won’t have fully adjusted. Go back to your schedule from day one and get outside in daylight.')}</p>`)):'')
 +sec(tx('Medicinas y melatonina','Medicines and melatonin'),`<p>${tx('Si tomas medicación a una hora fija, estás embarazada o tienes una enfermedad, pregunta antes a tu médico. Con la melatonina las fuentes no coinciden: el CDC la contempla en dosis bajas y la sanidad británica no la recomienda. Consúltalo en la farmacia.','If you take medicine at set times, are pregnant or have a health condition, ask your doctor first. Sources disagree on melatonin: the CDC considers low doses and the NHS does not recommend it. Ask a pharmacist.')}</p>`)
 +`<p class="meta">${tx('Consejos generales, no médicos. Las horas son orientativas, para quien suele dormir de 23:00 a 7:00.','General advice, not medical. Times are a guide for people who usually sleep from 23:00 to 7:00.')}</p><p class="adf">${tx('Fuentes','Sources')}: ${FUENTES.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p><button type="button" class="btn alt" data-dclose>${tx('Cerrar','Close')}</button></div>`}
document.addEventListener('click',e=>{if(!e.target.closest('[data-adapta]'))return;const t=T(),A=t&&adapta(t);if(A){wfDlg(adaptaHTML(t,A));wfD.scrollTop=0}});
function antesHTML(t){return `${portadaHTML(t,'antes')}${adaptaCard(t)}${listoCard(t)}${atajos(t,'antes')}${avisosHTML(t)}${vienenHTML(t)}<div class="av-g">${rutaHTML(t)}${porHacerHTML(t)}</div>`}
function saldarHTML(t){if(OFFS().split||!gastos(t).length)return '';const D=settle(balances(t));return `<section class="av-s"><div class="av-sh"><h2>Cuentas del grupo</h2></div><p>${D.length?`${D.length===1?'Queda 1 pago':`Quedan ${D.length} pagos`} por cerrar.`:'Está todo saldado.'}</p><button type="button" class="av-l" data-view="cue">Ver las cuentas</button></section>`}
function despuesHTML(t){const n=(t.photos||[]).length;return `${portadaHTML(t,'despues')}${atajos(t,'despues')}<div class="av-g">${saldarHTML(t)}${OFFS().pics?'':`<section class="av-s"><div class="av-sh"><h2>Recuerdos</h2></div><p>${n?`${n} ${n===1?'foto guardada':'fotos guardadas'}.`:'Reunid aquí las fotos del viaje para el álbum.'}</p><button type="button" class="av-l" data-view="fot">${n?'Ver las fotos y el álbum':'Subir fotos'}</button></section>`}</div>${rutaHTML(t)}`}
/* ---------- La nota de la noche ----------
   Desde las 21:00, si hoy ya no queda nada con hora, «Ahora» enseña el día siguiente en una sola tarjeta. Pasada la
   medianoche y hasta las 6:00, el día que empieza. Si algo sale en menos de cuatro horas (un vuelo de madrugada), manda
   «Lo siguiente». En Más se puede abrir a cualquier hora; antes del viaje enseña el primer día. */
const subDe=x=>x.o.k==='flights'?[x.o.o.airline,llegaTxt(x.o.o)].filter(Boolean).join(' · '):x.o.k==='events'?x.o.o.place||'':x.o.o.city||'';
const horaC=h=>String(h).replace(/^0(?=\d)/,'');
function diaNota(t,now,td,up,quedan){const hh=now.getHours(),d=hh>=21?masDias(td,1):hh<6?td:null;if(!d||d>(t.end||t.start)||volando(t))return null;
 return up.some(x=>x.o.time&&(quedan(x)<4*36e5||hh>=21&&x.d===td))?null:d}
function notaTiempo(t,d,vuela){const e=vuela?' en destino':'';const w=wxOf(t,d);if(!w||w.lo==null||w.hi==null)return '';const a=Math.round(w.lo),b=Math.round(w.hi),c=w.sn>0?', con nieve':w.pp==null?'':w.pp<=20?', sin lluvia prevista':w.pp<50?', puede llover algo':', lluvia probable';
 return `<span>${a===b?`Unos ${a} grados${e}${c}.`:`Entre ${a} y ${b} grados${e}${c}.`}</span>`}
function notaHTML(t,d,H){const td=iso(todayT(t)),dia=d===td?'Hoy':d===masDias(td,1)?'Mañana':'El primer día',yo=ME?(PPL().find(p=>p.k===ME.uid)||ME).name:'',L=dayItems(t,d).map(o=>({d,o})),p=L.filter(x=>x.o.time).sort((a,b)=>a.o.time.localeCompare(b.o.time))[0],h=p?p.o.time.padStart(5,'0'):'';
 let im=null;for(const x of L)if(im=fichaFoto(t,x.o.k,x.o.o))break;if(!im&&IMG(t.cover))im={u:IMG(t.cover)};
 const vuela=p&&p.o.k==='flights',tit=!L.length?'sin planes':vuela?'toca volar':!h||h>='09:30'?'sin prisa':h<'08:00'?'toca madrugar':'desde las '+horaC(h),now=tripNow(t);
 return `<section class="av-no"><div class="av-nof">${im?`<img src="${esc(im.u)}" alt="">`:foldSVG(d)}<p><span data-noi18n>${esc(t.name)}</span>${H==='h1'?`<span data-noi18n>${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}</span>`:`<span data-noi18n>${esc(corta(d))}</span>`}</p>${im&&im.by?`<small class="wcr">${esc(im.by)}</small>`:''}</div><div class="av-not"><p class="av-noh">${H==='h1'?`Buenas noches${yo?`, <span data-noi18n>${esc(yo)}</span>`:''}`:'Nota de la noche'}</p><${H} tabindex="-1">${dia}, ${tit}.</${H}>
 <p class="av-now2">${p?`<span>${vuela?'El vuelo sale':'Lo primero es'} a la${/^0?1:/.test(p.o.time)?'':'s'} ${esc(horaC(p.o.time))}.</span> `:L.length?'<span>No hay nada con hora fija.</span> ':'<span>El día es vuestro.</span> '}${notaTiempo(t,d,vuela)}</p>
 ${L.length?`<ol>${L.slice(0,5).map(x=>`<li><button type="button" data-ficha="${x.o.k}|${esc(x.o.o.id)}"><time>${esc(x.o.time?horaC(x.o.time):'—')}</time><span><b data-noi18n>${esc(x.o.title)}</b>${subDe(x)?`<small data-noi18n>${esc(subDe(x))}</small>`:''}${x.o.k==='restaurants'&&/^(reservado|confirmado)$/.test(x.o.st||'')?'<small>Reservado</small>':''}</span></button></li>`).join('')}</ol>${L.length>5?`<p class="av-nom">Y ${L.length-5} más</p>`:''}`:''}
 <button type="button" class="btn" data-verdia="${d}">${dia==='Mañana'?'Ver mañana':dia==='Hoy'?'Ver hoy':'Ver el primer día'}</button></div></section>`}
function notaDia(t){const m=momento(t),td=iso(todayT(t));if(!t.start||m==='despues')return null;if(m==='antes')return t.start;const d=tripNow(t).getHours()<6?td:masDias(td,1);return d>(t.end||t.start)?null:d}
document.addEventListener('click',e=>{if(!e.target.closest('[data-nota]'))return;const t=T(),d=t&&notaDia(t);if(!d)return;wfDlg(`${notaHTML(t,d,'h3')}<button type="button" class="btn alt" style="margin-top:14px" data-dclose>Cerrar</button>`)});

function duranteHTML(t){const ds=days(t),now=tripNow(t),td=iso(todayT(t)),di=ds.indexOf(td),A=todo(t),fl=volando(t),pasado=x=>!x.o.time&&x.d===td&&(/^Check-out/.test(x.o.title)?now.getHours()>=12:/^Check-in/.test(x.o.title)&&now.getHours()>=21),quedan=x=>{const m=x.o.time?faltaMs(t,x.o.k,x.o.o,x.d):null;return m??x.at-now},up=A.filter(x=>quedan(x)>=0&&!pasado(x)),nx=up[0],w=wxOf(t,td),s=wxSpot(t,td),wc=s&&WX['wx.'+s.lat+','+s.lng],cu=wc&&wc.cur&&!enCasa(t)?wc.cur:null;
 const resto=up.filter(x=>x.d===td&&x!==nx);
 const h=sleep(t,td),c$=Object.keys((t.budget||{}).rates||{})[0],ph=t.phrases||[],fr=ph.length?ph[Math.floor(Date.now()/36e5)%ph.length]:null,hh=now.getHours(),yo=ME?(PPL().find(p=>p.k===ME.uid)||ME).name:'';
 const sub=subDe,nd=diaNota(t,now,td,up,quedan),hoyQ=nd&&nd!==td?up.filter(x=>x.d===td):resto;
 let nxt='<section class="av-s"><h2>Nada más planeado</h2><p class="meta">Disfrutad. Si os apetece algo, en Explorar están los sitios que guardasteis.</p><button type="button" class="btn alt" data-view="lug">Elegir un sitio</button></section>';
 if(!nx&&td>=(t.end||t.start))nxt=`<section class="av-s"><h2>Hoy termina el viaje</h2>${(t.flights||[]).some(f=>f.date>=(t.end||t.start))?'<p class="meta">Ya no queda nada en el plan. Buen regreso.</p>':'<p class="meta">No hay vuelo de vuelta guardado. Si volvéis en avión, añádelo en Reservas para tener aquí la hora.</p><button type="button" class="btn alt" data-view="res">Ir a Reservas</button>'}</section>`;
 if(nx){const k=nx.o.k,o=nx.o.o,im=fichaFoto(t,k,o),l=itemLink(t,nx.o),x=destino(t,k,o.id);
  nxt=`<section class="av-nx${im?' foto':''}"><div class="av-bg">${im?`<img src="${esc(im.u)}" alt="">`:foldSVG(o.id)}</div>${im&&im.by?`<small class="wcr">${esc(im.by)}</small>`:''}<span class="av-chip">${(ms=>ms!==null&&ms<432e5?esc(durTxt(ms).replace(/^e/,'E').replace(/^a/,'A')):nx.d===td?'Hoy':nx.d===masDias(td,1)?'Mañana':esc(cuando(nx.d)))(faltaMs(t,k,o,nx.d))}</span>${mstNow(nx)}<div class="av-t"><p class="av-k">Lo siguiente</p><h2 data-noi18n>${esc(k==='flights'?`${o.from||''} → ${o.to||''}`:nx.o.title)}</h2><p class="av-d">${esc([nx.o.time,sub(nx)].filter(Boolean).join(' · '))}</p>${k==='restaurants'?pedirTop(o):''}<div class="av-bt">${l?`<a class="btn" href="${esc(l.u)}" target="_blank" rel="noopener">Cómo llegar</a>`:''}${x?`<button type="button" class="btn" data-dest="${k}|${esc(o.id)}">Enseñar destino</button>`:''}<button type="button" class="av-l" data-ficha="${k}|${esc(o.id)}">${k==='events'?'Ver detalles':'Ver reserva'}</button></div></div></section>`}
 if(fl)nxt=`<section class="av-s"><h2>En vuelo</h2><p data-noi18n><b>${esc(fl.from||'')} → ${esc(fl.to||'')}</b></p>${fl.est?'':`<p class="meta">${esc(llegaTxt(fl).replace(/^l/,'L'))}, hora de allí.</p>`}<button type="button" class="av-l" data-ficha="flights|${esc(fl.id)}">Ver reserva</button></section>`+(nx?nxt:'');
 const dir=h&&(ll(h)||h.address||h.name);
 if(nd)nxt=notaHTML(t,nd,'h1');
 return `${nd?'':`<header class="av-now"><div><p class="av-k">Día ${di<0?ds.length:di+1} de ${ds.length} · <span data-noi18n>${esc(t.name)}</span></p><h1>${hh<6||hh>=21?'Buenas noches':hh<13?'Buenos días':'Buenas tardes'}${yo?`, <span data-noi18n>${esc(yo)}</span>`:''}</h1></div><div class="av-clk"><b>${String(hh).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}</b><small>${enCasa(t)?'':'hora local · '}${esc(DIA[now.getDay()].slice(0,3))} ${now.getDate()}</small></div>
 ${cu?`<p class="av-w">${wmo(cu.weather_code)[0]} ${deg(cu.temperature_2m)}<span>${w?`${deg(w.lo)} a ${deg(w.hi)}`:''}</span></p>`:w?`<p class="av-w">${wmo(w.c)[0]} ${deg(w.lo)} a ${deg(w.hi)}</p>`:''}</header>`}
 <div class="av-g av-du"><div>${nxt}${avisosHTML(t)}</div><div>
 ${nd&&!(nd!==td&&hoyQ.length)?'':`<section class="av-s"><div class="av-sh"><h2>${resto.length&&!nd?'Después':'Hoy'}</h2><button type="button" class="av-l" data-verdia="${td}">Día completo</button></div>${hoyQ.length?`<ol class="av-hoy">${hoyQ.map(x=>`<li><button type="button" data-ficha="${x.o.k}|${esc(x.o.o.id)}"><time>${esc(x.o.time||'—')}</time><span><b data-noi18n>${esc(x.o.title)}</b>${sub(x)?`<small>${esc(sub(x))}</small>`:''}${x.o.k==='restaurants'?pedirTop(x.o.o):''}</span></button></li>`).join('')}</ol>`:`<p class="meta">${nx&&nx.d===td?'No hay nada más apuntado para hoy.':'No queda nada más para hoy.'}</p>`}</section>`}
 ${h?`<section class="av-ho"><div><p class="av-k">Esta noche</p><button type="button" class="av-hn" data-ficha="hotels|${esc(h.id)}" data-noi18n>${esc(h.name)}</button></div><div class="av-bt">${dir?`<a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${enc(dir)}" target="_blank" rel="noopener">Volver al hotel</a>`:''}<button type="button" class="btn alt" data-dest="hotels|${esc(h.id)}">Enseñar destino</button></div></section>`:''}</div></div>
 ${atajos(t,'durante')}${vienenHTML(t,true)}
 <div class="av-g av-he">${stopsHTML(t,td,true)}<div class="av-s av-tr">${trHTML(t)}${c$&&c$!=='EUR'?`<label class="nconv"><input type="number" inputmode="decimal" id="nowCv" placeholder="1000" aria-label="Importe en ${esc(c$)}"> ${esc(c$)} = <b id="nowCvO">–</b></label>`:''}${fr?`<div class="nfr"><span class="nlab">Frase del momento</span><b data-noi18n>${esc(fr[0])}</b><span>${esc(fr[1])}</span></div>`:''}</div></div>`}
const ahoraHTML=t=>{const m=momento(t);return `<div class="wrap av ${m}">${m==='durante'&&!OFFS().now?duranteHTML(t):m==='despues'?despuesHTML(t):antesHTML(t)}</div>`};
function nowPaint(){const el=$('#ahora'),t=T();if(!el||!t||VIEW!=='ahora')return;const v=($('#nowCv')||{}).value,f=document.activeElement&&el.contains(document.activeElement)?document.activeElement.id:'';
 const h=ahoraHTML(t);if(el._h===h)return;el._h=h;el.innerHTML=h;if(v&&$('#nowCv')){$('#nowCv').value=v;nowCv()}if(f&&document.getElementById(f))document.getElementById(f).focus({preventScroll:true})}
setInterval(()=>{if(!document.hidden&&VIEW==='ahora'&&!busy())nowPaint()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy())nowPaint()});
document.addEventListener('change',e=>{if(e.target.matches('#ahora [data-lk]'))setTimeout(nowPaint,500)});
/* El despegue, una vez, el primer día de viaje */
function despega(t){if(momento(t)!=='durante'||localStorage.getItem('wf-to-'+t.id))return;localStorage.setItem('wf-to-'+t.id,'1');takeoff(t)}

/* ---------- Más ---------- */
function masHTML(t){const O=OFFS(),A=ADM(),f=(a,b,c)=>`<li><button type="button" ${a}><span><b>${b}</b>${c?`<small>${c}</small>`:''}</span>${CHEV}</button></li>`,g=(h,L)=>{const x=L.filter(Boolean).join('');return x?`<section class="av-s"><h2>${h}</h2><ul class="ma">${x}</ul></section>`:''};
 return `<div class="wrap av"><div class="av-g">${g('El viaje',[!O.now&&notaDia(t)&&f('data-nota','Nota de la noche',momento(t)==='antes'?'El primer día, de un vistazo':'El plan de mañana, de un vistazo'),adaptaVer(t)&&f('data-adapta','Adaptarse al destino','Sueño, luz y cambio de hora'),momento(t)!=='despues'&&f('data-listo','Listo para salir','Qué se abre sin cobertura'),!O.prep&&f('data-view="prep"','Preparativos','Pendientes y maleta'),f('data-view="doc"','Guías y documentos',O.docs?'Recomendaciones de quien ya ha ido':'Recomendaciones, pasaportes, billetes y seguros'),!O.food&&(t.restaurants||[]).length&&momento(t)!=='despues'&&f('data-pedir','Qué pedir','Platos para enseñar en cada restaurante'),!(O.money&&O.split)&&f('data-view="cue"','Cuentas','Presupuesto y gastos del grupo'),!O.pics&&f('data-view="fot"','Fotos','Álbum, stories y resumen'),f('data-view="info"','Información práctica','Contactos, frases y consejos')])}
 ${g('Compartir y llevar',[A&&f('data-share','Enlace para la familia','Solo lectura, sin reservas ni notas'),f('data-pdf','Descargar PDF','El dosier del viaje'),f('data-ics','Sincronizar con Calendario','Una copia del viaje, que no se actualiza sola')])}
 ${g('Ajustes',[A&&f('data-portada','Editar portada','Foto, encuadre y personajes'),A&&f('data-mtrip','Datos del viaje','Destino, fechas y consejos'),f('data-ajv','Ajustes del viaje','Permisos, quién viaja y secciones')])}</div></div>`}
document.addEventListener('click',e=>{if(e.target.closest('[data-ajv]'))setOpen('viaje')});

/* ---------- Explorar ---------- */
let LUGM='lista',LUGF='';
function lugPaint(t){const see=$('#see'),map=$('#map'),vh=$('#vhead');let b=$('#lgb');if(VIEW!=='lug'){if(b)b.remove();return}
 const P=(t.places||[]).filter(p=>!isAirport(p)),dia=new Map(P.map(p=>[p,enDia(t,p)])),en=P.filter(p=>dia.get(p)).length;
 if(!b){b=document.createElement('div');b.id='lgb';b.className='lgb';vh.appendChild(b)}
 b.innerHTML=`<div class="vseg">${[['lista','Lista'],['mapa','Mapa']].map(([k,l])=>`<button type="button" data-lugm="${k}" aria-pressed="${k===LUGM}">${l}</button>`).join('')}</div>${LUGM==='lista'&&P.length>1?`<div class="lgf">${[['','Todos',P.length],['si','En el plan',en],['no','Por decidir',P.length-en]].map(([k,l,n])=>`<button type="button" data-lugf="${k}" aria-pressed="${k===LUGF}">${l} <small>${n}</small></button>`).join('')}</div>`:''}<button type="button" class="btn alt" data-new="places">+ Lugar</button>`;
 if(see)see.hidden=LUGM!=='lista';if(map)map.hidden=LUGM!=='mapa';const g=see&&see.querySelector('.see');if(!g)return;
 const L=P.filter(p=>!LUGF||(LUGF==='si')===!!dia.get(p));
 g.innerHTML=L.map(p=>{const d=dia.get(p);return `<article class="lg"><button type="button" class="lg-p" data-k="places" data-id="${esc(p.id)}"><span class="pic">${pic('places',p)}</span><span class="lg-c${d?'':' no'}">${d?esc(cuando(d.d,d.h)):'Por decidir'}</span><b data-noi18n>${esc(p.name)}</b>${p.notes?`<small data-noi18n>${esc(p.notes)}</small>`:''}</button><div class="lg-b"><button type="button" class="btn alt" data-dest="places|${esc(p.id)}">Enseñar destino</button>${d?`<button type="button" class="btn" data-verdia="${d.d}">Ver en el día</button>`:ADM()?`<button type="button" class="btn" data-aldia="${esc(p.id)}">Añadir a un día</button>`:''}</div></article>`}).join('')||`<p class="empty">${P.length?'No hay sitios con este filtro.':'Guarda aquí los sitios que os apetezcan y decide el día más tarde.'}</p>`}
document.addEventListener('click',e=>{const m=e.target.closest('[data-lugm]'),f=e.target.closest('[data-lugf]');if(m){LUGM=m.dataset.lugm;applyView()}else if(f){LUGF=f.dataset.lugf;applyView()}});

/* ---------- las secciones y la barra ----------
   Las claves son las de siempre (plan, res, lug, cue, info, fot, doc), así los enlaces y el historial antiguos valen. */
const VIEWS=[['ahora','Ahora',['ahora'],'<path d="M3.5 11 12 4l8.500 7M6 9.500V20h12V9.500M10 20v-5h4v5"/>'],
 ['plan','Itinerario',['cal','wx'],'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M8 14h4"/>'],
 ['res','Reservas',['stay','log','food'],'<path d="M4 7h16v3.500a1.800 1.800 0 0 0 0 3.500v3.500H4V14a1.800 1.800 0 0 0 0-3.500z"/><path d="M14.500 7.500v9" stroke-dasharray="2 2"/>'],
 ['lug','Explorar',['see','map'],'<path d="M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>'],
 ['mas','Más',['mas'],'<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="2.800"/>'],
 ['prep','Preparativos',['prep'],'',1],['cue','Cuentas',['money','split'],'',1],['fot','Fotos',['pics'],'',1],['doc','Guías y documentos',['guias','docs'],'',1],['info','Información práctica',['cont','info','hist','tips'],'',1]];
const vDe=k=>VIEWS.find(x=>x[0]===k);
/* Durante un viaje se entra por Ahora; quien haya apagado «Abrir Ahora solo» entra por el itinerario */
const raizV=t=>t&&momento(t)==='durante'&&(!FPREF('autonow')||offOf(t).now)?'plan':'ahora';
let VIEW=(history.state||{}).wfv||null,DAYSEL=null;
/* n: cuántos pasos hay hasta la entrada del viaje. Volver atrás desde una pestaña lleva a la entrada, y desde algo de Más, a Más */
function irA(v){const s=history.state||{},n=s.wfn||(s.wfv?1:0),v0=vDe(v);VIEW=v;if(v===raizV(T())){if(n)history.replaceState(null,'')}else if(v0&&v0[4]||!s.wfv)history.pushState({wfv:v,wfn:n+1},'');else history.replaceState({wfv:v,wfn:n},'')}
window.addEventListener('popstate',e=>{VIEW=(e.state||{}).wfv||null},true);
function pickDay(t){const ds=days(t),td=iso(todayT(t));return ds.includes(td)?td:(ds.find(d=>d>=td)||ds[0])}
function applyView(){const app=$('#app'),t=T();let bar=$('#vbar');
 if(home||!t||!app.querySelector('.hero')){if(bar)bar.remove();document.body.classList.remove('wfv');try{applyMode()}catch(e){}return}
 document.body.classList.add('wfv');const OFF=OFFS(),hay=x=>x[0]==='ahora'||x[0]==='mas'||x[0]==='info'||x[2].some(id=>!OFF[id]);
 if(!VIEW||!vDe(VIEW)||!hay(vDe(VIEW)))VIEW=raizV(t);const v=vDe(VIEW),show=new Set(v[2].filter(id=>!OFF[id]));
 if(!bar){bar=document.createElement('nav');bar.id='vbar';bar.className='vbar';bar.setAttribute('aria-label','Secciones del viaje');document.body.appendChild(bar)}
 bar.innerHTML=`<div class="vbar-in">${VIEWS.filter(x=>!x[4]&&hay(x)).map(([k,l,,ic])=>`<button type="button" data-view="${k}" aria-current="${k===VIEW||k==='mas'&&!!v[4]}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg><span>${l}</span></button>`).join('')}</div>`;
 let vh=$('#vhead');if(!vh){vh=document.createElement('div');vh.id='vhead';vh.className='vhead';app.insertBefore(vh,app.firstChild)}
 for(const id of ['ahora','mas'])if(!$('#'+id)){const s=document.createElement('section');s.id=id;s.className='band';vh.after(s)}
 const ed=$('#wfEdit');if(ed)document.body.append(ed);
 vh.dataset.v=VIEW;vh.innerHTML=`${v[4]?`<button type="button" class="av-l vh-b" data-view="mas">Más</button>`:`<span class="vh-k" data-noi18n>${esc(t.name||'Viaje')} · ${esc(fechas(t))}</span>`}<h2>${esc(v[1])}</h2>`;
 [...app.children].forEach(el=>{if(el===vh){el.hidden=VIEW==='ahora';return}if(el.classList.contains('hero')||el.classList.contains('nav')){el.hidden=true;return}el.hidden=!show.has(el.id);const h=el.querySelector(':scope>.wrap>.sh h2,:scope>.wrap>h2');if(h)h.classList.toggle('wf-dup',h.textContent.trim()===v[1])});
 if(VIEW==='ahora'){$('#ahora')._h='';nowPaint();despega(t);if(momento(t)==='antes'&&!LSB)listoMira(t)}
 if(VIEW==='mas')$('#mas').innerHTML=masHTML(t);
 if(VIEW==='plan'){const c=$('#cal'),w=$('#wx');if(c&&w)c.after(w);if(!DAYSEL||!days(t).includes(DAYSEL))DAYSEL=pickDay(t);document.querySelectorAll('#cal .day').forEach(d=>d.hidden=d.id!=='d'+DAYSEL);document.querySelectorAll('#cal .wd').forEach(b=>b.setAttribute('aria-current',String(b.dataset.go==='d'+DAYSEL)));
  const wk=$('#cal .week'),on=wk&&wk.querySelector('[aria-current=true]');if(on)wk.scrollLeft=on.offsetLeft-wk.offsetLeft-wk.clientWidth/2+on.offsetWidth/2;wxVacio();adaptaDias(t)}
 applyMode();resPaint(t,OFF);lugPaint(t);mstPaint();if(VIEW==='lug'){osmFill(t);if(LUGM==='mapa'&&typeof rmFit==='function')setTimeout(()=>{try{rmFit();drawMap()}catch(e){}},30)}}
/* Si aún no hay previsión para ningún día, una línea en vez de una fila de huecos */
function wxVacio(){const t=T(),w=$('#wx');if(!w||!t)return;const no=!days(t).some(d=>wxOf(t,d));w.classList.toggle('vacio',no);let p=w.querySelector('.wx-no');if(no&&!p){p=document.createElement('p');p.className='wx-no meta';p.textContent=L10('La previsión del tiempo aparece unas dos semanas antes de cada día.');w.querySelector('.wrap').append(p)}}
document.addEventListener('click',e=>{if(document.body.classList.contains('wfv')&&!e.target.closest('dialog')){
  const b=e.target.closest('[data-view]');if(b){const nv=b.dataset.view;if(nv===VIEW)return;const s=history.state||{},n=s.wfn||(s.wfv?1:0);
   if(nv===raizV(T())&&n){history.go(-n);scrollTo(0,0);return}
   if(nv==='mas'&&(vDe(VIEW)||[])[4]&&n>1){history.back();return}
   const ord=VIEWS.map(x=>x[0]);vt(()=>{irA(nv);applyView();window.scrollTo(0,0)},ord.indexOf(nv)>ord.indexOf(VIEW)?'fwd':'back');return}
  const g=e.target.closest('[data-go]');if(!g)return;const id=g.dataset.go;
  if(id.startsWith('d2')){e.stopImmediatePropagation();if(VIEW!=='plan')irA('plan');DAYSEL=id.slice(1);applyView();return}
  const v=VIEWS.find(x=>x[2].includes(id));if(v&&v[0]!==VIEW){irA(v[0]);applyView()}}},true);

/* Los enlaces para la familia que ya existían llevaban las notas de cada plan: se vuelven a guardar sin ellas */
function limpiaEnlaces(){if(W.isOffline&&W.isOffline())return;Object.values(trips).filter(t=>t.share&&!t.share.sinNotas&&ME&&ROLE(t,ME.uid)!=='read').forEach(async t=>{try{await W.shareTrip(FID,t.id,t,t.share);t.share.sinNotas=1;save(t)}catch(e){}})}
