/* ---------- Extras de las carpetas en la nube: votaciones, cuentas del grupo, tiempo y nieve, modo «ahora» ----------
   tools/build-cloud.py mete este archivo dentro de f/index.html. Usa las funciones de la app (T, esc, days, sleep…).
   Votos y gastos van en filas propias de Supabase (una por voto de cada persona, una por gasto),
   así dos personas a la vez no se pisan los cambios. */
let ME=null,SH={};
const shKey=(k,t)=>`__${k}.${t}.`;
const shRows=(k,t)=>Object.keys(SH).filter(r=>r.startsWith(shKey(k,t||cur))).sort((a,b)=>(SH[a].at||'').localeCompare(SH[b].at||'')).map(r=>({row:r,...SH[r]}));
async function shSave(row,o){SH[row]=o;RAW[row]=o;try{await W.saveTrip(FID,row,o)}catch(e){toast('No se pudo guardar. Reintenta en un momento.')}}
async function shDel(row){delete SH[row];delete RAW[row];try{await W.deleteTrip(FID,row)}catch(e){toast('No se pudo borrar.')}}
const busy=()=>{const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.value||$('#ov.on')||document.querySelector('dialog[open]')};
async function shRefresh(){if(!W||!FID||document.hidden)return;try{const all=await W.trips(FID),n={};for(const k in all)if(/^__[pvx]\./.test(k))n[k]=all[k];
 if(JSON.stringify(n)===JSON.stringify(SH))return;SH=n;for(const k in n)RAW[k]=n[k];if(!busy()){repaint('vote',voteHTML);repaint('split',splitHTML)}}catch(e){}}
function repaint(id,fn){const el=document.getElementById(id),t=T();if(el&&t)el.outerHTML=fn(t)}
document.addEventListener('visibilitychange',shRefresh);setInterval(shRefresh,45000);
/* personas de la carpeta: clave = uid (o el nombre si aún no tiene usuario) */
const PPL=()=>{const ps=(FMETA.people||[]).map(p=>({k:p.uid||p.name,name:p.name}));if(ME&&!ps.some(p=>p.k===ME.uid))ps.unshift({k:ME.uid,name:ME.name});return ps};
const pName=k=>(PPL().find(p=>p.k===k)||{name:'Alguien'}).name;
const ini=n=>String(n||'?').trim().slice(0,1).toUpperCase();
const hue=k=>{let h=0;for(const c of String(k))h=(h*31+c.charCodeAt(0))%360;return h};
const chip=k=>`<span class="pchip" style="--h:${hue(k)}" title="${esc(pName(k))}">${esc(ini(pName(k)))}</span>`;

