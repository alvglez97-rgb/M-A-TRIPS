/* Wayfold · correo, avatar y pegatinas de cada usuario (Perfil, en el portal).
   Las imágenes y la lista van cifradas (shared/wayfold.js). El correo no: hace falta leerlo para escribir. */
import { TIPOS, propio, tiposPropios, MAX_TIPO } from './stickers.js?v=47';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const MAX_PEGATINAS = 40;

/* ---------- correo ---------- */
export const permisosHTML = (c = {}) => `<fieldset class="perm"><legend>¿Qué quieres recibir?</legend>
<label class="chk"><input type="checkbox" name="alertas"${c.alertas ? ' checked' : ''}><span>Alertas sobre tu cuenta y el servicio, como cuando te añaden a una carpeta</span></label>
<label class="chk"><input type="checkbox" name="noticias"${c.noticias ? ' checked' : ''}><span>Noticias y novedades de Wayfold</span></label></fieldset>`;
/* st: 'ok' · 'falta' (la base de datos aún no tiene las tablas) · 'red' */
const aviso = st => `<p class="hint">${st === 'falta' ? 'Todavía no está disponible. Vuelve en un rato.' : 'No se ha podido cargar. Vuelve a intentarlo cuando tengas conexión.'}</p>`;
export function correoHTML(c, st) {
  return `<section id="p-correo"><h3>Tu correo</h3>${st !== 'ok' ? aviso(st) : `<p class="hint">Para que te lleguen alertas y noticias de Wayfold. No sirve para entrar ni para recuperar la contraseña. No va cifrado, porque hay que poder leerlo para escribirte.</p>
<form id="mailf"><label class="f">Correo<input type="email" name="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" value="${esc(c && c.email)}"></label>${permisosHTML(c || {})}
<div class="row"><button type="submit" class="btn">Guardar correo</button>${c ? '<button type="button" class="btn alt" data-maildel>Quitar mi correo</button>' : ''}</div></form><p class="err" id="mailmsg" role="status"></p>`}</section>`;
}

/* ---------- texto para ChatGPT ---------- */
/* aficiones: lo que escribe cada uno, separado por comas. Las tres primeras escenas son las secciones de Wayfold. */
export function textoIA(aficiones, lang) {
  const en = lang === 'en', L = String(aficiones || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).slice(0, 5);
  const af = L.length ? L : en ? ['running', 'cycling', 'swimming'] : ['correr', 'ciclismo', 'natación'], n = 5 + af.length;
  if (en) return `I'm attaching a photo of my face and a full-body photo. Turn me into a cartoon character I can use as stickers. Keep my features, hairstyle, skin tone and build so people recognise me.

Style, the same in every image: modern flat cartoon, thick dark outlines, solid colours with very soft shading, slightly large head, expressive eyes and a big smile. Die-cut sticker with a thick white border following the outline. No text and no logos.

I want ${n} stickers. Make them one at a time, each in its own image: start with number 1 and wait for me to write "next" before each new one. Always use exactly the same character and change only the clothes, pose and objects.

1. Face: just the head, no neck or body, smiling. Square image.
2. Full body: walking in casual clothes with a camera hanging from the neck. Portrait image.
3. Travel: looking at a map, with a suitcase beside me.
4. Food: smart-casual clothes, a glass in one hand and a plate of tapas in the other.
5. Guide: a guidebook in one hand and a toolbox in the other.
${af.map((x, i) => `${i + 6}. ${x[0].toUpperCase() + x.slice(1)}: with the right clothes and gear, in action.`).join('\n')}

Numbers 2 to ${n} show the whole body from head to toe, with nothing cut off. All as PNG with a transparent background, no floor and no shadow. If you can't make it transparent, use a plain bright green background (#00FF00).`;
  return `Te adjunto una foto de mi cara y otra de cuerpo entero. Conviérteme en un personaje de dibujos animados para usarlo en stickers. Respeta mis rasgos, mi peinado, mi tono de piel y mi complexión, para que se me reconozca.

Estilo, igual en todas las imágenes: dibujo animado moderno y plano, contornos oscuros y gruesos, colores lisos con sombras muy suaves, cabeza un poco grande, ojos expresivos y gran sonrisa. Sticker troquelado con un borde blanco grueso que siga la silueta. Sin textos ni logotipos.

Quiero ${n} stickers. Hazlos de uno en uno, cada uno en su propia imagen: empieza por el 1 y espera a que te escriba «siguiente» antes de cada uno. Usa siempre exactamente el mismo personaje y cambia solo la ropa, la postura y los objetos.

1. Cara: solo la cabeza, sin cuello ni cuerpo, sonriendo. Imagen cuadrada.
2. Cuerpo entero: caminando con ropa informal y una cámara de fotos colgada del cuello. Imagen vertical.
3. Viajes: mirando un mapa, con una maleta al lado.
4. Comida: con ropa arreglada, una copa en una mano y un plato de tapas en la otra.
5. Guía: con una guía en una mano y una caja de herramientas en la otra.
${af.map((x, i) => `${i + 6}. ${x[0].toUpperCase() + x.slice(1)}: con la ropa y el material adecuados, en acción.`).join('\n')}

Del 2 al ${n}, el cuerpo sale entero, de la cabeza a los pies, sin cortar nada. Todas en PNG con fondo transparente, sin suelo ni sombras en el suelo. Si no puedes hacerlo transparente, usa un fondo liso verde (#00FF00).`;
}

