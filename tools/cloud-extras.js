/* ---------- Extras de las carpetas en la nube: cuentas del grupo, fotos reales, tiempo y nieve, modo «ahora» ----------
   tools/build-cloud.py mete este archivo dentro de f/index.html. Usa las funciones de la app (T, esc, days, sleep…).
   Los gastos van en filas propias de Supabase (una por gasto),
   así dos personas a la vez no se pisan los cambios. */
let ME=null,SH={};
const shKey=(k,t)=>`__${k}.${t}.`;
const shRows=(k,t)=>Object.keys(SH).filter(r=>r.startsWith(shKey(k,t||cur))).sort((a,b)=>(SH[a].at||'').localeCompare(SH[b].at||'')).map(r=>({row:r,...SH[r]}));
async function shSave(row,o){SH[row]=o;RAW[row]=o;try{await W.saveTrip(FID,row,o)}catch(e){toast('No se pudo guardar. Reintenta en un momento.')}}
async function shDel(row){delete SH[row];delete RAW[row];try{await W.deleteTrip(FID,row)}catch(e){toast('No se pudo borrar.')}}
const busy=()=>{const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.value||$('#ov.on')||document.querySelector('dialog[open]')};
async function shRefresh(){if(!W||!FID||document.hidden)return;try{const all=await W.trips(FID),n={};for(const k in all)if(/^__[pvx]\./.test(k))n[k]=all[k];
 if(JSON.stringify(n)===JSON.stringify(SH))return;SH=n;for(const k in n)RAW[k]=n[k];if(!busy())repaint('split',splitHTML)}catch(e){}}
function repaint(id,fn){const el=document.getElementById(id),t=T();if(el&&t)el.outerHTML=fn(t)}
document.addEventListener('visibilitychange',shRefresh);setInterval(shRefresh,45000);
/* personas de la carpeta: clave = uid (o el nombre si aún no tiene usuario) */
const PPL=()=>{const ps=(FMETA.people||[]).map(p=>({k:p.uid||p.name,name:p.name}));if(ME&&!ps.some(p=>p.k===ME.uid))ps.unshift({k:ME.uid,name:ME.name});return ps};
const pName=k=>(PPL().find(p=>p.k===k)||{name:'Alguien'}).name;
const ini=n=>String(n||'?').trim().slice(0,1).toUpperCase();
const hue=k=>{let h=0;for(const c of String(k))h=(h*31+c.charCodeAt(0))%360;return h};
const chip=k=>`<span class="pchip" style="--h:${hue(k)}" title="${esc(pName(k))}">${esc(ini(pName(k)))}</span>`;

/* ---------- cuentas del grupo ---------- */
function balances(t){const b={};PPL().forEach(p=>b[p.k]=0);shRows('x',t.id).forEach(x=>{const e=toEur(t,+x.amt||0,x.cur),fs=(x.for||[]).length?x.for:PPL().map(p=>p.k);b[x.by]=(b[x.by]||0)+e;fs.forEach(f=>b[f]=(b[f]||0)-e/fs.length)});for(const k in b)if(Math.abs(b[k])<.005)b[k]=0;return b}
function settle(b){const d=[],c=[];for(const k in b){const v=Math.round(b[k]*100)/100;if(v<-.009)d.push([k,-v]);else if(v>.009)c.push([k,v])}d.sort((a,b)=>b[1]-a[1]);c.sort((a,b)=>b[1]-a[1]);const out=[];let i=0,j=0;while(i<d.length&&j<c.length){const m=Math.min(d[i][1],c[j][1]);out.push([d[i][0],c[j][0],m]);d[i][1]-=m;c[j][1]-=m;if(d[i][1]<.01)i++;if(c[j][1]<.01)j++}return out}
function splitHTML(t){
 const xs=shRows('x',t.id),ps=PPL(),b=balances(t),st=settle(b),tot=xs.filter(x=>!x.pay).reduce((s,x)=>s+toEur(t,+x.amt||0,x.cur),0),loc=Object.keys((t.budget||{}).rates||{})[0];
 const myK=ME&&ME.uid;
 return `<section class="band" id="split" style="background:var(--panel)"><div class="wrap"><div class="sh"><div><h2>Cuentas del grupo</h2><p>Apuntad quién paga cada cosa y entre quién se reparte. La web calcula quién debe a quién con los mínimos pagos posibles.</p></div></div>
 <div class="tot"><div><span class="lab">Gastado entre todos</span><b>${money(tot,'EUR')}</b></div>${myK&&b[myK]!==undefined?`<div><span class="lab">${b[myK]>0?'Te deben':b[myK]<0?'Debes':'Tu saldo'}</span><b>${money(Math.abs(b[myK]),'EUR')}</b></div>`:''}<div><span class="lab">Gastos apuntados</span><b>${xs.filter(x=>!x.pay).length}</b></div></div>
 <div class="grid2"><div><h3 class="lg">Quién debe a quién</h3>${st.length?`<ul class="owe">${st.map(([a,c,m])=>`<li>${chip(a)}<span><b>${esc(pName(a))}</b> paga <b>${money(m,'EUR')}</b> a <b>${esc(pName(c))}</b></span><button type="button" class="ghost" data-sxpay="${esc(a)}|${esc(c)}|${m.toFixed(2)}">Saldado</button></li>`).join('')}</ul>`:'<p class="empty">Estáis en paz. 🎉</p>'}
 <h3 class="lg">Balance</h3><ul class="bal">${ps.map(p=>{const v=b[p.k]||0;return `<li>${chip(p.k)}<span>${esc(p.name)}</span><b class="${v>.009?'pos':v<-.009?'neg':''}">${v>0?'+':''}${money(v,'EUR')}</b></li>`}).join('')}</ul></div>
 <div><h3 class="lg">Nuevo gasto</h3><form class="sxnew" id="sxnew"><input name="c" placeholder="Concepto (cena, taxi, forfait…)" required aria-label="Concepto"><div class="row"><input name="amt" type="number" step="0.01" min="0" placeholder="Importe" required aria-label="Importe"><select name="cur" aria-label="Moneda">${CURS.map(c=>`<option${c===(loc||'EUR')?' selected':''}>${c}</option>`).join('')}</select></div>
 <label>Pagó<select name="by">${ps.map(p=>`<option value="${esc(p.k)}"${p.k===myK?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
 <fieldset><legend>Para quién</legend>${ps.map(p=>`<label class="sxp"><input type="checkbox" name="for" value="${esc(p.k)}" checked> ${esc(p.name)}</label>`).join('')}</fieldset><button class="btn" type="submit">Apuntar gasto</button></form></div></div>
 <h3 class="lg">Movimientos</h3><table class="bud"><tbody>${xs.slice().reverse().map(x=>{const fs=(x.for||[]).length?x.for:ps.map(p=>p.k);return `<tr><td>${x.pay?'🤝':chip(x.by)}</td><td>${x.pay?`<b>${esc(pName(x.by))}</b> devuelve a <b>${esc(pName(fs[0]))}</b>`:`<b>${esc(x.c)}</b><br><span class="meta">Pagó ${esc(pName(x.by))} · ${fs.length===ps.length?'entre todos':esc(fs.map(pName).join(', '))}</span>`}</td><td class="n">${money(+x.amt||0,x.cur)}${x.cur!=='EUR'?`<br><span class="meta">${money(toEur(t,+x.amt||0,x.cur),'EUR')}</span>`:''}</td><td><button type="button" class="x" data-sxdel="${esc(x.row)}" aria-label="Quitar">×</button></td></tr>`}).join('')||'<tr><td class="meta">Sin gastos todavía.</td></tr>'}</tbody></table></div></section>`;
}

document.addEventListener('submit',async e=>{const f=e.target,t=T();if(!t||!ME)return;
 if(f.id==='sxnew'){e.preventDefault();const a=parseFloat(f.amt.value),fs=[...f.querySelectorAll('[name=for]:checked')].map(i=>i.value);if(!f.c.value.trim()||!(a>0))return;if(!fs.length)return toast('Elige al menos una persona.');
  const id=uid();await shSave(shKey('x',t.id)+id,{c:f.c.value.trim(),amt:a,cur:CURS.includes(f.cur.value)?f.cur.value:'EUR',by:f.by.value,for:fs.length===PPL().length?[]:fs,who:ME.uid,at:new Date().toISOString()});repaint('split',splitHTML);toast('Gasto apuntado.');return}
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-sxdel],[data-sxpay]');if(!b)return;const t=T();if(!t||!ME)return;
 if(b.dataset.sxdel){if(!b.dataset.sure){b.dataset.sure=1;b.dataset.was=b.textContent;b.textContent='¿Seguro?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent=b.dataset.was}},3000);return}
  await shDel(b.dataset.sxdel);repaint('split',splitHTML);return}
 if(b.dataset.sxpay){const[a,c,m]=b.dataset.sxpay.split('|'),id=uid();await shSave(shKey('x',t.id)+id,{pay:1,c:'Pago',amt:+m,cur:'EUR',by:a,for:[c],who:ME.uid,at:new Date().toISOString()});repaint('split',splitHTML);toast(`${pName(a)} ha saldado ${money(+m,'EUR')} con ${pName(c)}.`)}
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
 try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum,wind_speed_10m_max&hourly=snow_depth&current=temperature_2m,apparent_temperature,weather_code&timezone=auto&forecast_days=16`);if(!r.ok)throw 0;const j=await r.json(),dl=j.daily||{},o={ts:Date.now(),cur:j.current||null,days:{}};
  (dl.time||[]).forEach((d,i)=>{const hi=(j.hourly&&j.hourly.time||[]).indexOf(d+'T12:00');o.days[d]={c:dl.weather_code[i],hi:dl.temperature_2m_max[i],lo:dl.temperature_2m_min[i],pp:dl.precipitation_probability_max[i],sn:dl.snowfall_sum[i],wd:dl.wind_speed_10m_max[i],sd:hi>=0?j.hourly.snow_depth[hi]:null}});
  WX[k]=o;try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}}catch(e){WX[k]={ts:Date.now()-33e5,err:1,days:{}}}}))}
