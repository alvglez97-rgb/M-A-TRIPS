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
export function iconHTML(meta) {
  const g = meta.g || GRADS.naranja;
  const { mono, sub } = meta.mono ? { mono: meta.mono, sub: meta.sub || '' } : splitName(meta.name);
  const chars = [...mono];
  const ai = chars.indexOf('&') >= 0 ? chars.indexOf('&') : chars.length > 1 ? chars.length - 1 : -1;
  const letters = chars.map((c, i) => i === ai ? `<em${c === '&' ? ' class="amp"' : ''}>${esc(c)}</em>` : esc(c)).join('');
  const big = Math.min(29, 82 / Math.max(2.2, chars.length * .78));
  return `<div class="wfi" style="background:linear-gradient(135deg,${g.join(',')})" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M15.4 88 C11.7 74 25.4 68 41 63.5 C60.5 57.6 74.2 50.8 77 37 C78.6 31 78 27.4 78 24" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3.3 3.7"/></svg><span class="pl">✈️</span><b style="font-size:${big.toFixed(1)}cqw">${letters}</b>${sub ? `<i>${esc(sub)}</i>` : ''}</div>`;
}
export const ICON_CSS = `.wfi{container-type:inline-size;position:relative;aspect-ratio:1;overflow:hidden;border-radius:22%;font-family:Inter,system-ui,sans-serif}
.wfi svg{position:absolute;inset:0;width:100%;height:100%}
.wfi .pl{position:absolute;left:70.5%;top:9%;font-size:13cqw;line-height:1;transform:rotate(-22deg);font-family:"Apple Color Emoji","Noto Color Emoji",sans-serif}
.wfi b{position:absolute;left:7.6%;top:29%;font-weight:900;color:#fff;letter-spacing:-.02em;line-height:1;white-space:nowrap;text-shadow:0 1.4cqw 0 rgba(0,0,0,.22)}
.wfi b em{font-style:normal;color:#ffe45c}.wfi b em.amp{font-family:Fraunces,Georgia,serif;font-variation-settings:"SOFT" 100}
.wfi i{position:absolute;left:8.2%;top:58.5%;font-style:normal;font-weight:900;font-size:18.5cqw;color:#111;letter-spacing:-.02em;line-height:1}`;
