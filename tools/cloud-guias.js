/* ---------- Guías: recomendaciones de quien ya ha ido, dentro de «Guías y documentos» ----------
   t.guias = [{id, title, by, url, zona, text, sitios}]. text es el mensaje tal cual se pega; aquí solo se ordena al
   pintarlo. sitios (opcional) = [{id, n, maps: [[nombre, búsqueda]], pedir, src, url}] completa el sitio llamado n:
   maps: [] lo deja sin enlace al mapa. Las guías no van en el enlace para la familia (shareClean no las copia). */
const GU_VINETA=/^\s*[*•·▪–-]\s+/;
function guiaTitulo(s){const x=s.replace(/^[^\p{L}\p{N}¿¡]+/u,'').replace(/[:\s]+$/,'');return x===x.toUpperCase()?x.charAt(0)+x.slice(1).toLowerCase():x}
/* Líneas con viñeta: sitios («Nombre: por qué»). En mayúsculas, con emoji delante o acabadas en dos puntos: títulos */
function guiaLee(text){const out=[];for(const l of String(text||'').split('\n')){const s=l.trim();if(!s)continue;
 if(GU_VINETA.test(l)){const x=s.replace(GU_VINETA,''),m=x.match(/^([^:]{1,60}):\s+(.+)$/);out.push(m?{k:'sitio',n:m[1].trim(),d:m[2]}:{k:'sitio',n:x.length<=60?x:'',d:x.length<=60?'':x});continue}
 const corto=s.length<=70&&/\p{L}/u.test(s),may=s===s.toUpperCase();
 out.push(corto&&(may||/^\p{Extended_Pictographic}/u.test(s))?{k:'h',s:guiaTitulo(s)}:corto&&/:$/.test(s)?{k:'h2',s:guiaTitulo(s)}:{k:'p',s})}
 return out}