function wxOf(t,d){const s=wxSpot(t,d);if(!s)return null;const w=WX['wx.'+s.lat+','+s.lng];return w&&w.days[d]?{...w.days[d],spot:s.name}:null}
const deg=v=>v==null?'–':Math.round(v)+'°';
const snowTxt=w=>'';const snowTxt0=w=>[w.sn>=.5?`${Math.round(w.sn)} cm nuevos`:'',w.sd>0.05?`${w.sd>=1?w.sd.toFixed(1).replace('.',',')+' m':Math.round(w.sd*100)+' cm'} de nieve`:''].filter(Boolean).join(' · ');
function wxHTML(t){if(!wxSpots(t).length)return '';return `<section class="band" id="wx"><div class="wrap"><div class="sh"><div><h2>Tiempo</h2><p>Previsión día a día donde dormís cada noche. Se actualiza sola cada hora; los días aparecen unas dos semanas antes.</p></div></div><div class="wxg" id="wxg"></div><p class="meta wxc">Datos: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a></p></div></section>`}
function wxPaint(){const t=T();if(!t||!W||(FMETA.off||{}).wx)return;const fill=()=>{const g=$('#wxg');if(g){const first=days(t).find(d=>pd(d)>=today())||days(t)[0];g.innerHTML=days(t).map(d=>{const w=wxOf(t,d),x=pd(d),s=wxSpot(t,d);if(!w)return `<div class="wxc0"><span class="wxd">${esc(DIA[x.getDay()].slice(0,3))} ${x.getDate()}</span><span class="wxe">·</span><span class="meta">${pd(d)<today()?'Ya pasó':'Aún sin previsión'}</span><span class="meta">${esc(s?s.name:'')}</span></div>`;const sn=snowTxt(w);
   return `<div class="wxc0${d===first?' now':''}${sn?' snow':''}"><span class="wxd">${esc(DIA[x.getDay()].slice(0,3))} ${x.getDate()}</span><span class="wxe" title="${esc(wmo(w.c)[1])}">${wmo(w.c)[0]}</span><b>${deg(w.hi)} <small>${deg(w.lo)}</small></b><span class="meta">${esc(wmo(w.c)[1])}${w.pp>=30?' · '+w.pp+'%':''}</span>${sn?`<span class="wxs">❄️ ${esc(sn)}</span>`:''}<span class="meta">${esc(w.spot)}</span></div>`}).join('')}
  document.querySelectorAll('[data-wxd]').forEach(el=>{const w=wxOf(t,el.dataset.wxd);el.innerHTML=w?`${wmo(w.c)[0]} ${deg(w.hi)}/${deg(w.lo)}${w.sn>=.5?` · ❄️ ${Math.round(w.sn)} cm`:''}`:''});if($('#nowov'))nowPaint()};
 fill();if(!wxBusy)wxBusy=wxLoad(t).then(()=>{wxBusy=null;if(T()===t)fill()})}

