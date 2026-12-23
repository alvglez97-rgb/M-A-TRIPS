/* Wayfold · portadas de carpeta: seis texturas de papel o una foto del usuario.
   En los datos de la carpeta (cifrados) se guardan `cover` (la textura), `coverImg` (la foto subida, si hay)
   y `coverShade` (cuánto se oscurece esa foto para que se lea el nombre). Las carpetas anteriores no tienen
   esos campos: se les asigna la textura más parecida al color que tenían. */
const URLOF = p => new URL(p, import.meta.url).href;
export const COVERS = {
  petroleo: { name: 'Petróleo', hex: '#10444B', deep: '#10444B', shade: .12 },
  terracota: { name: 'Terracota', hex: '#893C21', deep: '#893C21', shade: .2 },
  oliva: { name: 'Oliva', hex: '#505438', deep: '#505438', shade: .42 },
  azul: { name: 'Azul', hex: '#506880', deep: '#465B70', shade: .32 },
  ciruela: { name: 'Ciruela', hex: '#725263', deep: '#725263', shade: .32 },
  arena: { name: 'Arena', hex: '#BF9B71', deep: '#7C5E3A', shade: .48 }
};
export const PHOTO_SHADE = .45;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Los monogramas dibujados son solo de las dos carpetas originales, que ya existían antes de este diseño.
   Una carpeta nueva que se llame igual muestra su nombre en texto. */
const BRANDS = [['ma', /^m\s*&\s*a\s+trips$/i, 'petroleo'], ['vx', /^vx\s+trips$/i, 'terracota']], BRANDS_UNTIL = '2026-12-22T15:00';
const brand = f => f.created && f.created >= BRANDS_UNTIL ? null : BRANDS.find(b => b[1].test(String(f.name || '').trim())) || null;
export const logoOf = f => { const b = brand(f); return b ? URLOF('marca/' + b[0] + '-blanco.svg') : '' };

const OLD = { '#ff3d6e': 'terracota', '#ff4470': 'terracota', '#3a1bd8': 'azul', '#0b8f6a': 'oliva', '#6d28f5': 'ciruela', '#a8102a': 'terracota', '#0b1230': 'petroleo' };
export function coverKey(f) {
  if (COVERS[f.cover]) return f.cover;
  const b = brand(f); if (b) return b[2];
  return OLD[String((f.g || [])[0] || '').split(' ')[0].toLowerCase()] || 'petroleo';
}
export const textureURL = k => URLOF('fondos/' + k + '.webp');
/* Variables CSS de la portada; photo es la dirección de la foto ya descifrada, si la hay */
export function coverVars(f, photo) {
  const k = coverKey(f), c = COVERS[k];
  return `--color:${c.hex};--imagen:url("${photo || textureURL(k)}");--sombra:${photo ? f.coverShade ?? PHOTO_SHADE : c.shade}`;
}
/* El resto de carpetas se escriben con la misma letra que M&A TRIPS y VX TRIPS: mayúsculas finas y, si el nombre
   acaba en TRIPS (o VIAJES, TRAVEL…), esa palabra va debajo, pequeña y espaciada. */
const SUBW = /^(trips?|viajes?|travels?|tours?)$/i;
export function markHTML(name) {
  const w = String(name || '').trim().split(/\s+/); let sub = '';
  if (w.length > 1 && SUBW.test(w[w.length - 1])) sub = w.pop();
  const main = w.join(' '), n = Math.max(3, ...main.split(' ').map(x => x.length), Math.ceil(main.length / 2));
  return `<span class="mk" data-noi18n style="--n:${n}"><b>${esc(main)}</b>${sub ? `<i>${esc(sub)}</i>` : ''}</span>`;
}
export const coverFace = f => { const l = logoOf(f); return l ? `<img class="lg" src="${l}" alt="" width="400" height="195">` : `<span class="nm">${markHTML(f.name)}</span>` };
export const swatchesHTML = (sel, attr) => Object.entries(COVERS).map(([k, c]) => attr(k, c, k === sel)).join('');
export const CHECK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/* Prepara una foto para portada: la reduce, quita sus metadatos (también la ubicación)
   y calcula cuánto hay que oscurecerla para que el texto blanco del centro se lea. */
export async function preparePhoto(file) {
  const bad = m => Object.assign(new Error(m), { code: 'photo' });
  if (!file || !/^image\//.test(file.type || 'image/') || file.type === 'image/svg+xml') throw bad('Elige un archivo de imagen.');
  if (file.size > 25 * 1048576) throw bad('La foto pesa demasiado. El máximo son 25 MB.');
  const src = URL.createObjectURL(file), im = new Image();
  try { im.src = src; await im.decode() } catch (e) { throw bad('No se puede abrir esta foto. Prueba con un JPG o un PNG.') } finally { URL.revokeObjectURL(src) }
  const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .86));
  if (!blob) throw bad('No se puede abrir esta foto. Prueba con un JPG o un PNG.');
  return { blob, shade: shadeFor(c) };
}
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 };
function shadeFor(c) {
  let w = c.width, h = w / 2.2; if (h > c.height) { h = c.height; w = h * 2.2 }
  const t = document.createElement('canvas'); t.width = 60; t.height = 20;
  const x = t.getContext('2d', { willReadFrequently: true });
  x.drawImage(c, (c.width - w * .82) / 2, (c.height - h * .4) / 2, w * .82, h * .4, 0, 0, 60, 20);
  const d = x.getImageData(0, 0, 60, 20).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  const lum = (p, a) => .2126 * lin(p[0] * (1 - a)) + .7152 * lin(p[1] * (1 - a)) + .0722 * lin(p[2] * (1 - a));
  px.sort((a, b) => lum(a, 0) - lum(b, 0));
  const p = px[Math.floor(px.length * .95)];
  for (let a = .2; a < .62; a += .02) if (1.05 / (lum(p, a) + .05) >= 4.5) return +a.toFixed(2);
  return .62;
}
