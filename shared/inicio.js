/* Portal de entrada de Wayfold, después de iniciar sesión.
   Solo Travel tiene enlace. Las otras cuatro fichas son texto fijo: no tienen ruta, ni datos, ni llamadas
   al servidor. Que una ficha se vea aquí no da permiso para entrar: eso lo decide el servidor
   (supabase/secciones.sql, cerrado por defecto). */
const SOON = [
  ['plans', 'Plans', 'Planes en Madrid para compartir.'],
  ['dining', 'Dining', 'Restaurantes que merecen una visita.'],
  ['directory', 'Directory', 'Profesionales de confianza.'],
  ['community', 'Community', 'Grupos y encuentros entre miembros.']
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
 <img class="cl-ic" src="${D}travel.svg" alt="" width="120" height="96">
 <h2 data-noi18n>Travel</h2>
 <p>Tus viajes, del mapa al recuerdo.</p>
 <span class="cl-go"><span>Entrar en Travel</span><svg viewBox="0 0 16 12" width="16" height="12" aria-hidden="true"><path d="M0 6H14M8 0L14 6 8 12"/></svg></span>
</a>
<h2 class="cl-soon">Próximamente</h2>
<ul class="cl-grid">${SOON.map(([k, name, text]) => `<li><span class="cl-tapa cl-${k}"><img src="${D}${k}.svg" alt="" width="120" height="96"></span><h3 data-noi18n>${name}</h3><p>${text}</p><p class="cl-st"><img src="${D}lock.svg" alt="" width="17" height="17"><span>En desarrollo</span></p></li>`).join('')}</ul>
<p class="cl-ft" data-noi18n lang="en">Life, in good company.</p>
</div>`;