/* ---------- modo «ahora»: lo que toca, el tiempo, el hotel de esta noche y atajos ---------- */
let nowTick=null;
function tripNow(t){const off=isFinite(+t.utcOffset)?+t.utcOffset:null;return off===null?new Date():new Date(Date.now()+off*36e5+new Date().getTimezoneOffset()*6e4)}
const durTxt=ms=>{const m=Math.round(ms/6e4);if(m<1)return'ahora mismo';if(m<60)return`en ${m} min`;const h=Math.floor(m/60);if(h<24)return`en ${h} h${m%60?' '+(m%60)+' min':''}`;const d=Math.round(m/1440);return`en ${d} ${d===1?'día':'días'}`};
function nowHTML(t){const ds=days(t),now=new Date(),loc=tripNow(t),td=iso(today()),inTrip=ds.includes(td),di=ds.indexOf(td);
 const all=[];ds.forEach(d=>dayItems(t,d).forEach(o=>all.push({d,o,at:itemTime(o,d)})));const up=all.filter(x=>x.at>=now&&(x.o.time||x.d!==td)),nx=up[0],then=up.slice(1,3);
 const hd=inTrip?td:ds[0],h=sleep(t,hd)||(t.hotels||[]).find(x=>x.checkin>=hd),w=wxOf(t,inTrip?td:ds[0]),s=wxSpot(t,hd),wc=s&&WX['wx.'+s.lat+','+s.lng],cu=wc&&inTrip&&wc.cur;
 const ph=(t.phrases||[]),fr=ph.length?ph[Math.floor(Date.now()/36e5)%ph.length]:null,loc$=Object.keys((t.budget||{}).rates||{})[0];
 const go=x=>{const l=itemLink(t,x.o);return l?`<a class="nbtn" href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.l)} ›</a>`:''};
 const it=(x,big)=>`<div class="${big?'nnext':'nthen'}"><span class="nlab">${big?'Lo siguiente':esc(fmt(x.d))}${x.o.time?' · '+esc(x.o.time):''}</span><b>${emojiFor(x.o.title+' '+(x.o.o.place||''),x.o.k==='events'?x.o.o.kind:x.o.k)} ${esc(x.o.title)}</b>${big?`<span class="ncd">${esc(durTxt(x.at-now))}</span>`:''}${x.o.sub?`<span class="nsub">${esc(x.o.sub)}</span>`:''}${big?go(x):''}</div>`;
 const addr=h&&(h.address||h.name),dir=h&&h.lat?`https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`:addr?`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}`:'';
 return `<div class="nowin"><header><button type="button" class="x" data-nowx aria-label="Cerrar">×</button><span class="nlab">${inTrip?`Día ${di+1} de ${ds.length}`:pd(t.start)>today()?`Faltan ${Math.round((pd(t.start)-today())/864e5)} días`:'Viaje terminado'} · ${esc(t.name)}</span>
 <div class="nclock">${String(loc.getHours()).padStart(2,'0')}:${String(loc.getMinutes()).padStart(2,'0')}<small>${isFinite(+t.utcOffset)?'hora local':''} · ${esc(DIA[loc.getDay()])} ${loc.getDate()}</small></div>
 ${cu?`<div class="nwx">${wmo(cu.weather_code)[0]} <b>${deg(cu.temperature_2m)}</b> <span>sensación ${deg(cu.apparent_temperature)}${w?` · hoy ${deg(w.hi)}/${deg(w.lo)}`:''}${w&&snowTxt(w)?' · ❄️ '+esc(snowTxt(w)):''}</span></div>`:w?`<div class="nwx">${wmo(w.c)[0]} <span>${esc(inTrip?'Hoy':'El primer día')}: ${deg(w.hi)}/${deg(w.lo)} · ${esc(wmo(w.c)[1])}${snowTxt(w)?' · ❄️ '+esc(snowTxt(w)):''}</span></div>`:''}</header>
 ${nx?it(nx,true):'<div class="nnext"><b>Nada más planeado. ¡A disfrutar!</b></div>'}${then.map(x=>it(x)).join('')}
 ${h?`<div class="nhotel"><span class="nlab">${inTrip?'Esta noche dormís en':'Primera noche en'}</span><b>🏨 ${esc(h.name)}</b>${h.address?`<span class="nsub">${esc(h.address)}</span>`:''}${h.conf?`<span class="nsub">Reserva: <b>${esc(h.conf)}</b></span>`:''}<div class="nrow">${dir?`<a class="nbtn" href="${esc(dir)}" target="_blank" rel="noopener">Llévame al hotel ›</a>`:''}${addr?`<button type="button" class="nbtn" data-taxi>🚕 Enseñar al taxista</button>`:''}</div></div>`:''}
 <div class="nrow ntools">${loc$&&loc$!=='EUR'?`<label class="nconv"><input type="number" inputmode="decimal" id="nowCv" placeholder="1000" aria-label="Importe en ${esc(loc$)}"> ${esc(loc$)} = <b id="nowCvO">–</b></label>`:''}</div>
 ${fr?`<div class="nfr"><span class="nlab">Frase del momento</span><b>${esc(fr[0])}</b><span>${esc(fr[1])}</span></div>`:''}</div>`}
function nowPaint(){const ov=$('#nowov'),t=T();if(!ov||!t)return;const v=($('#nowCv')||{}).value;ov.innerHTML=nowHTML(t);if(v){$('#nowCv').value=v;nowCv()}}
function nowCv(){const t=T(),i=$('#nowCv'),o=$('#nowCvO');if(!t||!i||!o)return;const c=Object.keys((t.budget||{}).rates||{})[0];o.textContent=i.value?money(toEur(t,+i.value||0,c),'EUR'):'–'}
function nowOpen(){const t=T();if(!t)return;let ov=$('#nowov');if(!ov){ov=document.createElement('div');ov.id='nowov';ov.className='nowov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Modo ahora');document.body.appendChild(ov)}
 nowPaint();document.body.style.overflow='hidden';clearInterval(nowTick);nowTick=setInterval(()=>{if(!busy())nowPaint()},30000);wxPaint()}