const guiaEnl=s=>esc(s).replace(/https:\/\/[^\s<]+[^\s<.,;)]/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https:\/\/(www\.)?/,'').slice(0,40)}</a>`);
function guiaSitio(g,x){const e=(g.sitios||[]).find(s=>nrm(s.n)===nrm(x.n))||{},M=e.maps||(x.n?[[x.n,[x.n,g.zona].filter(Boolean).join(', ')]]:[]);
 return `<li>${x.n?`<b>${esc(x.n)}</b>`:''}${x.d?`<p>${guiaEnl(x.d)}</p>`:''}${e.pedir?`<p class="gu-p"><span>${L10('Qué pide la gente')}</span> ${esc(e.pedir)}${e.src?` <small>${httpsOk(e.url)?`<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.src)}</a>`:esc(e.src)}</small>`:''}</p>`:''}${M.length?`<div class="gu-m">${M.map(([n,q])=>`<a class="av-l" href="${gmq(q)}" target="_blank" rel="noopener">${M.length>1?esc(n):L10('Ver en el mapa')}</a>`).join('')}</div>`:''}</li>`}
function guiaCuerpo(g){let h='',ul=false;const cierra=()=>{if(ul){h+='</ul>';ul=false}};
 for(const x of guiaLee(g.text)){if(x.k==='sitio'){if(!ul){h+='<ul class="gu-l">';ul=true}h+=guiaSitio(g,x);continue}cierra();h+=x.k==='h'?`<h4>${esc(x.s)}</h4>`:x.k==='h2'?`<h5>${esc(x.s)}</h5>`:`<p class="gu-t">${guiaEnl(x.s)}</p>`}
 cierra();return h}
function guiasHTML(t){const L=t.guias||[],n=g=>guiaLee(g.text).filter(x=>x.k==='sitio').length;
 return `<section class="band" id="guias"><div class="wrap"><div class="sh"><div><h2>Guías</h2><p>Recomendaciones de gente que ya ha ido.</p></div>${ADM()?'<button type="button" class="btn alt" data-gunew>Añadir guía</button>':''}</div>
 ${L.length?`<div class="ds">${L.map(g=>`<button type="button" class="ds-i" data-guia="${esc(g.id)}"><span><b data-noi18n>${esc(g.title)}</b><small><span data-noi18n>${esc(g.by||'')}</span>${g.by&&n(g)?' · ':''}${n(g)?`<span>${n(g)===1?'1 sitio':n(g)+' sitios'}</span>`:''}</small></span>${CHEV}</button>`).join('')}</div>`:'<p class="empty">Pega aquí el mensaje de alguien que ya haya ido y se ordenará solo.</p>'}</div></section>`}
function guiaOpen(id){const t=T(),g=((t||{}).guias||[]).find(x=>x.id===id);if(!g)return;
 wfDlg(`<div class="gu"><h3 tabindex="-1" autofocus data-noi18n>${esc(g.title)}</h3>${g.by?`<p class="meta" data-noi18n>${esc(g.by)}</p>`:''}<div data-noi18n>${guiaCuerpo(g)}</div>
 <div class="fi-p">${httpsOk(g.url)?`<a class="av-l" href="${esc(g.url)}" target="_blank" rel="noopener">Ver la guía original</a>`:''}${ADM()?`<button type="button" class="av-l" data-gued="${esc(id)}">Editar</button>`:''}<button type="button" class="btn alt" data-dclose>Cerrar</button></div></div>`);wfD.scrollTop=0}
function guiaForm(id){const t=T();if(!t||!ADM())return;const g=(t.guias||[]).find(x=>x.id===id)||{};
 wfDlg(`<h3 tabindex="-1" autofocus>${g.id?'Editar guía':'Añadir guía'}</h3><form class="wfs-f" data-guform="${esc(g.id||'')}"><label>Título<input name="title" required maxlength="80" value="${esc(g.title||'')}"></label><label>De quién es (opcional)<input name="by" maxlength="80" value="${esc(g.by||'')}"></label><label>Ciudad o zona (opcional)<input name="zona" maxlength="80" value="${esc(g.zona||'')}"></label><label>Enlace (opcional)<input name="url" type="url" inputmode="url" pattern="https://.+" placeholder="https://" value="${esc(g.url||'')}"></label><label>Recomendaciones<textarea name="text" rows="10" maxlength="20000">${esc(g.text||'')}</textarea></label><p class="meta">Pega el mensaje tal cual. Las líneas que empiezan por * o por un guion salen como sitios. La zona ayuda a encontrarlos en el mapa.</p><p class="wfs-msg" id="guMsg" role="alert"></p><div class="wfs-row" style="gap:8px">${g.id?`<button type="button" class="btn alt" data-gudel="${esc(g.id)}">Borrar</button>`:''}<button type="button" class="btn alt" data-dclose>Cancelar</button><button type="submit" class="btn">Guardar</button></div></form>`);wfD.scrollTop=0}
const guiasRepinta=()=>{const y=scrollY;render();scrollTo(0,y)};
document.addEventListener('submit',e=>{const f=e.target.closest('[data-guform]');if(!f)return;e.preventDefault();const t=T();if(!t||!ADM())return;
 const v={};for(const k of ['title','by','zona','url','text'])v[k]=f[k].value.trim();
 if(!v.title)return;if(!v.text&&!v.url){$('#guMsg').textContent='Pega las recomendaciones o pon un enlace.';return}
 const g=(t.guias=t.guias||[]).find(x=>x.id===f.dataset.guform);if(g)Object.assign(g,v);else t.guias.push({id:uid(),...v});
 save(t);wfD.close();guiasRepinta();toast('Guía guardada.')});
document.addEventListener('click',e=>{let b;const q=s=>e.target.closest(s);
 if((b=q('[data-guia]'))){guiaOpen(b.dataset.guia);return}
 if(q('[data-gunew]')){guiaForm('');return}
 if((b=q('[data-gued]'))){guiaForm(b.dataset.gued);return}
 if((b=q('[data-gudel]'))){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='¿Borrar?';return}const t=T();if(!t||!ADM())return;t.guias=(t.guias||[]).filter(x=>x.id!==b.dataset.gudel);save(t);wfD.close();guiasRepinta();toast('Guía borrada.')}});

