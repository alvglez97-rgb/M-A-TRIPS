/* Portal de entrada de Wayfold, después de iniciar sesión.
   Solo Travel tiene enlace. Las otras cinco fichas son texto fijo: no tienen ruta, ni datos, ni llamadas
   al servidor. Que una ficha se vea aquí no da permiso para entrar: eso lo decide el servidor
   (supabase/secciones.sql, cerrado por defecto). */
const SOON = [
  ['plans', 'Plans', 'Planes en Madrid para compartir.'],
  ['dining', 'Dining', 'Restaurantes que merecen una visita.'],
  ['directory', 'Directory', 'Profesionales de confianza.'],
  ['community', 'Community', 'Grupos y encuentros entre miembros.'],
  ['talks', 'Talks', 'Charlas y conversaciones con invitados.']
];
const D = 'shared/inicio/';
export const saludo = name => name ? name + ', ¿cuál es tu próximo destino?' : '¿Cuál es tu próximo destino?';
export function initials(name) {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean), first = s => [...s][0] || '';
  return (w.length > 1 ? first(w[0]) + first(w[w.length - 1]) : first(w[0] || '')).toUpperCase();
}
export const inicioHTML = () => `<div class="inicio" id="inicio">
<h1 data-noi18n lang="en">Welcome to the Fold.</h1>
<p class="cl-hi" id="iniHi"></p>
<a class="cl-travel" href="#travel">
 <picture><source type="image/webp" srcset="${D}costa-1600.webp 1600w, ${D}costa.webp 2172w" sizes="(max-width:767px) 760px, (max-width:1240px) 940px, 1110px"><img class="cl-pic" src="${D}costa.jpg" alt="" width="2172" height="724" decoding="async" fetchpriority="high"></picture>
 <h2><img class="cl-logo" src="${D}travel.svg" alt="Wayfold Travel" width="680" height="132"></h2>
 <p>Tus viajes, del mapa al recuerdo.</p>
 <span class="cl-go"><span>Entrar en Travel</span><svg viewBox="0 0 16 12" width="16" height="12" aria-hidden="true"><path d="M0 6H14M8 0L14 6 8 12"/></svg></span>
</a>
<h2 class="cl-soon">Próximamente</h2>
<ul class="cl-grid">${SOON.map(([k, name, text]) => `<li class="cl-${k}"><picture><source type="image/webp" srcset="${D}${k}.webp"><img class="cl-pic" src="${D}${k}.jpg" alt="" width="1024" height="600" loading="lazy" decoding="async"></picture><h3><img class="cl-logo" src="${D}${k}.svg" alt="Wayfold ${name}" width="680" height="132"></h3><p>${text}</p><p class="cl-st"><svg viewBox="0 0 36 36" width="17" height="17" aria-hidden="true"><path d="M11 15V11A7 7 0 0 1 25 11V15M10 15H26Q29 15 29 18V28Q29 31 26 31H10Q7 31 7 28V18Q7 15 10 15ZM18 21V25"/></svg><span>En desarrollo</span></p></li>`).join('')}</ul>
<details class="cl-cr" data-noi18n><summary>Fotos</summary><p>Fotos con licencia <a href="https://creativecommons.org/licenses/by/2.0/" rel="license noopener">CC BY 2.0</a>, recortadas, tintadas y, en Talks, volteada: <a href="https://www.flickr.com/photos/130517132@N06/16499080702" rel="noopener">Ángela Ojeda Heyper</a> (Plans), <a href="https://www.flickr.com/photos/67555847@N06/18882150393" rel="noopener">KCBalletMedia</a> (Dining), <a href="https://www.flickr.com/photos/pasa/11348348954" rel="noopener">Paul Sableman</a> (Directory), <a href="https://www.flickr.com/photos/miamism/8033821772" rel="noopener">Ines Hegedus-Garcia</a> (Community) y <a href="https://www.flickr.com/photos/thegrid-ch/4900485245" rel="noopener">Marcel Grieder</a> (Talks).</p></details>
<p class="cl-ft" data-noi18n lang="en">Life, in good company.</p>
</div>`;
