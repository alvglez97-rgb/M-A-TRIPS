/* ---------- Extras de las carpetas en la nube: cuentas del grupo, fotos reales, tiempo y nieve, modo «ahora» ----------
   tools/build-cloud.py mete este archivo dentro de f/index.html. Usa las funciones de la app (T, esc, days, sleep…).
   Los gastos van en filas propias de Supabase (una por gasto),
   así dos personas a la vez no se pisan los cambios. */
let ME=null,SH={};
const shKey=(k,t)=>`__${k}.${t}.`;
const shRows=(k,t)=>Object.keys(SH).filter(r=>r.startsWith(shKey(k,t||cur))).sort((a,b)=>(SH[a].at||'').localeCompare(SH[b].at||'')).map(r=>({row:r,...SH[r]}));
async function shSave(row,o){SH[row]=o;RAW[row]=o;try{const r=await W.saveTrip(FID,row,o);if(r&&r.unido&&SH[row]===o){SH[row]=RAW[row]=r.unido;if(!busy())repaint('split',splitHTML)}return r&&r.queued?'cola':'ok'}catch(e){if(e.code==='gone')quitado(row);else toast('No se pudo guardar. Reintenta en un momento.');return ''}}
/* Un gasto o un pago nuevo: si no se guarda, se quita de la página y devuelve ''. Con el mismo id, reintentar no lo duplica */
async function gastoNuevo(t,id,o){const row=shKey('x',t.id)+id,r=await shSave(row,o);if(!r){delete SH[row];delete RAW[row]}repaint('split',splitHTML);return r}
const COLA='Guardado aquí. Se enviará al volver la conexión.';
async function shDel(row){delete SH[row];delete RAW[row];try{await W.deleteTrip(FID,row)}catch(e){toast('No se pudo borrar.')}}
const busy=()=>{const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.value||$('#ov.on')||document.querySelector('dialog[open]')};
/* ---------- lo que cambian los demás ----------
   Llega cada 45 segundos, al volver a la página y al guardar. Con un formulario abierto se espera, para no mover nada. */
const COMP=/^__[pvx]\./;let pintaLuego=false,mirando=false;
/* Pone en la página la versión unida. El viaje sigue siendo el mismo objeto: puede haber una subida de fotos usándolo. */
async function adoptar(k,o){RAW[k]=o;if(COMP.test(k)){SH[k]=o;return}
 if(k==='__vault'){const ya=new Set(((vDoc||{}).items||[]).map(x=>x.id)),hay=new Set((o.items||[]).map(x=>x.id));vDoc=o;const mas=[];for(const it of o.items||[])if(!ya.has(it.id))try{mas.push({id:it.id,m:await vDecJ(vKey,it)})}catch(e){}
  vItems=vItems.filter(x=>hay.has(x.id)).concat(mas);return}
 if(k.startsWith('__'))return;const t=trips[k];if(!t){o.id=k;trips[k]=o;return}
 for(const c in t)if(c!=='id'&&!(c in o))delete t[c];for(const c in o)if(c!=='id')t[c]=o[c]}
function quitado(k){delete RAW[k];if(COMP.test(k)){delete SH[k];return}if(!trips[k])return;delete trips[k];
 if(cur===k){cur=null;if(!home){home=true;history.replaceState(null,'',location.pathname+location.search)}closeEd();toast(L10('Otra persona ha borrado este viaje.'))}}
function repinta(){if(busy()){pintaLuego=true;return}pintaLuego=false;const y=scrollY;render();scrollTo(0,y)}
/* Las fotos que han añadido otros se descargan antes de pintarlas */
async function fotosDe(o){const a=[...new Set(JSON.stringify(o).match(/[0-9a-f]{32}\.(png|jpe?g|webp|gif)/g)||[])].filter(x=>!BLOBS[x]);await Promise.all(a.map(async x=>{try{BLOBS[x]=URL.createObjectURL(await W.img(FID,x))}catch(e){}}))}
async function guardaViaje(k,o){RAW[k]=o;let r;try{r=await W.saveTrip(FID,k,o)}catch(e){if(e.code!=='gone')throw e;quitado(k);repinta();return}
 if(!r||!r.unido){shareSync(k,o);return}
 shareSync(k,r.unido);const t=k==='__vault'?vDoc:trips[k];if(!t)return;const ya=JSON.parse(JSON.stringify(t));delete ya.id;
 await adoptar(k,W.unir(o,ya,r.unido));toast(L10('Guardado, junto con los cambios de otra persona.'));fotosDe(r.unido).then(repinta)}
async function shRefresh(){if(!W||!FID||!ME||document.hidden||mirando)return;if(busy())return;if(pintaLuego)repinta();mirando=true;
 try{const {cambios,borrados}=await W.novedades(FID,k=>k==='__vault'?vDoc:trips[k]||SH[k]);let todo=false,cuentas=false;
  for(const k of borrados){quitado(k);COMP.test(k)?cuentas=true:todo=true}
  for(const k in cambios){await adoptar(k,cambios[k]);COMP.test(k)?cuentas=true:todo=true}
  if(todo){await fotosDe(cambios);repinta()}else if(cuentas&&!busy())repaint('split',splitHTML)}catch(e){}finally{mirando=false}}
function repaint(id,fn){const el=document.getElementById(id),t=T();if(el&&t)el.outerHTML=fn(t)}
document.addEventListener('visibilitychange',shRefresh);setInterval(shRefresh,45000);
/* personas de la carpeta: clave = uid (o k, o el nombre, si aún no tiene cuenta).
   PK pasa la clave que tenía alguien antes de tener cuenta a la de ahora: los viajes ya guardados siguen con la antigua */
const PKEY=p=>p.uid||p.k||p.name;
const PK=k=>{const ps=FMETA.people||[];if(ps.some(p=>PKEY(p)===k))return k;const p=ps.find(p=>(p.antes||[]).includes(k));return p?PKEY(p):k};
const PPL=()=>{let ps=(FMETA.people||[]).map(p=>({k:PKEY(p),name:p.name}));if(ME&&!ps.some(p=>p.k===ME.uid))ps.unshift({k:ME.uid,name:ME.name});const t=!home&&typeof T==='function'?T():null;if(t&&Array.isArray(t.travelers)&&t.travelers.length){const tv=t.travelers.map(PK),f=ps.filter(p=>tv.includes(p.k));if(f.length)ps=f}return ps};
const pName=k=>(PPL().find(p=>p.k===k)||{name:'Alguien'}).name;
const ini=n=>String(n||'?').trim().slice(0,1).toUpperCase();
const hue=k=>{let h=0;for(const c of String(k))h=(h*31+c.charCodeAt(0))%360;return h};
const chip=k=>`<span class="pchip" style="--h:${hue(k)}" title="${esc(pName(k))}">${esc(ini(pName(k)))}</span>`;

