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
/* ---------- Letra de los logos M&A TRIPS y VX TRIPS ----------
   Esos dos logos son dibujos: trazo de 13 de grueso, letras de 105 de alto. Aquí está el mismo trazo para todo el
   alfabeto, los números, la Ñ y las tildes, para que cualquier carpeta nueva tenga su logo igual que ellas.
   El «&» y «TRIPS» son exactamente los de los logos originales. Coordenadas: arriba 0, línea base 105. */
const G = {
  A: [114, 'M0 105L57 0 114 105M20 70H94'], B: [78, 'M0 52H44A26 26 0 0 0 44 0H0V105H48A26.5 26.5 0 0 0 48 52'],
  C: [98, 'M93 19A52.5 52.5 0 1 0 93 86'], D: [88, 'M0 0V105H35.5A52.5 52.5 0 0 0 35.5 0Z'],
  E: [72, 'M72 0H0V105H72M0 52H62'], F: [70, 'M70 0H0V105M0 52H60'],
  G: [106, 'M93 19A52.5 52.5 0 1 0 105 58H62'], H: [88, 'M0 0V105M88 0V105M0 52H88'], I: [0, 'M0 0V105'],
  J: [62, 'M62 0V73A31 31 0 0 1 0 73'], K: [84, 'M0 0V105M82 0L0 66M30 41L86 105'], L: [68, 'M0 0V105H68'],
  M: [159, 'M0 105L25 0 81 87 134 0 159 105'], N: [90, 'M0 105V0L90 105V0'],
  O: [105, 'M0 52.5A52.5 52.5 0 1 0 105 52.5A52.5 52.5 0 1 0 0 52.5'], P: [74, 'M0 105V0H46A28 28 0 0 1 46 56H0'],
  Q: [108, 'M0 52.5A52.5 52.5 0 1 0 105 52.5A52.5 52.5 0 1 0 0 52.5M64 68L108 110'], R: [80, 'M0 105V0H46A28 28 0 0 1 46 56H0M42 56L80 105'],
  S: [80, 'M78 19C70 6 56 0 41 0 20 0 5 11 5 27 5 45 22 50 40 54 62 59 80 65 80 80 80 96 64 105 41 105 23 105 8 98 0 85'],
  T: [92, 'M0 0H92M46 0V105'], U: [86, 'M0 0V62A43 43 0 0 0 86 62V0'], V: [122, 'M0 0L61 105 122 0'],
  W: [150, 'M0 0L37 105 75 15 113 105 150 0'], X: [114, 'M0 0L114 105M114 0L0 105'], Y: [106, 'M0 0L53 54 106 0M53 54V105'],
  Z: [92, 'M4 0H90L0 105H92'],
  0: [84, 'M42 0A42 52.5 0 1 0 42 105A42 52.5 0 1 0 42 0'], 1: [40, 'M4 20L40 0V105'],
  2: [80, 'M3 27C3 11 19 0 40 0 61 0 77 12 77 30 77 49 61 60 0 105H82'], 3: [80, 'M4 0H76L38 42C64 40 80 56 80 75 80 94 64 105 42 105 24 105 9 98 0 86'],
  4: [86, 'M62 105V0L0 72H86'], 5: [80, 'M74 0H14L8 47C18 41 29 38 41 38 64 38 80 53 80 72 80 92 64 105 41 105 23 105 8 98 0 86'],
  6: [80, 'M60 0L13 55M7 72A33 33 0 1 0 73 72A33 33 0 1 0 7 72'], 7: [80, 'M0 0H80L24 105'],
  8: [80, 'M16 25A24 24 0 1 0 64 25A24 24 0 1 0 16 25M10 77A30 28 0 1 0 70 77A30 28 0 1 0 10 77'],
  9: [80, 'M7 33A33 33 0 1 0 73 33A33 33 0 1 0 7 33M67 50L20 105'],
  '-': [44, 'M0 60H44'], '.': [0, 'M0 103V105'], "'": [0, 'M0 0V30'], '!': [0, 'M0 0V70M0 103V105'], '/': [60, 'M60 0L0 105'], '+': [70, 'M0 52H70M35 17V87']
};
const AMP = 'M56.682 0.0 20.868 -36.472Q16.544 -40.796 14.664000000000001 -44.367999999999995Q12.784 -47.94 12.784 -52.264Q12.784 -56.494 14.852 -59.831Q16.92 -63.168 20.727 -65.048Q24.534 -66.928 29.892 -66.928Q35.062 -66.928 38.869 -65.001Q42.676 -63.074 44.744 -59.69Q46.812 -56.306 46.718 -51.888H38.916Q38.916 -56.118 36.236999999999995 -58.327Q33.558 -60.536 29.892 -60.536Q25.568 -60.536 23.076999999999998 -58.233000000000004Q20.586 -55.93 20.586 -52.358Q20.586 -49.35 22.278 -46.436Q23.97 -43.522 27.166 -40.044L66.646 0.0ZM26.226 1.1280000000000001Q19.552 1.1280000000000001 14.523 -1.363Q9.494 -3.854 6.721 -8.366Q3.948 -12.878 3.948 -18.988Q3.948 -23.688 5.875 -27.683Q7.802 -31.678 11.655999999999999 -34.733Q15.51 -37.788 21.056 -39.668L24.064 -40.702L28.2 -35.532000000000004L24.628 -34.31Q18.142 -31.96 14.992999999999999 -28.200000000000003Q11.844 -24.44 11.844 -19.27Q11.844 -15.416 13.677 -12.314Q15.51 -9.212 18.8 -7.426Q22.09 -5.64 26.414 -5.64Q31.96 -5.64 36.237 -8.036999999999999Q40.514 -10.434 44.932 -15.886Q46.906 -18.33 48.974000000000004 -21.573Q51.042 -24.816 53.392 -28.858L56.306 -34.028H64.672L60.442 -26.508Q57.904 -21.808 55.413 -17.954Q52.922 -14.1 50.384 -11.092Q45.026 -4.606 39.245000000000005 -1.7389999999999999Q33.464 1.1280000000000001 26.226 1.1280000000000001Z', TRIPS = 'M8.126000000000001 0.0V-21.454H1.02V-23.8H18.088V-21.454H10.982000000000001V0.0Z M46.623999999999995 0.0V-23.8H54.308Q57.096 -23.8 58.864 -22.865000000000002Q60.632 -21.930000000000003 61.482 -20.366Q62.332 -18.802 62.332 -16.830000000000002Q62.332 -14.926000000000002 61.465 -13.328000000000001Q60.598 -11.73 58.796 -10.778Q56.994 -9.826 54.172 -9.826H49.48V0.0ZM59.204 0.0 53.967999999999996 -10.642000000000001H57.164L62.57 0.0ZM49.48 -12.07H54.104Q56.824 -12.07 58.099 -13.396Q59.373999999999995 -14.722000000000001 59.373999999999995 -16.796000000000003Q59.373999999999995 -18.904 58.132999999999996 -20.145000000000003Q56.891999999999996 -21.386000000000003 54.07 -21.386000000000003H49.48Z M91.82 0.0V-23.8H94.676V0.0Z M124.776 0.0V-23.8H132.528Q135.35 -23.8 137.16899999999998 -22.865000000000002Q138.988 -21.930000000000003 139.85500000000002 -20.366Q140.722 -18.802 140.722 -16.796000000000003Q140.722 -14.858 139.85500000000002 -13.277000000000001Q138.988 -11.696000000000002 137.186 -10.744000000000002Q135.38400000000001 -9.792000000000002 132.528 -9.792000000000002H127.632V0.0ZM127.632 -12.206000000000001H132.494Q135.35 -12.206000000000001 136.574 -13.464000000000002Q137.798 -14.722000000000001 137.798 -16.796000000000003Q137.798 -19.006 136.574 -20.213Q135.35 -21.42 132.494 -21.42H127.632Z M177.078 0.40800000000000003Q174.46 0.40800000000000003 172.522 -0.544Q170.584 -1.496 169.53 -3.1960000000000006Q168.476 -4.896000000000001 168.476 -7.140000000000001H171.468Q171.468 -5.746 172.11399999999998 -4.573Q172.76 -3.4000000000000004 174.00099999999998 -2.7030000000000003Q175.242 -2.0060000000000002 177.078 -2.0060000000000002Q178.676 -2.0060000000000002 179.815 -2.5330000000000004Q180.954 -3.06 181.549 -3.9780000000000006Q182.144 -4.896000000000001 182.144 -6.0520000000000005Q182.144 -7.446000000000001 181.549 -8.313Q180.954 -9.180000000000001 179.934 -9.724Q178.914 -10.268 177.571 -10.693000000000001Q176.228 -11.118 174.766 -11.594000000000001Q171.944 -12.546000000000001 170.618 -13.974Q169.292 -15.402000000000001 169.292 -17.68Q169.292 -19.618000000000002 170.19299999999998 -21.080000000000002Q171.094 -22.542 172.777 -23.375Q174.46 -24.208000000000002 176.772 -24.208000000000002Q179.05 -24.208000000000002 180.733 -23.358000000000004Q182.416 -22.508000000000003 183.368 -21.029000000000003Q184.32 -19.55 184.32 -17.612000000000002H181.328Q181.328 -18.598000000000003 180.81799999999998 -19.550000000000004Q180.308 -20.502000000000002 179.27100000000002 -21.131Q178.234 -21.76 176.67 -21.76Q175.378 -21.794 174.375 -21.335Q173.37199999999999 -20.876 172.81099999999998 -20.026000000000003Q172.25 -19.176000000000002 172.25 -17.952Q172.25 -16.796000000000003 172.743 -16.082Q173.236 -15.368 174.171 -14.875Q175.106 -14.382000000000001 176.36399999999998 -13.974Q177.62199999999999 -13.566 179.152 -13.056000000000001Q180.886 -12.478000000000002 182.22899999999998 -11.645000000000001Q183.572 -10.812000000000001 184.337 -9.52Q185.102 -8.228 185.102 -6.222Q185.102 -4.522 184.20100000000002 -3.0090000000000003Q183.3 -1.496 181.532 -0.544Q179.764 0.40800000000000003 177.078 0.40800000000000003Z';
const MARKS = { '\u0301': w => `M${w / 2 - 4} -26L${w / 2 + 14} -44`, '\u0300': w => `M${w / 2 + 4} -26L${w / 2 - 14} -44`, '\u0308': w => `M${w / 2 - 20} -28V-26M${w / 2 + 20} -28V-26`, '\u0303': w => `M${w / 2 - 30} -24C${w / 2 - 18} -42 ${w / 2 + 2} -12 ${w / 2 + 30} -32`, '\u0327': w => `M${w / 2} 105V118` };
const GAP = 26, SPACE = 46, LV = 'BDEFHIKLNPRU', RV = 'HIJNU', SB = 8; /* las letras con lado recto llevan algo más de aire */
function line(txt) {
  let x = 0, d = '', last = null, end = 0; const amps = [];
  for (const ch of txt.normalize('NFD')) {
    if (MARKS[ch]) { if (last) d += MARKS[ch](last[1]).replace(/([MLHVACZ])([^MLHVACZ]*)/gi, (m, c, a) => c + move(c, a, last[0])); continue }
    last = null;
    if (ch === ' ') { x += SPACE; continue }
    if (ch === '&') { amps.push(x - 13.5); end = x + 53; x += 67; continue }
    const u = ch.toUpperCase(), g = G[u]; if (!g) continue;
    if (x && LV.includes(u)) x += SB;
    d += g[1].replace(/([MLHVACZ])([^MLHVACZ]*)/gi, (m, c, a) => c + move(c, a, x));
    last = [x, g[0]]; end = x + g[0]; x += g[0] + GAP + (RV.includes(u) ? SB : 0);
  }
  return { w: Math.max(0, end), d, amps };
}
/* mueve los números de un comando de trazo x unidades a la derecha */
function move(c, a, dx) {
  const n = a.trim() ? a.trim().split(/[\s,]+|(?=-)/).map(Number) : [];
  const C = c.toUpperCase();
  if (C === 'H') return n.map(v => v + dx).join(' ');
  if (C === 'V' || C === 'Z') return a;
  if (C === 'A') return n.map((v, i) => i % 7 === 5 ? v + dx : v).join(' ');
  return n.map((v, i) => i % 2 ? v : v + dx).join(' ');
}
const SUBW = /^(trips?|viajes?|travels?|tours?)$/i;
/* Devuelve el logo de una carpeta: { svg, w } con w el ancho de su dibujo (los originales miden 400). */
export function markSVG(name) {
  const words = String(name || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean); let sub = '';
  if (words.length > 1 && SUBW.test(words[words.length - 1])) sub = words.pop().toUpperCase();
  let rows = [words.join(' ')];
  if (line(rows[0]).w > 760 && words.length > 1) { let best = null; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(line(a).w, line(b).w); if (!best || m < best[0]) best = [m, a, b] } rows = [best[1], best[2]] }
  const L = rows.map(line), subL = sub && sub !== 'TRIPS' ? line(sub) : null, subW = sub === 'TRIPS' ? 184 : subL ? subL.w * .24 + (sub.length - 1) * 22 : 0;
  const T = /[\u0300-\u0308]/.test(rows.join('').normalize('NFD')) ? 72 : 25, RG = T > 25 ? 88 : 40, inner = Math.max(...L.map(l => l.w), subW), W = Math.max(400, inner + 34), H = T + L.length * 105 + (L.length - 1) * RG + (sub ? 53 + 12 : 20);
  let out = '';
  L.forEach((l, i) => { const ox = (W - l.w) / 2, oy = T + i * (105 + RG); out += `<g transform="translate(${ox.toFixed(1)} ${oy})"><path fill="none" stroke="#fff" stroke-width="13" d="${l.d}"/>${l.amps.map(a => `<path transform="translate(${a} 85)" d="${AMP}"/>`).join('')}</g>` });
  const by = T + L.length * 105 + (L.length - 1) * RG + 53;
  if (sub === 'TRIPS') out += `<path transform="translate(${(W / 2 - 92.7).toFixed(1)} ${by})" d="${TRIPS}"/>`;
  else if (subL) { let x = (W - subW) / 2, d = ''; for (const ch of sub) { const s = line(ch); d += `<path transform="translate(${x.toFixed(1)} ${by - 24}) scale(.24)" fill="none" stroke="#fff" stroke-width="11" d="${s.d}"/>`; x += s.w * .24 + 22 } out += d }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(0)} ${H}" fill="#fff">${out}</svg>`, w: W, h: H };
}
export const markURL = name => { const b = BRANDS.find(x => x[1].test(String(name || '').trim())); if (b) return { url: URLOF('marca/' + b[0] + '-blanco.svg'), k: 1, r: 400 / 195 }; const m = markSVG(name); return { url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m.svg), k: +(m.w / 400).toFixed(3), r: m.w / m.h } };
/* Las carpetas sin logo propio llevan el suyo, dibujado con la misma letra y del mismo tamaño */
export const coverFace = f => { const l = logoOf(f); if (l) return `<img class="lg" src="${l}" alt="" width="400" height="195">`; const m = markURL(f.name); return `<img class="lg" src="${m.url}" alt="" style="width:min(84%,calc(35% * ${m.k}),calc(28% * ${m.r.toFixed(3)}));max-width:calc(180px * ${m.k})">` };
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