/* ---------- avatar y pegatinas ---------- */
const hueco = (k, nombre, a) => `<div class="av-s"><div class="av-i av-${k}">${a ? `<img data-mi="${esc(a)}" class="${/png$/.test(a) ? 'rec' : ''}" alt="${nombre}">` : `<svg viewBox="0 0 ${k === 'cara' ? '24 24' : '24 48'}" aria-hidden="true">${k === 'cara' ? '<circle cx="12" cy="9" r="4.2"/><path d="M4 21c.6-4.4 3.7-6.5 8-6.500s7.4 2.1 8 6.5"/>' : '<circle cx="12" cy="8" r="4"/><path d="M7 28V17.500c0-2 1.5-3.5 5-3.500s5 1.5 5 3.500V28M9 26v17M15 26v17M12 29v14"/>'}</svg>`}</div>
<label class="btn alt sm up">${a ? 'Cambiar' : 'Subir'} ${nombre.toLowerCase()}<input type="file" accept="image/*" data-av="${k}"></label>${a ? `<button type="button" class="txt" data-avx="${k}" aria-label="Quitar ${nombre.toLowerCase()}">Quitar</button>` : ''}</div>`;
export function avatarHTML(p, st, folders, lang, tema) {
  if (st !== 'ok') return `<section id="p-avatar"><h3>Tu avatar</h3>${aviso(st)}</section>`;
  const L = p.pegatinas || [], algo = p.cara || p.cuerpo || L.length;
  return `<section id="p-avatar"><h3>Tu avatar</h3><p class="hint">Tu cara sale arriba en la página principal y en tus carpetas, donde la ven sus miembros. Todo se guarda cifrado. Tus stickers solo los ves tú, hasta que los pongas en una carpeta.</p>
<div class="av">${hueco('cara', 'Cara', p.cara)}${hueco('cuerpo', 'Cuerpo', p.cuerpo)}</div>
<h4>Tus stickers</h4>${L.length ? `<p class="hint">Elige para qué es cada uno y te saldrá en Travel, junto a los planes que encajen. Si no está en la lista, elige «Otro…» y escribe el tuyo. En los viajes solo los ves tú.</p><ul class="pgs">${L.map((a, i) => `<li><img data-mi="${esc(a)}" alt="Sticker ${i + 1}"><button type="button" class="ibt" data-pgx="${esc(a)}" aria-label="Borrar sticker ${i + 1}">×</button><select data-pgt="${esc(a)}" aria-label="Para qué es el sticker ${i + 1}"><option value="">Elegir…</option>${TIPOS.map(([k, n]) => `<option value="${k}"${(p.tipos || {})[a] === k ? ' selected' : ''}>${n}</option>`).join('')}${tiposPropios(p).map(t => `<option value="${esc(t)}" data-noi18n${(p.tipos || {})[a] === t ? ' selected' : ''}>${esc(propio(t))}</option>`).join('')}<option value="otro">Otro…</option></select></li>`).join('')}</ul>` : '<p class="hint">Aún no tienes stickers. Créalos con ChatGPT y súbelos aquí.</p>'}
<label class="btn alt up">Subir stickers<input type="file" accept="image/*" multiple data-pg></label>
<p class="err" id="avmsg" role="status"></p>
<details class="ia"${algo ? '' : ' open'}><summary>Crear mi avatar y mis stickers con ChatGPT</summary>
<ol><li>Copia el texto y pégalo en ChatGPT con una foto de tu cara y otra de cuerpo entero.</li><li>Escribe «siguiente» para que te haga cada imagen, y guárdalas en tu dispositivo.</li><li>Vuelve aquí y súbelas: la 1 en Cara, la 2 en Cuerpo y el resto en Stickers.</li></ol>
<label class="f">Tus aficiones<small>Un sticker por cada una, hasta cinco, separadas por comas. Por ejemplo: correr, esquí, guitarra.</small><input type="text" id="iatema" maxlength="120" autocomplete="off" value="${esc(tema)}"></label>
<textarea id="iatxt" readonly rows="9" data-noi18n aria-label="${lang === 'en' ? 'Text for ChatGPT' : 'Texto para ChatGPT'}">${esc(textoIA(tema, lang))}</textarea>
<div class="row"><button type="button" class="btn" data-iacopy>Copiar texto</button><a class="btn alt" href="https://chatgpt.com/" target="_blank" rel="noopener">Abrir ChatGPT</a></div>
<p class="hint">Las fotos que subas a ChatGPT las trata OpenAI, no Wayfold.</p></details>
${algo && folders.length ? `<form id="avfo"><h4>Usar en una carpeta</h4><p class="hint">Copia tu cara, tu cuerpo y tus stickers a la carpeta, y los verán sus miembros. Si ya tenías cara o cuerpo allí, se cambian por estos. Para que salgan en un viaje, abre sus Ajustes y añádelos en «Pegatinas».</p>
<label class="f">Carpeta<select name="fid">${folders.map(f => `<option value="${esc(f.id)}" data-noi18n>${esc(f.name)}</option>`).join('')}</select></label><div class="row"><button type="submit" class="btn alt">Poner en la carpeta</button></div><p class="err" id="avfomsg" role="status"></p></form>` : ''}</section>`;
}