/* ---------- cuentas del grupo ---------- */
const gastos=t=>shRows('x',t.id).map(x=>({...x,by:PK(x.by),for:[...new Set((x.for||[]).map(PK))]}));
function balances(t){const b={};PPL().forEach(p=>b[p.k]=0);gastos(t).forEach(x=>{const e=toEur(t,+x.amt||0,x.cur),fs=(x.for||[]).length?x.for:PPL().map(p=>p.k);b[x.by]=(b[x.by]||0)+e;fs.forEach(f=>b[f]=(b[f]||0)-e/fs.length)});for(const k in b)if(Math.abs(b[k])<.005)b[k]=0;return b}
function settle(b){const d=[],c=[];for(const k in b){const v=Math.round(b[k]*100)/100;if(v<-.009)d.push([k,-v]);else if(v>.009)c.push([k,v])}d.sort((a,b)=>b[1]-a[1]);c.sort((a,b)=>b[1]-a[1]);const out=[];let i=0,j=0;while(i<d.length&&j<c.length){const m=Math.min(d[i][1],c[j][1]);out.push([d[i][0],c[j][0],m]);d[i][1]-=m;c[j][1]-=m;if(d[i][1]<.01)i++;if(c[j][1]<.01)j++}return out}
function splitHTML(t){
 const xs=gastos(t),ps=PPL(),b=balances(t),st=settle(b),tot=xs.filter(x=>!x.pay).reduce((s,x)=>s+toEur(t,+x.amt||0,x.cur),0),loc=Object.keys((t.budget||{}).rates||{})[0];
 const myK=ME&&ME.uid;
 return `<section class="band" id="split" style="background:var(--panel)"><div class="wrap"><div class="sh"><div><h2>Cuentas del grupo</h2><p>Apuntad quién paga cada cosa y entre quién se reparte. La web calcula quién debe a quién con los mínimos pagos posibles.</p></div></div>
 <div class="tot"><div><span class="lab">Gastado entre todos</span><b>${money(tot,'EUR')}</b></div>${myK&&b[myK]!==undefined?`<div><span class="lab">${b[myK]>0?'Te deben':b[myK]<0?'Debes':'Tu saldo'}</span><b>${money(Math.abs(b[myK]),'EUR')}</b></div>`:''}<div><span class="lab">Gastos apuntados</span><b>${xs.filter(x=>!x.pay).length}</b></div></div>
 <div class="grid2"><div><h3 class="lg">Reembolsos para cerrar las cuentas</h3>${st.length?`<p class="meta">Con estos ${st.length} ${st.length===1?'pago':'pagos'} quedáis todos en paz. Cuando se haga, marcadlo como pagado.</p><ul class="owe">${st.map(([a,c,m])=>`<li>${chip(a)}<span><b>${esc(pName(a))}</b> → <b>${esc(pName(c))}</b><br><b class="owe-m">${money(m,'EUR')}</b></span><span class="owe-b"><button type="button" class="ghost" data-sxask="${esc(a)}|${esc(c)}|${m.toFixed(2)}" title="Enviar recordatorio">📨</button><button type="button" class="btn sm" data-sxpay="${esc(a)}|${esc(c)}|${m.toFixed(2)}">Pagado ✓</button></span></li>`).join('')}</ul>`:`<p class="empty">${xs.some(x=>!x.pay)?'Cuentas cerradas: nadie debe nada. 🎉':'Aún no hay gastos. Cuando los apuntéis, aquí saldrán los reembolsos.'}</p>`}
 <h3 class="lg">Balance</h3><ul class="bal">${ps.map(p=>{const v=b[p.k]||0;return `<li>${chip(p.k)}<span>${esc(p.name)}</span><b class="${v>.009?'pos':v<-.009?'neg':''}">${v>0?'+':''}${money(v,'EUR')}</b></li>`}).join('')}</ul></div>
 <div><h3 class="lg">Nuevo gasto</h3><form class="sxnew" id="sxnew"><input name="c" placeholder="Concepto (cena, taxi, forfait…)" required aria-label="Concepto"><div class="row"><input name="amt" type="number" step="0.01" min="0" placeholder="Importe" required aria-label="Importe"><select name="cur" aria-label="Moneda">${CURS.map(c=>`<option${c===(loc||'EUR')?' selected':''}>${c}</option>`).join('')}</select></div>
 <label>Pagó<select name="by">${ps.map(p=>`<option value="${esc(p.k)}"${p.k===myK?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
 <fieldset><legend>Para quién</legend>${ps.map(p=>`<label class="sxp"><input type="checkbox" name="for" value="${esc(p.k)}" checked> ${esc(p.name)}</label>`).join('')}</fieldset><button class="btn" type="submit">Apuntar gasto</button></form></div></div>
 <h3 class="lg">Movimientos</h3><table class="bud"><tbody>${xs.slice().reverse().map(x=>{const fs=(x.for||[]).length?x.for:ps.map(p=>p.k);return `<tr><td>${x.pay?'🤝':chip(x.by)}</td><td>${x.pay?`<b>${esc(pName(x.by))}</b> devuelve a <b>${esc(pName(fs[0]))}</b>`:`<b>${esc(x.c)}</b><br><span class="meta">Pagó ${esc(pName(x.by))} · ${fs.length===ps.length?'entre todos':esc(fs.map(pName).join(', '))}</span>`}</td><td class="n">${money(+x.amt||0,x.cur)}${x.cur!=='EUR'?`<br><span class="meta">${money(toEur(t,+x.amt||0,x.cur),'EUR')}</span>`:''}</td><td><button type="button" class="x" data-sxdel="${esc(x.row)}" aria-label="Quitar">×</button></td></tr>`}).join('')||'<tr><td class="meta">Sin gastos todavía.</td></tr>'}</tbody></table></div></section>`;
}

/* Apuntar un gasto desde «Ahora»: importe, concepto y listo. Paga quien lo apunta y se reparte entre todos, salvo que se cambie */
const SINDEC=['JPY','CRC'];
function monedaDe(t){const c=Object.keys((t.budget||{}).rates||{}).find(c=>CURS.includes(c)&&c!=='EUR');if(c)return c;const s=nrm([t.country,t.name].filter(Boolean).join(' '));
 return /japon|japan/.test(s)?'JPY':/costa rica/.test(s)?'CRC':/reino unido|united kingdom|inglaterra|england|escocia|scotland/.test(s)?'GBP':/estados unidos|united states|\busa\b|ee ?uu/.test(s)?'USD':'EUR'}
/* «18.400» son dieciocho mil cuatrocientos: el último separador solo es decimal si lleva detrás una o dos cifras */
function importe(v,c){v=String(v).replace(/[^\d.,]/g,'');if(SINDEC.includes(c))v=v.replace(/[.,]\d{1,2}$/,'').replace(/[.,]/g,'');else{const m=v.match(/^(.*)[.,](\d{1,2})$/);v=m?(m[1].replace(/[.,]/g,'')||'0')+'.'+m[2]:v.replace(/[.,]/g,'')}return +v||0}
function gastoOpen(){const t=T();if(!t||!ME)return;const ps=PPL(),c=monedaDe(t);
 wfDlg(`<h2>Apuntar gasto</h2><form class="sxnew gx" id="gxnew" data-gid="${uid()}" novalidate><label for="gxA">¿Cuánto?</label><div class="row"><input id="gxA" name="amt" inputmode="decimal" autocomplete="off" enterkeyhint="next"><select name="cur" aria-label="Moneda">${CURS.map(x=>`<option${x===c?' selected':''}>${x}</option>`).join('')}</select></div><p class="meta" id="gxE" aria-live="polite"></p>
 <label>¿Qué ha sido?<input name="c" autocomplete="off" enterkeyhint="done"></label>
 <details><summary><span><b id="gxP"></b><span id="gxF"></span></span><span class="gx-c">Cambiar</span></summary><label>Pagó<select name="by">${ps.map(p=>`<option value="${esc(p.k)}"${p.k===ME.uid?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label><fieldset><legend>Para quién</legend>${ps.map(p=>`<label class="sxp"><input type="checkbox" name="for" value="${esc(p.k)}" checked> <span data-noi18n>${esc(p.name)}</span></label>`).join('')}</fieldset></details>
 <p class="sinG" id="gxM" role="alert" hidden></p><div class="wfs-row" style="gap:8px"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="submit" class="btn">Guardar</button></div></form>`);gastoPinta();$('#gxA').focus()}
function gastoPinta(){const f=$('#gxnew'),t=T();if(!f||!t)return;const c=f.cur.value,a=importe(f.amt.value,c),n=f.querySelectorAll('[name=for]:checked').length,ps=PPL();
 $('#gxE').textContent=a>0&&c!=='EUR'?tx(`${money(a,c)}, unos ${money(toEur(t,a,c),'EUR')}`,`${money(a,c)}, about ${money(toEur(t,a,c),'EUR')}`):a>0?money(a,c):'';
 $('#gxP').textContent=f.by.value===ME.uid?tx('Pagas tú','You pay'):tx(`Paga ${pName(f.by.value)}`,`${pName(f.by.value)} pays`);
 $('#gxF').textContent=n===ps.length?tx(`Entre los ${n}`,`Split between all ${n}`):n===1?tx('Para 1 persona','For 1 person'):tx(`Entre ${n} de ${ps.length}`,`Split between ${n} of ${ps.length}`)}
const gastoFalta=m=>{const p=$('#gxM');p.textContent=L10(m);p.hidden=!m};
for(const ev of ['input','change'])document.addEventListener(ev,e=>{if(e.target.closest&&e.target.closest('#gxnew')){gastoFalta('');gastoPinta()}});
document.addEventListener('click',e=>{if(e.target.closest('[data-gasto]'))gastoOpen()});

document.addEventListener('submit',async e=>{const f=e.target,t=T();if(!t||!ME)return;
 if(f.id==='gxnew'){e.preventDefault();const b=f.querySelector('[type=submit]'),cur=f.cur.value,a=importe(f.amt.value,cur),c=f.c.value.trim(),fs=[...f.querySelectorAll('[name=for]:checked')].map(i=>i.value);if(b.disabled)return;
  if(!(a>0)){gastoFalta('Escribe cuánto ha costado.');return f.amt.focus()}if(!c){gastoFalta('Escribe qué ha sido.');return f.c.focus()}if(!fs.length)return gastoFalta('Elige al menos una persona.');
  b.disabled=true;const r=await gastoNuevo(t,f.dataset.gid,{c,amt:a,cur,by:f.by.value,for:fs.length===PPL().length?[]:fs,who:ME.uid,at:new Date().toISOString()});b.disabled=false;
  if(!r)return gastoFalta('No se ha guardado. Vuelve a probar.');if(f.isConnected)wfD.close();toast(r==='cola'?COLA:'Gasto apuntado.');return}
 if(f.id==='sxnew'){e.preventDefault();const a=parseFloat(f.amt.value),fs=[...f.querySelectorAll('[name=for]:checked')].map(i=>i.value);if(!f.c.value.trim()||!(a>0))return;if(!fs.length)return toast('Elige al menos una persona.');
  const b=f.querySelector('[type=submit]');if(b.disabled)return;b.disabled=true;const v={c:f.c.value.trim(),amt:a,cur:CURS.includes(f.cur.value)?f.cur.value:'EUR',by:f.by.value,for:fs.length===PPL().length?[]:fs,who:ME.uid,at:new Date().toISOString()},r=await gastoNuevo(t,uid(),v);b.disabled=false;
  if(r)toast(r==='cola'?COLA:'Gasto apuntado.');else{const g=$('#sxnew');if(g){g.c.value=v.c;g.amt.value=a;g.cur.value=v.cur;g.by.value=v.by;g.querySelectorAll('[name=for]').forEach(i=>i.checked=fs.includes(i.value))}}return}
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-sxdel],[data-sxpay]');if(!b)return;const t=T();if(!t||!ME)return;
 if(b.dataset.sxdel){if(!b.dataset.sure){b.dataset.sure=1;b.dataset.was=b.textContent;b.textContent='¿Seguro?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent=b.dataset.was}},3000);return}
  await shDel(b.dataset.sxdel);repaint('split',splitHTML);return}
 if(b.dataset.sxpay){const[a,c,m]=b.dataset.sxpay.split('|'),r=await gastoNuevo(t,uid(),{pay:1,c:'Pago',amt:+m,cur:'EUR',by:a,for:[c],who:ME.uid,at:new Date().toISOString()});if(r)toast(r==='cola'?COLA:`${pName(a)} ha saldado ${money(+m,'EUR')} con ${pName(c)}.`)}
});

/* ---------- tiempo y nieve (Open-Meteo, gratis y sin clave) ---------- */
const WMO={0:['☀️','Despejado'],1:['🌤️','Casi despejado'],2:['⛅','Algo nuboso'],3:['☁️','Nublado'],45:['🌫️','Niebla'],48:['🌫️','Niebla helada'],51:['🌦️','Llovizna'],53:['🌦️','Llovizna'],55:['🌧️','Llovizna fuerte'],56:['🌧️','Llovizna helada'],57:['🌧️','Llovizna helada'],61:['🌧️','Lluvia débil'],63:['🌧️','Lluvia'],65:['🌧️','Lluvia fuerte'],66:['🌧️','Lluvia helada'],67:['🌧️','Lluvia helada'],71:['🌨️','Nieve débil'],73:['🌨️','Nieve'],75:['❄️','Nevada fuerte'],77:['🌨️','Granizo fino'],80:['🌦️','Chubascos'],81:['🌧️','Chubascos'],82:['⛈️','Chubascos fuertes'],85:['🌨️','Chubascos de nieve'],86:['❄️','Chubascos de nieve fuertes'],95:['⛈️','Tormenta'],96:['⛈️','Tormenta con granizo'],99:['⛈️','Tormenta con granizo']};
const wmo=c=>WMO[c]||['🌡️',''];
let WX={},wxBusy=null;
let GEO={};try{GEO=JSON.parse(localStorage.getItem('wf.geo')||'{}')}catch(e){}
const cityOf=h=>String(h.city||h.name||'').split(/[·,(]/)[0].trim();
/* el sitio donde se duerme ese día: hotel con coordenadas, o un lugar del viaje con el mismo nombre, o se busca la ciudad */
function wxSpot(t,d){const ok=o=>o&&isFinite(parseFloat(o.lat))&&isFinite(parseFloat(o.lng));const hs=(t.hotels||[]).slice().sort((a,b)=>(a.checkin||'').localeCompare(b.checkin||''));
 let h=sleep(t,d)||hs.filter(x=>(x.checkin||'')<=d).pop()||hs[0];let pt=null,name='';
 if(h){name=cityOf(h);if(ok(h))pt=h;else{const n=name.toLowerCase();pt=n&&(t.places||[]).find(p=>ok(p)&&String(p.name).toLowerCase().includes(n))||GEO[n]||null}}
 if(!pt){pt=(t.places||[]).find(ok);name=name||(pt&&pt.name)||''}
 return ok(pt)?{name,lat:(+pt.lat).toFixed(2),lng:(+pt.lng).toFixed(2)}:null}
async function geoFill(t){const miss=[...new Set((t.hotels||[]).filter(h=>!(isFinite(parseFloat(h.lat))&&isFinite(parseFloat(h.lng)))).map(h=>cityOf(h).toLowerCase()).filter(n=>n&&!GEO[n]&&!(t.places||[]).some(p=>isFinite(parseFloat(p.lat))&&String(p.name).toLowerCase().includes(n))))];
 for(const n of miss){try{const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name='+encodeURIComponent(n));const j=await r.json(),g=(j.results||[])[0];if(g){GEO[n]={lat:g.latitude,lng:g.longitude}}}catch(e){}}
 if(miss.length)try{localStorage.setItem('wf.geo',JSON.stringify(GEO))}catch(e){}}
function wxSpots(t){const m={};days(t).forEach(d=>{const s=wxSpot(t,d);if(s)(m[s.lat+','+s.lng]=m[s.lat+','+s.lng]||{...s,days:[]}).days.push(d)});return Object.values(m)}
async function wxLoad(t){await geoFill(t);const sp=wxSpots(t);await Promise.all(sp.map(async s=>{const k='wx.'+s.lat+','+s.lng;if(WX[k]&&Date.now()-WX[k].ts<36e5)return;
 try{const c=JSON.parse(localStorage.getItem(k)||'null');if(c&&Date.now()-c.ts<36e5){WX[k]=c;return}}catch(e){}
 try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum,wind_speed_10m_max&hourly=snow_depth&current=temperature_2m,apparent_temperature,weather_code&timezone=auto&forecast_days=16`);if(!r.ok)throw 0;const j=await r.json(),dl=j.daily||{},o={ts:Date.now(),cur:j.current||null,off:isFinite(j.utc_offset_seconds)?j.utc_offset_seconds/3600:null,days:{}};
  (dl.time||[]).forEach((d,i)=>{const hi=(j.hourly&&j.hourly.time||[]).indexOf(d+'T12:00');o.days[d]={c:dl.weather_code[i],hi:dl.temperature_2m_max[i],lo:dl.temperature_2m_min[i],pp:dl.precipitation_probability_max[i],sn:dl.snowfall_sum[i],wd:dl.wind_speed_10m_max[i],sd:hi>=0?j.hourly.snow_depth[hi]:null}});
  WX[k]=o;if(o.off!=null)try{OFFW[s.lat+','+s.lng]=o.off;localStorage.setItem('wf.off',JSON.stringify(OFFW))}catch(e){}try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}}catch(e){WX[k]={ts:Date.now()-33e5,err:1,days:{}}}}))}
function wxOf(t,d){const s=wxSpot(t,d);if(!s)return null;const w=WX['wx.'+s.lat+','+s.lng];return w&&w.days[d]?{...w.days[d],spot:s.name}:null}
const deg=v=>v==null?'–':Math.round(v)+'°';
const snowTxt=w=>'';const snowTxt0=w=>[w.sn>=.5?`${Math.round(w.sn)} cm nuevos`:'',w.sd>0.05?`${w.sd>=1?w.sd.toFixed(1).replace('.',',')+' m':Math.round(w.sd*100)+' cm'} de nieve`:''].filter(Boolean).join(' · ');
function wxHTML(t){if(!wxSpots(t).length)return '';return `<section class="band" id="wx"><div class="wrap"><div class="sh"><div><h2>Tiempo</h2><p>Previsión día a día donde dormís cada noche. Se actualiza sola cada hora; los días aparecen unas dos semanas antes.</p></div></div><div class="wxg" id="wxg"></div><p class="meta wxc">Datos: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a></p></div></section>`}
function wxPaint(){const t=T();if(!t||!W||OFFS().wx)return;const fill=()=>{const g=$('#wxg');if(g){const first=days(t).find(d=>pd(d)>=today())||days(t)[0];g.innerHTML=days(t).map(d=>{const w=wxOf(t,d),x=pd(d),s=wxSpot(t,d);if(!w)return `<div class="wxc0"><span class="wxd">${esc(DIA[x.getDay()].slice(0,3))} ${x.getDate()}</span><span class="wxe">·</span><span class="meta">${pd(d)<today()?'Ya pasó':'Aún sin previsión'}</span><span class="meta">${esc(s?s.name:'')}</span></div>`;const sn=snowTxt(w);
   return `<div class="wxc0${d===first?' now':''}${sn?' snow':''}"><span class="wxd">${esc(DIA[x.getDay()].slice(0,3))} ${x.getDate()}</span><span class="wxe" title="${esc(wmo(w.c)[1])}">${wmo(w.c)[0]}</span><b>${deg(w.hi)} <small>${deg(w.lo)}</small></b><span class="meta">${esc(wmo(w.c)[1])}${w.pp>=30?' · '+w.pp+'%':''}</span>${sn?`<span class="wxs">❄️ ${esc(sn)}</span>`:''}<span class="meta">${esc(w.spot)}</span></div>`}).join('')}
  document.querySelectorAll('[data-wxd]').forEach(el=>{const w=wxOf(t,el.dataset.wxd);el.innerHTML=w?`${wmo(w.c)[0]} ${deg(w.hi)}/${deg(w.lo)}${w.sn>=.5?` · ❄️ ${Math.round(w.sn)} cm`:''}`:''});nowPaint()};
 fill();if(!wxBusy)wxBusy=wxLoad(t).then(()=>{wxBusy=null;if(T()===t)fill()})}

/* ---------- modo «ahora»: lo que toca, el tiempo, el hotel de esta noche y atajos ---------- */
let nowTick=null;
const durTxt=ms=>{const m=Math.round(ms/6e4);if(m<1)return'ahora mismo';if(m<60)return`en ${m} min`;const h=Math.floor(m/60);if(h<24)return`en ${h} h${m%60?' '+(m%60)+' min':''}`;const d=Math.round(m/1440);return`en ${d} ${d===1?'día':'días'}`};
function nowCv(){const t=T(),i=$('#nowCv'),o=$('#nowCvO');if(!t||!i||!o)return;const c=Object.keys((t.budget||{}).rates||{})[0];o.textContent=i.value?money(toEur(t,+i.value||0,c),'EUR'):'–'}
document.addEventListener('input',e=>{if(e.target.id==='nowCv')nowCv()});

/* ---------- fotos reales automáticas: lugares, hoteles y restaurantes sin foto buscan la suya en Wikipedia ----------
   Solo se pone si el título del artículo coincide con el nombre, para no poner fotos de otra cosa.
   La foto se guarda cifrada en la carpeta como cualquier otra; tocando el sitio se puede cambiar por una propia. */
const nrm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const STOP=new Set(['de','del','la','el','los','las','y','en','the','of','a','hotel','restaurante','restaurant','aeropuerto','paseo','cena','visita','tour']);
const keyW=n=>nrm(n).replace(/\(.*?\)/g,' ').split(/[^a-z0-9]+/).filter(w=>w.length>2&&!STOP.has(w));
async function wikiPic(q,name,strict){const want=keyW(name),ok2=new Set(keyW(q));if(!want.length)return null;let fail=0;
 for(const lang of ['es','en']){try{const r=await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=3&gsrsearch=${encodeURIComponent(q)}&prop=pageimages&piprop=thumbnail&pithumbsize=1400&pilicense=any`);if(!r.ok){fail++;continue}const j=await r.json();
  const ps=Object.values((j.query||{}).pages||{}).sort((a,b)=>a.index-b.index);
  for(const p of ps){if(!p.thumbnail)continue;const tw=keyW(p.title);if(!(strict?want.every(w=>tw.includes(w))&&tw.every(w=>ok2.has(w)):want.every(w=>tw.includes(w))))continue;if(/\.svg/i.test(p.thumbnail.source)||/logo|map|mapa|flag|bandera/i.test(p.thumbnail.source))continue;
   return{src:p.thumbnail.source,page:`https://${lang}.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g,'_'))}`,title:p.title}}}catch(e){fail++}}
 return fail?{fail:1}:null}
let picBusy=false;
async function autoPics(t){if(!t||offOf(t).wpics||picBusy||!assets||readOnly)return;picBusy=true;let n=0;
 try{const todo=[];for(const k of ['places','hotels','restaurants'])for(const o of t[k]||[]){const has=k==='hotels'?hImgs(o).length:o.img;if(!has&&!o.wpic&&o.name)todo.push([k,o])}
  for(const[k,o]of todo.slice(0,15)){const name=String(o.name).split(':')[0].trim(),city=String(o.city||'').split('·')[0].trim(),q=k==='places'?name:`${name} ${city}`.trim();
   let w=await wikiPic(q,name,k!=='places');if(!w&&k==='hotels'&&q!==name)w=await wikiPic(name,name,true);if(w&&w.fail)break;o.wpic=1;
   if(w){try{const b=await (await fetch(w.src)).blob();if(!/^image\//.test(b.type))continue;const{id}=await assets.upload(b);o.img=id;o.imgSrc=w.page;o.imgBy='Wikipedia · '+w.title;n++}catch(e){}}}
  if(todo.length)save(t);if(n&&T()===t&&!busy())render()}
 finally{picBusy=false}}

/* ---------- fotos de los planes ----------
   imgs: [{ id, c, src }] en un plan: una foto por opción, en una tira. tira: true en un restaurante: sale la suya. */
const tiraDe=(k,o)=>(k==='events'?o.imgs||[]:o.tira&&o.img?[{id:o.img,c:o.name,src:o.imgSrc}]:[]).filter(x=>x&&IMG(x.id));
function tiraHTML(it){const L=tiraDe(it.k,it.o);return L.length?`<div class="tira" data-n="${Math.min(L.length,3)}">${L.map(x=>`<button type="button" data-tira="${it.k}|${esc(it.o.id)}|${esc(x.id)}"><img src="${esc(IMG(x.id))}" alt="" loading="lazy"><span>${esc(x.c||it.title)}</span></button>`).join('')}</div>`:''}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tira],[data-tirax]');if(!b)return;const t=T(),[k,id,a]=(b.dataset.tira||b.dataset.tirax).split('|'),o=t&&(t[k]||[]).find(x=>x.id===id);if(!o)return;
 if(b.dataset.tirax){if(k==='events')o.imgs=(o.imgs||[]).filter(x=>x.id!==a);else delete o.tira;wfD.close();save(t);render();return}
 const x=tiraDe(k,o).find(x=>x.id===a);if(!x)return;const src=/^https?:\/\//.test(x.src||'')?x.src:'';
 wfDlg(`<h2>${esc(x.c||o.title||o.name)}</h2><img class="tira-g" src="${esc(IMG(a))}" alt="">${src?`<p class="meta"><a href="${esc(src)}" target="_blank" rel="noopener">Fuente de la foto ›</a></p>`:''}<div class="wfs-row" style="gap:8px"><button type="button" class="btn" data-dclose>Cerrar</button>${ADM()?`<button type="button" class="btn alt" data-tirax="${k}|${esc(id)}|${esc(a)}">Quitar del plan</button>`:''}</div>`)});

/* ---------- historial de viajes de la carpeta, con borrar ---------- */
function histHTML(up,past){const row=t=>{const[st]=tripState(t);return `<li class="hrow"><button type="button" class="hgo" data-trip="${esc(t.id)}"><span class="hph">${tripCover(t).replace('class="c" ','')}</span><span class="htx"><b>${esc(t.name||'Viaje')}</b><span class="meta">${esc(range(t))}${t.subtitle?' · '+esc(t.subtitle):''}</span></span><span class="hst">${esc(st)}</span></button><button type="button" class="hdup" data-tdup="${esc(t.id)}" title="Duplicar este viaje" aria-label="Duplicar ${esc(t.name||'viaje')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg></button><button type="button" class="hdel" data-tdel="${esc(t.id)}" title="Borrar este viaje" aria-label="Borrar ${esc(t.name||'viaje')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></li>`};
 return `${remAll()}${up.length?`<h3 class="lg">Próximos</h3><ul class="hist2">${up.map(row).join('')}</ul>`:''}${past.length?`<h3 class="lg">Ya vividos</h3><ul class="hist2">${past.map(row).join('')}</ul>`:''}${!up.length&&!past.length?`<div class="first"><h3>Vuestro primer viaje</h3><ol><li><b>Crea el viaje</b> con el destino y las fechas.</li><li><b>Añade las reservas</b>: vuelos, alojamiento y restaurantes.</li><li><b>Planea cada día</b> y guarda los sitios que queréis ver.</li></ol><div class="first-b"><button type="button" class="btn" data-newtrip>Crear mi primer viaje</button><button type="button" class="btn alt" data-sample>Ver un viaje de ejemplo</button></div></div>`:''}`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-tdel]');if(!b)return;e.stopPropagation();const id=b.dataset.tdel,t=trips[id];if(!t)return;
 if(!b.dataset.sure){b.dataset.sure=1;b.classList.add('sure');b.innerHTML='¿Borrar?';setTimeout(()=>{if(b.isConnected&&b.dataset.sure){render()}},4000);return}
 b.disabled=true;b.textContent='Borrando…';try{await W.deleteTrip(FID,id);for(const r of Object.keys(SH))if(r.includes('.'+id+'.')){delete SH[r];delete RAW[r];W.deleteTrip(FID,r).catch(()=>{})}delete trips[id];delete RAW[id];if(cur===id)cur=null;pick();home=true;render();toast(`«${t.name||'Viaje'}» borrado.`)}catch(err){toast('No se pudo borrar. Reintenta en un momento.');render()}},true);

/* ---------- vistas por pestañas (abajo), como una app: Plan · Reservas · Lugares · Cuentas · Info ----------
   El viaje ya no es una tira larga: cada pestaña enseña solo sus secciones y el Plan enseña un día cada vez. */
/* ---------- los stickers de quien está mirando ----------
   Salen junto a los planes y secciones que encajan (shared/stickers.js). Son personales: no se guardan en la
   carpeta ni los ven los demás, y no van al PDF ni al enlace para la familia. */
let MST=null;const MSTU={};
async function mstLoad(){if(MST||!FPREF('stickers'))return;
 try{const S=await import('../shared/stickers.js'),p=await W.personal(),L=(p.pegatinas||[]).filter(a=>(p.tipos||{})[a]);
  await Promise.all([...L,p.cuerpo].filter(Boolean).map(async a=>{try{MSTU[a]=URL.createObjectURL(await W.myImg(a))}catch(e){}}));
  MST={S,p:{...p,pegatinas:L.filter(a=>MSTU[a])}};mstPaint();nowPaint()}catch(e){}}
const mstSync=()=>{if(MST)mstPaint();else mstLoad()};
const mstPick=(tipos,seed)=>MST&&FPREF('stickers')&&!OFFS().stk?MST.S.elegir(MST.p,tipos,seed):null;
const mstPlan=(k,o)=>mstPick(MST?MST.S.tiposDePlan(k,o.kind,[o.title,o.name,o.place].filter(Boolean).join(' '),MST.p):[],o.id);
const mstImg=a=>`<img class="mst" src="${esc(MSTU[a])}" alt="">`;
const mstNow=x=>{const m=mstPlan(x.o.k,x.o.o);return m?mstImg(m.a):''};
function mstPaint(){const t=T(),vh=$('#vhead');document.querySelectorAll('#app .mst').forEach(i=>i.remove());document.querySelectorAll('.it.con-mst').forEach(b=>b.classList.remove('con-mst'));if(vh)vh.classList.remove('con-mst');
 if(!MST||!FPREF('stickers')||home||!t||OFFS().stk)return;
 days(t).forEach(d=>{const box=document.getElementById('d'+d),ya=new Set();if(!box)return;const bs=[...box.querySelectorAll('.it')];
  dayItems(t,d).forEach((o,i)=>{if(ya.size>=2||!bs[i])return;const m=mstPlan(o.k,o.o);if(!m||ya.has(m.tipo))return;ya.add(m.tipo);bs[i].classList.add('con-mst');bs[i].insertAdjacentHTML('beforeend',mstImg(m.a))})});
 const tp={res:RSEG==='food'?['comida']:RSEG==='hot'?['descanso','viaje']:['viaje'],lug:['visita','montana'],fot:['foto'],info:['viaje']}[VIEW];
 if(vh&&tp){const m=mstPick(tp,t.id),a=m?m.a:VIEW==='fot'&&MSTU[MST.p.cuerpo]?MST.p.cuerpo:null;if(a){vh.classList.add('con-mst');vh.insertAdjacentHTML('afterbegin',mstImg(a))}}}
/* ---------- diálogo sencillo reutilizable ---------- */
let wfD=null;
/* Si hay algo escrito en un formulario, tocar fuera no lo cierra: avisa y deja elegir */
function sinGuardar(box){const f=[...box.querySelectorAll('form')].find(f=>[...f.elements].some(i=>i.type==='file'?i.files.length:/^(checkbox|radio)$/.test(i.type)?i.checked!==i.defaultChecked:i.tagName==='SELECT'?i.selectedIndex!==Math.max(0,[...i.options].findIndex(o=>o.defaultSelected)):/^(INPUT|TEXTAREA)$/.test(i.tagName)&&i.value!==i.defaultValue));
 if(!f)return false;let p=f.querySelector('.sinG');if(!p){p=document.createElement('p');p.className='sinG';p.setAttribute('role','alert');const a=f.querySelector('.acts,.wfs-row');a?a.before(p):f.append(p)}
 p.textContent=L10('Tienes cambios sin guardar. Guarda o pulsa Cancelar.');return true}
function salirAsk(){wfDlg(`<h3>¿Cerrar sesión?</h3><p class="meta">Para volver a entrar en este dispositivo necesitarás tu usuario y tu contraseña.</p><div class="wfs-row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="button" class="btn" data-salir>Cerrar sesión</button></div>`)}
function wfDlg(html){if(!wfD){wfD=document.createElement('dialog');wfD.className='wfsd';document.body.appendChild(wfD);wfD.addEventListener('click',e=>{if(e.target.closest('[data-dclose]')||e.target===wfD&&!sinGuardar(wfD))wfD.close()});wfD.addEventListener('cancel',e=>{if(sinGuardar(wfD))e.preventDefault()})}wfD.innerHTML=`<div class="wfs">${html}</div>`;if(!wfD.open)wfD.showModal();return wfD}
const L10=t=>window.WFI18N?WFI18N.t(t):t;

/* ---------- enlace de solo lectura para la familia ---------- */
function shareBox(t){const link=W.shareLink(t.share),can=!!navigator.share;
 return `<div class="wfs-lnk"><input type="text" readonly value="${esc(link)}" aria-label="Enlace"><div class="wfs-row" style="justify-content:flex-start;gap:8px">${can?`<button type="button" class="btn" data-shnat="${esc(link)}">Compartir</button>`:''}<button type="button" class="btn ${can?'alt':''}" data-shcopy="${esc(link)}">Copiar</button></div></div><p class="meta">Se actualiza sola cuando cambiáis el viaje.</p><div class="wfs-row" style="justify-content:space-between"><button type="button" class="btn alt" data-shoff>Dejar de compartir</button><button type="button" class="btn" data-dclose>Hecho</button></div>`}
function shareOpen(){const t=T();if(!t)return;
 wfDlg(`<h3>Enlace para la familia</h3><p class="meta">Quien tenga el enlace ve el plan día a día, los vuelos, el alojamiento y los sitios, sin poder cambiar nada y sin crearse una cuenta. No se ven localizadores, números de reserva, notas de los planes, cuentas, documentos ni fotos. Los consejos generales del viaje sí se ven.</p><div id="shBox">${t.share?shareBox(t):`<div class="wfs-row" style="justify-content:space-between"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="button" class="btn" data-shon>Crear enlace</button></div>`}</div><p class="wfs-msg" id="shMsg" role="status"></p>`)}
let shT={};
function shareSync(tid,o){if(!o||!o.share)return;clearTimeout(shT[tid]);shT[tid]=setTimeout(()=>W.shareTrip(FID,tid,o,o.share).catch(()=>{}),1500)}
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-share]')){shareOpen();return}
 if(!wfD||!wfD.contains(e.target))return;const t=T();
 if(e.target.closest('[data-shon]')){const b=e.target.closest('[data-shon]');b.disabled=true;b.textContent='Creando…';try{t.share=await W.shareTrip(FID,t.id,t,null);save(t);$('#shBox').innerHTML=shareBox(t)}catch(err){$('#shMsg').textContent=err.message||String(err);b.disabled=false;b.textContent='Crear enlace'}return}
 if(e.target.closest('[data-shoff]')){try{await W.unshare(t.share.id)}catch(err){}delete t.share;save(t);wfD.close();toast('Enlace desactivado: ya no se puede abrir.');return}
 const c=e.target.closest('[data-shcopy]');if(c){try{await navigator.clipboard.writeText(c.dataset.shcopy);c.textContent=L10('Copiado')}catch(err){wfD.querySelector('input[readonly]').select()}return}
 const n=e.target.closest('[data-shnat]');if(n){try{await navigator.share({title:t.name||'Viaje',text:(t.name||'Nuestro viaje')+' · Wayfold',url:n.dataset.shnat})}catch(err){}return}
});

/* ---------- Diseña tu viaje: borrador local, revisión y creación explícita ---------- */
function wfDesignDates(start,end){
 if(!start||!end||wfImportValue('date','date',start)!==start||wfImportValue('date','date',end)!==end||end<start)return [];
 const first=Date.parse(start+'T00:00:00Z'),last=Date.parse(end+'T00:00:00Z'),n=(last-first)/864e5+1;
 return n<=60?Array.from({length:n},(_,i)=>new Date(first+i*864e5).toISOString().slice(0,10)):[];
}
const wfDesignCanCreate=()=>FADM()&&(!readOnly||useLocal);
const wfDesignKinds=[['flights','Vuelo'],['hotels','Alojamiento'],['restaurants','Restaurante']];
const wfDesignPaces=[['calma','Con calma'],['equilibrado','Equilibrado'],['intenso','Aprovechar el día']];
function wfDesignReservation(d,kind,values){
 if(!WF_IMPORT_FIELDS[kind])return {error:'Tipo de reserva no válido.'};
 const o={status:'pendiente'};
 for(const [key,label,type,,req] of WF_IMPORT_FIELDS[kind]){
  const raw=String(values[key]||''),v=wfImportValue(key,type,raw);
  if(!v&&(req||raw.trim()))return {error:'Revisa: '+label};if(v)o[key]=v;
 }
 if(kind==='hotels'&&o.checkout<=o.checkin)return {error:'La salida debe ser posterior a la entrada.'};
 if(kind==='flights'&&o.from===o.to)return {error:'Comprueba los aeropuertos.'};
 const date=kind==='hotels'?o.checkin:o.date;
 if(date<d.start||date>d.end||(kind==='hotels'&&o.checkout>d.end))return {error:'Las fechas no coinciden con el viaje.'};
 if(wfImportFindDuplicate(d,kind,o))return {error:'Ya has añadido una reserva similar.'};
 return {value:o};
}
function wfDesignRows(d){
 return wfDesignDates(d.start,d.end).map(date=>{
  const items=[];
  (d.flights||[]).filter(x=>x.date===date).forEach(x=>items.push({kind:'flights',title:x.number+' · '+x.from+' → '+x.to,time:x.dep||''}));
  (d.hotels||[]).filter(x=>x.checkin===date||x.checkout===date).forEach(x=>items.push({kind:'hotels',title:x.name+' · '+(x.checkin===date?'Entrada':'Salida')}));
  (d.restaurants||[]).filter(x=>x.date===date).forEach(x=>items.push({kind:'restaurants',title:x.name,time:x.time}));
  return {date,items};
 });
}
function wfDesignIdeas(d){
 const rows=wfDesignRows(d);
 return rows.filter(r=>!r.items.length).map(r=>{
  const title=r.date===d.start?'Llegada y orientación':r.date===d.end?'Últimos momentos y regreso':({calma:'Un día sin prisas',equilibrado:'Descubrimientos y tiempo libre',intenso:'Un día para explorar'})[d.pace]||'Tiempo para explorar';
  return {date:r.date,title,kind:'actividad',status:'sugerencia',notes:'Idea de organización, sin lugar ni horario asignados. Personaliza este día.'};
 });
}
function wfDesignTrip(d,id,withIdeas){
 const out={id,name:d.name,start:d.start,end:d.end,arrivalCountry:d.arrivalCountry||'',subtitle:'',travellers:d.who.join(', ').replace(/, ([^,]*)$/,' y $1'),welcomeReason:d.welcomeReason||'',welcomeContext:d.welcomeContext||'',events:withIdeas?wfDesignIdeas(d).map(x=>({...x,id:uid()})):[],flights:[],hotels:[],restaurants:[],places:[],photos:[]};
 for(const [kind] of wfDesignKinds)out[kind]=(d[kind]||[]).map(x=>({...x,id:uid()}));
 return out;
}
function wfDesignOpen(){
 if(!wfDesignCanCreate()){toast('Solo los administradores de la carpeta pueden crear viajes.');return}
 const people=(FMETA.people||[]).map(p=>p.name),d={name:'',arrivalCountry:'',start:'',end:'',who:[...people],welcomeReason:'',welcomeContext:'',pace:'equilibrado',flights:[],hotels:[],restaurants:[]};
 let committing=false,ideas=true;
 const heading=(step,title,body)=>`<p class="meta">Diseña tu viaje · Paso ${step} de 3</p><h3 tabindex="-1" autofocus>${title}</h3><p class="meta">${body}</p>`;
 const val=k=>esc(d[k]||'');
 const msg=(f,s)=>{f.querySelector('[role="alert"]').textContent=s};
 const err='<p class="wfs-msg" role="alert"></p>';
 const close='<button type="button" class="btn alt" data-dclose>Cancelar</button>';
 const back='<button type="button" class="btn alt" data-design-back>Volver</button>';
 function details(){
  wfDlg(heading(1,'Cuéntanos tu viaje','El viaje empieza antes de salir.')+`<form class="wfs-f" data-wf-design><label>Destino<input name="name" required maxlength="60" value="${val('name')}" placeholder="¿A dónde vais?"></label><label>País de entrada (opcional)<input name="arrivalCountry" maxlength="100" value="${val('arrivalCountry')}"></label><div class="wfs-2"><label>Desde<input type="date" name="start" value="${val('start')}" required></label><label>Hasta<input type="date" name="end" value="${val('end')}" required></label></div>${people.length?`<fieldset class="wfs-who"><legend>¿Quién viaja?</legend>${people.map(n=>`<label><input type="checkbox" name="who" value="${esc(n)}"${d.who.includes(n)?' checked':''}><span>${esc(n)}</span></label>`).join('')}</fieldset>`:''}${wfWelcomeFields(d)}<label>¿A qué ritmo os gusta viajar?<select name="pace">${wfDesignPaces.map(([k,l])=>`<option value="${k}"${d.pace===k?' selected':''}>${l}</option>`).join('')}</select></label>${err}<button type="submit" class="btn">Continuar</button>${close}<button type="button" class="btn alt" data-design-manual>Prefiero crearlo manualmente</button></form>`);
  const f=wfD.querySelector('[data-wf-design]');
  f.elements.start.addEventListener('change',()=>{if(!f.elements.end.value||f.elements.end.value<f.elements.start.value)f.elements.end.value=f.elements.start.value});
  f.onsubmit=e=>{e.preventDefault();const get=k=>String(f.elements[k].value||'').trim(),start=get('start'),end=get('end'),name=get('name');
   if(!name||!wfDesignDates(start,end).length){msg(f,'Indica un destino y fechas válidas (hasta 60 días).');return}
   if(wfDesignKinds.some(([k])=>d[k].some(o=>{const a=k==='hotels'?o.checkin:o.date;return a<start||a>end||(k==='hotels'&&o.checkout>end)}))){msg(f,'Hay reservas fuera de las nuevas fechas. Ajusta el intervalo o restaura las fechas anteriores para revisar las reservas.');return}
   Object.assign(d,{name,start,end,arrivalCountry:get('arrivalCountry'),who:[...f.querySelectorAll('[name=who]:checked')].map(x=>x.value),pace:get('pace'),...wfWelcomeRead(f)});reservations()
  };
  f.querySelector('[data-design-manual]').onclick=()=>{if((d.name||sinGuardar(wfD))&&!confirm('¿Descartar este borrador y crearlo manualmente?'))return;newTripOpen()};
 }
 function reservations(kind='flights',values={},warnings=[]){
  const list=wfDesignKinds.flatMap(([k,l])=>d[k].map((o,i)=>`<li><strong>${esc(l+' · '+(o.name||o.number))}</strong> · ${esc(o.date||o.checkin)} <button type="button" class="btn alt" data-design-remove="${k}|${i}">Quitar</button></li>`)).join('');
  wfDlg(heading(2,'Lo que ya tienes','Añade tus reservas o empieza desde cero. Podrás importar documentos desde el viaje.')+`<form class="wfs-f" data-wf-design>${list?`<ul>${list}</ul>`:'<p class="meta">Todavía no has añadido reservas.</p>'}<label>Tipo de reserva<select name="kind">${wfDesignKinds.map(([k,l])=>`<option value="${k}"${k===kind?' selected':''}>${l}</option>`).join('')}</select></label><details><summary>Pegar texto de una confirmación (opcional)</summary><label>Texto de una reserva<textarea name="raw" maxlength="16000" rows="4" data-noi18n placeholder="Vuelo: IB 123&#10;Fecha: 2027-03-21&#10;Origen: MAD&#10;Destino: NRT"></textarea></label><p class="meta">Solo se reconocen campos etiquetados. No incluyas pasaportes, localizadores ni tarjetas.</p><button type="button" class="btn alt" data-design-parse>Rellenar campos</button></details>${warnings.length?`<p class="wfs-msg" role="status">Revisa los campos no reconocidos: ${esc(warnings.join(', '))}.</p>`:''}${WF_IMPORT_FIELDS[kind].map(([key,label,type,,req])=>`<label>${esc(label)}${req?' *':''}<input name="${key}" type="${type}" value="${esc(values[key]||'')}"${type==='text'?' maxlength="240"':''} data-noi18n></label>`).join('')}${err}<button type="submit" class="btn alt">Añadir reserva</button><button type="button" class="btn" data-design-next>Ver mi borrador</button>${back}${close}</form>`);
  const f=wfD.querySelector('[data-wf-design]'),get=()=>Object.fromEntries(WF_IMPORT_FIELDS[kind].map(([key])=>[key,f.elements[key].value]));
  const pending=()=>Object.values(get()).some(x=>x.trim())||f.elements.raw.value.trim();
  f.elements.kind.onchange=()=>{if(pending()&&!confirm('¿Cambiar de tipo y descartar los datos aún no añadidos?')){f.elements.kind.value=kind;return}reservations(f.elements.kind.value)};
  f.querySelector('[data-design-parse]').onclick=()=>{if(!f.elements.raw.value.trim()){msg(f,'Pega el texto de una reserva.');return}const p=wfImportParse(kind,f.elements.raw.value),current=get();for(const k of Object.keys(p.values))current[k]=p.values[k];reservations(kind,current,p.warnings)};
  f.onsubmit=e=>{e.preventDefault();const r=wfDesignReservation(d,kind,get());if(r.error){msg(f,r.error);return}d[kind].push(r.value);reservations(kind)};
  f.querySelectorAll('[data-design-remove]').forEach(b=>b.onclick=()=>{const [k,i]=b.dataset.designRemove.split('|');if(f.elements.raw.value.trim()&&!confirm('¿Quitar la reserva y descartar el texto sin procesar?'))return;d[k].splice(Number(i),1);reservations(kind,get())});
  f.querySelector('[data-design-next]').onclick=()=>{if(pending()){msg(f,'Añade la reserva o borra los campos antes de continuar.');return}review()};
  f.querySelector('[data-design-back]').onclick=()=>{if(!pending()||confirm('¿Volver y descartar los datos aún no añadidos?'))details()};
 }
 function review(){
  const rows=wfDesignRows(d),ideaRows=wfDesignIdeas(d),byDay=new Map(ideaRows.map(x=>[x.date,x.title]));
  wfDlg(heading(3,'Tu viaje, preparado','Revisa el borrador. Las reservas añadidas siguen pendientes de comprobación; las ideas no son reservas.')+`<form class="wfs-f" data-wf-design><div><h4 data-noi18n>${esc(d.name)}</h4><p class="meta" data-noi18n>${esc(d.start+' — '+d.end)} · ${rows.length} día(s)${d.who.length?' · '+esc(d.who.join(', ')):''}</p></div><label><input type="checkbox" name="ideas"${ideas?' checked':''}> Añadir ideas generales a los días sin planes</label><div style="max-height:45vh;overflow:auto" aria-label="Resumen por días">${rows.map((r,i)=>`<section style="padding:10px 0;border-bottom:1px solid var(--line,#ddd)"><strong>Día ${i+1} · ${esc(r.date)}</strong>${r.items.length?`<ul>${r.items.map(x=>`<li data-noi18n>${esc(x.title)}${x.time?' · '+esc(x.time):''} · Pendiente</li>`).join('')}</ul>`:`<p class="meta" data-design-idea>${ideas?esc(byDay.get(r.date)||'')+' · Idea':'Por planificar'}</p>`}</section>`).join('')}</div><p class="meta">Después podrás personalizar la bienvenida, añadir una historia del destino, importar reservas y completar el itinerario. No se realizarán reservas ni pagos.</p>${err}<button type="submit" class="btn">Crear mi viaje</button>${back}${close}</form>`);
  const f=wfD.querySelector('[data-wf-design]');
  f.elements.ideas.onchange=()=>{ideas=f.elements.ideas.checked;review()};
  f.querySelector('[data-design-back]').onclick=()=>reservations();
  f.onsubmit=e=>{e.preventDefault();if(committing)return;if(!wfDesignCanCreate()){msg(f,'Ya no tienes permiso para crear viajes.');return}if(!wfDesignDates(d.start,d.end).length){msg(f,'Revisa las fechas.');return}committing=true;f.querySelector('[type=submit]').disabled=true;const t=wfDesignTrip(d,slug(d.name,d.start),ideas);addTrip(t);wfD.close();toast('Viaje creado. Ya puedes completar tu cuaderno.')};
 }
 details();
 const guard=e=>{if(!wfD.querySelector('[data-wf-design]')||committing)return;
  if(e.type==='cancel'||e.target===wfD||e.target.closest('[data-dclose]')){
   if((d.name||sinGuardar(wfD))&&!confirm('¿Salir y descartar el borrador del viaje?')){e.preventDefault();e.stopImmediatePropagation()}
  }
 };
 const cleanup=()=>{wfD.removeEventListener('click',guard,true);wfD.removeEventListener('cancel',guard,true)};
 wfD.addEventListener('click',guard,true);wfD.addEventListener('cancel',guard,true);wfD.addEventListener('close',cleanup,{once:true});
}
/* ---------- fin de Diseña tu viaje ---------- */

/* ---------- nuevo viaje guiado, viaje de ejemplo y duplicar ---------- */
const slug=(n,s)=>((n||'viaje').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'viaje')+'-'+(s||'').slice(0,4)+'-'+Math.random().toString(36).slice(2,6);
function newTripOpen(){const P=(FMETA.people||[]);
 wfDlg(`<h3>Nuevo viaje</h3><p class="meta">Tres datos y listo. Luego lo completas: vuelos, alojamiento, planes y sitios.</p>
 <form id="ntf" class="wfs-f"><label>¿A dónde vais?<input name="name" required maxlength="60" placeholder="Lisboa"></label><label>${tx('País de entrada (opcional)','Country of entry (optional)')}<input name="arrivalCountry" maxlength="100" placeholder="Portugal"></label>
 <div class="wfs-2"><label>Desde<input type="date" name="start" required></label><label>Hasta<input type="date" name="end" required></label></div>
 ${P.length?`<fieldset class="wfs-who"><legend>¿Quién viaja?</legend>${P.map((p,i)=>`<label><input type="checkbox" name="who" value="${esc(p.name)}" checked><span>${esc(p.name)}</span></label>`).join('')}</fieldset>`:''}
 <label>Lema (opcional)<input name="subtitle" maxlength="80" placeholder="Pasteis de nata y tranvías"></label>
 ${wfWelcomeFields({})}${wfEditorialFields()}
 <p class="wfs-msg" id="ntMsg" role="alert"></p>
 <div class="wfs-row" style="justify-content:space-between"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="submit" class="btn">Crear viaje</button></div></form>`);
 const f=$('#ntf');f.start.addEventListener('change',()=>{if(!f.end.value||f.end.value<f.start.value)f.end.value=f.start.value});f.name.focus()}
function addTrip(t){t.off=t.off||{};if(ME){t.creator=ME.uid;t.roles=Object.assign({},t.roles||{});delete t.roles[ME.uid]}trips[t.id]=t;cur=t.id;home=false;location.hash=t.id;save(t);VIEW='viaje';setEdit(true);render();window.scrollTo(0,0)}
document.addEventListener('click',e=>{if(e.target.closest('#newTrip,[data-newtrip]')){e.stopImmediatePropagation();e.preventDefault();wfDesignOpen()}},true);
document.addEventListener('submit',e=>{if(e.target.id==='ntf'){e.preventDefault();const f=e.target;if(f.end.value<f.start.value){$('#ntMsg').textContent=L10('La vuelta no puede ser antes de la ida.');return}
  const who=[...f.querySelectorAll('[name=who]:checked')].map(x=>x.value);const name=f.name.value.trim();
  addTrip({id:slug(name,f.start.value),name,start:f.start.value,end:f.end.value,subtitle:f.subtitle.value.trim(),...wfWelcomeRead(f),...wfEditorialRead(f),travellers:who.join(', ').replace(/, ([^,]*)$/,' y $1'),events:[],flights:[],hotels:[],restaurants:[],places:[],photos:[]});wfD.close();toast(L10('Viaje creado. Personaliza Mi viaje o añade tus reservas.'))}
 if(e.target.id==='dupf'){e.preventDefault();const f=e.target,src=trips[f.dataset.src];if(!src)return;const t=dupTrip(src,f.name.value.trim(),f.start.value);addTrip(t);wfD.close();toast(L10('Viaje duplicado con las fechas nuevas.'))}});
function shiftDates(o,delta){if(Array.isArray(o))return o.map(x=>shiftDates(x,delta));if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=shiftDates(o[k],delta);return r}
 if(typeof o==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(o)){const d=pd(o);d.setDate(d.getDate()+delta);return iso(d)}return o}
