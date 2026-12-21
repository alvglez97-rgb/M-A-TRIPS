/* Icono de carpeta al estilo del de M&A TRIPS: degradado, letras blancas con un toque amarillo,
   TRIPS en negro, ruta discontinua y avión. Se dibuja con HTML, a cualquier tamaño. */
export const GRADS = {
  naranja: ['#ff4470', '#ff7a25 50%', '#ffb81c'],
  azul: ['#3d1fd6', '#2a6cf0 50%', '#1ec8f2'],
  verde: ['#0f9b6c', '#22c55e 50%', '#c4f04a'],
  morado: ['#7b2ff7', '#c03cf0 50%', '#ff6ec7'],
  rojo: ['#b3122b', '#ef4444 50%', '#ff9f68'],
  noche: ['#0f172a', '#1e3a8a 50%', '#6366f1']
};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function splitName(name) {
  const n = String(name || '').trim().replace(/\s+/g, ' ');
  const m = n.match(/^(.*?)\s*trips$/i);
  return m && m[1] ? { mono: m[1].toUpperCase(), sub: 'TRIPS' } : { mono: n.toUpperCase(), sub: '' };
}
/* Estilo editorial, como el resto de la web: fondo casi negro, letras en Cormorant Garamond color crema,
   el toque (la & o la última letra) en cursiva con el color de la carpeta, TRIPS espaciado en dorado,
   y la ruta discontinua con un avioncito. */
const PLANE = 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z';
const solid = g => String((g && (g[1] || g[0])) || '#ff7a25').split(' ')[0];
export function iconHTML(meta) {
  const g = meta.g || GRADS.naranja, acc = meta.accent || solid(g);
  const { mono, sub } = meta.mono ? { mono: meta.mono, sub: meta.sub || '' } : splitName(meta.name);
  const chars = [...mono];
  const ai = chars.indexOf('&') >= 0 ? chars.indexOf('&') : chars.length > 1 ? chars.length - 1 : -1;
  const letters = chars.map((c, i) => i === ai ? `<em style="color:${esc(acc)}">${esc(c)}</em>` : esc(c)).join('');
  const big = Math.min(34, 80 / Math.max(2.4, chars.length * .85));
  const st = g.map((c, i) => { const [col, pos] = String(c).split(' '); return `<stop offset="${pos ? parseFloat(pos) / 100 : i / Math.max(1, g.length - 1)}" stop-color="${esc(col)}"/>` }).join('');
  const id = 'g' + Math.random().toString(36).slice(2, 8);
  return `<div class="wfi" aria-hidden="true"><svg viewBox="0 0 100 100"><defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0">${st}</linearGradient><radialGradient id="${id}r" cx=".85" cy=".1" r=".75"><stop offset="0" stop-color="${esc(acc)}" stop-opacity=".38"/><stop offset="1" stop-color="${esc(acc)}" stop-opacity="0"/></radialGradient></defs><rect width="100" height="100" fill="#121212"/><rect width="100" height="100" fill="url(#${id}r)"/><path d="M9 89 C28 90 52 88 68 78 C81 70 85 52 84 24" fill="none" stroke="url(#${id})" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="3.2 3.6"/><g transform="translate(73.5 8) scale(.62) rotate(12 12 12)"><path d="${PLANE}" fill="#f4efe4"/></g><rect x="0" y="96.5" width="100" height="3.5" fill="url(#${id})"/></svg><b style="font-size:${big.toFixed(1)}cqw">${letters}</b>${sub ? `<i>${esc(sub)}</i>` : ''}</div>`;
}
export const ICON_CSS = `.wfi{container-type:inline-size;position:relative;aspect-ratio:1;overflow:hidden;border-radius:22%;background:#121212}
.wfi svg{position:absolute;inset:0;width:100%;height:100%}
.wfi b{position:absolute;left:9%;top:22%;font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;color:#f4efe4;letter-spacing:-.01em;line-height:.9;white-space:nowrap}
.wfi b em{font-style:italic;font-weight:500}
.wfi i{position:absolute;left:10%;top:62%;font-style:normal;font-family:"Instrument Sans",system-ui,sans-serif;font-weight:700;font-size:10.5cqw;letter-spacing:.2em;color:#d9b77a;line-height:1}`;