/* Diálogo para escribir un tipo que no está en la lista */
export const tipoHTML = (a, actual) => `<h3>Otro tipo de sticker</h3><img class="tp-i" data-mi="${esc(a)}" alt=""><form id="tipof" data-a="${esc(a)}"><label>¿Para qué es?<small>Saldrá en los planes que lleven esas palabras en el nombre. Por ejemplo: pádel, yoga, barco.</small><input type="text" name="tipo" required maxlength="${MAX_TIPO}" autocomplete="off" value="${esc(propio(actual))}"></label><p class="err" id="tipomsg" role="alert"></p><div class="row"><button type="button" class="btn alt" data-close>Cancelar</button><button type="submit" class="btn">Guardar</button></div></form>`;

/* ---------- preparar una imagen ----------
   La reduce, le quita los metadatos (también la ubicación) y, si tiene un fondo liso, lo hace transparente:
   ChatGPT no siempre da el fondo transparente aunque se le pida. */
const LADO = { cara: 512, cuerpo: 1000, pegatina: 640 };
export async function prepararImagen(file, tipo) {
  if (!file || !/^image\//.test(file.type || 'image/') || file.type === 'image/svg+xml') throw new Error('Elige un archivo de imagen.');
  if (file.size > 25 * 1048576) throw new Error('La imagen pesa demasiado. El máximo son 25 MB.');
  const src = URL.createObjectURL(file), im = new Image(), malo = 'No se puede abrir esta imagen. Prueba con un JPG o un PNG.';
  try { im.src = src; await im.decode() } catch (e) { throw new Error(malo) } finally { URL.revokeObjectURL(src) }
  const k = Math.min(1, LADO[tipo] / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), alfa = quitarFondo(d, tipo === 'cara');
  if (alfa) { x.putImageData(d, 0, 0); recortar(c, x, d) }
  const blob = await new Promise(r => alfa ? c.toBlob(r, 'image/png') : c.toBlob(r, 'image/jpeg', .88));
  if (!blob) throw new Error(malo);
  return blob;
}
/* Quita el margen transparente, para que el dibujo llene su hueco */
function recortar(c, x, { data: p, width: w, height: h }) {
  let a = w, b = h, e = -1, f = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (p[(j * w + i) * 4 + 3] > 40) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; f = j }
  if (e < 0) return;
  const r = x.getImageData(a, b, e - a + 1, f - b + 1); c.width = r.width; c.height = r.height; x.putImageData(r, 0, 0);
}
/* Cambia los píxeles en el sitio. Devuelve si la imagen tiene transparencia.
   soloVerde: en la cara solo se quita el verde, para no recortar un selfi delante de una pared lisa. */