/* ---------- votaciones ---------- */
function myVotes(){return(SH[shKey('v',cur)+(ME&&ME.uid)]||{}).votes||{}}
function tally(p){const out={};p.opts.forEach(o=>out[o.id]=[]);Object.keys(SH).filter(r=>r.startsWith(shKey('v',cur))).forEach(r=>{const v=(SH[r].votes||{})[p.id],who=r.slice(shKey('v',cur).length);if(v&&out[v])out[v].push(who)});return out}
function voteHTML(t){
 const ps=shRows('p',t.id),mine=myVotes(),n=PPL().length;
 const card=p=>{const tl=tally(p),tot=Object.values(tl).reduce((s,a)=>s+a.length,0),max=Math.max(0,...Object.values(tl).map(a=>a.length));
  return `<article class="poll${p.closed?' closed':''}"><header><h3>${esc(p.q)}</h3><span class="meta">${tot} de ${n} ${n===1?'voto':'votos'}${p.closed?' · cerrada':''} · propuesta de ${esc(pName(p.by))}</span></header>
  <div class="popts">${p.opts.map(o=>{const a=tl[o.id]||[],pc=tot?Math.round(a.length*100/tot):0,win=p.closed&&a.length===max&&max>0;return `<button type="button" class="popt${mine[p.id]===o.id?' me':''}${win?' win':''}" data-pv="${esc(p.row)}" data-o="${esc(o.id)}"${p.closed?' disabled':''} aria-pressed="${mine[p.id]===o.id}"><span class="pbar" style="width:${pc}%"></span><span class="pt">${win?'🏆 ':''}${esc(o.t)}</span><span class="pw">${a.map(chip).join('')}<b>${a.length?pc+'%':''}</b></span></button>`}).join('')}</div>
  <div class="pfoot">${p.closed?'':`<form class="padd" data-pa="${esc(p.row)}"><input name="t" placeholder="Otra opción" required aria-label="Otra opción"><button class="btn alt sm" type="submit">Añadir</button></form>`}
  <span class="pacts"><button type="button" class="ghost" data-pclose="${esc(p.row)}">${p.closed?'Reabrir':'Cerrar votación'}</button>${ME&&p.by===ME.uid?`<button type="button" class="ghost" data-pdel="${esc(p.row)}">Borrar</button>`:''}</span></div></article>`};
 const sug=voteSug(t);
 return `<section class="band" id="vote"><div class="wrap"><div class="sh"><div><h2>Votaciones</h2><p>Proponed planes y votad cada uno desde su móvil. Se ve quién ha votado qué; podéis cambiar el voto hasta que se cierre.</p></div></div>
 <div class="polls">${ps.map(card).join('')||'<p class="empty">Aún no hay votaciones. Empezad con una pregunta.</p>'}</div>
 <form class="pnew" id="pnew"><input name="q" placeholder="Pregunta, p. ej.: ¿Dónde cenamos el 31?" required aria-label="Pregunta"><textarea name="o" rows="3" placeholder="Opciones, una por línea" required aria-label="Opciones"></textarea><button class="btn" type="submit">Crear votación</button></form>
 ${sug.length?`<p class="psug">Ideas rápidas: ${sug.map((s,i)=>`<button type="button" class="tchip" data-psug="${i}">${esc(s[0])}</button>`).join('')}</p>`:''}</div></section>`;
}
function voteSug(t){return[['¿Dónde cenamos?',(t.restaurants||[]).filter(r=>!r.date).map(r=>r.name)],['¿Qué vamos a ver?',(t.places||[]).filter(r=>!/aeropuerto/i.test(r.kind||'')).map(r=>r.name)],['¿Esquí o descanso mañana?',['Esquí todo el día','Medio día y onsen','Día libre']]].filter(x=>x[1].length>1)}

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
 if(f.id==='pnew'){e.preventDefault();const q=f.q.value.trim(),os=[...new Set(f.o.value.split('\n').map(s=>s.trim()).filter(Boolean))];if(!q||os.length<2)return toast('Pon al menos dos opciones, una por línea.');
  const id=uid();await shSave(shKey('p',t.id)+id,{id,q,opts:os.map(s=>({id:uid(),t:s})),by:ME.uid,at:new Date().toISOString()});repaint('vote',voteHTML);return}
 if(f.dataset.pa){e.preventDefault();const p=SH[f.dataset.pa],v=f.t.value.trim();if(!p||!v)return;p.opts.push({id:uid(),t:v});await shSave(f.dataset.pa,p);repaint('vote',voteHTML);return}
 if(f.id==='sxnew'){e.preventDefault();const a=parseFloat(f.amt.value),fs=[...f.querySelectorAll('[name=for]:checked')].map(i=>i.value);if(!f.c.value.trim()||!(a>0))return;if(!fs.length)return toast('Elige al menos una persona.');
  const id=uid();await shSave(shKey('x',t.id)+id,{c:f.c.value.trim(),amt:a,cur:CURS.includes(f.cur.value)?f.cur.value:'EUR',by:f.by.value,for:fs.length===PPL().length?[]:fs,who:ME.uid,at:new Date().toISOString()});repaint('split',splitHTML);toast('Gasto apuntado.');return}
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-pv],[data-pdel],[data-pclose],[data-psug],[data-sxdel],[data-sxpay]');if(!b)return;const t=T();if(!t||!ME)return;
 if(b.dataset.pv){const p=SH[b.dataset.pv];if(!p)return;const row=shKey('v',t.id)+ME.uid,v=SH[row]||{votes:{}};v.votes=v.votes||{};if(v.votes[p.id]===b.dataset.o)delete v.votes[p.id];else v.votes[p.id]=b.dataset.o;v.at=new Date().toISOString();await shSave(row,v);repaint('vote',voteHTML);return}
 if(b.dataset.pclose){const p=SH[b.dataset.pclose];if(!p)return;p.closed=!p.closed;await shSave(b.dataset.pclose,p);repaint('vote',voteHTML);return}
 if(b.dataset.psug){const s=voteSug(t)[+b.dataset.psug],f=$('#pnew');if(!s||!f)return;f.q.value=s[0];f.o.value=s[1].join('\n');f.q.focus();return}
 if(b.dataset.pdel||b.dataset.sxdel){if(!b.dataset.sure){b.dataset.sure=1;b.dataset.was=b.textContent;b.textContent='¿Seguro?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent=b.dataset.was}},3000);return}
  await shDel(b.dataset.pdel||b.dataset.sxdel);b.dataset.pdel?repaint('vote',voteHTML):repaint('split',splitHTML);return}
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
const snowTxt=w=>[w.sn>=.5?`${Math.round(w.sn)} cm nuevos`:'',w.sd>0.05?`${w.sd>=1?w.sd.toFixed(1).replace('.',',')+' m':Math.round(w.sd*100)+' cm'} de nieve`:''].filter(Boolean).join(' · ');
function wxHTML(t){if(!wxSpots(t).length)return '';return `<section class="band" id="wx"><div class="wrap"><div class="sh"><div><h2>Tiempo y nieve</h2><p>Previsión día a día donde dormís cada noche. Se actualiza sola cada hora; los días aparecen unas dos semanas antes.</p></div><button type="button" class="btn sun" data-now>⚡ Modo ahora</button></div><div class="wxg" id="wxg"></div><p class="meta wxc">Datos: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a></p></div></section>`}
function wxPaint(){const t=T();if(!t||!W)return;const fill=()=>{const g=$('#wxg');if(g){const first=days(t).find(d=>pd(d)>=today())||days(t)[0];g.innerHTML=days(t).map(d=>{const w=wxOf(t,d),x=pd(d),s=wxSpot(t,d);if(!w)return `<div class="wxc0"><span class="wxd">${esc(DIA[x.getDay()].slice(0,3))} ${x.getDate()}</span><span class="wxe">·</span><span class="meta">${pd(d)<today()?'Ya pasó':'Aún sin previsión'}</span><span class="meta">${esc(s?s.name:'')}</span></div>`;const sn=snowTxt(w);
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
 ${h?`<div class="nhotel"><span class="nlab">${inTrip?'Esta noche dormís en':'Primera noche en'}</span><b>🏨 ${esc(h.name)}</b>${h.address?`<span class="nsub">${esc(h.address)}</span>`:''}<div class="nrow">${dir?`<a class="nbtn" href="${esc(dir)}" target="_blank" rel="noopener">Llévame al hotel ›</a>`:''}${addr?`<button type="button" class="nbtn" data-taxi>🚕 Enseñar al taxista</button>`:''}</div></div>`:''}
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
