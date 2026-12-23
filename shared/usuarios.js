/* Wayfold · la ficha de cada usuario (alta y Perfil) y el panel de usuarios de quien gestiona Wayfold.
   La ficha no va cifrada: la lee el gestor. Quién es gestor lo decide el servidor (supabase/fix-4.sql). */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* La clave es lo que se guarda: se puede cambiar el texto, pero no la clave */
export const PLANES = { playa: 'Playa', montana: 'Montaña y naturaleza', ciudad: 'Ciudades', cultura: 'Cultura', comer: 'Comer y cenar', fiesta: 'Fiesta', musica: 'Conciertos', deporte: 'Deporte', aventura: 'Aventura', relax: 'Relax', familia: 'En familia', escapada: 'Escapadas cortas' };
export const EDAD_MINIMA = 14;
const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const tope = () => { const d = new Date(); d.setFullYear(d.getFullYear() - EDAD_MINIMA); return iso(d) };

export const camposHTML = (d = {}) => `<label class="f">Alias<small>Opcional. Cómo quieres que te llamemos.</small><input type="text" name="alias" maxlength="40" autocomplete="nickname" value="${esc(d.alias)}"></label>
<label class="f">Fecha de nacimiento<small>Opcional.</small><input type="date" name="nacimiento" min="1900-01-01" max="${tope()}" autocomplete="bday" value="${esc(d.nacimiento)}"></label>
<fieldset class="perm"><legend>¿Qué planes te gustan?</legend><div class="pls">${Object.entries(PLANES).map(([k, t]) => `<label><input type="checkbox" name="planes" value="${k}"${(d.planes || []).includes(k) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
export const leerCampos = f => ({ alias: f.alias.value, nacimiento: f.nacimiento.value, planes: [...f.querySelectorAll('[name=planes]:checked')].map(x => x.value) });

/* st: 'ok' · 'falta' (la base de datos aún no tiene las tablas) · 'red' */
export function fichaHTML(d, st) {
  return `<section id="p-ficha"><h3>Sobre ti</h3>${st !== 'ok' ? `<p class="hint">${st === 'falta' ? 'Todavía no está disponible. Vuelve en un rato.' : 'No se ha podido cargar. Vuelve a intentarlo cuando tengas conexión.'}</p>` : `<p class="hint">Nos ayuda a proponerte planes que encajen contigo. Al guardar, se guarda también tu nombre de usuario. No va cifrado: lo ve quien gestiona Wayfold, pero no otros usuarios.</p>
<form id="fichaf">${camposHTML(d || {})}<div class="row"><button type="submit" class="btn">Guardar mis datos</button>${d ? '<button type="button" class="btn alt" data-fichadel>Quitar mis datos</button>' : ''}</div></form><p class="err" id="fichamsg" role="status"></p>`}</section>`;
}

/* ---------- panel del gestor ---------- */
const dia = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d) };
export function edad(nac, hoy = new Date()) { const n = dia(nac); return hoy.getFullYear() - n.getFullYear() - (hoy.getMonth() < n.getMonth() || (hoy.getMonth() === n.getMonth() && hoy.getDate() < n.getDate()) ? 1 : 0) }
const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function filtrar(L, q) {
  const w = plano(q).split(/\s+/).filter(Boolean);
  return L.filter(u => { const t = plano([u.alias, u.usuario, u.email, ...(u.planes || []).map(k => PLANES[k] || k)].join(' ')); return w.every(x => t.includes(x)) });
}
export function listaHTML(L, loc, T = x => x) {
  const f = s => new Date(s).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  const dato = (n, v) => `<div><dt>${n}</dt><dd data-noi18n>${v ? esc(v) : '—'}</dd></div>`;
  if (!L.length) return '<li><p class="hint">No hay ningún usuario que coincida.</p></li>';
  return L.map(u => `<li><h3 data-noi18n>${esc(u.alias || u.usuario || T('Sin ficha todavía'))}</h3>${u.usuario ? `<p class="hint" data-noi18n>@${esc(u.usuario)}</p>` : ''}<dl>
${dato('Correo', u.email)}${dato('Nacimiento', u.nacimiento && `${dia(u.nacimiento).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' })} (${edad(u.nacimiento)})`)}${dato('Planes', (u.planes || []).map(k => T(PLANES[k] || k)).join(', '))}${dato('Acepta recibir', [u.alertas && T('Alertas'), u.noticias && T('Noticias')].filter(Boolean).join(', '))}${dato('Alta', u.alta && f(u.alta))}</dl></li>`).join('');
}
export const panelHTML = (L, loc, T) => `<div class="vh"><div><p>${L.length === 1 ? '1 usuario' : L.length + ' usuarios'}</p><h1>Usuarios</h1></div>${L.length ? '<button type="button" class="btn alt sm" data-ucsv>Descargar CSV</button>' : ''}</div>
<p class="hint">Solo lo ves tú. Escribe noticias únicamente a quien las acepta.</p>
<label class="f usb">Buscar<input type="text" id="usq" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
<ul class="usl" id="usl">${listaHTML(L, loc, T)}</ul>`;
/* Con BOM y punto y coma, para que Excel y Numbers en español lo abran bien.
   Un valor que empiece por = + - @ se escribe como texto: si no, la hoja lo tomaría por una fórmula. */
export function csv(L) {
  const c = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"' };
  const F = L.map(u => [u.usuario, u.alias, u.email, u.nacimiento, (u.planes || []).map(k => PLANES[k] || k).join(', '), u.alertas ? 'sí' : 'no', u.noticias ? 'sí' : 'no', String(u.alta || '').slice(0, 10)]);
  return '\ufeff' + [['Usuario', 'Alias', 'Correo', 'Nacimiento', 'Planes', 'Acepta alertas', 'Acepta noticias', 'Alta'], ...F].map(r => r.map(c).join(';')).join('\r\n') + '\r\n';
}
