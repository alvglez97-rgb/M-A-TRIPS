/* Wayfold · correo, avatar y pegatinas de cada usuario (Perfil, en el portal).
   Las imágenes y la lista van cifradas (shared/wayfold.js). El correo no: hace falta leerlo para escribir. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const MAX_PEGATINAS = 40;

/* ---------- correo ---------- */
export const permisosHTML = (c = {}) => `<fieldset class="perm"><legend>¿Qué quieres recibir?</legend>
<label class="chk"><input type="checkbox" name="alertas"${c.alertas ? ' checked' : ''}><span>Alertas sobre tu cuenta y el servicio</span></label>
<label class="chk"><input type="checkbox" name="noticias"${c.noticias ? ' checked' : ''}><span>Noticias y novedades de Wayfold</span></label></fieldset>`;
/* st: 'ok' · 'falta' (la base de datos aún no tiene las tablas) · 'red' */
const aviso = st => `<p class="hint">${st === 'falta' ? 'Todavía no está disponible. Vuelve en un rato.' : 'No se ha podido cargar. Vuelve a intentarlo cuando tengas conexión.'}</p>`;
export function correoHTML(c, st) {
  return `<section id="p-correo"><h3>Tu correo</h3>${st !== 'ok' ? aviso(st) : `<p class="hint">Para que te lleguen alertas y noticias de Wayfold. No sirve para entrar ni para recuperar la contraseña. Es lo único que no va cifrado, porque hay que poder leerlo para escribirte.</p>
<form id="mailf"><label class="f">Correo<input type="email" name="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" value="${esc(c && c.email)}"></label>${permisosHTML(c || {})}
<div class="row"><button type="submit" class="btn">Guardar correo</button>${c ? '<button type="button" class="btn alt" data-maildel>Quitar mi correo</button>' : ''}</div></form><p class="err" id="mailmsg" role="status"></p>`}</section>`;
}

/* ---------- texto para ChatGPT ---------- */
export function textoIA(tema, lang) {
  const t = String(tema || '').trim();
  if (lang === 'en') return `I'm attaching a photo of my face and a full-body photo. Turn me into a comic-style illustrated character, keeping my features, hair, skin tone, build and clothes so people recognise me.

I want 10 images of that same character, always in the same style. Make them one at a time: start with number 1 and wait for me to write "next" before each new one.

1. Face: just my head, facing forward and smiling, square, no text.
2. Body: full body from head to toe, standing and facing forward, portrait format, no text.
3 to 10. Eight square stickers with a thick white border. Theme: ${t || 'trips with friends'}. Scenes: arriving with a suitcase, taking a photo, looking at a map, eating something typical, asleep on the plane, raising a glass, celebrating with arms up, waving goodbye. On four of them add a short phrase in big colourful letters: "Off we go!", "Where are we?", "One more and we're off", "Shall we do it again?".

For all of them: PNG with a transparent background, no floor and no shadow, with the whole character inside the image. If you can't make it transparent, use a plain bright green background (#00FF00).`;
  return `Te adjunto una foto de mi cara y otra de cuerpo entero. Conviérteme en un personaje ilustrado tipo cómic que respete mis rasgos, mi pelo, mi tono de piel, mi complexión y mi ropa, para que se me reconozca.

Quiero 10 imágenes de ese mismo personaje, siempre con el mismo estilo. Hazlas de una en una: empieza por la 1 y espera a que te escriba «siguiente» antes de cada una.

1. Cara: solo la cabeza, de frente y sonriendo, en cuadrado y sin texto.
2. Cuerpo: de cuerpo entero, de la cabeza a los pies, de pie y de frente, en vertical y sin texto.
3 a 10. Ocho pegatinas cuadradas con borde blanco grueso. Tema: ${t || 'viajes con amigos'}. Escenas: llegando con la maleta, haciendo una foto, mirando un mapa, comiendo algo típico, dormido en el avión, brindando, celebrando con los brazos en alto y despidiéndose. En cuatro de ellas pon una frase corta en letras grandes de colores: «¡Nos vamos!», «¿Dónde estamos?», «Una más y nos vamos» y «¿Repetimos?».

Para todas: PNG con fondo transparente, sin suelo ni sombras y con el personaje entero dentro de la imagen. Si no puedes hacerlo transparente, usa un fondo liso verde (#00FF00).`;
}