function nowClose(){const ov=$('#nowov');if(ov)ov.remove();clearInterval(nowTick);document.body.style.overflow=''}
document.addEventListener('click',e=>{if(e.target.closest('[data-now]')){nowOpen();return}if(e.target.closest('[data-nowx]')){nowClose();return}
 if(e.target.closest('[data-taxi]')){const t=T(),td=iso(today()),h=sleep(t,td)||(t.hotels||[]).find(x=>x.checkin>=td)||(t.hotels||[])[0];if(!h)return;const d=document.createElement('div');d.className='taxi';d.innerHTML=`<p>Por favor, lléveme a · Please take me to</p><b>${esc(h.name)}</b><span>${esc(h.address||'')}</span><small>Toca para cerrar</small>`;d.onclick=()=>d.remove();document.body.appendChild(d)}});
document.addEventListener('input',e=>{if(e.target.id==='nowCv')nowCv()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const tx=$('.taxi');if(tx)tx.remove();else if($('#nowov'))nowClose()}});

/* ---------- fotos reales automáticas: lugares, hoteles y restaurantes sin foto buscan la suya en Wikipedia ----------
   Solo se pone si el título del artículo coincide con el nombre, para no poner fotos de otra cosa.
   La foto se guarda cifrada en la carpeta como cualquier otra; tocando el sitio se puede cambiar por una propia. */