function dupTrip(src,name,start){const c=JSON.parse(JSON.stringify(src));c.off={...offOf(src)};['share','photos','diary','cover','sample','welcomeReason','welcomeContext','welcomeTitle','welcomeText','presentationTitle','presentationText','arrivalCountry','arrivalUrl','arrivalNotes'].forEach(k=>delete c[k]);if(c.deco)delete c.deco.days;
 ['todos','packing'].forEach(k=>(c[k]||[]).forEach(x=>{x.done=false}));(c.flights||[]).forEach(x=>{delete x.conf;delete x.depWas;delete x.arrWas});(c.hotels||[]).forEach(x=>{delete x.conf;delete x.room});
 const delta=start&&src.start?Math.round((pd(start)-pd(src.start))/864e5):0;const t=delta?shiftDates(c,delta):c;t.name=name||src.name;t.id=slug(t.name,t.start);if(t.budget){(t.budget.items||[]).forEach(x=>{delete x.paid})}return t}
function dupOpen(id){const t=trips[id];if(!t)return;
 wfDlg(`<h3>Duplicar «${esc(t.name||'Viaje')}»</h3><p class="meta">Se copia todo el plan (vuelos, alojamiento, planes y sitios) y se mueven las fechas. No se copian fotos, diario, bienvenida personal, presentación editorial, localizadores ni números de reserva.</p>
 <form id="dupf" class="wfs-f" data-src="${esc(id)}"><label>Nombre<input name="name" required value="${esc(t.name||'')}"></label><label>Nueva fecha de ida<input type="date" name="start" value="${esc(t.start||'')}" required></label>
 <div class="wfs-row" style="justify-content:space-between"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="submit" class="btn">Duplicar</button></div></form>`)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tdup]');if(b){e.stopPropagation();dupOpen(b.dataset.tdup)}},true);
