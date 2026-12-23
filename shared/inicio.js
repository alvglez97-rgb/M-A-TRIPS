/* Portal de entrada de Wayfold, después de iniciar sesión.
   Las seis tarjetas comparten plantilla. Solo Travel tiene enlace. Las otras cinco son fijas: no tienen
   ruta, ni datos, ni llamadas al servidor, y llevarán su propia frase cuando se desarrollen. Que una
   tarjeta se vea aquí no da permiso para entrar: eso lo decide el servidor (supabase/secciones.sql,
   cerrado por defecto). */
const SOON = [['plans', 'Plans'], ['dining', 'Dining'], ['directory', 'Directory'], ['community', 'Community'], ['talks', 'Talks']];
const D = 'shared/inicio/';
// En el móvil las tarjetas van de dos en dos y usan el mismo logo con el símbolo encima del nombre (-m.svg)
const logo = (k, name) => `<h2><picture><source media="(max-width:699px)" srcset="${D}${k}-m.svg" width="406" height="176"><img src="${D}${k}.svg" alt="Wayfold ${name}" width="550" height="100"></picture></h2>`;
// Firma permanente de Wayfold: portal, pie de página e invitaciones. Siempre en inglés.
export const FIRMA = 'Good things happen within the Fold.';
// Título y frase del portal: una bienvenida al estrenar el usuario y otra en las siguientes visitas
export const saludo = (name, primero) => primero
  ? { titulo: 'Welcome to the Fold.', frase: name ? name + ', esto es solo el principio.' : 'Esto es solo el principio.' }
  : { titulo: name ? `Welcome back, ${name}.` : 'Welcome back.', frase: FIRMA };
export function initials(name) {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean), first = s => [...s][0] || '';
  return (w.length > 1 ? first(w[0]) + first(w[w.length - 1]) : first(w[0] || '')).toUpperCase();
}
export const inicioHTML = () => `<div class="inicio" id="inicio">
<h1 id="iniT" data-noi18n lang="en"></h1>
<p class="cl-hi" id="iniHi"></p>
<div class="cl-grid">
<a class="cl-card cl-travel" href="#travel">${logo('travel', 'Travel')}<div class="cl-foto"><picture><source type="image/webp" srcset="${D}costa-1600.webp 1600w, ${D}costa.webp 2172w" sizes="850px"><img class="cl-pic" src="${D}costa.jpg" alt="" width="2172" height="724" decoding="async" fetchpriority="high"></picture>
 <p>¿Y si este año sí hacemos ese viaje?</p>
 <span class="cl-go"><span>Entrar en Travel</span><svg viewBox="0 0 16 12" width="16" height="12" aria-hidden="true"><path d="M0 6H14M8 0L14 6 8 12"/></svg></span></div></a>
<ul>
${SOON.map(([k, name]) => `<li><div class="cl-card cl-${k}">${logo(k, name)}<div class="cl-foto"><img class="cl-pic" src="${D}${k}.webp" alt="" width="1536" height="1024" loading="lazy" decoding="async">
 <p class="cl-st"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><rect x="4" y="9" width="12" height="9" rx="2"/><path d="M6 9V6a4 4 0 0 1 8 0v3"/></svg><span>En desarrollo</span></p></div></div></li>`).join('\n')}
</ul>
</div>
<p class="cl-ft" data-noi18n lang="en">${FIRMA}</p>
</div>`;
/* Cada foto aparece con un fundido cuando termina de cargar */
export const fotos = root => root.querySelectorAll('.cl-pic').forEach(i => {
  const on = () => i.classList.add('on');
  if (i.complete && i.naturalWidth) on(); else i.addEventListener('load', on, { once: true });
});