const nrm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const STOP=new Set(['de','del','la','el','los','las','y','en','the','of','a','hotel','restaurante','restaurant','aeropuerto','paseo','cena','visita','tour']);
const keyW=n=>nrm(n).replace(/\(.*?\)/g,' ').split(/[^a-z0-9]+/).filter(w=>w.length>2&&!STOP.has(w));
async function wikiPic(q,name,strict){const want=keyW(name),ok2=new Set(keyW(q));if(!want.length)return null;let fail=0;
 for(const lang of ['es','en']){try{const r=await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=3&gsrsearch=${encodeURIComponent(q)}&prop=pageimages&piprop=thumbnail&pithumbsize=1400&pilicense=any`);if(!r.ok){fail++;continue}const j=await r.json();
  const ps=Object.values((j.query||{}).pages||{}).sort((a,b)=>a.index-b.index);
  for(const p of ps){if(!p.thumbnail)continue;const tw=keyW(p.title);if(!(strict?want.every(w=>tw.includes(w))&&tw.every(w=>ok2.has(w)):want.some(w=>tw.includes(w))))continue;if(/\.svg/i.test(p.thumbnail.source)||/logo|map|mapa|flag|bandera/i.test(p.thumbnail.source))continue;
   return{src:p.thumbnail.source,page:`https://${lang}.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g,'_'))}`,title:p.title}}}catch(e){fail++}}
 return fail?{fail:1}:null}
let picBusy=false;
async function autoPics(t){if((FMETA.off||{}).wpics||picBusy||!assets||readOnly||!t)return;picBusy=true;let n=0;
 try{const todo=[];for(const k of ['places','hotels','restaurants'])for(const o of t[k]||[]){const has=k==='hotels'?hImgs(o).length:o.img;if(!has&&!o.wpic&&o.name)todo.push([k,o])}
  for(const[k,o]of todo.slice(0,15)){const name=String(o.name).split(':')[0].trim(),city=String(o.city||'').split('·')[0].trim(),q=k==='places'?name:`${name} ${city}`.trim();
   let w=await wikiPic(q,name,k!=='places');if(!w&&k==='hotels'&&q!==name)w=await wikiPic(name,name,true);if(w&&w.fail)break;o.wpic=1;
   if(w){try{const b=await (await fetch(w.src)).blob();if(!/^image\//.test(b.type))continue;const{id}=await assets.upload(b);o.img=id;o.imgSrc=w.page;o.imgBy='Wikipedia · '+w.title;n++}catch(e){}}}
  if(todo.length)save(t);if(n&&T()===t&&!busy()&&!$('#nowov'))render()}
 finally{picBusy=false}}

/* ---------- historial de viajes de la carpeta, con borrar ---------- */
function histHTML(up,past){const row=t=>{const[st]=tripState(t);return `<li class="hrow"><button type="button" class="hgo" data-trip="${esc(t.id)}"><span class="hph">${tripCover(t).replace('class="c" ','')}</span><span class="htx"><b>${esc(t.name||'Viaje')}</b><span class="meta">${esc(range(t))}${t.subtitle?' · '+esc(t.subtitle):''}</span></span><span class="hst">${esc(st)}</span></button><button type="button" class="hdup" data-tdup="${esc(t.id)}" title="Duplicar este viaje" aria-label="Duplicar ${esc(t.name||'viaje')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg></button><button type="button" class="hdel" data-tdel="${esc(t.id)}" title="Borrar este viaje" aria-label="Borrar ${esc(t.name||'viaje')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></li>`};
 return `${remAll()}${up.length?`<h3 class="lg">Próximos</h3><ul class="hist2">${up.map(row).join('')}</ul>`:''}${past.length?`<h3 class="lg">Ya vividos</h3><ul class="hist2">${past.map(row).join('')}</ul>`:''}${!up.length&&!past.length?`<div class="first"><h3>Vuestro primer viaje</h3><ol><li><b>Crea el viaje</b> con el destino y las fechas.</li><li><b>Añade las reservas</b>: vuelos, alojamiento y restaurantes.</li><li><b>Planea cada día</b> y guarda los sitios que queréis ver.</li></ol><div class="first-b"><button type="button" class="btn" data-newtrip>Crear mi primer viaje</button><button type="button" class="btn alt" data-sample>Ver un viaje de ejemplo</button></div></div>`:''}`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-tdel]');if(!b)return;e.stopPropagation();const id=b.dataset.tdel,t=trips[id];if(!t)return;
 if(!b.dataset.sure){b.dataset.sure=1;b.classList.add('sure');b.innerHTML='¿Borrar?';setTimeout(()=>{if(b.isConnected&&b.dataset.sure){render()}},4000);return}
 b.disabled=true;b.textContent='Borrando…';try{await W.deleteTrip(FID,id);for(const r of Object.keys(SH))if(r.includes('.'+id+'.')){delete SH[r];delete RAW[r];W.deleteTrip(FID,r).catch(()=>{})}delete trips[id];delete RAW[id];if(cur===id)cur=null;pick();home=true;render();toast(`«${t.name||'Viaje'}» borrado.`)}catch(err){toast('No se pudo borrar. Reintenta en un momento.');render()}},true);

/* ---------- vistas por pestañas (abajo), como una app: Plan · Reservas · Lugares · Cuentas · Info ----------
   El viaje ya no es una tira larga: cada pestaña enseña solo sus secciones y el Plan enseña un día cada vez. */
const VIEWS=[['now','Ahora',[],'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'],
 ['plan','Plan',['rem','hoy','wx','cal'],'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'],
 ['res','Reservas',['stay','log','food'],'<path d="M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 1 0-4V4H4z" transform="translate(0 2)"/><path d="M14 6v12" stroke-dasharray="2 2.5"/>'],
 ['lug','Lugares',['map','see'],'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'],
 ['cue','Cuentas',['money','split'],'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.5"/>'],
 ['info','Info',['wfmore','prep','cont','info','hist','tips'],'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'],
 ['fot','Fotos',['pics'],'<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>'],
 ['doc','Docs',['docs'],'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>']];
const VNAME={plan:'Plan y tiempo',doc:'Documentos'};
let VIEW=sessionStorage.getItem('wf-view')||'plan',DAYSEL=null;
function pickDay(t){const ds=days(t),td=iso(today());return ds.includes(td)?td:(ds.find(d=>pd(d)>=today())||ds[0])}
function applyView(){const app=$('#app'),t=T();let bar=$('#vbar');
 if(home||!t||!app.querySelector('.hero')){if(bar)bar.remove();document.body.classList.remove('wfv');return}
 document.body.classList.add('wfv');document.body.classList.toggle('wf-nonow',!!(FMETA.off||{}).now);
 if(!bar){bar=document.createElement('nav');bar.id='vbar';bar.className='vbar';bar.setAttribute('aria-label','Secciones del viaje');document.body.appendChild(bar)}
 bar.innerHTML=`<div class="vbar-in">${VIEWS.filter(x=>x[0]==='plan'||x[0]==='info'||(x[0]==='now'?!(FMETA.off||{}).now:x[2].some(id=>!(FMETA.off||{})[id]))).map(([k,l,,ic])=>`<button type="button" data-view="${k}" aria-current="${k===VIEW}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg><span>${l}</span></button>`).join('')}</div>`;
 const OFF=FMETA.off||{},vis=VIEWS.filter(x=>x[2].some(id=>!OFF[id]&&(id!=='wfmore')));if(!vis.some(x=>x[0]===VIEW))VIEW='plan';
 const v=VIEWS.find(x=>x[0]===VIEW)||VIEWS[0],show=new Set(v[2].filter(id=>!OFF[id]));
 if(!$('#wfmore')){const nowB='';const m=document.createElement('section');m.id='wfmore';m.className='band';m.innerHTML=`<div class="wrap"><div class="morebtns">${nowB}<button type="button" class="btn" data-share>👪 Enlace para la familia</button><button type="button" class="btn alt" data-pdf>Descargar PDF</button><button type="button" class="btn alt" data-ics>📅 Sincronizar con Calendario</button></div></div>`;app.appendChild(m)}
 let vh=$('#vhead');if(!vh){vh=document.createElement('div');vh.id='vhead';vh.className='vhead';app.insertBefore(vh,app.firstChild)}
 vh.innerHTML=`<span>${esc(t.name||'Viaje')} · ${esc(range(t))}</span><h2>${esc(VNAME[v[0]]||v[1])}</h2>`;
 remPaint();[...app.children].forEach(el=>{if(el.id==='rem'){el.hidden=VIEW!=='plan'||!!el.dataset.empty;return}if(el===vh){el.hidden=VIEW==='plan';return}if(el.classList.contains('hero')){el.hidden=VIEW!=='plan';return}if(el.classList.contains('nav')){el.hidden=true;return}el.hidden=!show.has(el.id);const h=el.querySelector(':scope>.wrap>.sh h2,:scope>.wrap>h2');if(h)h.classList.toggle('wf-dup',h.textContent.trim()===vh.querySelector('h2').textContent.trim())});
 if(VIEW==='plan'){if(!DAYSEL||!days(t).includes(DAYSEL))DAYSEL=pickDay(t);document.querySelectorAll('#cal .day').forEach(d=>d.hidden=d.id!=='d'+DAYSEL);document.querySelectorAll('#cal .wd').forEach(b=>b.setAttribute('aria-current',String(b.dataset.go==='d'+DAYSEL)))}
 if(VIEW==='plan'){wowHero(t);autoNow(t)}
 if(VIEW==='lug'&&typeof rmFit==='function')setTimeout(()=>{try{rmFit();drawMap()}catch(e){}},30)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b&&b.dataset.view==='now'){nowOpen();return}if(b){const nv=b.dataset.view;if(nv===VIEW)return;const ord=VIEWS.map(x=>x[0]),dir=ord.indexOf(nv)>ord.indexOf(VIEW)?'fwd':'back';vt(()=>{VIEW=nv;sessionStorage.setItem('wf-view',VIEW);applyView();window.scrollTo(0,0)},dir);return}
 const g=e.target.closest('[data-go]');if(!g||!document.body.classList.contains('wfv'))return;const id=g.dataset.go;
 if(id.startsWith('d2')){e.stopImmediatePropagation();VIEW='plan';DAYSEL=id.slice(1);applyView();const w=$('#cal .week');w&&w.scrollIntoView({behavior:'smooth',block:'start'});return}
 const v=VIEWS.find(x=>x[2].includes(id));if(v&&v[0]!==VIEW){VIEW=v[0];applyView()}},true);

/* ---------- diálogo sencillo reutilizable ---------- */
let wfD=null;
function wfDlg(html){if(!wfD){wfD=document.createElement('dialog');wfD.className='wfsd';document.body.appendChild(wfD);wfD.addEventListener('click',e=>{if(e.target===wfD||e.target.closest('[data-dclose]'))wfD.close()})}wfD.innerHTML=`<div class="wfs">${html}</div>`;if(!wfD.open)wfD.showModal();return wfD}
const L10=t=>window.WFI18N?WFI18N.t(t):t;

/* ---------- enlace de solo lectura para la familia ---------- */
function shareBox(t){const link=W.shareLink(t.share),can=!!navigator.share;
 return `<div class="wfs-lnk"><input type="text" readonly value="${esc(link)}" aria-label="Enlace"><div class="wfs-row" style="justify-content:flex-start;gap:8px">${can?`<button type="button" class="btn" data-shnat="${esc(link)}">Compartir</button>`:''}<button type="button" class="btn ${can?'alt':''}" data-shcopy="${esc(link)}">Copiar</button></div></div><p class="meta">Se actualiza sola cuando cambiáis el viaje.</p><div class="wfs-row" style="justify-content:space-between"><button type="button" class="btn alt" data-shoff>Dejar de compartir</button><button type="button" class="btn" data-dclose>Hecho</button></div>`}
function shareOpen(){const t=T();if(!t)return;
 wfDlg(`<h3>Enlace para la familia</h3><p class="meta">Quien tenga el enlace ve el plan día a día, los vuelos, el alojamiento y los sitios, sin poder cambiar nada y sin crearse una cuenta. No se ven localizadores, números de reserva, cuentas, documentos ni fotos.</p><div id="shBox">${t.share?shareBox(t):`<div class="wfs-row" style="justify-content:space-between"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="button" class="btn" data-shon>Crear enlace</button></div>`}</div><p class="wfs-msg" id="shMsg" role="status"></p>`)}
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

/* ---------- nuevo viaje guiado, viaje de ejemplo y duplicar ---------- */
const slug=(n,s)=>((n||'viaje').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'viaje')+'-'+(s||'').slice(0,4)+'-'+Math.random().toString(36).slice(2,6);
function newTripOpen(){const P=(FMETA.people||[]);
 wfDlg(`<h3>Nuevo viaje</h3><p class="meta">Tres datos y listo. Luego lo completas: vuelos, alojamiento, planes y sitios.</p>
 <form id="ntf" class="wfs-f"><label>¿A dónde vais?<input name="name" required maxlength="60" placeholder="Lisboa"></label>
 <div class="wfs-2"><label>Desde<input type="date" name="start" required></label><label>Hasta<input type="date" name="end" required></label></div>
 ${P.length?`<fieldset class="wfs-who"><legend>¿Quién viaja?</legend>${P.map((p,i)=>`<label><input type="checkbox" name="who" value="${esc(p.name)}" checked><span>${esc(p.name)}</span></label>`).join('')}</fieldset>`:''}
 <label>Lema (opcional)<input name="subtitle" maxlength="80" placeholder="Pasteis de nata y tranvías"></label>
 <p class="wfs-msg" id="ntMsg" role="alert"></p>
 <div class="wfs-row" style="justify-content:space-between"><button type="button" class="btn alt" data-dclose>Cancelar</button><button type="submit" class="btn">Crear viaje</button></div></form>`);
 const f=$('#ntf');f.start.addEventListener('change',()=>{if(!f.end.value||f.end.value<f.start.value)f.end.value=f.start.value});f.name.focus()}
function addTrip(t){trips[t.id]=t;cur=t.id;home=false;location.hash=t.id;save(t);VIEW='plan';sessionStorage.setItem('wf-view','plan');render();window.scrollTo(0,0)}
document.addEventListener('click',e=>{if(e.target.closest('#newTrip,[data-newtrip]')){e.stopImmediatePropagation();e.preventDefault();newTripOpen()}},true);
document.addEventListener('submit',e=>{if(e.target.id==='ntf'){e.preventDefault();const f=e.target;if(f.end.value<f.start.value){$('#ntMsg').textContent=L10('La vuelta no puede ser antes de la ida.');return}
  const who=[...f.querySelectorAll('[name=who]:checked')].map(x=>x.value);const name=f.name.value.trim();
  addTrip({id:slug(name,f.start.value),name,start:f.start.value,end:f.end.value,subtitle:f.subtitle.value.trim(),travellers:who.join(', ').replace(/, ([^,]*)$/,' y $1'),events:[],flights:[],hotels:[],restaurants:[],places:[],photos:[]});wfD.close();toast(L10('Viaje creado. Empieza por los vuelos o el alojamiento en Reservas.'))}
 if(e.target.id==='dupf'){e.preventDefault();const f=e.target,src=trips[f.dataset.src];if(!src)return;const t=dupTrip(src,f.name.value.trim(),f.start.value);addTrip(t);wfD.close();toast(L10('Viaje duplicado con las fechas nuevas.'))}});
function shiftDates(o,delta){if(Array.isArray(o))return o.map(x=>shiftDates(x,delta));if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=shiftDates(o[k],delta);return r}
 if(typeof o==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(o)){const d=pd(o);d.setDate(d.getDate()+delta);return iso(d)}return o}
function dupTrip(src,name,start){const c=JSON.parse(JSON.stringify(src));['share','photos','diary','cover','sample'].forEach(k=>delete c[k]);if(c.deco)delete c.deco.days;
 ['todos','packing'].forEach(k=>(c[k]||[]).forEach(x=>{x.done=false}));(c.flights||[]).forEach(x=>{delete x.conf;delete x.depWas;delete x.arrWas});(c.hotels||[]).forEach(x=>{delete x.conf;delete x.room});
 const delta=start&&src.start?Math.round((pd(start)-pd(src.start))/864e5):0;const t=delta?shiftDates(c,delta):c;t.name=name||src.name;t.id=slug(t.name,t.start);if(t.budget){(t.budget.items||[]).forEach(x=>{delete x.paid})}return t}
function dupOpen(id){const t=trips[id];if(!t)return;
 wfDlg(`<h3>Duplicar «${esc(t.name||'Viaje')}»</h3><p class="meta">Se copia todo el plan (vuelos, alojamiento, planes y sitios) y se mueven las fechas. No se copian fotos, diario, localizadores ni números de reserva.</p>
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
function remItems(t){const now=new Date(),lim=new Date(now.getTime()+48*36e5),out=[];const at=(d,h)=>{if(!d)return null;const x=pd(d);if(h){const[a,b]=String(h).split(':').map(Number);x.setHours(a||0,b||0)}else x.setHours(12);return x};
 const when=x=>{const d0=today(),dd=Math.round((new Date(x.getFullYear(),x.getMonth(),x.getDate())-d0)/864e5);return dd===0?L10('Hoy'):dd===1?L10('Mañana'):fmt(iso(x))};
 const push=(x,ic,txt,sub)=>{if(x&&x>=new Date(now.getTime()-2*36e5)&&x<=lim)out.push({x,ic,txt,sub})};
 (t.flights||[]).forEach(f=>{const x=at(f.date,f.dep);if(!x)return;const h=(x-now)/36e5;push(x,'✈️',`${when(x)} sales a las ${f.dep} desde ${f.from||'—'}${f.number?' · '+f.number:''}`,h<=24&&h>0?'El check-in online suele estar abierto: hazlo y guarda la tarjeta de embarque.':h>24?'Mañana a estas horas abre el check-in online (suele ser 24 h antes).':'Llega al aeropuerto con tiempo.')});
 (t.hotels||[]).forEach(o=>{push(at(o.checkin,'15:00'),'🛏️',`${when(at(o.checkin,'15:00'))} entráis en ${o.name}`,o.address||o.city||'');push(at(o.checkout,'11:00'),'🧳',`${when(at(o.checkout,'11:00'))} dejáis ${o.name}`,'La salida suele ser antes de las 11:00.')});
 (t.restaurants||[]).forEach(r=>{if(r.time)push(at(r.date,r.time),'🍽️',`${when(at(r.date,r.time))} a las ${r.time}: ${r.name}`,r.city||'')});
 (t.events||[]).forEach(v=>{if(v.time&&/traslado|coche|car|tren|bus|ferry/i.test((v.kind||'')+' '+v.title))push(at(v.date,v.time),'🚗',`${when(at(v.date,v.time))} a las ${v.time}: ${v.title}`,v.place||'')});
 return out.sort((a,b)=>a.x-b.x).slice(0,5)}
function remHTML(t){const L=remItems(t);if(!L.length)return '';return `<div class="wrap"><div class="rem"><h3>Próximamente</h3><ul>${L.map(r=>`<li><span class="ri">${r.ic}</span><span><b>${esc(r.txt)}</b>${r.sub?`<small>${esc(r.sub)}</small>`:''}</span></li>`).join('')}</ul></div></div>`}
function remPaint(){const app=$('#app'),t=T();let r=$('#rem');if(home||!t||!app||!app.querySelector('.hero')){return}
 if(!r){r=document.createElement('section');r.id='rem';r.className='band remb';const h=app.querySelector('.hero');h.after(r)}r.innerHTML=remHTML(t);r.dataset.empty=r.innerHTML?'':'1'}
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
const CASTF=()=>(FMETA.cast||[]).filter(c=>c.face);
const CASTB=()=>(FMETA.cast||[]).filter(c=>c.full);
const tripSeed=()=>{const t=T();let h=0;String(t&&t.id||'').split('').forEach(c=>h=(h*31+c.charCodeAt(0))|0);return Math.abs(h)};
function stkTxt(txt,name,n){return String(txt).replace(/^(Maria|Alvaro)\b/,name).replace(/^Los dos\b/,n>2?'Todos':'Los dos').replace(/modo pura vida/,'modo vacaciones').replace(/con hambre de casado/,'con hambre').replace(/^Aquí descansamos$/,'Aquí descansamos')}
function stkAll(who,e,txt){if((FMETA.off||{}).stk)return '';const C=CASTF();if(!C.length)return '';const n=C.length,k=(tripSeed()+STKN++)%n;
 if(who==='b'&&n>1){const a=C[k],b=C[(k+1)%n];return `<span class="stk"><img src="${IMG(a.face)}" alt=""><img src="${IMG(b.face)}" alt="" class="two"><i>${e}</i><span>${esc(stkTxt(txt,a.name,n))}</span></span>`}
 const m=C[k];return `<span class="stk"><img src="${IMG(m.face)}" alt=""><i>${e}</i><span>${esc(stkTxt(txt,m.name,n))}</span></span>`}
function bodyAt(i){const B=CASTB();return B.length?IMG(B[(tripSeed()+i)%B.length].full):''}
function duoAll(c){const B=CASTB();if(!B.length)return '';const s=tripSeed()%B.length,L=B.slice(s).concat(B.slice(0,s)).slice(0,4);return `<div class="${c}${L.length>2?' many':''}" aria-hidden="true">${L.map(m=>`<img src="${IMG(m.full)}" alt="">`).join('')}</div>`}

/* ---------- mapa real de cada viaje: se arma solo con los sitios del viaje (teselas de OpenStreetMap/CARTO) ---------- */
function autoBM(t){const P=allPts(t).filter(p=>isFinite(p.lat)&&isFinite(p.lng));if(!P.length)return null;
 const tx=(lng,z)=>(lng+180)/360*Math.pow(2,z),ty=(lat,z)=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*Math.pow(2,z)};
 const la=P.map(p=>+p.lat),ln=P.map(p=>+p.lng);let z=15;
 for(;z>2;z--){const w=tx(Math.max(...ln),z)-tx(Math.min(...ln),z),h=ty(Math.min(...la),z)-ty(Math.max(...la),z);if(w<=3.2&&h<=3.2)break}
 const x0=Math.floor(tx(Math.min(...ln),z))-1,x1=Math.floor(tx(Math.max(...ln),z))+1,y0=Math.floor(ty(Math.max(...la),z))-1,y1=Math.floor(ty(Math.min(...la),z))+1;
 return {z,x0,y0,w:x1-x0+1,h:y1-y0+1,tiles:true,credit:'© OpenStreetMap · © CARTO'}}
function tilesHTML(b){let s='';const n=Math.pow(2,b.z);for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++){const x=((b.x0+i)%n+n)%n,y=b.y0+j;if(y<0||y>=n)continue;s+=`<img src="https://basemaps.cartocdn.com/rastertiles/voyager/${b.z}/${x}/${y}@2x.png" crossorigin="anonymous" alt="" draggable="false" loading="lazy" style="position:absolute;left:${i*256}px;top:${j*256}px;width:256px;height:256px">`}return s}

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
function storiesOpen(){const t=T();if(!t)return;const L=storyList(t);
 const ov=document.createElement('div');ov.className='alb';ov.id='stories';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Stories');
 ov.innerHTML=`<div class="alb-bar"><b>Stories de ${esc(t.name||'viaje')}</b><span class="alb-n">${L.length}</span><button type="button" class="btn" data-stx>Cerrar</button></div><p class="st-hint">Una imagen vertical por día, con el estilo del álbum. Toca «Compartir» y elige Instagram → Historia.${(t.photos||[]).length?'':' Sube fotos en esta pestaña y aparecerán aquí.'}</p><div class="alb-s">${L.map((x,i)=>`<div class="alb-p st"><div class="st-box"><div class="alb-sc">${storyHTML(t,x.src,x.title,x.sub,i)}</div></div><button type="button" class="btn sun st-b" data-stshare="${i}">Compartir</button></div>`).join('')}</div>`;
 document.body.appendChild(ov);const fit=()=>{const s=ov.querySelector('.alb-s');const k=Math.min((s.clientWidth-24)/1080,(s.clientHeight-90)/1920);ov.querySelectorAll('.alb-sc').forEach(e=>{e.style.transform=`scale(${k})`;e.parentElement.style.width=1080*k+'px';e.parentElement.style.height=1920*k+'px'})};fit();window.addEventListener('resize',fit)}
let stBusy=false;
document.addEventListener('click',async e=>{if(e.target.closest('[data-stories]')){storiesOpen();return}if(e.target.closest('[data-stx]')){const o=$('#stories');o&&o.remove();return}
 const b=e.target.closest('[data-stshare]');if(!b||stBusy)return;stBusy=true;const lab=b.textContent;b.textContent='Preparando…';
 try{const t=T(),i=+b.dataset.stshare,rc=($('#stories')||{}).dataset.kind==='recap';let html;if(rc)html=recapSlides(t)[i];else{const x=storyList(t)[i];html=storyHTML(t,x.src,x.title,x.sub,i)}
  const blob=await slideBlob(html);const name=((t.name||'viaje').normalize('NFD').replace(/[^\w]+/g,'-')+(rc?'-resumen-':'-story-')+(i+1)+'.jpg');
  await WFDL.save({filename:name,data:blob})}catch(err){toast('No se pudo preparar la imagen.')}finally{stBusy=false;b.textContent=lab}});
document.addEventListener('change',e=>{const s=e.target.closest('[data-albtheme]');if(!s)return;const t=T();if(s.value)t.albumTheme=s.value;else delete t.albumTheme;save(t);const o=$('#alb');if(o){o.remove();albumOpen()}});

/* ---------- WOW 1: cuenta atrás viva en la portada ---------- */
const RM=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function phaseOf(t){const ds=days(t),td=iso(today()),left=Math.round((pd(t.start)-today())/864e5),i=ds.indexOf(td);
 if(i>=0){if(i===0)return{k:'go',msg:'¡Hoy empieza el viaje!',i,n:ds.length};if(i===ds.length-1)return{k:'last',msg:'Último día: aprovechadlo',i,n:ds.length};return{k:'on',msg:`Día ${i+1} de ${ds.length}`,i,n:ds.length}}
 if(left<0)return{k:'done',msg:'¡Qué viaje!'};
 if(left===1)return{k:'eve',msg:'¡Mañana es el día!',left};
 if(left<=7)return{k:'week',msg:'Esta semana se hace la maleta',left};
 if(left<=30)return{k:'month',msg:'Empieza la cuenta atrás',left};
 return{k:'far',msg:'Queda tiempo para soñarlo',left}}
function wowHero(t){const h=$('#app>.hero');if(!h||h.dataset.wow===t.id+iso(today()))return;h.dataset.wow=t.id+iso(today());
 const p=phaseOf(t);h.className=h.className.replace(/\bph-\w+/g,'').trim()+' ph-'+p.k;const c=h.querySelector('.count');if(!c)return;
 const big=p.left!=null?`<b data-cnt="${p.left}">${RM()?p.left:0}</b>${p.left===1?'día para salir':'días para salir'}`:p.k==='done'?'<b>Hecho</b>':`<b>Día ${p.i+1}</b>de ${p.n}`;
 const bar=p.i!=null?`<i class="phbar"><i style="width:${Math.round((p.i+1)/p.n*100)}%"></i></i>`:'';
 c.innerHTML=`${big}<span class="phmsg">${esc(p.msg)}</span>${bar}${p.k==='done'?'<button type="button" class="btn sun phcta" data-recap>✨ Ver el resumen</button>':''}`;
 const n=c.querySelector('[data-cnt]');if(n&&!RM()){const to=+n.dataset.cnt,t0=performance.now(),D=Math.min(1200,300+to*20);const step=now=>{const k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,3);n.textContent=Math.round(to*e);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
 if((p.k==='go'||p.k==='on')&&!localStorage.getItem('wf-to-'+t.id)){localStorage.setItem('wf-to-'+t.id,'1');takeoff(t)}}
function takeoff(t){if(RM())return;const o=document.createElement('div');o.className='takeoff';o.setAttribute('aria-hidden','true');
 o.innerHTML=`<svg class="to-plane" viewBox="0 0 64 64" width="120" height="120"><path fill="#fff" d="M60 30c0-2-2-3-4-3H40L26 6h-6l7 21H14l-5-6H4l3 11-3 11h5l5-6h13l-7 21h6l14-21h16c2 0 4-1 4-3z"/></svg><div class="to-tx"><b>¡Buen viaje!</b><span>${esc(t.name||'')}</span></div>`;
 o.onclick=()=>o.remove();document.body.appendChild(o);setTimeout(()=>o.classList.add('out'),2600);setTimeout(()=>o.remove(),3200)}

/* ---------- WOW 2: transiciones entre viajes y pestañas ---------- */
let vtSkip=false;
function vt(fn,kind){if(!document.startViewTransition||RM()){fn();return}document.documentElement.dataset.vt=kind||'';const x=document.startViewTransition(fn);x.finished.finally(()=>{delete document.documentElement.dataset.vt;document.querySelectorAll('[style*="view-transition-name"]').forEach(e=>e.style.viewTransitionName='')})}
document.addEventListener('click',e=>{if(vtSkip||!document.startViewTransition||RM())return;const b=e.target.closest('[data-trip],[data-home]');if(!b||b.closest('dialog,.wfsd'))return;
 e.stopImmediatePropagation();e.preventDefault();const ph=b.querySelector('.hph');if(ph)ph.style.viewTransitionName='wf-hero';else{const h=$('#app>.hero');if(h&&b.dataset.home!==undefined)h.style.viewTransitionName='wf-hero'}
 vt(()=>{vtSkip=true;try{b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))}finally{vtSkip=false}const h=$('#app>.hero');if(h&&ph)h.style.viewTransitionName='wf-hero';if(b.dataset.home!==undefined&&!ph){const id=(T()||{}).id;const g=id&&document.querySelector(`.hgo[data-trip="${CSS.escape(id)}"] .hph`);if(g)g.style.viewTransitionName='wf-hero'}},'trip')},true);

/* ---------- WOW 3: «Hoy» se abre solo durante el viaje, una vez al día ---------- */
function autoNow(t){if((FMETA.off||{}).now||home)return;const td=iso(today());if(!days(t).includes(td))return;const k='wf-autonow-'+t.id+'-'+td;if(localStorage.getItem(k))return;localStorage.setItem(k,'1');setTimeout(()=>{if(T()&&T().id===t.id&&!$('#nowov'))nowOpen()},RM()?0:$('.takeoff')?3000:500)}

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