export function quitarFondo({ data: p, width: w, height: h }, soloVerde) {
  let hueco = false;
  for (let i = 3; i < p.length; i += 4) if (p[i] < 250) { hueco = true; if (p[i] < 24) p[i] = 0 } /* y limpia restos casi invisibles */
  if (hueco) return true;
  const borde = [];
  for (let i = 0; i < w; i++) borde.push(i, (h - 1) * w + i);
  for (let j = 1; j < h - 1; j++) borde.push(j * w, j * w + w - 1);
  const med = o => borde.map(i => p[i * 4 + o]).sort((a, b) => a - b)[borde.length >> 1], F = [med(0), med(1), med(2)];
  const verde = F[1] > 150 && F[0] < 120 && F[2] < 120;
  if (soloVerde && !verde) return false;
  const tol = verde ? 90 : 22, dist = i => Math.max(Math.abs(p[i * 4] - F[0]), Math.abs(p[i * 4 + 1] - F[1]), Math.abs(p[i * 4 + 2] - F[2]));
  if (borde.filter(i => dist(i) <= tol).length < borde.length * .9) return false;
  const fuera = new Uint8Array(w * h), cola = [];
  const mira = i => { if (!fuera[i] && dist(i) <= tol) { fuera[i] = 1; cola.push(i) } };
  borde.forEach(mira);
  while (cola.length) { const i = cola.pop(), a = i % w; if (a) mira(i - 1); if (a < w - 1) mira(i + 1); if (i >= w) mira(i - w); if (i < w * (h - 1)) mira(i + w) }
  for (let i = 0; i < w * h; i++) {
    if (fuera[i]) { p[i * 4 + 3] = 0; continue }
    const a = i % w;
    if ((a && fuera[i - 1]) || (a < w - 1 && fuera[i + 1]) || (i >= w && fuera[i - w]) || (i < w * (h - 1) && fuera[i + w])) {
      p[i * 4 + 3] = 150;
      if (verde) p[i * 4 + 1] = Math.min(p[i * 4 + 1], Math.max(p[i * 4], p[i * 4 + 2]));
    }
  }
  return true;
}