document.addEventListener('click',e=>{if(e.target.closest('[data-sample]')){e.stopImmediatePropagation();addTrip(sampleTrip());toast(L10('Este es un viaje de ejemplo. Bórralo cuando quieras desde el historial.'))}},true);
const deepT=o=>Array.isArray(o)?o.map(deepT):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,k==='id'||k==='kind'||k==='status'?v:deepT(v)])):typeof o==='string'?L10(o).split('\n').map(L10).join('\n'):o;
const sampleTrip=()=>deepT(sampleTrip0());
function sampleTrip0(){const d0=today();d0.setDate(d0.getDate()+30);const D=n=>{const d=new Date(d0);d.setDate(d.getDate()+n);return iso(d)};const P=(FMETA.people||[]).map(p=>p.name);const id=()=>Math.random().toString(36).slice(2,9);
 return {id:'ejemplo-lisboa-'+Math.random().toString(36).slice(2,6),sample:true,name:'Lisboa',greeting:'Olá, Lisboa',subtitle:'Viaje de ejemplo · bórralo cuando quieras',start:D(0),end:D(3),travellers:P.join(', ').replace(/, ([^,]*)$/,' y $1'),utcOffset:0,
  notes:'Lleva calzado cómodo: Lisboa son cuestas y adoquines.\nCompra la tarjeta Viva Viagem para metro, tranvía y barcos.\nLos pasteis de nata, mejor recién hechos.',
  flights:[{id:id(),date:D(0),number:'TP1027',from:'MAD',to:'LIS',dep:'09:10',arr:'09:35',airline:'TAP',status:'pendiente'},{id:id(),date:D(3),number:'TP1028',from:'LIS',to:'MAD',dep:'18:40',arr:'21:00',airline:'TAP',status:'pendiente'}],
  hotels:[{id:id(),name:'Casa do Bairro',city:'Bairro Alto',checkin:D(0),checkout:D(3),board:'Desayuno incluido',status:'pendiente',lat:38.7126,lng:-9.1449}],
  restaurants:[{id:id(),name:'Taberna da Rua das Flores',city:'Chiado',date:D(0),time:'21:00',status:'pendiente',lat:38.7097,lng:-9.1435},{id:id(),name:'Time Out Market',city:'Cais do Sodré',date:D(1),time:'13:30',status:'pendiente',lat:38.7069,lng:-9.1458}],
  places:[{id:id(),name:'Torre de Belém',kind:'otro',lat:38.6916,lng:-9.216},{id:id(),name:'Monasterio de los Jerónimos',kind:'otro',lat:38.6979,lng:-9.2063},{id:id(),name:'Mirador de Santa Luzia',kind:'pueblo',lat:38.7118,lng:-9.1302},{id:id(),name:'Sintra',kind:'naturaleza',lat:38.7976,lng:-9.3906}],
  events:[{id:id(),date:D(0),time:'11:30',title:'Dejar maletas y paseo por Chiado',place:'Chiado',kind:'actividad'},{id:id(),date:D(0),time:'17:00',title:'Tranvía 28 hasta Alfama',place:'Alfama',kind:'traslado'},
   {id:id(),date:D(1),time:'10:00',title:'Belém: torre, monasterio y pasteis',place:'Belém',kind:'actividad'},{id:id(),date:D(1),time:'19:30',title:'Atardecer en el mirador de Santa Luzia',place:'Mirador de Santa Luzia',kind:'actividad'},
   {id:id(),date:D(2),time:'09:30',title:'Tren a Sintra y palacio da Pena',place:'Sintra',route:'Rossio > Sintra',kind:'actividad'},{id:id(),date:D(3),time:'11:00',title:'Mercado y últimas compras',place:'Baixa',kind:'actividad'}],
  photos:[]}}

/* ---------- avisos útiles: lo que viene en las próximas 48 horas ---------- */
function remItems(t){const now=tripNow(t),lim=new Date(now.getTime()+48*36e5),out=[];const at=(d,h)=>{if(!d)return null;const x=pd(d);if(h){const[a,b]=String(h).split(':').map(Number);x.setHours(a||0,b||0)}else x.setHours(12);return x};
 const when=x=>{if(!x)return '';const d0=todayT(t),dd=Math.round((new Date(x.getFullYear(),x.getMonth(),x.getDate())-d0)/864e5);return dd===0?L10('Hoy'):dd===1?L10('Mañana'):(EN?'':'El ')+fmt(iso(x))};
 const push=(x,ic,txt,sub,k)=>{if(x&&x>=new Date(now.getTime()-2*36e5)&&x<=lim)out.push({x,ic,txt,sub,k})};
 (t.flights||[]).forEach(f=>{const x=at(f.date,f.dep);if(!x)return;const h=(faltaMs(t,'flights',f,f.date)??x-now)/36e5;if(h<0)return;push(x,'✈️',`${when(x)} sales a las ${f.dep} desde ${f.from||'—'}${f.number?' · '+f.number:''}`,h>3?'Si aún no lo has hecho, haz el check-in online y guarda la tarjeta de embarque.':'Llega al aeropuerto con tiempo.','fly')});
 (t.hotels||[]).forEach(o=>{push(at(o.checkin,'15:00'),'🛏️',`${when(at(o.checkin,'15:00'))} entráis en ${o.name}`,o.address||o.city||'');push(at(o.checkout,'11:00'),'🧳',`${when(at(o.checkout,'11:00'))} dejáis ${o.name}`,'La salida suele ser antes de las 11:00.')});
 (t.restaurants||[]).forEach(r=>{if(r.time)push(at(r.date,r.time),'🍽️',`${when(at(r.date,r.time))} a las ${r.time}: ${r.name}`,r.city||'')});
 (t.events||[]).forEach(v=>{if(v.time&&/traslado|coche|car|tren|bus|ferry/i.test((v.kind||'')+' '+v.title))push(at(v.date,v.time),'🚗',`${when(at(v.date,v.time))} a las ${v.time}: ${v.title}`,v.place||'')});
 return out.sort((a,b)=>a.x-b.x).slice(0,5)}
function remAll(){const L=Object.values(trips).flatMap(t=>remItems(t).map(x=>({...x,trip:t})));if(!L.length)return '';L.sort((a,b)=>a.x-b.x);
 return `<div class="rem"><h3>Próximamente</h3><ul>${L.slice(0,5).map(r=>`<li><span class="ri">${r.ic}</span><span><b>${esc(r.txt)}</b><small>${esc(r.trip.name||'')}${r.sub?' · '+esc(r.sub):''}</small></span></li>`).join('')}</ul></div>`}

/* ---------- sin conexión ---------- */
if('serviceWorker'in navigator)navigator.serviceWorker.register('../wf-sw.js').catch(()=>{});
let offBar=null;
addEventListener('wf-net',e=>{const off=e.detail&&e.detail.offline;if(off){if(!offBar){offBar=document.createElement('div');offBar.className='offbar';offBar.setAttribute('role','status');document.body.appendChild(offBar)}offBar.textContent=L10('Sin conexión: ves la copia guardada en este dispositivo. Lo que cambies se enviará al volver la red.');offBar.hidden=false}else if(offBar){offBar.hidden=true;toast(L10('Conexión recuperada: cambios enviados.'))}});
/* para pruebas automáticas */
window.WFX={get t(){return T()},save:t=>save(t),render:()=>render(),get trips(){return trips},open(id){cur=id;home=false;render()},home(){home=true;render()},pending:()=>W.pendingCount(FID),get people(){return FMETA.people||[]}};

/* ---------- descargas: un paso más con el dedo, para que el móvil deje guardar el PDF ----------
   Safari no deja compartir ni descargar si ha pasado mucho rato desde el toque (generar el PDF tarda),
   así que al terminar se enseña un botón para guardarlo. */
const WFDL={save:({filename,data})=>new Promise(ok=>{const f=new File([data],filename,{type:data.type||'application/octet-stream'}),u=URL.createObjectURL(f);let done=false;const fin=st=>{if(done)return;done=true;ok({status:st});setTimeout(()=>URL.revokeObjectURL(u),120000)};
 let canS=false;try{canS=!!(navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){}
 const d=wfDlg(`<h3>Tu archivo está listo</h3><p class="meta">${esc(filename)}</p><div class="wfs-row" style="justify-content:flex-start;gap:8px;flex-wrap:wrap">${canS?'<button type="button" class="btn" data-dlshare>Guardar o compartir</button>':''}<a class="btn${canS?' alt':''}" href="${u}" download="${esc(filename)}" data-dla>Descargar</a><a class="btn alt" href="${u}" target="_blank" rel="noopener" data-dla>Abrir</a></div><div class="wfs-row"><button type="button" class="btn alt" data-dclose>Cerrar</button></div>`);
 d.querySelectorAll('[data-dla]').forEach(a=>a.addEventListener('click',()=>setTimeout(()=>{d.close();fin('saved')},400)));
 const sb=d.querySelector('[data-dlshare]');if(sb)sb.addEventListener('click',async()=>{try{await navigator.share({files:[f]});d.close();fin('delivered')}catch(e){}});
 d.addEventListener('close',()=>fin('saved'),{once:true})})};

/* ---------- pegatinas con todos los miembros de la carpeta ----------
   Cada pegatina sale con una persona distinta (por turnos) y su nombre; «los dos» sale con dos. */
let STKN=0;
/* Todos los miembros, tengan o no imágenes, y detrás los personajes sueltos que no son de nadie de la carpeta.
   i: su sitio en FMETA.cast (-1 si aún no tiene). Sin cuerpo propio vale el de otro viaje (ski). */
function roster(){const C=FMETA.cast||[],R=W&&W.castOf?W.castOf(FMETA):[],one=(c,i,p)=>({i,p,name:p?p.name:c.name,face:c.face||'',full:c.full===undefined?c.ski||'':c.full||'',otro:!!(c.fullAuto||c.full===undefined&&c.ski)});
 return (FMETA.people||[]).map((p,n)=>one(C[R[n]]||{},R[n]??-1,p)).concat(C.map((c,i)=>one(c,i,null)).filter(x=>!R.includes(x.i)))}
/* Quién sale: en un viaje, los que viajan; en la carpeta, todos. Un personaje de alguien que ya no está no sale */
function gente(){const L=roster().filter(m=>m.p||!(FMETA.cast[m.i].uid||FMETA.cast[m.i].k)&&(m.face||m.full));if(home||!T())return L;const v=new Set(PPL().map(p=>p.k));return L.filter(m=>!m.p||v.has(PKEY(m.p)))}
const CASTF=()=>gente().filter(c=>c.face);
const CASTB=()=>gente().filter(c=>c.full);
function facesHTML(){const L=roster().filter(m=>IMG(m.face)&&(m.p||!(FMETA.cast[m.i].uid||FMETA.cast[m.i].k)));$('#faces').style.setProperty('--n',L.length);
 const V=L.length>5?L.slice(0,4):L;$('#faces').classList.toggle('many',V.length>4);
 return V.map(m=>`<img src="${IMG(m.face)}" alt="" title="${esc(m.name)}">`).join('')+(L.length>V.length?`<i title="${esc(L.slice(4).map(m=>m.name).join(', '))}">+${L.length-4}</i>`:'')}
/* Todos los cuerpos. Quien no tiene ninguno sale con su cara; sin cara ni cuerpo, no sale */
const tripSeed=()=>{const t=T();let h=0;String(t&&t.id||'').split('').forEach(c=>h=(h*31+c.charCodeAt(0))|0);return Math.abs(h)};
function stkTxt(txt,name,n){return String(txt).replace(/^(Maria|Alvaro)\b/,name).replace(/^Los dos\b/,n>2?'Todos':'Los dos').replace(/modo pura vida/,'modo vacaciones').replace(/con hambre de casado/,'con hambre').replace(/^Aquí descansamos$/,'Aquí descansamos')}
function stkAll(who,e,txt){if(OFFS().stk)return '';const C=CASTF();if(!C.length)return '';const n=C.length,k=(tripSeed()+STKN++)%n;
 if(who==='b'&&n>1){const a=C[k],b=C[(k+1)%n];return `<span class="stk"><img src="${IMG(a.face)}" alt=""><img src="${IMG(b.face)}" alt="" class="two"><i>${e}</i><span>${esc(stkTxt(txt,a.name,n))}</span></span>`}
 const m=C[k];return `<span class="stk"><img src="${IMG(m.face)}" alt=""><i>${e}</i><span>${esc(stkTxt(txt,m.name,n))}</span></span>`}
function bodyAt(i){const B=CASTB();return B.length?IMG(B[(tripSeed()+i)%B.length].full):''}
function duoAll(c){const L=gente().filter(m=>IMG(m.full)||IMG(m.face));if(!L.some(m=>IMG(m.full)))return '';return `<div class="${c}${L.length>2?' many':''}" style="--n:${L.length}" aria-hidden="true">${L.map(m=>IMG(m.full)?`<img src="${IMG(m.full)}" alt="">`:`<span class="solo"><img src="${IMG(m.face)}" alt=""></span>`).join('')}</div>`}

/* ---------- Ajustes de la carpeta · Personajes: la cara y el cuerpo de cada uno, a la vista ---------- */
let CPICK=-1;
const enUso=a=>(FMETA.cast||[]).some(c=>c.face===a||c.full===a);
/* Los stickers subidos en los viajes de la carpeta, para usarlos de cuerpo */
function tripStk(){const S=new Set(FMETA.stickers||[]);Object.values(trips).forEach(t=>{const d=t.deco||{};Object.values(d.stk||{}).forEach(a=>S.add(a));Object.values(d.days||{}).forEach(x=>(x.stk||[]).forEach(a=>S.add(a)))});return [...S].filter(a=>a&&IMG(a))}
function castSlot(m,n,k){const u=IMG(m[k]),l=k==='face'?'cara':'cuerpo',st=k==='full'&&tripStk().length;
 return `<div class="cs"><div class="cs-i cs-${k}">${u?`<img src="${u}" alt="${k==='face'?'Cara':'Cuerpo'} de ${esc(m.name)}">`:`<span>${k==='face'?'Sin cara':'Sin cuerpo'}</span>`}</div>${k==='full'&&u&&m.otro?'<small>De un viaje</small>':''}
 <label class="btn alt sm">${u?'Cambiar':'Subir'} ${l}<input type="file" accept="image/*" data-c${k}="${n}" class="wfs-file" aria-label="${u?'Cambiar':'Subir'} ${l} de ${esc(m.name)}"></label>${st?`<button type="button" class="cs-b" data-cpick="${n}" aria-expanded="${CPICK===n}">Elegir de un viaje</button>`:''}${u?`<button type="button" class="cs-b" data-cquita="${n}" data-q="${k}" aria-label="Quitar ${l} de ${esc(m.name)}">Quitar</button>`:''}</div>`}
function castHTML(){return `<p class="meta">Todos los miembros, con su cara y su cuerpo entero. Salen en la portada de la carpeta y en sus viajes. Si alguien pone los suyos en sus Ajustes, salen solos aquí cuando abre la carpeta.</p>
 <ul class="cs-l">${roster().map((m,n)=>`<li>${m.p?`<b data-noi18n>${esc(m.name)}</b>`:`<div class="cs-n"><input value="${esc(m.name)}" data-cname="${m.i}" aria-label="Nombre"><button type="button" class="x" data-cdel="${m.i}" aria-label="Quitar a ${esc(m.name)}">×</button></div>`}
 <div class="cs-r">${castSlot(m,n,'face')}${castSlot(m,n,'full')}</div>${CPICK===n?`<p class="meta">Toca el sticker que quieras usar de cuerpo.</p><div class="cs-g">${tripStk().map((a,x)=>`<button type="button" data-cuse="${esc(a)}" data-n="${n}" aria-label="Usar el sticker ${x+1}"><img src="${IMG(a)}" alt="" loading="lazy"></button>`).join('')}</div>`:''}</li>`).join('')}</ul>
 <button type="button" class="btn alt" data-cadd>+ Personaje</button>`}
/* El personaje de esa fila; si aún no tiene, lo crea. Queda atado a la persona, no a su nombre */
function castEnt(n){const m=roster()[n];if(!m)return null;FMETA.cast=FMETA.cast||[];const c=m.i<0?{name:m.name}:FMETA.cast[m.i];if(m.i<0)FMETA.cast.push(c);
 if(m.p){if(m.p.uid){c.uid=m.p.uid;delete c.k}else{if(!m.p.k)m.p.k=m.p.name;c.k=m.p.k}}return c}
async function castUp(inp,k){const n=+inp.dataset['c'+k],f=inp.files[0],msg=$('#wfsMsg');inp.value='';msg.textContent='Preparando la imagen…';
 try{const P=await import('../shared/perfil.js'),b=await P.prepararImagen(f,k==='face'?'cara':'cuerpo');msg.textContent='Subiendo…';const id=await upPlain(b),c=castEnt(n);if(!c)return;c[k]=id;delete c[k+'Auto'];CPICK=-1;setPaint();await setSave(k==='face'?'Cara guardada.':'Cuerpo guardado.')}
 catch(e){const m=$('#wfsMsg');if(m)m.textContent=e.message||'No se pudo subir la imagen.'}}
document.addEventListener('click',async e=>{const q=s=>e.target.closest('.cs-l '+s);
 const p=q('[data-cpick]');if(p){const n=+p.dataset.cpick;CPICK=CPICK===n?-1:n;setPaint();setD.querySelector(`[data-cpick="${n}"]`).focus();return}
 const u=q('[data-cuse]');if(u){const c=castEnt(+u.dataset.n);c.full=u.dataset.cuse;c.fullAuto=1;CPICK=-1;setPaint();await setSave('Cuerpo guardado.');return}
 const x=q('[data-cquita]');if(x){const c=castEnt(+x.dataset.cquita),k=x.dataset.q;c[k]=null;delete c[k+'Auto'];setPaint();await setSave(k==='face'?'Cara quitada.':'Cuerpo quitado.')}});

/* ---------- mapa real de cada viaje: se arma solo con los sitios del viaje (teselas de OpenStreetMap) ---------- */
function autoBM(t){const P=allPts(t).filter(p=>isFinite(p.lat)&&isFinite(p.lng));if(!P.length)return null;
 const tx=(lng,z)=>(lng+180)/360*Math.pow(2,z),ty=(lat,z)=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*Math.pow(2,z)};
 const la=P.map(p=>+p.lat),ln=P.map(p=>+p.lng);let z=15;
 for(;z>2;z--){const w=tx(Math.max(...ln),z)-tx(Math.min(...ln),z),h=ty(Math.min(...la),z)-ty(Math.max(...la),z);if(w<=3.2&&h<=3.2)break}
 const x0=Math.floor(tx(Math.min(...ln),z))-1,x1=Math.floor(tx(Math.max(...ln),z))+1,y0=Math.floor(ty(Math.max(...la),z))-1,y1=Math.floor(ty(Math.min(...la),z))+1;
 return {z,x0,y0,w:x1-x0+1,h:y1-y0+1,tiles:true,credit:'© OpenStreetMap'}}
function tilesHTML(b){let s='';const n=Math.pow(2,b.z);for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++){const x=((b.x0+i)%n+n)%n,y=b.y0+j;if(y<0||y>=n)continue;s+=`<img src="https://tile.openstreetmap.org/${b.z}/${x}/${y}.png" crossorigin="anonymous" alt="" draggable="false" loading="lazy" style="position:absolute;left:${i*256}px;top:${j*256}px;width:256px;height:256px">`}return s}

/* ---------- documentos por apartados ---------- */
const VSEGS=[['id','Pasaportes y DNI',['Pasaporte','DNI','Carnet de conducir','ESTA / visado']],['res','Reservas',['Reserva','Seguro']],['otros','Otros',null]];
let VSEG='id';
const vSegOf=m=>{const g=VSEGS.find(x=>x[2]&&x[2].includes(m.kind));return g?g[0]:'otros'};
function vGroups(card){const cnt=k=>vItems.filter(x=>vSegOf(x.m)===k).length;const L=vItems.filter(x=>vSegOf(x.m)===VSEG);
 return `<div class="vseg" role="tablist">${VSEGS.map(([k,l])=>`<button type="button" role="tab" data-vseg="${k}" aria-selected="${k===VSEG}">${l}<small>${cnt(k)}</small></button>`).join('')}</div>${L.length?`<div class="vgrid">${L.map(card).join('')}</div>`:'<p class="empty">Nada en este apartado todavía. Añádelo abajo.</p>'}`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-vseg]');if(!b)return;VSEG=b.dataset.vseg;vPaint();const f=document.querySelector('form[data-vform="add"] select[name=kind]');if(f){const g=VSEGS.find(x=>x[0]===VSEG);if(g&&g[2])f.value=g[2][0];else if(VSEG==='otros')f.value='Otro'}});

