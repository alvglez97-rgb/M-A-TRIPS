/* Icono de carpeta: degradado vivo con pliegues de mapa, letras blancas con un toque amarillo,
   TRIPS en negro, ruta discontinua que sale de un punto y llega al avión. Se dibuja con HTML, a cualquier tamaño,
   y es igual en todos los dispositivos (el avión es un dibujo, no un emoji). */
export const GRADS = {
  naranja: ['#ff3d6e', '#ff7a25 50%', '#ffc21c'],
  azul: ['#3a1bd8', '#2a6cf0 50%', '#1ed0f5'],
  verde: ['#0b8f6a', '#1fc46a 50%', '#c8f24a'],
  morado: ['#6d28f5', '#c03cf0 50%', '#ff70c4'],
  rojo: ['#a8102a', '#ef4444 50%', '#ffa064'],
  noche: ['#0b1230', '#1e3a8a 50%', '#6d6cf6']
};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function splitName(name) {
  const n = String(name || '').trim().replace(/\s+/g, ' ');
  const m = n.match(/^(.*?)\s*trips$/i);
  return m && m[1] ? { mono: m[1].toUpperCase(), sub: 'TRIPS' } : { mono: n.toUpperCase(), sub: '' };
}
const PLANE = 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z';
const ROUTE = 'M13 86 C9 73 22 67 39 62.5 C59 57 73 50 76.5 37 C78 31.5 78 28 77.5 25';
export function iconHTML(meta) {
  const g = meta.g || GRADS.naranja;
  const { mono, sub } = meta.mono ? { mono: meta.mono, sub: meta.sub || '' } : splitName(meta.name);
  const chars = [...mono];
  const ai = chars.indexOf('&') >= 0 ? chars.indexOf('&') : chars.length > 1 ? chars.length - 1 : -1;
  const letters = chars.map((c, i) => i === ai ? `<em${c === '&' ? ' class="amp"' : ''}>${esc(c)}</em>` : esc(c)).join('');
  const big = Math.min(29, 82 / Math.max(2.2, chars.length * .8));
  const id = 'w' + Math.random().toString(36).slice(2, 8);
  return `<div class="wfi" style="background:linear-gradient(135deg,${g.join(',')})" aria-hidden="true"><svg viewBox="0 0 100 100"><defs>`
    + `<radialGradient id="${id}h" cx=".18" cy=".08" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>`
    + `<filter id="${id}d" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.1" flood-color="#000" flood-opacity=".28"/></filter></defs>`
    + `<rect x="33.3" width="33.4" height="100" fill="#000" opacity=".07"/><rect x="0" width="33.3" height="100" fill="#fff" opacity=".05"/>`
    + `<rect x="33" width=".6" height="100" fill="#fff" opacity=".22"/><rect x="66.6" width=".6" height="100" fill="#000" opacity=".12"/>`
    + `<rect width="100" height="100" fill="url(#${id}h)"/><rect width="100" height="100" fill="url(#${id}s)"/>`
    + `<path d="${ROUTE}" fill="none" stroke="#fff" stroke-opacity=".92" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="3.2 3.6"/>`
    + `<circle cx="13" cy="86" r="4.6" fill="#fff" fill-opacity=".28"/><circle cx="13" cy="86" r="2.4" fill="#fff"/>`
    + `<g filter="url(#${id}d)" transform="translate(68 6.5) scale(.78) rotate(24 12 12)"><path d="${PLANE}" fill="#fff"/></g></svg>`
    + `<b style="font-size:${big.toFixed(1)}cqw">${letters}</b>${sub ? `<i>${esc(sub)}</i>` : ''}</div>`;
}
export const ICON_CSS = `.wfi{container-type:inline-size;position:relative;aspect-ratio:1;overflow:hidden;border-radius:22%;font-family:Inter,"Instrument Sans",system-ui,sans-serif;box-shadow:inset 0 0 0 .6cqw rgba(255,255,255,.14)}
.wfi svg{position:absolute;inset:0;width:100%;height:100%}
.wfi b{position:absolute;left:8%;top:29%;font-weight:900;color:#fff;letter-spacing:-.03em;line-height:1;white-space:nowrap;text-shadow:0 1.2cqw 0 rgba(0,0,0,.18),0 2.5cqw 6cqw rgba(0,0,0,.12)}
.wfi b em{font-style:normal;color:#ffe45c}.wfi b em.amp{font-family:Fraunces,Georgia,serif;font-variation-settings:"SOFT" 100}
.wfi i{position:absolute;left:8.6%;top:62%;font-style:normal;font-weight:900;font-size:17cqw;color:#111;letter-spacing:.01em;line-height:1}`;