/* ---------- avatar y pegatinas ---------- */
const hueco = (k, nombre, a) => `<div class="av-s"><div class="av-i av-${k}">${a ? `<img data-mi="${esc(a)}" alt="${nombre}">` : `<svg viewBox="0 0 ${k === 'cara' ? '24 24' : '24 48'}" aria-hidden="true">${k === 'cara' ? '<circle cx="12" cy="9" r="4.2"/><path d="M4 21c.6-4.4 3.7-6.5 8-6.500s7.4 2.1 8 6.5"/>' : '<circle cx="12" cy="8" r="4"/><path d="M7 28V17.500c0-2 1.5-3.5 5-3.500s5 1.5 5 3.500V28M9 26v17M15 26v17M12 29v14"/>'}</svg>`}</div>
<label class="btn alt sm up">${a ? 'Cambiar' : 'Subir'} ${nombre.toLowerCase()}<input type="file" accept="image/*" data-av="${k}"></label>${a ? `<button type="button" class="txt" data-avx="${k}" aria-label="Quitar ${nombre.toLowerCase()}">Quitar</button>` : ''}</div>`;
export function avatarHTML(p, st, folders, lang, tema) {
  if (st !== 'ok') return `<section id="p-avatar"><h3>Tu avatar</h3>${aviso(st)}</section>`;
  const L = p.pegatinas || [], algo = p.cara || p.cuerpo || L.length;
  return `<section id="p-avatar"><h3>Tu avatar</h3><p class="hint">Tu cara sale arriba en la página principal. Todo se guarda cifrado y solo lo ves tú, hasta que lo pongas en una carpeta.</p>
<div class="av">${hueco('cara', 'Cara', p.cara)}${hueco('cuerpo', 'Cuerpo', p.cuerpo)}</div>
<h4>Tus pegatinas</h4>${L.length ? `<ul class="pgs">${L.map((a, i) => `<li><img data-mi="${esc(a)}" alt="Pegatina ${i + 1}"><button type="button" class="ibt" data-pgx="${esc(a)}" aria-label="Borrar pegatina ${i + 1}">×</button></li>`).join('')}</ul>` : '<p class="hint">Aún no tienes pegatinas. Créalas con ChatGPT y súbelas aquí.</p>'}
<label class="btn alt up">Subir pegatinas<input type="file" accept="image/*" multiple data-pg></label>
<p class="err" id="avmsg" role="status"></p>
<details class="ia"${algo ? '' : ' open'}><summary>Crear mi avatar y mis pegatinas con ChatGPT</summary>
<ol><li>Copia el texto y pégalo en ChatGPT con una foto de tu cara y otra de cuerpo entero.</li><li>Escribe «siguiente» para que te haga cada imagen, y guárdalas en tu dispositivo.</li><li>Vuelve aquí y súbelas: la 1 en Cara, la 2 en Cuerpo y el resto en Pegatinas.</li></ol>
<label class="f">Tema de las pegatinas<small>Opcional. Por ejemplo, playa, esquí o Japón.</small><input type="text" id="iatema" maxlength="80" autocomplete="off" value="${esc(tema)}"></label>
<textarea id="iatxt" readonly rows="9" data-noi18n aria-label="${lang === 'en' ? 'Text for ChatGPT' : 'Texto para ChatGPT'}">${esc(textoIA(tema, lang))}</textarea>
<div class="row"><button type="button" class="btn" data-iacopy>Copiar texto</button><a class="btn alt" href="https://chatgpt.com/" target="_blank" rel="noopener">Abrir ChatGPT</a></div>
<p class="hint">Las fotos que subas a ChatGPT las trata OpenAI, no Wayfold.</p></details>
${algo && folders.length ? `<form id="avfo"><h4>Usar en una carpeta</h4><p class="hint">Copia tu cara, tu cuerpo y tus pegatinas a la carpeta, y los verán sus miembros. Si ya tenías cara o cuerpo allí, se cambian por estos. Las pegatinas se añaden a cada viaje desde sus Ajustes.</p>
<label class="f">Carpeta<select name="fid">${folders.map(f => `<option value="${esc(f.id)}" data-noi18n>${esc(f.name)}</option>`).join('')}</select></label><div class="row"><button type="submit" class="btn alt">Poner en la carpeta</button></div><p class="err" id="avfomsg" role="status"></p></form>` : ''}</section>`;
}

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
  if (alfa) x.putImageData(d, 0, 0);
  const blob = await new Promise(r => alfa ? c.toBlob(r, 'image/png') : c.toBlob(r, 'image/jpeg', .88));
  if (!blob) throw new Error(malo);
  return blob;
}
/* Cambia los píxeles en el sitio. Devuelve si la imagen tiene transparencia.
   soloVerde: en la cara solo se quita el verde, para no recortar un selfi delante de una pared lisa. */
export function quitarFondo({ data: p, width: w, height: h }, soloVerde) {
  for (let i = 3; i < p.length; i += 4) if (p[i] < 250) return true;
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