/* ---------- álbum: estilo según el destino ---------- */
const ALB={
 tropical:{n:'Tropical',hand:"'Caveat',cursive",mark:"'Permanent Marker',cursive",paper:'background:#efe4cf;background-image:repeating-linear-gradient(0deg,#00000008 0 1px,transparent 1px 28px),radial-gradient(circle at 20% 10%,#ffffff70,transparent 60%),radial-gradient(circle at 80% 90%,#d9c4a080,transparent 55%)',ink:'#1f3b2d',acc:'#b8336a',stamp:'#d6336c',tapes:['#f4c06c','#9fd6c8','#f29bb0','#b9c7f2','#cde58f'],dood:['heart','sun','palm','wave','star','arrow']},
 nieve:{n:'Nieve y montaña',hand:"'Caveat',cursive",mark:"'Amatic SC',cursive",paper:'background:#eef3f8;background-image:radial-gradient(circle at 15% 12%,#ffffff 0 2px,transparent 3px),radial-gradient(circle at 70% 40%,#ffffff 0 2px,transparent 3px),radial-gradient(circle at 40% 80%,#ffffff 0 2px,transparent 3px),repeating-linear-gradient(0deg,#1e3a8a08 0 1px,transparent 1px 28px);background-size:180px 180px,220px 220px,160px 160px,auto',ink:'#16324f',acc:'#2563a8',stamp:'#1d4ed8',tapes:['#bfdbfe','#e0e7ff','#fecaca','#c7d2fe','#a5f3fc'],dood:['star','arrow','heart','star','arrow','heart']},
 japon:{n:'Japón',hand:"'Caveat',cursive",mark:"'Shippori Mincho',serif",paper:'background:#f6f0e4;background-image:repeating-linear-gradient(93deg,#00000006 0 1px,transparent 1px 9px),repeating-linear-gradient(3deg,#00000005 0 1px,transparent 1px 13px),radial-gradient(circle at 85% 12%,#c0392b14,transparent 40%)',ink:'#1b1b1b',acc:'#c0392b',stamp:'#c0392b',tapes:['#f3c3c3','#e9d8a6','#cfd8c4','#d6c4e0','#f6d2b8'],dood:['sun','heart','star','arrow','sun','star']},
 ciudad:{n:'Ciudad',hand:"'Caveat',cursive",mark:"'Cormorant Garamond',serif",paper:'background:#f3ece0;background-image:repeating-linear-gradient(0deg,#00000007 0 1px,transparent 1px 26px),radial-gradient(circle at 80% 85%,#c9a96a33,transparent 55%)',ink:'#1d2a44',acc:'#a5772a',stamp:'#1d2a44',tapes:['#e7d3a8','#c8d3e6','#e9c2b0','#d5e0c8','#e3d0e8'],dood:['star','arrow','heart','star','arrow','sun']}
};
function albAuto(t){const s=[t.name,t.subtitle,...(t.places||[]).map(p=>p.name),...(t.hotels||[]).map(h=>(h.city||'')+' '+(h.name||''))].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if(/jap|tokio|tokyo|kioto|kyoto|osaka|niseko|hokkaido|nara|hiroshima|corea|seul|china|taiwan/.test(s))return 'japon';
 if(/esqu|ski|nieve|snow|andorra|alpes|pirineo|baqueira|formigal|sierra nevada|laponia|zermatt|chamonix|courchevel|val d|tignes|aspen|whistler|cervinia/.test(s))return 'nieve';
 if(/playa|beach|caribe|costa rica|cancun|tulum|tailandia|phuket|bali|maldivas|hawai|punta cana|canarias|tenerife|ibiza|mallorca|menorca|formentera|brasil|cuba|zanzibar|isla|island|polinesia|mauricio|seychelles/.test(s))return 'tropical';
 return 'ciudad'}
const albKey=t=>ALB[t.albumTheme]?t.albumTheme:albAuto(t);
function albStamp(t){const w=String(t.name||'').split(/[\s,·-]+/)[0].toUpperCase().slice(0,10);return `${esc(w)}<br>${esc((t.start||'').slice(0,4))}`}

/* ---------- stories para Instagram: una imagen vertical por día con vuestras fotos ---------- */
function storyHTML(t,src,title,sub,i){const A=ALB[albKey(t)];return `<div class="story" style="width:1080px;height:1920px;position:relative;overflow:hidden;${A.paper}">
 ${src?`<img src="${esc(src)}" crossorigin="anonymous" style="position:absolute;left:80px;top:300px;width:920px;height:1180px;object-fit:cover;box-shadow:0 30px 60px #0004;transform:rotate(${i%2?2:-2}deg);border:22px solid #fff;border-bottom-width:120px;box-sizing:content-box">`:''}
 <div style="position:absolute;left:90px;right:90px;top:110px;font-family:${A.mark};font-size:120px;line-height:1;color:${A.ink};transform:rotate(-2deg)">${esc(title)}</div>
 <div style="position:absolute;left:96px;right:96px;top:1610px;font-family:${A.hand};font-size:72px;line-height:1.05;color:${A.acc};text-align:center">${esc(sub)}</div>
 <div style="position:absolute;right:90px;bottom:70px;font-family:'Instrument Sans',sans-serif;font-size:30px;letter-spacing:.2em;color:${A.ink};opacity:.6">WAYFOLD</div></div>`}
function storyList(t){const ds=days(t),ph=(t.photos||[]).filter(p=>p.asset),out=[];
 out.push({src:t.cover?IMG(t.cover):ph[0]?IMG(ph[0].asset):'',title:t.name||'Viaje',sub:range(t)});
 ds.forEach((d,i)=>{const p=ph.filter(x=>x.date===d);if(!p.length)return;const x=pd(d);out.push({src:IMG(p[0].asset),title:'Día '+(i+1),sub:(p[0].caption||`${DIA[x.getDay()]} ${fmt(d)}`)})});
 if(out.length<2)ph.slice(1,4).forEach((p,i)=>out.push({src:IMG(p.asset),title:t.name||'Viaje',sub:p.caption||''}));
 return out}
const STY=[['polaroid','Polaroid'],['minimal','Minimal'],['revista','Revista'],['film','Carrete'],['billete','Billete'],['postal','Postal']];
let STS=localStorage.getItem('wf-sts')||'polaroid',STF=localStorage.getItem('wf-stf')||'story';
const stH=()=>STF==='post'?1350:1920;
function storyAny(t,x,i){const H=stH();if(STS==='polaroid'&&H===1920)return storyHTML(t,x.src,x.title,x.sub,i);return storyStyled(t,x,i,STS,H)}
function storyStyled(t,x,i,st,H){const A=ALB[albKey(t)],W=1080,src=x.src?`src="${esc(x.src)}" crossorigin="anonymous"`:'',dest=String(t.name||'').toUpperCase(),yr=(t.start||'').slice(0,4),ds=(t.start||'').split('-');
 const wrap=(bg,inner)=>`<div class="story" style="width:${W}px;height:${H}px;position:relative;overflow:hidden;${bg}">${inner}</div>`;
 const img=(css)=>x.src?`<img ${src} style="position:absolute;object-fit:cover;${css}">`:`<div style="position:absolute;background:${A.acc}33;${css}"></div>`;
 if(st==='minimal')return wrap('background:#f7f4ee;color:#1b1b1b',`<div style="position:absolute;top:${H*.06}px;left:0;right:0;text-align:center;font-family:'Instrument Sans',sans-serif;font-size:30px;letter-spacing:.6em">${esc(dest)}</div>${img(`left:90px;right:90px;top:${H*.12}px;width:900px;height:${H*.66}px`)}<div style="position:absolute;left:0;right:0;top:${H*.81}px;text-align:center;font-family:'Pinyon Script',cursive;font-size:${H>1500?120:96}px;line-height:1">${esc(x.title)}</div><div style="position:absolute;left:0;right:0;bottom:${H*.04}px;text-align:center;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:40px;color:#555">${esc(x.sub)}</div>`);
 if(st==='revista')return wrap('background:#111;color:#fff',`${img(`left:0;top:0;width:${W}px;height:${H}px`)}<div style="position:absolute;inset:0;background:linear-gradient(180deg,#0008,transparent 30%,transparent 65%,#000a)"></div><div style="position:absolute;left:60px;right:60px;top:40px;font-family:'Playfair Display',serif;font-style:italic;font-weight:700;font-size:${Math.min(230,1900/Math.max(4,dest.length))}px;line-height:.9;letter-spacing:-.02em">${esc(t.name||'')}</div><div style="position:absolute;left:64px;top:${H*.3}px;font-family:'Instrument Sans',sans-serif;font-weight:700;font-size:30px;letter-spacing:.2em">EDICIÓN ${esc(yr)}</div><div style="position:absolute;left:64px;right:64px;bottom:${H*.08}px;font-family:'Playfair Display',serif;font-size:64px;line-height:1.05">${esc(x.title)}<div style="font-family:'Instrument Sans',sans-serif;font-size:30px;letter-spacing:.12em;margin-top:14px;opacity:.85">${esc(String(x.sub||'').toUpperCase())}</div></div><div style="position:absolute;right:64px;bottom:40px;width:200px;height:60px;background:repeating-linear-gradient(90deg,#fff 0 4px,transparent 4px 7px,#fff 7px 9px,transparent 9px 14px)"></div>`);
 if(st==='film'){const holes=n=>Array.from({length:n},(_,k)=>`<div style="position:absolute;top:${40+k*(H-80)/n}px;width:44px;height:${(H-80)/n*.55}px;border-radius:8px;background:#f2ead9"></div>`).join('');
  return wrap('background:#151311;color:#f2ead9',`<div style="position:absolute;left:24px;top:0;bottom:0">${holes(Math.round(H/110))}</div><div style="position:absolute;right:68px;top:0;bottom:0">${holes(Math.round(H/110))}</div>${img(`left:110px;right:110px;top:${H*.1}px;width:860px;height:${H*.7}px;filter:saturate(1.15) contrast(1.05) sepia(.12)`)}<div style="position:absolute;right:130px;top:${H*.1+H*.7-80}px;font-family:'Courier New',monospace;font-weight:700;font-size:46px;color:#ff8a1f;text-shadow:0 0 8px #ff6a0099">'${esc(yr.slice(2))} ${esc(ds[1]||'')} ${esc(ds[2]||'')}</div><div style="position:absolute;left:110px;right:110px;top:${H*.84}px;font-family:'Courier New',monospace;font-size:46px;line-height:1.2">${esc(x.title)}<br><span style="font-size:32px;opacity:.7">${esc(x.sub)}</span></div>`)}
 if(st==='billete'){const f=(t.flights||[])[0]||{},fr=(f.from||'MAD').toUpperCase(),to=(f.to||dest.slice(0,3)).toUpperCase(),ps=PPL().map(p=>p.name).join(' · ').toUpperCase();
  return wrap(`background:${A.acc}`,`<div style="position:absolute;left:60px;right:60px;top:${H*.05}px;bottom:${H*.05}px;background:#fffdf7;border-radius:40px;overflow:hidden">${img(`left:0;top:0;width:960px;height:${H*.5}px`)}<div style="position:absolute;left:0;right:0;top:${H*.5}px;height:0;border-top:6px dashed #ccc"></div><div style="position:absolute;left:-40px;top:${H*.5-40}px;width:80px;height:80px;border-radius:50%;background:${A.acc}"></div><div style="position:absolute;right:-40px;top:${H*.5-40}px;width:80px;height:80px;border-radius:50%;background:${A.acc}"></div>
  <div style="position:absolute;left:60px;right:60px;top:${H*.53}px;color:#1b1b1b;font-family:'Instrument Sans',sans-serif"><div style="font-size:26px;letter-spacing:.25em;color:#888">TARJETA DE EMBARQUE</div><div style="display:flex;justify-content:space-between;align-items:center;font-family:'Playfair Display',serif;font-weight:700;font-size:150px;line-height:1.1">${esc(fr)}<span style="font-size:80px;color:${A.acc}">✈</span>${esc(to)}</div>
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;font-size:24px;letter-spacing:.15em;color:#888;margin-top:${H>1500?30:10}px"><div>FECHA<b style="display:block;color:#1b1b1b;font-size:36px;letter-spacing:0">${esc(fmt(t.start||''))}</b></div><div>ASIENTO<b style="display:block;color:#1b1b1b;font-size:36px;letter-spacing:0">VENTANILLA</b></div><div>PUERTA<b style="display:block;color:#1b1b1b;font-size:36px;letter-spacing:0">∞</b></div></div>
  <div style="margin-top:${H>1500?40:16}px;font-size:24px;letter-spacing:.15em;color:#888">PASAJEROS<b style="display:block;color:#1b1b1b;font-size:32px;letter-spacing:.05em">${esc(ps)}</b></div><div style="margin-top:${H>1500?50:20}px;font-family:'Caveat',cursive;font-size:64px;color:${A.acc}">${esc(x.title)} · ${esc(x.sub)}</div></div></div>`)}
 if(st==='postal')return wrap(A.paper,`${img(`left:70px;right:70px;top:${H*.2}px;width:940px;height:${H*.6}px;border:18px solid #fff;box-sizing:border-box;outline:4px dashed #fff;outline-offset:-30px;box-shadow:0 20px 40px #0003`)}<div style="position:absolute;left:80px;top:${H*.05}px;font-family:'Pinyon Script',cursive;font-size:84px;color:${A.ink}">Saludos desde</div><div style="position:absolute;left:70px;right:240px;top:${H*.09}px;font-family:'Playfair Display',serif;font-weight:700;font-style:italic;font-size:${Math.min(150,1500/Math.max(4,dest.length))}px;line-height:1;color:${A.acc};text-shadow:6px 6px 0 ${A.ink}">${esc(t.name||'')}</div><div style="position:absolute;right:70px;top:${H*.04}px;width:150px;height:180px;background:#fff;padding:10px;box-sizing:border-box;border:3px dotted ${A.stamp};transform:rotate(6deg);text-align:center;font-family:'Instrument Sans',sans-serif;font-weight:700;font-size:24px;color:${A.stamp};display:flex;flex-direction:column;justify-content:center">${esc(dest.slice(0,9))}<br>${esc(yr)}</div><div style="position:absolute;left:80px;right:80px;top:${H*.84}px;font-family:${A.hand};font-size:64px;color:${A.ink};transform:rotate(-1.5deg)">${esc(x.title)} — ${esc(x.sub)}</div>`);
 return wrap(A.paper,`${img(`left:110px;top:230px;width:860px;height:800px;border:20px solid #fff;border-bottom-width:100px;box-sizing:content-box;box-shadow:0 30px 60px #0004;transform:rotate(${i%2?2:-2}deg)`)}<div style="position:absolute;left:90px;right:90px;top:70px;font-family:${A.mark};font-size:110px;line-height:1;color:${A.ink};transform:rotate(-2deg)">${esc(x.title)}</div><div style="position:absolute;left:96px;right:96px;top:1180px;font-family:${A.hand};font-size:64px;color:${A.acc};text-align:center">${esc(x.sub)}</div>`)}
function storiesOpen(){const t=T();if(!t)return;const L=storyList(t);let ov=$('#stories');if(ov)ov.remove();
 ov=document.createElement('div');ov.className='alb';ov.id='stories';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Stories');
 ov.innerHTML=`<div class="alb-bar"><b>Para Instagram</b><span class="alb-n">${L.length}</span><button type="button" class="btn" data-stx>Cerrar</button></div><div class="st-opts"><div class="st-ch" role="group" aria-label="Diseño">${STY.map(([k,l])=>`<button type="button" data-sts="${k}" aria-pressed="${k===STS}">${l}</button>`).join('')}</div><div class="st-ch" role="group" aria-label="Formato"><button type="button" data-stf="story" aria-pressed="${STF==='story'}">Historia 9:16</button><button type="button" data-stf="post" aria-pressed="${STF==='post'}">Publicación 4:5</button></div></div><p class="st-hint">${STF==='post'?'Para publicar en el perfil: compártelas juntas como carrusel.':'Toca «Compartir» y elige Instagram → Historia.'}${(t.photos||[]).length?'':' Sube fotos en esta pestaña y aparecerán aquí.'}</p><div class="alb-s">${L.map((x,i)=>`<div class="alb-p st"><div class="st-box"><div class="alb-sc">${storyAny(t,x,i)}</div></div><button type="button" class="btn sun st-b" data-stshare="${i}">Compartir</button></div>`).join('')}</div>`;
 document.body.appendChild(ov);const H=stH(),fit=()=>{const s=ov.querySelector('.alb-s');if(!s)return;const k=Math.min((s.clientWidth-24)/1080,(s.clientHeight-90)/H);ov.querySelectorAll('.alb-sc').forEach(e=>{e.style.transform=`scale(${k})`;e.style.height=H+'px';e.parentElement.style.width=1080*k+'px';e.parentElement.style.height=H*k+'px'})};fit();window.addEventListener('resize',fit)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-sts]'),b=e.target.closest('[data-stf]');if(!a&&!b)return;if(a){STS=a.dataset.sts;localStorage.setItem('wf-sts',STS)}if(b){STF=b.dataset.stf;localStorage.setItem('wf-stf',STF)}storiesOpen()});
let stBusy=false;
document.addEventListener('click',async e=>{if(e.target.closest('[data-stories]')){storiesOpen();return}if(e.target.closest('[data-stx]')){const o=$('#stories');o&&o.remove();return}
 const b=e.target.closest('[data-stshare]');if(!b||stBusy)return;stBusy=true;const lab=b.textContent;b.textContent='Preparando…';
 try{const t=T(),i=+b.dataset.stshare,rc=($('#stories')||{}).dataset.kind==='recap';let html;if(rc)html=recapSlides(t)[i];else{const x=storyList(t)[i];html=storyAny(t,x,i)}
  const blob=await slideBlob(html);const name=((t.name||'viaje').normalize('NFD').replace(/[^\w]+/g,'-')+(rc?'-resumen-':'-story-')+(i+1)+'.jpg');
  await WFDL.save({filename:name,data:blob})}catch(err){toast('No se pudo preparar la imagen.')}finally{stBusy=false;b.textContent=lab}});
document.addEventListener('change',e=>{const s=e.target.closest('[data-albtheme]');if(!s)return;const t=T();if(s.value)t.albumTheme=s.value;else delete t.albumTheme;save(t);const o=$('#alb');if(o){o.remove();albumOpen()}});

/* ---------- WOW 1: cuenta atrás viva en la portada ---------- */
const RM=()=>!FPREF('motion')||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function takeoff(t){if(RM())return;const o=document.createElement('div');o.className='takeoff';o.setAttribute('aria-hidden','true');
 o.innerHTML=`<svg class="to-plane" viewBox="0 0 64 64" width="120" height="120"><path fill="#fff" d="M60 30c0-2-2-3-4-3H40L26 6h-6l7 21H14l-5-6H4l3 11-3 11h5l5-6h13l-7 21h6l14-21h16c2 0 4-1 4-3z"/></svg><div class="to-tx"><b>¡Buen viaje!</b><span>${esc(t.name||'')}</span></div>`;
 o.onclick=()=>o.remove();document.body.appendChild(o);setTimeout(()=>o.classList.add('out'),2600);setTimeout(()=>o.remove(),3200)}

/* ---------- WOW 2: transiciones entre viajes y pestañas ---------- */
let vtSkip=false;
function vt(fn,kind){if(!document.startViewTransition||RM()){fn();return}document.documentElement.dataset.vt=kind||'';const x=document.startViewTransition(fn);x.finished.finally(()=>{delete document.documentElement.dataset.vt;document.querySelectorAll('[style*="view-transition-name"]').forEach(e=>e.style.viewTransitionName='')})}
document.addEventListener('click',e=>{if(vtSkip||!document.startViewTransition||RM())return;const b=e.target.closest('[data-trip],[data-home]');if(!b||b.closest('dialog,.wfsd'))return;
 e.stopImmediatePropagation();e.preventDefault();const ph=b.querySelector('.hph');if(ph)ph.style.viewTransitionName='wf-hero';else{const h=$('#ahora .av-h');if(h&&b.dataset.home!==undefined)h.style.viewTransitionName='wf-hero'}
 vt(()=>{vtSkip=true;try{b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))}finally{vtSkip=false}const h=$('#ahora .av-h');if(h&&ph)h.style.viewTransitionName='wf-hero';if(b.dataset.home!==undefined&&!ph){const id=(T()||{}).id;const g=id&&document.querySelector(`.hgo[data-trip="${CSS.escape(id)}"] .hph`);if(g)g.style.viewTransitionName='wf-hero'}},'trip')},true);

/* ---------- WOW 3: «Hoy» se abre solo durante el viaje, una vez al día ---------- */

/* ---------- WOW 4: resumen final para compartir ---------- */
function hav(a,b){const R=6371,r=x=>x*Math.PI/180,dl=r(b.lat-a.lat),dn=r(b.lng-a.lng);const s=Math.sin(dl/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(s))}
function recapStats(t){const ds=days(t),hs=(t.hotels||[]).slice().sort((a,b)=>(a.checkin||'').localeCompare(b.checkin||'')),pts=hs.map(h=>({lat:parseFloat(h.lat),lng:parseFloat(h.lng)})).filter(p=>isFinite(p.lat)&&isFinite(p.lng));
 let km=0;for(let i=1;i<pts.length;i++)km+=hav(pts[i-1],pts[i]);
 const cities=[...new Set(hs.map(h=>(h.city||'').trim()).filter(Boolean))];let plans=0;ds.forEach(d=>plans+=dayItems(t,d).length);
 const nights=hs.reduce((s,h)=>s+Math.max(0,Math.round((pd(h.checkout||h.checkin)-pd(h.checkin))/864e5)),0);
 let xs=[];try{xs=shRows('x',t.id).filter(x=>!x.pay)}catch(e){}let tot=xs.reduce((s,x)=>s+toEur(t,+x.amt||0,x.cur),0);if(!tot)tot=((t.budget||{}).items||[]).reduce((s,x)=>s+toEur(t,+x.amt||0,x.cur),0);
 const n=Math.max(1,PPL().length,CASTF().length);
 return{days:ds.length,plans,places:(t.places||[]).length,photos:(t.photos||[]).length,km:Math.round(km),flights:(t.flights||[]).length,cities,nights,tot,per:tot/n,n}}
function recapSlides(t){const A=ALB[albKey(t)],S=recapStats(t),ph=(t.photos||[]).filter(p=>p.asset).map(p=>IMG(p.asset)),cov=t.cover?IMG(t.cover):ph[0]||'',bodies=CASTB().slice(0,4).map(c=>IMG(c.full));
 const shell=(inner)=>`<div class="story" style="width:1080px;height:1920px;position:relative;overflow:hidden;${A.paper};color:${A.ink}">${inner}<div style="position:absolute;right:90px;bottom:70px;font-family:'Instrument Sans',sans-serif;font-size:30px;letter-spacing:.2em;opacity:.6">WAYFOLD</div></div>`;
 const T1=(s,top)=>`<div style="position:absolute;left:90px;right:90px;top:${top}px;font-family:${A.mark};font-size:116px;line-height:1;transform:rotate(-2deg)">${s}</div>`;
 const crowd=bodies.length?`<div style="position:absolute;left:0;right:0;bottom:150px;display:flex;justify-content:center;align-items:flex-end;gap:10px;height:560px">${bodies.map(b=>`<img src="${esc(b)}" style="max-height:560px;max-width:${Math.floor(900/bodies.length)}px;object-fit:contain">`).join('')}</div>`:'';
 const out=[];
 out.push(shell(`<div style="position:absolute;left:96px;top:120px;font-family:${A.hand};font-size:70px;color:${A.acc}">nuestro viaje a</div>${T1(esc(t.name||'Viaje'),210)}<div style="position:absolute;left:96px;top:360px;font-family:${A.hand};font-size:60px;color:${A.acc}">${esc(range(t))}</div>
 ${cov?`<img src="${esc(cov)}" crossorigin="anonymous" style="position:absolute;left:150px;top:500px;width:780px;height:${bodies.length?620:980}px;object-fit:cover;border:22px solid #fff;border-bottom-width:90px;box-sizing:content-box;transform:rotate(2deg);box-shadow:0 30px 60px #0004">`:''}${crowd}`));
 const nums=[[S.days,S.days===1?'día':'días'],S.cities.length>1?[S.cities.length,'ciudades']:null,S.km>=5?[S.km.toLocaleString('es-ES'),'km recorridos']:null,S.flights?[S.flights,S.flights===1?'vuelo':'vuelos']:null,S.nights?[S.nights,S.nights===1?'noche de hotel':'noches de hotel']:null,S.plans?[S.plans,'planes']:null,S.places?[S.places,'sitios vistos']:null,S.photos?[S.photos,'fotos']:null].filter(Boolean).slice(0,6);
 out.push(shell(`${T1('En números',140)}<div style="position:absolute;left:90px;right:90px;top:400px;display:grid;grid-template-columns:1fr 1fr;gap:60px 40px">${nums.map((x,i)=>`<div style="transform:rotate(${i%2?1.5:-1.5}deg)"><div style="font-family:'Cormorant Garamond',serif;font-weight:600;font-size:190px;line-height:.9;color:${i%3===0?A.acc:A.ink}">${esc(String(x[0]))}</div><div style="font-family:${A.hand};font-size:64px">${esc(x[1])}</div></div>`).join('')}</div>${S.cities.length>1?`<div style="position:absolute;left:90px;right:90px;bottom:170px;font-family:${A.hand};font-size:56px;color:${A.acc};text-align:center">${esc(S.cities.slice(0,5).join(' → '))}</div>`:''}`));
 if(S.tot>0)out.push(shell(`${T1('Las cuentas',140)}<div style="position:absolute;left:90px;right:90px;top:560px;text-align:center"><div style="font-family:${A.hand};font-size:64px">en total</div><div style="font-family:'Cormorant Garamond',serif;font-weight:600;font-size:200px;line-height:1;color:${A.acc}">${esc(money(S.tot,'EUR'))}</div>${S.n>1?`<div style="font-family:${A.hand};font-size:64px;margin-top:80px">y por cabeza</div><div style="font-family:'Cormorant Garamond',serif;font-weight:600;font-size:160px;line-height:1">${esc(money(S.per,'EUR'))}</div>`:''}<div style="font-family:${A.hand};font-size:52px;margin-top:90px;opacity:.75">(y cada euro mereció la pena)</div></div>`));
 if(ph.length>=2){const g=ph.slice(0,4);out.push(shell(`${T1('Los mejores momentos',130)}${g.map((s,i)=>{const L=[[90,420],[560,520],[100,1030],[570,1130]][i];return `<img src="${esc(s)}" crossorigin="anonymous" style="position:absolute;left:${L[0]}px;top:${L[1]}px;width:400px;height:460px;object-fit:cover;border:16px solid #fff;border-bottom-width:60px;box-sizing:content-box;transform:rotate(${[-4,3,2,-3][i]}deg);box-shadow:0 20px 40px #0004">`}).join('')}`))}
 out.push(shell(`${T1('¿Repetimos?',220)}<div style="position:absolute;left:96px;right:96px;top:420px;font-family:${A.hand};font-size:66px;color:${A.acc}">Gracias por el viaje${PPL().length>1?', equipo':''}.</div>${crowd||`<div style="position:absolute;left:0;right:0;top:760px;text-align:center;font-size:400px">✈️</div>`}`));
 return out}
function recapOpen(){const t=T();if(!t)return;const L=recapSlides(t);const ov=document.createElement('div');ov.className='alb';ov.id='stories';ov.dataset.kind='recap';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Resumen del viaje');
 ov.innerHTML=`<div class="alb-bar"><b>Resumen de ${esc(t.name||'viaje')}</b><span class="alb-n">${L.length}</span><button type="button" class="btn" data-stx>Cerrar</button></div><p class="st-hint">Vuestro viaje en ${L.length} imágenes. Compártelas una a una o todas juntas como carrusel de Instagram.</p><div class="alb-s">${L.map((h,i)=>`<div class="alb-p st"><div class="st-box"><div class="alb-sc">${h}</div></div><button type="button" class="btn sun st-b" data-stshare="${i}">Compartir</button></div>`).join('')}</div><div class="st-all"><button type="button" class="btn sun" data-recapall>Compartir las ${L.length} juntas</button></div>`;
 document.body.appendChild(ov);const fit=()=>{const s=ov.querySelector('.alb-s');const k=Math.min((s.clientWidth-24)/1080,(s.clientHeight-90)/1920);ov.querySelectorAll('.alb-sc').forEach(e=>{e.style.transform=`scale(${k})`;e.parentElement.style.width=1080*k+'px';e.parentElement.style.height=1920*k+'px'})};fit();window.addEventListener('resize',fit)}
async function slideBlob(html){await load('../ma-trips/lib/html2canvas.min.js');const box=document.createElement('div');box.style.cssText='position:fixed;left:-20000px;top:0';box.innerHTML=html;document.body.appendChild(box);
 await Promise.all([...box.querySelectorAll('img')].map(im=>im.complete?0:new Promise(r=>{im.onload=im.onerror=r;setTimeout(r,8000)})));
 try{const c=await window.html2canvas(box.firstElementChild,{scale:1,useCORS:true,backgroundColor:null,logging:false});return await new Promise(r=>c.toBlob(r,'image/jpeg',.9))}finally{box.remove()}}
document.addEventListener('click',async e=>{if(e.target.closest('[data-recap]')){recapOpen();return}
 const all=e.target.closest('[data-recapall]');if(!all||stBusy)return;stBusy=true;const lab=all.textContent;all.textContent='Preparando…';
 try{const t=T(),L=recapSlides(t),base=(t.name||'viaje').normalize('NFD').replace(/[^\w]+/g,'-');const files=[];for(let i=0;i<L.length;i++){all.textContent=`Preparando ${i+1} de ${L.length}…`;files.push(new File([await slideBlob(L[i])],`${base}-resumen-${i+1}.jpg`,{type:'image/jpeg'}))}
  if(navigator.canShare&&navigator.canShare({files})){const d=wfDlg(`<h3>Tu resumen está listo</h3><p>${files.length} imágenes.</p><div class="first-b"><button type="button" class="btn sun" data-rsh>Compartir</button><button type="button" class="btn alt" data-dclose>Cerrar</button></div>`);d.querySelector('[data-rsh]').onclick=async()=>{try{await navigator.share({files})}catch(x){}d.close()}}
  else for(const f of files)await WFDL.save({filename:f.name,data:f})}catch(err){toast('No se pudo preparar el resumen.')}finally{stBusy=false;all.textContent=lab}},true);

/* ---------- secciones por viaje ---------- */
/* Secciones apagadas: se eligen en cada viaje. FMETA.off es de cuando se elegían en la carpeta: lo siguen los viajes
   que ya estaban y no se han tocado, para que no les cambie nada. */
const offOf=t=>t.off||FMETA.off||{};
function OFFS(){const t=typeof T==='function'&&!home?T():null;return t?offOf(t):{}}
const isAirport=p=>/aeropuerto|airport|a[eé]roport|flughafen|aeroporto|空港|공항|机场/i.test((p&&p.name||'')+' '+(p&&p.kind||''));

/* Preferencias de quien mira: las de esta carpeta, si las tiene, y si no las de Ajustes (portal) */
const FPK=k=>'wf-pref-'+k+'-'+FID;
function FPREF(k){return (localStorage.getItem(FPK(k))||localStorage.getItem('wf-pref-'+k))!=='off'}

/* ---------- administradores y modo viaje / modo editar ---------- */
const FADM=()=>!!(FMETA.owner||(ME&&(FMETA.admins||[]).includes(ME.uid)));
/* Quién edita: quien creó la carpeta siempre; en cada viaje, los que elija como editores */
/* Papeles en cada viaje: administrador (quien lo creó y a quien él nombre), editor o solo lectura.
   Quien creó la carpeta es administrador de todos sus viajes. */
const FOWN=u=>!!u&&(u===FMETA.ownerUid||(FMETA.owner&&ME&&u===ME.uid));
const ROLE=(t,u)=>{if(!t||!u)return 'read';if(FOWN(u)||u===t.creator)return 'admin';const r=(t.roles||{})[u];if(r)return r;
 if(Array.isArray(t.editors))return t.editors.includes(u)?'editor':'read';return (FMETA.admins||[]).includes(u)?'editor':'read'};
const CUR=()=>!home&&typeof T==='function'?T():null;
const TADM=()=>{const t=CUR();return !!(t&&ME&&ROLE(t,ME.uid)==='admin')};
const ADM=()=>{if(FMETA.owner)return true;if(!ME)return false;const t=CUR();if(t)return ROLE(t,ME.uid)!=='read';return (FMETA.admins||[]).includes(ME.uid)};
let EDIT=localStorage.getItem('wf-edit-'+FID)==='1';
const setEdit=v=>{EDIT=v;localStorage.setItem('wf-edit-'+FID,v?'1':'0')};
const EDITING=()=>ADM()&&EDIT;
function membersHTML(){const ps=FMETA.people||[];
 return `<p class="meta">Pueden abrir la carpeta y ver sus viajes. Quién viaja y quién edita se elige en cada viaje: ábrelo y toca Ajustes.</p>
 <ul class="wfs-mem">${ps.map(p=>`<li><b>${esc(p.name)}</b><small>${p.uid===FMETA.ownerUid||(FMETA.owner&&ME&&p.uid===ME.uid)?'Creó la carpeta · edita todo':p.uid?'@'+esc(p.user||p.name):'Sin cuenta todavía'}</small></li>`).join('')}</ul>${FMETA.owner?`<p style="margin:14px 0 0"><a class="btn alt" href="../?miembros=${esc(FID)}#travel">Añadir o quitar miembros</a></p>`:'<p class="meta" style="margin-top:14px">Solo quien creó la carpeta puede añadir o quitar miembros.</p>'}`}
const PEN='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
function applyMode(){if(FMETA.owner&&ME&&FMETA.ownerUid!==ME.uid&&W){FMETA.ownerUid=ME.uid;const{id:_i,owner:_o,...m}=FMETA;W.updateFolder(FID,m).catch(()=>{})}
 if(!$('#wfEdit')){document.body.insertAdjacentHTML('beforeend',`<button class="edsw" id="wfEdit" type="button" role="switch" aria-checked="false"><span class="edsw-l">Editar</span><span class="edsw-t"><i></i></span></button>`)}
 const b=$('#wfEdit');if(b){b.hidden=!ADM();b.setAttribute('aria-checked',String(EDITING()));b.classList.toggle('on',EDITING());b.title=EDITING()?'Modo editar encendido':'Modo editar apagado';b.setAttribute('aria-label',b.title)}
 const inTrip=!home&&!!$('#app>.hero')&&!$('#app .hist2,#app .first');if(b){if(!inTrip||VIEW==='ahora'||VIEW==='mas'||VIEW==='viaje')b.hidden=true;const h=inTrip&&$('#vhead')||document.body;if(b.parentNode!==h)h.append(b)}
 document.body.classList.toggle('wf-ro',inTrip?!EDITING():!FADM());document.body.classList.toggle('wf-adm',ADM())}
document.addEventListener('click',e=>{if(e.target.closest('#wfEdit')){setEdit(!EDITING());applyMode();toast(EDIT?'Ya puedes añadir y quitar cosas.':'Listo: solo consulta.');return}
 if(!document.body.classList.contains('wf-ro'))return;
 const b=e.target.closest('[data-new],[data-edit],[data-lx],[data-tdel],[data-tdup],[data-newtrip],#newTrip,[data-photo],[data-sample],[data-alok],[data-tset],[data-share],[data-rz]');
 if(!b||b.closest('dialog,.wfsd,#nowov,.alb,#ov'))return;if(b.dataset.share!==undefined&&ADM())return;
 e.stopImmediatePropagation();e.preventDefault();toast(ADM()?'Modo editar apagado. Enciéndelo con el interruptor «Editar».':'Solo los administradores pueden cambiar el viaje.')},true);
document.addEventListener('submit',e=>{if(document.body.classList.contains('wf-ro')&&e.target.closest('.ladd')){e.preventDefault();e.stopImmediatePropagation()}},true);

/* ---------- ajustes de cada viaje: secciones y pegatinas temáticas ---------- */
const SECS=[['money','Presupuesto','Lo previsto y lo pagado'],['split','Cuentas del grupo','Quién pagó qué y los reembolsos'],['wx','Tiempo','Previsión de cada día'],['now','Modo ahora','Pantalla rápida durante el viaje'],['docs','Documentos','Pasaportes, billetes y reservas cifrados'],['prep','Preparativos','Pendientes y maleta'],['pics','Fotos','Álbum, stories y resumen'],['hist','Historia y curiosidades',''],['cont','Contactos',''],['wpics','Fotos automáticas','Busca en Wikipedia la foto de cada sitio'],['stk','Pegatinas con frases','Las caras con frases en cada sección']];
const STKP={tropical:['¡Pura vida!','Rumbo a {d}','Modo playa','Sol y sal','Modo aventura','Una más y nos vamos'],nieve:['Modo nieve','Rumbo a {d}','¡A por la pista!','¿Frío? ¡Qué va!','Après-ski','Una más y nos vamos'],japon:['Konnichiwa!','Rumbo a {d}','Modo ramen','Arigato!','Kawaii mode','Una más y nos vamos'],ciudad:['Rumbo a {d}','Perdidos en {d}','Modo turista','Café y paseo','Foto, foto, foto','Una más y nos vamos']};
const STKE={tropical:['🌴','🌺','🌊','☀️','🦜','🥥'],nieve:['❄️','⛷️','🏔️','☃️','🧣','🔥'],japon:['🗻','🍣','🌸','⛩️','🍜','🎌'],ciudad:['🏙️','☕','📸','🗺️','🥐','🎒']};
let tsD=null;
const secsHTML=off=>`<div class="wfs-sws">${SECS.map(([k,l,d])=>`<label class="wfs-sw"><input type="checkbox" data-toff="${k}"${off[k]?'':' checked'}><span><b>${l}</b>${d?`<small>${d}</small>`:''}</span></label>`).join('')}</div>`;
function tsHTML(t){const off=offOf(t),mine=(FMETA.stickers||[]).filter(a=>(FMETA.stickerFor||{})[a]===t.id),free=(FMETA.stickers||[]).filter(a=>!(FMETA.stickerFor||{})[a]),ed=ADM();
 return `<div class="wfs-trip"><h3 tabindex="-1" autofocus>${esc(t.name||'Viaje')}</h3><nav class="wfs-nav" aria-label="Secciones de ajustes">${[['ws-perm','Permisos'],['ws-who','Quién viaja'],...(ed?[['ws-secs','Secciones'],['ws-stk','Pegatinas']]:[])].map(([i,l])=>`<a href="#${i}" data-wsgo="${i}">${l}</a>`).join('')}</nav>
 <section hidden>${tripPeopleHTML(t)}
 </section>${ed?`<section class="wfs-sec" id="ws-secs"><h4>🧩 Secciones</h4><p class="meta">Apaga lo que no uséis en este viaje. Se puede volver a encender y no se borra nada.</p>
 ${secsHTML(off)}
 </section><section class="wfs-sec" id="ws-stk"><h4>✨ Pegatinas</h4><p class="meta">Salen repartidas por las secciones de este viaje. Mejor PNG con fondo transparente.</p>
 <div class="wfs-stk">${mine.map(a=>`<span><img src="${IMG(a)}" alt=""><button type="button" class="x" data-tsout="${esc(a)}" aria-label="Quitar de este viaje">×</button></span>`).join('')||'<p class="meta">Aún no hay pegatinas en este viaje.</p>'}</div>
 <div class="wfs-row" style="justify-content:flex-start;gap:8px;flex-wrap:wrap"><label class="btn">+ Subir pegatinas<input type="file" accept="image/*" multiple data-tsadd hidden></label><button type="button" class="btn sun" data-tsgen>✨ Crear con vuestras caras</button></div>
 ${free.length?`<h4>Sin usar en la carpeta</h4><p class="meta">Toca una para añadirla a este viaje.</p><div class="wfs-stk">${free.map(a=>`<span><button type="button" class="stkadd" data-tsin="${esc(a)}"><img src="${IMG(a)}" alt="Añadir"></button><button type="button" class="x" data-tsdel="${esc(a)}" aria-label="Borrar">×</button></span>`).join('')}</div>`:''}
 <details class="ts-ai"><summary>¿Las quieres ilustradas, como las de Costa Rica?</summary><p class="meta">Las ilustraciones tipo cómic necesitan una IA de imágenes (ChatGPT o Gemini). Copia este texto, pégalo allí junto a las fotos de cuerpo entero de cada uno y sube aquí las pegatinas que te dé.</p><textarea readonly rows="6" data-noi18n>${esc(aiPrompt(t))}</textarea><button type="button" class="btn alt" data-tsai>Copiar texto</button></details></section>`:''}
 <p class="wfs-msg" id="tsMsg" role="status"></p></div>`}
const RL={admin:['Administrador','Edita el viaje y decide los permisos'],editor:['Editor','Edita el viaje'],read:['Solo lectura','Ve el viaje, apunta gastos y sube fotos']};
function tripPeopleHTML(t){const ps=(FMETA.people||[]);if(!ps.length)return '';const tv=Array.isArray(t.travelers)?t.travelers.map(PK):null,me=ME&&ME.uid,boss=TADM();
 const key=PKEY,go=p=>!tv||tv.includes(key(p));
 const row=p=>{const r=ROLE(t,p.uid),fixed=FOWN(p.uid)||p.uid===t.creator||p.uid===me;const why=FOWN(p.uid)?'Creó la carpeta':p.uid===t.creator?'Creó este viaje':p.uid===me?'Tú':'';
  return `<li><span><b>${esc(p.name)}</b><small>${why?why+' · ':''}${RL[r][1]}</small></span>${boss&&!fixed?`<span class="rolesel" role="radiogroup" aria-label="Permiso de ${esc(p.name)}">${['admin','editor','read'].map(k=>`<button type="button" data-trole="${esc(p.uid)}" data-r="${k}" aria-pressed="${r===k}">${RL[k][0]}</button>`).join('')}</span>`:`<span class="rolechip r-${r}">${RL[r][0]}</span>`}</li>`};
 return `</section><section class="wfs-sec" id="ws-perm"><h4>🔐 Permisos</h4><p class="meta">${boss?'Elige el papel de cada uno. Solo los administradores cambian los permisos. El interruptor «Editar» solo les sale a administradores y editores.':'Solo los administradores de este viaje pueden cambiar los permisos.'}</p>
 <ul class="wfs-roles">${ps.filter(p=>p.uid).map(row).join('')}</ul>
 </section><section class="wfs-sec" id="ws-who"><h4>🧳 Quién viaja</h4><p class="meta">Salen en la portada y en las cuentas de este viaje.</p><div class="wfs-sws">${ps.map(p=>`<label class="wfs-sw"><input type="checkbox" data-ttrav="${esc(key(p))}"${go(p)?' checked':''}${ADM()?'':' disabled'}><span><b>${esc(p.name)}</b></span></label>`).join('')}</div>`}
function aiPrompt(t){const th=albKey(t),d=String(t.name||'el viaje').trim(),ps=CASTB().map(c=>c.name).filter(Boolean),ph=(STKP[th]||STKP.ciudad).map(x=>x.replace('{d}',d.split(/\s+/)[0]));
 return `Crea 9 pegatinas tipo cómic, con borde blanco grueso y fondo transparente, de ${ps.length?ps.join(', '):'estas personas'} (te adjunto una imagen de cuerpo entero de cada una; respeta caras, pelo y ropa). Tema: viaje a ${d}${t.subtitle?' ('+t.subtitle+')':''}. Escenas típicas del destino y frases cortas en letras grandes de colores: ${ph.join(', ')}. Algunas sin texto. Estilo alegre, colores vivos, una pegatina por imagen en PNG.`}
async function tsSave(msg){const{id:_i,owner:_o,...meta}=FMETA;const m=$('#tsMsg');if(m)m.textContent='Guardando…';try{await W.updateFolder(FID,meta);if(m)m.textContent=msg||'Guardado.'}catch(e){if(m)m.textContent=e.message}}
function tsOpen(){const b=$('#wfSet');b&&b.click()}
const tsPaint=()=>{const t=CUR(),w=document.querySelector('.wfsd[open] .wfs-trip');if(t&&w)w.outerHTML=tsHTML(t)};
document.addEventListener('click',e=>{const a=e.target.closest('[data-wsgo]');if(!a)return;e.preventDefault();const x=document.getElementById(a.dataset.wsgo);x&&x.scrollIntoView({behavior:'smooth',block:'start'})});
document.addEventListener('click',async e=>{if(e.target.closest('[data-tset]')){tsOpen();return}
 if(!e.target.closest('.wfs-trip'))return;const t=CUR();if(!t)return;
 const rb=e.target.closest('[data-trole]');if(rb){if(!TADM())return;const u=rb.dataset.trole,r=rb.dataset.r;if(FOWN(u)||u===t.creator||u===ME.uid)return;t.roles=Object.assign({},t.roles||{});t.roles[u]=r;
  t.editors=(FMETA.people||[]).filter(p=>p.uid&&ROLE(t,p.uid)!=='read').map(p=>p.uid);save(t);tsPaint();applyMode();$('#tsMsg').textContent={admin:'Ahora es administrador de este viaje.',editor:'Ahora puede editar este viaje.',read:'Ahora solo ve este viaje.'}[r];return}
 if(e.target.closest('[data-tsai]')){try{await navigator.clipboard.writeText(aiPrompt(t));$('#tsMsg').textContent='Texto copiado.'}catch(x){tsD.querySelector('textarea').select()}return}
 const o=e.target.closest('[data-tsout]');if(o){delete FMETA.stickerFor[o.dataset.tsout];tsPaint();await tsSave('Quitada de este viaje.');return}
 const i=e.target.closest('[data-tsin]');if(i){FMETA.stickerFor=FMETA.stickerFor||{};FMETA.stickerFor[i.dataset.tsin]=t.id;tsPaint();await tsSave('Añadida.');return}
 const d=e.target.closest('[data-tsdel]');if(d){if(!d.dataset.sure){d.dataset.sure=1;d.textContent='?';return}FMETA.stickers=FMETA.stickers.filter(a=>a!==d.dataset.tsdel);tsPaint();await tsSave('Borrada.');if(!enUso(d.dataset.tsdel))W.deleteImg(FID,d.dataset.tsdel).catch(()=>{});return}
 const g=e.target.closest('[data-tsgen]');if(g){g.disabled=true;g.textContent='Creando…';try{const n=await stkGen(t,x=>$('#tsMsg').textContent=x);tsPaint();await tsSave(n?`${n} pegatinas nuevas en este viaje.`:'Sube antes la cara o el cuerpo de cada uno en Ajustes de la carpeta.')}catch(x){$('#tsMsg').textContent='No se pudieron crear.'}finally{g.disabled=false;g.textContent='✨ Crear con vuestras caras'}}});
document.addEventListener('change',async e=>{if(!e.target.closest('.wfs-trip'))return;const t=CUR(),x=e.target;if(!t||!ADM())return;
 if(x.dataset.ttrav!==undefined){const ps=FMETA.people||[],key=PKEY;let L=Array.isArray(t.travelers)?t.travelers.map(PK):ps.map(key);L=L.filter(k=>k!==x.dataset.ttrav);if(x.checked)L.push(x.dataset.ttrav);t.travelers=ps.map(key).filter(k=>L.includes(k));const nm=ps.filter(p=>t.travelers.includes(key(p))).map(p=>p.name);t.travellers=nm.length>1?nm.slice(0,-1).join(', ')+' y '+nm[nm.length-1]:nm.join('');save(t);$('#tsMsg').textContent='Guardado.';return}
 if(x.dataset.toff!==undefined){t.off=Object.assign({},offOf(t));if(x.checked)delete t.off[x.dataset.toff];else t.off[x.dataset.toff]=true;save(t);$('#tsMsg').textContent='Guardado.';return}
 if(x.dataset.tsadd!==undefined&&x.files.length){const fs=[...x.files];FMETA.stickers=FMETA.stickers||[];FMETA.stickerFor=FMETA.stickerFor||{};let n=0;for(const f of fs){$('#tsMsg').textContent=`Subiendo ${++n} de ${fs.length}…`;if(f.size>4*1048576)continue;const id=await upPlain(f);FMETA.stickers.push(id);FMETA.stickerFor[id]=t.id}tsPaint();await tsSave(`${n} pegatinas subidas.`)}});
/* Pegatinas automáticas: el cuerpo (o la cara) de cada uno con una frase del destino, recortadas con borde blanco */
const ldImg=src=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=src});
async function stkGen(t,say){const th=albKey(t),A=ALB[th],B=CASTB(),F=CASTF();const src=(B.length?B.map(c=>IMG(c.full)):F.map(c=>IMG(c.face))).filter(Boolean);if(!src.length)return 0;
 const ims=[];for(const s of src){try{ims.push(await ldImg(s))}catch(e){}}if(!ims.length)return 0;
 const font=A.mark.replace(/'/g,'"');try{await document.fonts.load(`700 80px ${font}`);await document.fonts.load('80px "Permanent Marker"')}catch(e){}
 const d=String(t.name||'').trim().split(/\s+/)[0]||'el viaje',ph=(STKP[th]||STKP.ciudad).map(x=>x.replace('{d}',d)),em=STKE[th]||STKE.ciudad,cols=A.tapes;
 FMETA.stickers=FMETA.stickers||[];FMETA.stickerFor=FMETA.stickerFor||{};let n=0;
 for(let k=0;k<ph.length;k++){say&&say(`Creando ${k+1} de ${ph.length}…`);const S=640,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
  const sel=ims.length>1&&k%3!==2?ims.slice(0,3):[ims[k%ims.length]];const H=B.length?430:300,gap=6;let ws=sel.map(i=>i.width*H/i.height),tw=ws.reduce((a,b)=>a+b,0)+gap*(sel.length-1);const sc=Math.min(1,520/tw);
  x.save();x.translate(S/2,40);let cx=-tw*sc/2;sel.forEach((im,j)=>{const w=ws[j]*sc,h=H*sc;x.drawImage(im,cx,(H-h),w,h);cx+=w+gap*sc});x.restore();
  x.save();x.translate(S/2,S-120);x.rotate((k%2?1:-1)*0.06);const txt=ph[k];let fs=78;x.font=`700 ${fs}px ${k%2?'"Permanent Marker"':font}`;while(x.measureText(txt).width>S-90&&fs>30){fs-=4;x.font=`700 ${fs}px ${k%2?'"Permanent Marker"':font}`}
  const tw2=x.measureText(txt).width;x.fillStyle=cols[k%cols.length];x.beginPath();x.roundRect?x.roundRect(-tw2/2-26,-fs*.78,tw2+52,fs*1.35,22):x.rect(-tw2/2-26,-fs*.78,tw2+52,fs*1.35);x.fill();
  x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=10;x.strokeStyle='#fff';x.strokeText(txt,0,-fs*.1);x.fillStyle=A.ink;x.fillText(txt,0,-fs*.1);x.restore();
  x.font='92px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(em[k%em.length],S-90,92);
  const o=document.createElement('canvas');o.width=o.height=S;const y=o.getContext('2d');const w=document.createElement('canvas');w.width=w.height=S;const z=w.getContext('2d');z.drawImage(c,0,0);z.globalCompositeOperation='source-in';z.fillStyle='#fff';z.fillRect(0,0,S,S);
  y.shadowColor='#0005';y.shadowBlur=14;y.shadowOffsetY=6;for(let a=0;a<24;a++){const r=a/24*Math.PI*2;y.drawImage(w,Math.cos(r)*11,Math.sin(r)*11)}y.shadowColor='transparent';y.drawImage(c,0,0);
  const blob=await new Promise(r=>o.toBlob(r,'image/png'));const id=await upPlain(new File([blob],'stk.png',{type:'image/png'}));FMETA.stickers.push(id);FMETA.stickerFor[id]=t.id;n++}
 return n}

/* ---------- importación local de una reserva: propuesta, revisión y guardado explícito ---------- */
const WF_IMPORT_FIELDS={
 flights:[['number','Número de vuelo','text',['vuelo','numero de vuelo','flight','flight number'],1],['airline','Aerolínea','text',['aerolinea','airline']],['date','Fecha de salida','date',['fecha','fecha de salida','departure date','date'],1],['from','Aeropuerto de origen (IATA)','text',['origen','desde','from','departure airport'],1],['to','Aeropuerto de destino (IATA)','text',['destino','hasta','to','arrival airport'],1],['dep','Hora de salida (local)','time',['hora de salida','sale','departure time']],['arr','Hora de llegada (local)','time',['hora de llegada','llega','arrival time']]],
 hotels:[['name','Alojamiento','text',['hotel','alojamiento','nombre','property','hotel name'],1],['city','Ciudad o zona','text',['ciudad','zona','city']],['checkin','Entrada','date',['entrada','check in','checkin','arrival date'],1],['checkout','Salida','date',['salida','check out','checkout','departure date'],1],['address','Dirección','text',['direccion','address']]],
 restaurants:[['name','Restaurante','text',['restaurante','restaurant','nombre','restaurant name'],1],['city','Ciudad o zona','text',['ciudad','zona','city']],['date','Fecha de reserva','date',['fecha','fecha de reserva','reservation date','date'],1],['time','Hora (local)','time',['hora','time','reservation time'],1],['address','Dirección','text',['direccion','address']]]
};
const wfImportNorm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[-_]/g,' ').replace(/\s+/g,' ').trim();
function wfImportValue(key,type,v){
 const s=String(v||'').trim().slice(0,240);if(!s)return '';
 if(type==='date'){let a=s.match(/^(\d{4})-(\d{2})-(\d{2})$/),p=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!a&&p)a=[s,p[3],p[2].padStart(2,'0'),p[1].padStart(2,'0')];if(!a)return '';const iso=a.slice(1).join('-'),d=new Date(iso+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===iso?iso:''}
 if(type==='time'){const m=s.match(/^(\d{1,2}):(\d{2})$/);return m&&+m[1]<24&&+m[2]<60?m[1].padStart(2,'0')+':'+m[2]:''}
 if(key==='from'||key==='to'){const m=s.toUpperCase().match(/^(?:([A-Z]{3})|[^()]+\(([A-Z]{3})\))$/);return m?(m[1]||m[2]):''}
 if(key==='number'){const n=s.toUpperCase().replace(/\s+/g,'');return /^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(n)?n:''}
 return s;
}
function wfImportParse(kind,raw){
 const fields=WF_IMPORT_FIELDS[kind]||[],lines=String(raw||'').slice(0,16000).split(/\r?\n/),values={},warnings=[];
 for(const [key,label,type,aliases] of fields){
  const seen=[];let invalid=false;
  for(let i=0;i<lines.length;i++){
   const line=lines[i],m=line.match(/^\s*([^:]{1,60}):\s*(.+?)\s*$/);let value;
   if(m&&aliases.includes(wfImportNorm(m[1])))value=m[2];
   else if(aliases.includes(wfImportNorm(line.replace(/:\s*$/,'')))){
    const next=String(lines[i+1]||'').trim();
    const knownLabel=fields.some(f=>f[3].includes(wfImportNorm(next.replace(/:\s*$/,''))));
    if(next&&!knownLabel&&(!next.includes(':')||type==='time'&&/^\d{1,2}:\d{2}$/.test(next)))value=next;
   }
   if(value===undefined)continue;const v=wfImportValue(key,type,value);if(v)seen.push(v);else invalid=true
  }
  const unique=[...new Set(seen)];if(unique.length>1||invalid){warnings.push(label);values[key]=''}else if(unique.length===1)values[key]=unique[0];
 }
 return {values,warnings};
}
function wfImportFindDuplicate(t,kind,o){
 const n=wfImportNorm;return (t[kind]||[]).some(x=>kind==='flights'?x.date===o.date&&((n(x.number)&&n(x.number).replace(/ /g,'')===n(o.number).replace(/ /g,''))||(o.dep&&x.dep===o.dep&&n(x.from)===n(o.from)&&n(x.to)===n(o.to))):kind==='hotels'?n(x.name)===n(o.name)&&x.checkin===o.checkin:n(x.name)===n(o.name)&&x.date===o.date&&(!x.time||x.time===o.time));
}
function wfImportAllowed(kind){const off=OFFS();return wfStoryCanEdit()&&({flights:!off.log,hotels:!off.log&&!off.stay,restaurants:!off.food}[kind]===true)}
function wfImportOptions(){return [['flights','Vuelo'],['hotels','Hotel'],['restaurants','Restaurante']].filter(([k])=>wfImportAllowed(k))}
function wfImportOpen(){
 const t=T(),opts=wfImportOptions();if(!t||!opts.length)return;
 wfDlg(`<h3 tabindex="-1" autofocus>Importar reserva</h3><p class="meta">Abre una confirmación en PDF, una foto o un archivo de texto (.txt). También puedes pegar el texto. Wayfold propone los campos que reconoce; tú decides qué guardar. Una reserva cada vez.</p><form class="wfs-f" data-wf-import="${esc(t.id)}"><label>Tipo de reserva<select name="kind">${opts.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label><label>Texto de la reserva<textarea name="raw" rows="7" maxlength="16000" placeholder="Hotel: Ejemplo&#10;Entrada: 2027-03-21&#10;Salida: 2027-03-24" data-noi18n></textarea></label><label>Abrir PDF, foto o archivo .txt<input type="file" name="file" accept=".pdf,application/pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,.txt,text/plain"><span class="meta">Puedes utilizar una foto de la reserva tomada con el móvil.</span></label><p class="meta">El documento o foto se analiza en este dispositivo. Solo se guardan los datos revisados, no el archivo original. Utiliza confirmaciones sin pasaportes, tarjetas ni contraseñas. PDF de hasta 10 MB y 20 páginas (máximo 5 escaneadas); fotos JPG, PNG o WebP de hasta 10 MB. OCR en español e inglés. La primera lectura de imágenes descarga el motor de reconocimiento desde Wayfold y puede tardar. Comprueba siempre los números y fechas. Fechas AAAA-MM-DD o DD/MM/AAAA y horas de 24 horas.</p><p class="wfs-msg" data-imsg role="status"></p><button type="submit" class="btn">Revisar datos</button><button type="button" class="btn alt" data-dclose>Cancelar</button></form>`);
 const owner=wfD.querySelector('[data-wf-import]');wfD.addEventListener('close',()=>{if(wfImportReadJob&&wfImportReadJob.form===owner)wfImportReadJob.abort()},{once:true});
}
function wfImportReview(t,kind,p,ocr=false){
 const fields=WF_IMPORT_FIELDS[kind];if(!fields||!wfImportAllowed(kind))return;
 wfDlg(`<h3 tabindex="-1" autofocus>Revisa tu reserva</h3><p class="meta">Confirma las fechas, los horarios locales y el resto de datos. Los campos no detectados se dejan vacíos; la reserva se añadirá como pendiente, no como confirmada.</p>${ocr?'<p role="status" class="wfs-msg">Texto reconocido mediante OCR. Compara especialmente fechas, horas, aeropuertos y números con el original.</p>':''}${p.warnings.length?`<p role="alert" class="wfs-msg">Datos ambiguos o no reconocidos: ${esc(p.warnings.join(', '))}. Complétalos según la confirmación original.</p>`:''}<form class="wfs-f" data-wf-import-review="${esc(t.id)}" data-kind="${kind}">${fields.map(([key,label,type,,req])=>`<label>${label}<input name="${key}" type="${type}" value="${esc(p.values[key]||'')}"${req?' required':''}${type==='text'?' maxlength="240"':''} data-noi18n></label>`).join('')}<p class="wfs-msg" data-imsg role="alert"></p><button type="submit" class="btn">Añadir al viaje</button><button type="button" class="btn alt" data-dclose>Cancelar</button></form>`);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-wf-import-open]'))wfImportOpen()});
let wfImportReadJob=null;
document.addEventListener('click',e=>{if(wfImportReadJob&&e.target.closest('[data-dclose]'))wfImportReadJob.abort()});
document.addEventListener('change',async e=>{
 const f=e.target.closest('[data-wf-import]');if(!f||e.target.name!=='file')return;const input=e.target,file=input.files&&input.files[0],m=f.querySelector('[data-imsg]'),review=f.querySelector('[type=submit]');if(!file)return;
 const pdf=/\.pdf$/i.test(file.name),plain=/\.txt$/i.test(file.name),photo=/\.(jpe?g|png|webp)$/i.test(file.name);
 if(!pdf&&!plain&&!photo){m.textContent='Elige un PDF, JPG, PNG, WebP o archivo .txt. Para HEIC, exporta como JPG.';input.value='';return}
 if(file.size>((pdf||photo)?10485760:64000)||!file.size){m.textContent=(pdf||photo)?'Documento o imagen vacío o superior a 10 MB.':'Archivo de texto vacío o superior a 64 KB.';input.value='';return}
 if(wfImportReadJob)wfImportReadJob.abort();const job=new AbortController();job.form=f;wfImportReadJob=job;input.disabled=true;review.disabled=true;f.elements.raw.readOnly=true;
 const active=()=>f.isConnected&&wfD.open&&wfImportReadJob===job&&!job.signal.aborted;
 try{
  m.textContent=pdf?'Leyendo PDF en tu dispositivo…':photo?'Preparando OCR en tu dispositivo…':'Leyendo texto…';let txt,info='',usedOcr=false;
  const progress=(phase,p)=>{if(active())m.textContent=(phase==='recognizing'?'Reconociendo texto':'Preparando OCR')+' · '+Math.round(p*100)+' %'};
  if(pdf){
   const {readReservationPDF}=await import('../shared/pdf-import.mjs?v=2');if(!active())return;let ocr;
   try{const result=await readReservationPDF(new Uint8Array(await file.arrayBuffer()),{signal:job.signal,onProgress:(i,n)=>{if(active())m.textContent='Leyendo página '+i+' de '+n+'…'},recognizePage:async(page,i,n)=>{usedOcr=true;const {createReservationOCR,recognizeScannedPage}=await import('../shared/ocr-import.mjs?v=1');if(!active())throw new Error('Lectura cancelada.');if(!ocr)ocr=createReservationOCR({signal:job.signal,onProgress:progress});if(active())m.textContent='Reconociendo página escaneada '+i+' de '+n+'…';return recognizeScannedPage(page,ocr,{signal:job.signal})}});
    txt=result.text;info='PDF leído: '+result.pages+' página(s). '+(result.ocrPages?'OCR aplicado a '+result.ocrPages+' página(s). ':'')+(result.ocrLowConfidence?'Parte del texto tiene baja confianza: comprueba el original. ':'')+(result.blankPages?result.blankPages+' sin texto reconocido; comprueba el original. ':'')
   }finally{await ocr?.close()}
  }else if(photo){
   usedOcr=true;const {readReservationImage}=await import('../shared/ocr-import.mjs?v=1');if(!active())return;const result=await readReservationImage(file,{signal:job.signal,onProgress:progress});txt=result.text;info='Foto leída mediante OCR. '+(result.confidence<80?'El texto tiene baja confianza: comprueba el original. ':'')
  }else txt=await file.text();
  if(!active())return;if(txt.includes('\0')||txt.length>16000){m.textContent='Texto no válido o demasiado largo (máximo 16.000 caracteres).';return}
  f.elements.raw.value=txt;f.dataset.ocr=usedOcr?'1':'0';m.textContent=info+'Comprueba que solo contiene una reserva y pulsa Revisar datos.';
 }catch(err){if(active())m.textContent=(pdf||photo)&&err instanceof Error&&/^(El |Elige |La imagen|No se |Este PDF|La lectura|Lectura)/.test(err.message)?err.message:'No se pudo leer el archivo. Pega el texto o introduce los datos manualmente.'}
 finally{if(wfImportReadJob===job)wfImportReadJob=null;input.value='';input.disabled=false;review.disabled=false;f.elements.raw.readOnly=false}
});
document.addEventListener('submit',e=>{
 const f=e.target,t=T(),kind=f.elements?.kind?.value||f.dataset.kind,msg=f.querySelector('[data-imsg]');
 if(f.hasAttribute('data-wf-import')){e.preventDefault();if(f.querySelector('[type=submit]')?.disabled)return;if(!t||t.id!==f.dataset.wfImport||!wfImportAllowed(kind))return;const raw=f.elements.raw.value;if(!raw.trim()){msg.textContent='Pega el texto de tu reserva para continuar.';return}wfImportReview(t,kind,wfImportParse(kind,raw),f.dataset.ocr==='1');return}
 if(!f.hasAttribute('data-wf-import-review'))return;e.preventDefault();if(!t||t.id!==f.dataset.wfImportReview||!wfImportAllowed(kind))return;
 const o={status:'pendiente'};for(const [key,label,type,,req] of WF_IMPORT_FIELDS[kind]){const raw=f.elements[key].value,v=wfImportValue(key,type,raw);if(!v&&(req||raw)){msg.textContent='Revisa: '+label;return}if(v)o[key]=v}
 if(kind==='hotels'&&o.checkout<=o.checkin){msg.textContent='La salida debe ser posterior a la entrada.';return}
 if(kind==='flights'&&o.from===o.to){msg.textContent='Comprueba los aeropuertos de origen y destino.';return}
 if(wfImportFindDuplicate(t,kind,o)){msg.textContent='Ya existe una reserva similar en este viaje. Revisa las reservas antes de añadir otra.';return}
 const date=kind==='hotels'?o.checkin:o.date;if(date<t.start||date>t.end||(kind==='hotels'&&o.checkout>t.end)){msg.textContent='Las fechas no coinciden con el viaje. Comprueba el intervalo del viaje o edita la reserva manualmente.';return}
 t[kind]=t[kind]||[];t[kind].push({id:uid(),...o});save(t);wfD.close();RSEG=({flights:'fly',hotels:'hot',restaurants:'food'})[kind];render();toast('Reserva añadida como pendiente.');
});

/* ---------- reservas por secciones (vuelos, hoteles, restaurantes) sin hoteles repetidos ---------- */
let RSEG=sessionStorage.getItem('wf-rseg')||'hot';
function resPaint(t,OFF){const log=$('#log'),stay=$('#stay'),food=$('#food');let bar=$('#rseg'),mob=$('#wfTransfers');
 if(VIEW!=='res'){if(bar)bar.remove();if(mob)mob.hidden=true;return}
 const options=[['fly',!OFF.log],['hot',!OFF.stay],['food',!OFF.food],['transfer',!OFF.cal]];
 if(!options.some(([k,v])=>v&&k===RSEG))RSEG=options.find(([k,v])=>v)?.[0]||'hot';
 const transfers=wfTransferRows(t,OFF);
 if(!mob){mob=document.createElement('section');mob.id='wfTransfers';mob.className='band';$('#app').appendChild(mob)}
 mob.hidden=RSEG!=='transfer'||!!OFF.cal;
 if(!mob.hidden)mob.innerHTML=`<div class="wrap wf-transfer-wrap">${wfTransferListHTML(t,OFF,wfStoryCanEdit())}</div>`;
 const nf=(t.flights||[]).length,nh=(t.hotels||[]).length,nr=(t.restaurants||[]).length;
 if(!bar){bar=document.createElement('div');bar.id='rseg';bar.className='vseg rseg';$('#vhead').appendChild(bar)}
 bar.innerHTML=[['fly','Vuelos',nf],['hot','Hoteles',nh],['transfer','Traslados',transfers.length],['food','Restaurantes',nr]].filter(x=>options.some(([k,v])=>k===x[0]&&v)).map(([k,l,n])=>`<button type="button" data-rseg="${k}" aria-pressed="${k===RSEG}">${l} <small>${n}</small></button>`).join('')+(OFF.docs?'':'<button type="button" class="rs-doc" data-view="doc">Documentos</button>')+(wfImportOptions().length?'<button type="button" class="rs-doc" data-wf-import-open>+ Importar reserva</button>':'');
 if(stay)stay.hidden=RSEG!=='hot'||!!OFF.stay;if(food)food.hidden=RSEG!=='food'||!!OFF.food;
 if(log){log.hidden=RSEG==='food'||RSEG==='transfer'||!!OFF.log;const cols=log.querySelectorAll(':scope>.wrap>div');if(cols[0])cols[0].hidden=RSEG!=='fly';if(cols[1])cols[1].hidden=RSEG!=='hot';
  const hs=(t.hotels||[]).filter(h=>hImgs(h).length),ids=new Set(hs.map(h=>h.id));
  if(cols[1])cols[1].querySelectorAll('.pass[data-k=hotels]').forEach(p=>{const w=p.closest('.cw');if(w)w.hidden=ids.has(p.dataset.id)});
  if(cols[1]&&hs.length){const h2=cols[1].querySelector('h2');if(h2)h2.textContent=hs.length===(t.hotels||[]).length?'Añadir alojamiento':'Otros alojamientos'}}
 if(RSEG==='hot'&&!OFF.stay&&log)log.querySelectorAll('.pass[data-k=hotels]').forEach(b=>{const o=(t.hotels||[]).find(h=>h.id===b.dataset.id),m=b.querySelector('.m');if(o&&m&&!m.querySelector('.wf-location-label'))m.insertAdjacentHTML('beforeend',wfLocationLabel(t,'hotels',o))});
 if(RSEG==='food'&&!OFF.food&&food)food.querySelectorAll('[data-k=restaurants]').forEach(b=>{const o=(t.restaurants||[]).find(r=>r.id===b.dataset.id);if(o&&!b.querySelector('.wf-location-label'))b.insertAdjacentHTML('beforeend',wfLocationLabel(t,'restaurants',o))});
 if(stay){const hs=(t.hotels||[]).filter(h=>hImgs(h).length);stay.querySelectorAll(':scope>section.stay').forEach((s,i)=>{if(!hs[i])return;const box=s.querySelector('.stay-text');if(box&&!box.querySelector('.wf-location-label'))box.insertAdjacentHTML('afterbegin',wfLocationLabel(t,'hotels',hs[i]));if(s.querySelector('[data-dest]'))return;const tx=s.querySelector('.stay-text');tx&&tx.insertAdjacentHTML('beforeend',`<div class="nrow"><button type="button" class="btn alt" data-k="hotels" data-id="${esc(hs[i].id)}">Abrir ficha</button><button type="button" class="btn alt" data-dest="hotels|${esc(hs[i].id)}">Enseñar destino</button></div>`)})}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rseg],[data-wf-transfers],[data-wf-add-transfer]');if(!b)return;const t=T(),O=OFFS();if(!t||home)return;
 if(b.hasAttribute('data-wf-add-transfer')){if(!O.cal&&wfStoryCanEdit())openEd('events',null,{kind:'traslado',date:t.start||''});return}
 if(b.hasAttribute('data-wf-transfers')&&O.cal)return;
 RSEG=b.dataset.rseg||'transfer';sessionStorage.setItem('wf-rseg',RSEG);vt(()=>{if(VIEW!=='res')irA('res');applyView();window.scrollTo(0,0)},'fwd')});

/* ---------- mapas: buscar en OpenStreetMap la ubicación de lo que no la tenga ---------- */
let geoBusy=false;const geoDone=new Set();
async function osmFill(t){if(geoBusy||!t||W&&W.isOffline())return;
 const ctx=String(t.name||'').replace(/\d{4}/g,'').trim(),L=[...(t.places||[]).filter(p=>!isAirport(p)).map(o=>['places',o]),...(t.hotels||[]).map(o=>['hotels',o]),...(t.restaurants||[]).map(o=>['restaurants',o])].filter(([,o])=>o&&o.name&&!isFinite(parseFloat(o.lat))&&!o.geo&&!geoDone.has(o.id)).slice(0,25);L.forEach(([,o])=>geoDone.add(o.id));
 if(!L.length)return;geoBusy=true;let n=0;
 try{for(const [k,o] of L){const q=[o.name,o.address||o.city||'',ctx].filter(Boolean).join(', ');
   try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=es&q='+encodeURIComponent(q));const j=r.ok?await r.json():[];
    if(j[0]&&isFinite(+j[0].lat)){o.lat=String(+(+j[0].lat).toFixed(6));o.lng=String(+(+j[0].lon).toFixed(6));n++}else o.geo='none'}catch(e){break}
   await new Promise(r=>setTimeout(r,1100))}
  if(n||L.some(([,o])=>o.geo)){save(t);if(T()&&T().id===t.id&&VIEW==='lug')render()}}finally{geoBusy=false}}

/* ---------- cuentas: reembolsos como en Tricount ---------- */
document.addEventListener('click',async e=>{const a=e.target.closest('[data-sxask]');if(!a)return;const[from,to,m]=a.dataset.sxask.split('|');const t=T();
 const txt=`${pName(from)}, para cerrar las cuentas de ${t&&t.name||'el viaje'} te toca pagar ${money(+m,'EUR')} a ${pName(to)}. 💸`;
 try{if(navigator.share)await navigator.share({text:txt});else{await navigator.clipboard.writeText(txt);toast('Mensaje copiado.')}}catch(x){}});

/* ---------- «Ahora»: idioma del destino, tarjeta para el taxista, sitios de cada día y enlace para traducir ---------- */
const NAT=[
 ['es',/costa rica|m[eé]xico|canc[uú]n|tulum|argentina|buenos aires|chile\b|per[uú]\b|cusco|colombia|cartagena|bogot[aá]|ecuador|gal[aá]pagos|uruguay|cuba|la habana|panam[aá]|guatemala|rep[uú]blica dominicana|punta cana|espa[ñn]a|sevilla|barcelona|madrid|mallorca|menorca|ibiza|canarias|tenerife/,'español','','','es-ES'],
 ['ja',/jap[oó]n|japan|tokio|tokyo|kioto|kyoto|osaka|hokkaido|niseko|sapporo|hiroshima|\bnara\b|okinawa|hakone|nagoya/,'japonés','この住所までお願いします','ありがとう','ja-JP'],
 ['ko',/corea|korea|se[uú]l|seoul|busan/,'coreano','이 주소로 가 주세요','감사합니다','ko-KR'],
 ['zh',/china|pek[ií]n|beijing|shangh[aá]i|hong kong|taiw[aá]n|taipei/,'chino','请带我去这个地址','谢谢','zh-CN'],
 ['th',/tailandia|thailand|bangkok|phuket|chiang mai|krabi|koh /,'tailandés','กรุณาพาไปที่อยู่นี้','ขอบคุณ','th-TH'],
 ['vi',/vietnam|hanoi|ho chi minh|saig[oó]n|ha long/,'vietnamita','Vui lòng đưa tôi đến địa chỉ này','Cảm ơn','vi-VN'],
 ['id',/indonesia|bali|yakarta|jakarta|lombok/,'indonesio','Tolong antar saya ke alamat ini','Terima kasih','id-ID'],
 ['ar',/marruecos|morocco|marrakech|fez|egipto|egypt|cairo|jordania|petra|dub[aá]i|abu dhabi|qatar|doha/,'árabe','من فضلك خذني إلى هذا العنوان','شكرا','ar-SA'],
 ['tr',/turqu[ií]a|turkey|estambul|istanbul|capadocia/,'turco','Lütfen beni bu adrese götürün','Teşekkürler','tr-TR'],
 ['el',/grecia|greece|atenas|athens|santorini|mykonos|creta/,'griego','Παρακαλώ πηγαίνετέ με σε αυτή τη διεύθυνση','Ευχαριστώ','el-GR'],
 ['ru',/rusia|russia|mosc[uú]|san petersburgo/,'ruso','Отвезите меня, пожалуйста, по этому адресу','Спасибо','ru-RU'],
 ['cs',/praga|prague|chequia|czech/,'checo','Prosím, odvezte mě na tuto adresu','Děkuji','cs-CZ'],
 ['pl',/polonia|poland|cracovia|krak[oó]w|varsovia|warsaw/,'polaco','Proszę mnie zawieźć pod ten adres','Dziękuję','pl-PL'],
 ['hu',/hungr[ií]a|budapest/,'húngaro','Kérem, vigyen el erre a címre','Köszönöm','hu-HU'],
 ['nl',/holanda|pa[ií]ses bajos|netherlands|[aá]msterdam|rotterdam/,'neerlandés','Breng me alstublieft naar dit adres','Dank u wel','nl-NL'],
 ['de',/alemania|germany|berl[ií]n|m[uú]nich|m[uü]nchen|hamburgo|austria|viena|vienna|salzburgo|suiza|z[uú]rich/,'alemán','Bitte bringen Sie mich zu dieser Adresse','Danke','de-DE'],
 ['it',/italia|italy|roma|rome|mil[aá]n|florencia|venecia|n[aá]poles|toscana|sicilia|cerde[ñn]a|amalfi/,'italiano','Mi porti a questo indirizzo, per favore','Grazie','it-IT'],
 ['fr',/francia|france|par[ií]s|lyon|niza|nice|marsella|burdeos|provenza|b[eé]lgica|bruselas/,'francés',"Emmenez-moi à cette adresse, s'il vous plaît",'Merci','fr-FR'],
 ['pt',/portugal|lisboa|lisbon|oporto|porto|algarve|madeira|azores|brasil|brazil|r[ií]o de janeiro|s[aã]o paulo/,'portugués','Leve-me a este endereço, por favor','Obrigado','pt-PT'],
 ['en',/londres|london|reino unido|inglaterra|escocia|edimburgo|irlanda|dubl[ií]n|nueva york|new york|estados unidos|\busa\b|miami|los [aá]ngeles|san francisco|las vegas|chicago|boston|canad[aá]|toronto|australia|s[ií]dney|nueva zelanda/,'inglés','Please take me to this address','Thank you','en-GB']];
function natOf(t){if(!t)return null;if(t.lang&&NAT.find(x=>x[0]===t.lang))return NAT.find(x=>x[0]===t.lang);const s=[t.name,t.subtitle,...(t.hotels||[]).map(h=>[h.city,h.address].join(' ')),...(t.places||[]).slice(0,6).map(p=>p.name)].join(' ').toLowerCase();return NAT.find(x=>x[1].test(s))||null}
function stopsOf(t,d){return ((t.dayPlaces||{})[d]||[]).map(([k,id])=>{const o=(t[k]||[]).find(x=>x.id===id);return o?{k,o}:null}).filter(Boolean)}
function stopsHTML(t,hd,inTrip){const L=stopsOf(t,hd);const go=o=>{const u=typeof mapsFor==='function'?mapsFor(t,o):'';return u?`<a class="nbtn" href="${esc(u)}" target="_blank" rel="noopener">Cómo llegar ›</a>`:''};
 return `<div class="nstops"><span class="nlab">${inTrip?'Hoy vamos a':'El primer día vamos a'}</span>${L.map(({k,o})=>`<div class="nstop"><b>${k==='restaurants'?'🍽️':k==='hotels'?'🏨':'📍'} ${esc(o.name)}</b>${wfLocationLabel(t,k,o)}<div class="nrow">${go(o)}<button type="button" class="nbtn" data-dest="${k}|${esc(o.id)}">Enseñar destino</button>${ADM()?`<button type="button" class="nbtn nx" data-dpx="${k}|${esc(o.id)}" aria-label="Quitar">×</button>`:''}</div></div>`).join('')}${ADM()?`<button type="button" class="nbtn nadd" data-dpadd="${hd}">+ ${L.length?'Otro sitio':'Elegir los sitios de hoy'}</button>`:L.length?'':'<p class="meta">Todavía no hay sitios elegidos.</p>'}</div>`}
/* Sin traductor propio: enviaba lo escrito a un servicio externo. El enlace abre Google Translate con los idiomas puestos y sin ningún texto. */
function trHTML(t){
 const L=natOf(t),lang=L&&L[0]!=='es'?(L[0]==='zh'?'zh-CN':L[0]):'',url=(from,to)=>'https://translate.google.com/?sl='+encodeURIComponent(from)+'&tl='+encodeURIComponent(to)+'&op=translate';
 const link=(id,from,to,label,secondary=false)=>`<a id="${id}" class="nbtn wf-tr-link${secondary?' wf-tr-back':''}" href="${esc(url(from,to))}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
 const labels=lang?` ${link('nowTranslateOut','es',lang,tx('Traducir al '+L[2],'Translate from Spanish'))}${link('nowTranslateBack',lang,'es',tx('Traducir al español','Translate into Spanish'),true)}`:link('nowTranslateOpen','auto','es',tx('Abrir traductor','Open translator'));
 return `<section class="ntr wf-translate" aria-labelledby="nowTranslateTitle"><h2 id="nowTranslateTitle" class="nlab">${tx('Traductor','Translator')}</h2><div class="nrow">${labels}</div><p class="nsub">${tx('Se abre Google Translate en otra pestaña. Escribe o utiliza la voz allí; Wayfold no envía texto de tu viaje.','Google Translate opens in another tab. Type or use voice there; Wayfold does not send your trip text.')}</p></section>`
}
let dpD=null;
function dpOpen(d){const t=T();if(!t)return;const cur=new Set(((t.dayPlaces||{})[d]||[]).map(x=>x.join('|')));const all=[...(t.places||[]).filter(p=>!isAirport(p)).map(o=>['places',o]),...(t.restaurants||[]).map(o=>['restaurants',o]),...(t.hotels||[]).map(o=>['hotels',o])];
 const h=`<h3>Sitios del ${esc(fmt(d))}</h3><p class="meta">Marca a dónde vais ese día. Saldrán en «Ahora» con el botón para el taxista.</p><div class="dp-l">${all.map(([k,o])=>`<label class="wfs-sw"><input type="checkbox" data-dp="${k}|${esc(o.id)}" data-day="${d}"${cur.has(k+'|'+o.id)?' checked':''}><span><b>${k==='restaurants'?'🍽️':k==='hotels'?'🏨':'📍'} ${esc(o.name)}</b>${o.city?`<small>${esc(o.city)}</small>`:''}</span></label>`).join('')||'<p class="meta">Añade antes lugares o restaurantes al viaje.</p>'}</div><div class="first-b" style="margin-top:14px"><button type="button" class="btn" data-dclose>Hecho</button></div>`;
 wfDlg(h)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-dpadd]');if(a){dpOpen(a.dataset.dpadd);return}
 const x=e.target.closest('[data-dpx]');if(x){const t=T(),td=iso(todayT(t)),ds=days(t),d=ds.includes(td)?td:ds[0];t.dayPlaces=t.dayPlaces||{};t.dayPlaces[d]=(t.dayPlaces[d]||[]).filter(p=>p.join('|')!==x.dataset.dpx);save(t);nowPaint();return}});
document.addEventListener('change',e=>{const c=e.target.closest('[data-dp]');if(!c)return;const t=T(),d=c.dataset.day,v=c.dataset.dp.split('|');t.dayPlaces=t.dayPlaces||{};const L=(t.dayPlaces[d]||[]).filter(p=>p.join('|')!==c.dataset.dp);if(c.checked)L.push(v);t.dayPlaces[d]=L;save(t);nowPaint()});

/* ---------- portada de la carpeta (shared/cover.js) ---------- */
const coverStyle=()=>IC?IC.coverVars(FMETA,IMG(FMETA.coverImg)):'';
function coverTheme(){if(!IC)return;const c=IC.COVERS[IC.coverKey(FMETA)];document.documentElement.style.setProperty('--wfg',c.deep)}
function coverHead(){const l=IC?IC.logoOf(FMETA):'';if(l)return `<h1 class="lgo"><img src="${l}" alt="${esc(FOLDER_NAME)}" width="400" height="195"></h1>`;if(IC&&IC.markURL){const m=IC.markURL(FOLDER_NAME);return `<h1 class="lgo"><img src="${m.url}" alt="${esc(FOLDER_NAME)}" style="width:min(100%,calc(clamp(190px,26vw,320px) * ${m.k}),calc(clamp(190px,26vw,320px) * ${(m.r*.45).toFixed(3)}))"></h1>`}return `<h1 data-noi18n>${esc(FOLDER_NAME)}</h1>`}
async function coverSave(p,msg){const old=FMETA.coverImg;for(const k in p)if(p[k]===null)delete FMETA[k];else FMETA[k]=p[k];coverTheme();setPaint();await setSave(msg||'Portada cambiada.');
 if(old&&old!==FMETA.coverImg&&$('#wfsMsg').textContent===(msg||'Portada cambiada.'))W.deleteImg(FID,old).catch(()=>{})}
/* Dibujo para los viajes sin foto: pliegues de papel en el color de la carpeta. Va en vectores para que también salga en el PDF */
function foldSVG(id){const c=IC?IC.COVERS[IC.coverKey(FMETA)].deep:'#10444B';let h=0;String(id).split('').forEach(x=>h=(h*31+x.charCodeAt(0))|0);const f=Math.abs(h)%2;
 return `<svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1200" height="520" fill="${c}"/><g${f?' transform="translate(1200 0) scale(-1 1)"':''}><path d="M520 0H1200V300Z" fill="#fff" opacity=".16"/><path d="M1200 300L520 0 0 420V520H380Z" fill="#000" opacity=".12"/><path d="M1200 300V520H380Z" fill="#000" opacity=".34"/><path d="M520 0L1200 300 380 520" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/></g></svg>`}
