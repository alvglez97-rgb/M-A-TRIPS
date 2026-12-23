/* Wayfold · idioma. Español por defecto; en inglés traduce los textos de la interfaz al vuelo.
   Los textos que escribe cada uno (nombres de viajes, planes, notas) no se tocan. */
(function () {
  var K = 'wf.lang';
  function lang() { try { var v = localStorage.getItem(K); if (v === 'es' || v === 'en') return v } catch (e) {} return /^(es|ca|gl|eu)\b/i.test(navigator.language || 'es') ? 'es' : 'en' }
  var D = {}, R = [];
  function t(s) {
    if (s == null) return s; var str = String(s), k = str.trim(); if (!k || lang() !== 'en') return str;
    var out = Object.prototype.hasOwnProperty.call(D, k) ? D[k] : null;
    if (out == null) for (var i = 0; i < R.length; i++) { if (R[i][0].test(k)) { out = k.replace(R[i][0], R[i][1]); break } }
    return out == null ? str : str.replace(k, out);
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1 };
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { var p = root.parentNode; if (p && !SKIP[p.nodeName] && !(p.closest && p.closest('[data-noi18n],[contenteditable]'))) { var n = t(root.data); if (n !== root.data) root.data = n } return }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (root.hasAttribute('data-noi18n')) return; if (SKIP[root.nodeName] && root.nodeName !== 'TEXTAREA') return; for (var a = 0; a < ATTRS.length; a++) { var v = root.getAttribute(ATTRS[a]); if (v) { var nv = t(v); if (nv !== v) root.setAttribute(ATTRS[a], nv) } } if (root.nodeName === 'TEXTAREA') return; if ((root.nodeName === 'INPUT') && (root.type === 'submit' || root.type === 'button') && root.value) { var bv = t(root.value); if (bv !== root.value) root.value = bv } }
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  function start() {
    if (lang() !== 'en') return;
    document.documentElement.lang = 'en';
    walk(document.body); if (document.title) document.title = t(document.title);
    new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m.type === 'characterData') walk(m.target); else if (m.type === 'attributes') walk(m.target); else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]) } })
      .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function set(l) { try { localStorage.setItem(K, l) } catch (e) {} location.reload() }
  window.WFI18N = { lang: lang, set: set, t: t, add: function (d, r) { for (var k in d) D[k] = d[k]; if (r) R = R.concat(r) }, start: function () { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start() } };
})();
/* ---------- textos en inglés ---------- */
window.WFI18N.add({
/* portal */
/* portal: carpetas, mapa y perfil */
'Tu nombre':'Your name','Es como sales en los viajes y en las cuentas de todas tus carpetas. Para entrar sigues usando tu usuario':'This is how you appear in trips and shared expenses in all your folders. To sign in you still use your username',', que no se puede cambiar porque con él se cifran tus datos.':', which cannot be changed because your data is encrypted with it.',
'Cambiar la contraseña':'Change password','Cambiar contraseña':'Change password','Cambiando…':'Changing…','Contraseña actual':'Current password','Al menos 10 caracteres. Una frase corta es fácil de recordar.':'At least 10 characters. A short phrase is easy to remember.','Repítela':'Repeat it','La contraseña actual no es correcta.':'The current password is not correct.','Las contraseñas nuevas no coinciden.':'The new passwords do not match.','Contraseña cambiada. Tu llave de repuesto sigue valiendo.':'Password changed. Your spare key still works.',
'Llave de repuesto':'Spare key','Tu llave de repuesto':'Your spare key','Crear mi llave de repuesto':'Create my spare key','Crear una nueva':'Create a new one','Tus viajes van cifrados con tu contraseña: ni nosotros podemos leerlos ni recuperarla. Por eso existe la llave de repuesto, un código que guardas tú (en Notas o en el llavero del iPhone). Si un día olvidas la contraseña, con ese código pones otra nueva y no pierdes nada.':'Your trips are encrypted with your password: not even we can read them or recover it. That is why there is a spare key, a code that you keep (in Notes or in your phone keychain). If you ever forget your password, that code lets you set a new one without losing anything.',
'Preferencias':'Preferences','Abrir «Ahora» solo al entrar durante un viaje':'Open “Now” automatically during a trip','Animaciones y transiciones':'Animations and transitions',
'Crear usuario':'Create account','Volver a Wayfold':'Back to Wayfold','Volver al inicio':'Back to home','Inicio':'Home','Mi cuenta':'My account','Elige cómo empezar':'Choose where to start','¿Quién se apunta?':'Who’s in?','¿Y si este año sí hacemos ese viaje?':'What if we finally take that trip this year?','Entrar en Travel':'Enter Travel','En desarrollo':'In development','Portada':'Cover','Eliminar para siempre':'Delete for ever','Eliminar carpeta':'Delete folder','Quitar de mis carpetas':'Remove from my folders','Saliendo…':'Leaving…','Principal':'Main','Menú':'Menu','Carpetas':'Folders','Mapa':'Map','Perfil':'Profile','Mis carpetas':'My folders','Crear carpeta':'Create folder','Nueva carpeta':'New folder','Editar carpeta':'Edit folder','Volver a Mis carpetas':'Back to My folders',
'Todavía no tienes carpetas. Crea una para cada grupo con el que viajas.':'You have no folders yet. Create one for each group you travel with.','Crear mi primera carpeta':'Create my first folder',
'Nombre de la carpeta':'Folder name','Color de portada':'Cover colour','Petróleo':'Petrol','Terracota':'Terracotta','Oliva':'Olive','Azul':'Blue','Ciruela':'Plum','Arena':'Sand',
'Subir una foto':'Upload a photo','Cambiar la foto':'Change the photo','Quitar la foto':'Remove the photo','Preparando la foto…':'Preparing the photo…','Subiendo la foto…':'Uploading the photo…','Guardar cambios':'Save changes',
'Escribe un nombre para la carpeta.':'Enter a name for the folder.','La carpeta ya está creada, pero no se ha podido guardar la foto. Prueba otra vez o quita la foto.':'The folder has been created, but the photo could not be saved. Try again or remove the photo.','Sin conexión. Vuelve a intentarlo cuando tengas red.':'You are offline. Try again when you have a connection.',
'Elige un archivo de imagen.':'Choose an image file.','La foto pesa demasiado. El máximo son 25 MB.':'The photo is too large. The limit is 25 MB.','No se puede abrir esta foto. Prueba con un JPG o un PNG.':'This photo cannot be opened. Try a JPG or a PNG.',
'Cargando tus viajes…':'Loading your trips…','Mapa de tus viajes':'Map of your trips','Sin ubicación en el mapa':'No location on the map','Cuando crees viajes en tus carpetas, los verás aquí.':'When you create trips in your folders, you will see them here.','Ver mis carpetas':'See my folders','No se han podido cargar todos los viajes. Vuelve a intentarlo en un momento.':'Not all trips could be loaded. Try again in a moment.','Acercar':'Zoom in','Alejar':'Zoom out',
'Una por grupo de viaje, con su nombre y su portada. Invita a quien viaja contigo con un enlace.':'One per travel group, with its own name and cover. Invite your travel mates with a link.','Privacidad':'Privacy','✓ Llave creada':'✓ Key created',
'Portada cambiada.':'Cover changed.','Foto de portada guardada.':'Cover photo saved.',
'Wayfold, inicio':'Wayfold, home',
'Cada grupo de viaje tiene su carpeta: calendario día a día, vuelos, hoteles, mapa, restaurantes y álbum. Entra con tu usuario y verás las tuyas.':'Each travel group gets its own folder: day-by-day calendar, flights, hotels, map, restaurants and album. Sign in to see yours.',
'Entra en Wayfold':'Sign in to Wayfold','Con tu usuario verás tus carpetas de viaje.':'Sign in to see your travel folders.','Usuario':'Username','Contraseña':'Password','Entrar':'Sign in','Entrando…':'Signing in…',
'¿Aún no tienes usuario?':'No account yet?','Créalo aquí':'Create one here','¿Olvidaste la contraseña?':'Forgot your password?','Cómo funciona':'How it works',
'Crea tu usuario':'Create your account','Eliges nombre de usuario y contraseña. Nadie más ve tu contraseña, tampoco quien gestiona Wayfold.':'Pick a username and password. Nobody else sees your password, not even whoever runs Wayfold.',
'Crea tus carpetas':'Create your folders','Una por grupo de viaje, con su nombre y su color. Invita a quien viaja contigo con un enlace.':'One per travel group, with its own name and colour. Invite your travel mates with a link.',
'Diseña tus viajes':'Design your trips','Calendario, vuelos, hoteles, mapa y álbum. Funciona sin conexión y todo va cifrado.':'Calendar, flights, hotels, map and album. Works offline and everything is encrypted.',
'Privacidad':'Privacy','English':'Español',
'Recupera tu cuenta':'Recover your account','Con el código de recuperación que guardaste al crear tu usuario puedes poner una contraseña nueva. No se pierde nada.':'With the recovery code you saved when you created your account you can set a new password. Nothing is lost.',
'Código de recuperación':'Recovery code','Contraseña nueva':'New password','Poner contraseña nueva':'Set new password','Comprobando…':'Checking…','← Volver a entrar':'← Back to sign in',
'Hola':'Hello','Estas son tus carpetas.':'These are your folders.','Crea tu primera carpeta para empezar a diseñar viajes.':'Create your first folder to start designing trips.','Tu cuenta':'Your account','Cerrar sesión':'Sign out',
'+ Nueva carpeta':'+ New folder','Ponle nombre y color, y añade a quien viaja contigo.':'Give it a name and colour, and add your travel mates.','Nueva carpeta':'New folder','Nombre':'Name',
'Si termina en «TRIPS», el icono queda como el de M&A: por ejemplo «VX TRIPS».':'If it ends in “TRIPS”, the icon splits it nicely: for example “VX TRIPS”.','Color':'Colour',
'naranja':'orange','azul':'blue','verde':'green','morado':'purple','rojo':'red','noche':'night','Cancelar':'Cancel','Crear carpeta':'Create folder','Creando…':'Creating…',
'Miembros':'Members','El alias es el nombre que sale en los viajes. Tócalo para cambiarlo.':'The alias is the name shown in trips. Tap it to change it.',
'Invitar con un enlace':'Invite with a link','Quien lo abra entra en la carpeta (si no tiene usuario, se lo crea en un momento). Caduca en 14 días.':'Whoever opens it joins the folder (if they have no account, they can create one in a moment). It expires in 14 days.',
'Crear enlace de invitación':'Create invite link','Enlace':'Link','Anular':'Revoke','O añadir por nombre de usuario':'Or add by username','Nombre de usuario':'Username',
'La persona tiene que haberse creado antes su usuario en Wayfold.':'The person must already have a Wayfold account.','Alias en los viajes':'Alias in trips','Opcional. Por ejemplo «Mery» para el usuario «maria97».':'Optional. For example “Mery” for the username “maria97”.',
'Añadir':'Add','Añadiendo…':'Adding…','Quitar':'Remove','Toca otra vez para quitar':'Tap again to remove','Quitando…':'Removing…','sin usuario':'no account','Guardando…':'Saving…','Alias guardado.':'Alias saved.',
'Usuario:':'Username:','Ya tienes uno. Si lo has perdido, crea otro: el anterior deja de valer.':'You already have one. If you lost it, create another: the old one stops working.',
'Aún no tienes. Sin él, si olvidas la contraseña perderías tus viajes.':'You don’t have one yet. Without it, forgetting your password would mean losing your trips.',
'Crear uno nuevo':'Create a new one','Crear código':'Create code','Idioma':'Language','Español':'Español','Qué guardamos y cómo:':'What we store and how:','política de privacidad':'privacy policy',
'Borrar mi cuenta':'Delete my account','Se borran tu usuario, las carpetas que creaste con todos sus viajes y fotos, y sales de las carpetas de otros. No se puede deshacer.':'This deletes your account and the folders you created with all their trips and photos, and removes you from other people’s folders. It can’t be undone.',
'Escribe tu nombre de usuario para confirmar':'Type your username to confirm','Borrar mi cuenta para siempre':'Delete my account forever','Escribe tu nombre de usuario exactamente para confirmar.':'Type your username exactly to confirm.',
'Para crearlo, escribe tu contraseña actual.':'To create it, enter your current password.','Ahora no':'Not now','Contraseña cambiada':'Password changed',
'Ya puedes entrar con tu contraseña nueva. Crea ahora un código nuevo por si vuelve a pasar.':'You can now sign in with your new password. Create a new code now in case it happens again.',
'Ya lo he guardado':'I’ve saved it','Guárdalo fuera de Wayfold: en tus notas, en una foto o en el gestor de contraseñas. Si olvidas la contraseña, con él entras sin perder nada. Si creas otro, este deja de valer.':'Keep it outside Wayfold: in your notes, a photo or your password manager. If you forget your password, it lets you in without losing anything. If you create another, this one stops working.',
'Crea tu código de recuperación.':'Create your recovery code.','Si olvidas la contraseña, es la única forma de no perder tus viajes.':'If you forget your password, it’s the only way not to lose your trips.','Crear ahora':'Create now',
'Sin conexión: ves la última copia guardada en este dispositivo.':'Offline: you’re seeing the last copy saved on this device.','Cargando tus carpetas…':'Loading your folders…','Entrando en la carpeta…':'Joining the folder…','Ver mis carpetas':'See my folders',
'Te han invitado a una carpeta. Entra con tu usuario o créate uno y entrarás en ella.':'You’ve been invited to a folder. Sign in or create an account and you’ll join it.',
'Tu cuenta y tus datos se han borrado. Gracias por usar Wayfold.':'Your account and data have been deleted. Thanks for using Wayfold.',
'Instala Wayfold':'Install Wayfold','para tenerla como una app y ver tus viajes sin conexión: toca':'to use it like an app and see your trips offline: tap','Compartir y luego «Añadir a pantalla de inicio».':'Share and then “Add to Home Screen”.','Compartir':'Share','Copiar':'Copy','Copiado':'Copied','Cerrar':'Close',
'Usuario o contraseña incorrectos.':'Wrong username or password.','Ese usuario ya existe. Elige otro nombre.':'That username is taken. Pick another one.','El usuario necesita al menos 3 letras.':'The username needs at least 3 letters.',
'La contraseña no es correcta.':'The password is not correct.','El código no es correcto.':'The code is not correct.','Ese usuario no existe o no tiene código de recuperación.':'That user doesn’t exist or has no recovery code.',
'La invitación ha caducado o ya no existe. Pide otra a quien te la mandó.':'The invitation has expired or no longer exists. Ask whoever sent it for a new one.','El enlace está incompleto. Ábrelo entero, tal y como te lo mandaron.':'The link is incomplete. Open it in full, exactly as it was sent to you.',
'Este enlace ya no está disponible.':'This link is no longer available.','Falta un ajuste en la base de datos (fix-2.sql).':'A database update is missing (fix-2.sql).','Wayfold se está conectando a su base de datos. Vuelve en un rato.':'Wayfold is connecting to its database. Come back in a while.',
/* crear */
'← Wayfold':'← Wayfold','Nuevo usuario':'New account','Crea tu':'Create your','usuario.':'account.','Elige tu nombre de usuario y una contraseña. Tu contraseña no sale de este dispositivo: nadie más la ve, tampoco quien gestiona Wayfold.':'Choose a username and a password. Your password never leaves this device: nobody else sees it, not even whoever runs Wayfold.',
'Por ejemplo tu nombre. Da igual mayúsculas o minúsculas.':'For example your name. Upper or lower case doesn’t matter.','Al menos 10 caracteres. Mejor una frase que recuerdes.':'At least 10 characters. A phrase you remember works best.','Repite la contraseña':'Repeat the password',
'He leído la':'I have read the','Crear mi usuario':'Create my account','Creando tu usuario…':'Creating your account…','Preparando tu código…':'Preparing your code…','Las dos contraseñas no coinciden.':'The two passwords don’t match.',
'Tu código de recuperación':'Your recovery code','Tus viajes van cifrados con tu contraseña. Si un día la olvidas, este código es la única forma de entrar y no perder nada. Guárdalo fuera de Wayfold: en tus notas, en una foto o en el gestor de contraseñas.':'Your trips are encrypted with your password. If you ever forget it, this code is the only way in without losing anything. Keep it outside Wayfold: in your notes, a photo or your password manager.',
'Descargar':'Download','Lo he guardado en un sitio seguro.':'I’ve saved it somewhere safe.','Entrar en Wayfold':'Go to Wayfold','Crear tu usuario · Wayfold':'Create your account · Wayfold',
'Este navegador no puede crear usuarios. Prueba con Safari o Chrome actualizados.':'This browser can’t create accounts. Try an up-to-date Safari or Chrome.',
/* privacidad */
'Tu':'Your','privacidad.':'privacy.','Privacidad · Wayfold':'Privacy · Wayfold','Qué guarda Wayfold, cómo lo protege y qué puedes hacer con tus datos. Última actualización: diciembre de 2026.':'What Wayfold stores, how it protects it and what you can do with your data. Last updated: December 2026.',
'En corto:':'In short:','todo lo que escribes y subes en Wayfold se cifra en tu propio dispositivo antes de guardarse. El servidor solo guarda datos ilegibles, con una excepción: tu correo, que hace falta leer para escribirte. Ni quien gestiona Wayfold ni nadie fuera de tus carpetas puede leer tus viajes, tus documentos o tus fotos.':'everything you write and upload in Wayfold is encrypted on your own device before it is saved. The server only stores unreadable data, with one exception: your email, which has to be readable so we can write to you. Neither whoever runs Wayfold nor anyone outside your folders can read your trips, documents or photos.',
'Qué datos guardamos':'What data we store','Quién es responsable':'Who is responsible','Responsable de los datos: Alvaro González. Para cualquier duda o para ejercer tus derechos, escribe a':'Data controller: Alvaro González. For any question or to exercise your rights, write to','Tu usuario:':'Your account:','una huella de tu nombre de usuario (no el nombre en sí) y tu llave pública. Tu contraseña nunca sale de tu dispositivo; al servidor solo llega una clave derivada de ella.':'a fingerprint of your username (not the name itself) and your public key. Your password never leaves your device; the server only receives a key derived from it.',
'Tu llave privada, cifrada':'Your private key, encrypted','con tu contraseña y, si lo creas, también con tu código de recuperación. Sin uno de los dos no sirve de nada.':'with your password and, if you create one, also with your recovery code. Without one of them it is useless.',
'Tus carpetas, viajes, documentos y fotos':'Your folders, trips, documents and photos',', cifrados con la clave de cada carpeta. Esa clave solo la tienen los miembros de la carpeta.':', encrypted with each folder’s key. Only the folder’s members have that key.',
'Datos técnicos mínimos':'Minimal technical data','que necesita el servicio para funcionar, como la fecha en que se guardó cada cambio.':'the service needs to work, such as when each change was saved.',
'No usamos cookies de publicidad ni herramientas de seguimiento, y no vendemos ni cedemos datos a nadie.':'We use no advertising cookies or tracking tools, and we don’t sell or hand data to anyone.','Para qué los usamos':'What we use it for',
'Solo para que puedas usar Wayfold: entrar con tu usuario, guardar tus viajes y compartirlos con quien tú elijas. La base legal es que nos pides el servicio al crear tu usuario.':'Only so you can use Wayfold: sign in, save your trips and share them with whoever you choose. The legal basis is that you ask us for the service when you create your account.',
'Con quién se comparten':'Who it is shared with','Miembros de tus carpetas:':'Members of your folders:','ven lo que hay dentro de esas carpetas, y nada más.':'they see what’s inside those folders, and nothing else.','Enlaces de solo lectura:':'Read-only links:',
'si creas uno, quien tenga el enlace ve una copia del plan del viaje, sin localizadores, cuentas, documentos ni fotos. Puedes desactivarlo cuando quieras.':'if you create one, anyone with the link sees a copy of the trip plan, without booking codes, expenses, documents or photos. You can turn it off whenever you like.',
'Proveedores técnicos:':'Technical providers:','Supabase guarda los datos cifrados y tu correo, y GitHub Pages sirve la web. Para el tiempo y las fotos automáticas, tu navegador consulta Open-Meteo y Wikipedia con el nombre del lugar, sin datos tuyos.':'Supabase stores the encrypted data and your email, and GitHub Pages serves the website. For weather and automatic photos, your browser asks Open-Meteo and Wikipedia using the place name, without any of your data.',
'Cuánto tiempo':'How long','Mientras tengas tu usuario. Si borras un viaje o una carpeta, se borra del servidor. Si borras tu cuenta, se borra todo lo tuyo.':'As long as you keep your account. If you delete a trip or a folder, it is deleted from the server. If you delete your account, everything of yours is deleted.',
'Tus derechos':'Your rights','Puedes ver y cambiar tus datos dentro de la web en cualquier momento, y':'You can see and change your data in the website at any time, and','borrar tu cuenta':'delete your account',
'desde «Tu cuenta», en la página principal: se borran tu usuario, las carpetas que creaste con todos sus viajes y fotos, y sales de las carpetas de otros. También tienes derecho a reclamar ante la Agencia Española de Protección de Datos (aepd.es).':'from “Your account” on the home page: your account and the folders you created, with all their trips and photos, are deleted, and you leave other people’s folders. You also have the right to complain to the Spanish Data Protection Agency (aepd.es).',
'Si olvidas la contraseña':'If you forget your password','Como todo va cifrado con ella, nadie puede recuperarla por ti. Por eso al crear tu usuario te damos un código de recuperación: guárdalo y podrás poner una contraseña nueva sin perder nada.':'Since everything is encrypted with it, nobody can recover it for you. That’s why we give you a recovery code when you create your account: keep it and you can set a new password without losing anything.',
/* carpeta: cabecera, historial, primer viaje */
'Nuevo viaje':'New trip','Nuevo':'New','Volver a Wayfold, el portal de carpetas':'Back to Wayfold, your folders','Ajustes de la carpeta':'Folder settings','Ajustes':'Settings','Cerrar sesión en este dispositivo':'Sign out on this device','Salir':'Sign out',
'Cargando tus viajes…':'Loading your trips…','Cargando fotos…':'Loading photos…','Vuestro primer viaje':'Your first trip','Crea el viaje':'Create the trip','con el destino y las fechas.':'with the destination and dates.','Añade las reservas':'Add your bookings',
': vuelos, alojamiento y restaurantes.':': flights, accommodation and restaurants.','Planea cada día':'Plan each day','y guarda los sitios que queréis ver.':'and save the places you want to see.','Crear mi primer viaje':'Create my first trip','Ver un viaje de ejemplo':'See an example trip',
'Próximo viaje':'Next trip','Abrir el viaje ›':'Open the trip ›','Historial':'History','Todos los viajes de la carpeta. Toca uno para abrirlo.':'All the trips in this folder. Tap one to open it.','+ Nuevo viaje':'+ New trip','Próximos':'Upcoming','Ya vividos':'Past trips',
'Duplicar este viaje':'Duplicate this trip','Borrar este viaje':'Delete this trip','¿Borrar?':'Delete?','Borrando…':'Deleting…','Duplicar':'Duplicate','Nueva fecha de ida':'New departure date',
'Se copia todo el plan (vuelos, alojamiento, planes y sitios) y se mueven las fechas. No se copian fotos, diario, localizadores ni números de reserva.':'The whole plan is copied (flights, accommodation, plans and places) and the dates are moved. Photos, diary, booking codes and reservation numbers are not copied.',
'Tres datos y listo. Luego lo completas: vuelos, alojamiento, planes y sitios.':'Three details and you’re done. Then fill it in: flights, accommodation, plans and places.','¿A dónde vais?':'Where are you going?','Desde':'From','Hasta':'To','¿Quién viaja?':'Who’s travelling?','Lema (opcional)':'Tagline (optional)','Crear viaje':'Create trip',
'Pasteis de nata y tranvías':'Pastéis de nata and trams','La vuelta no puede ser antes de la ida.':'The return can’t be before the departure.','Viaje creado. Empieza por los vuelos o el alojamiento en Reservas.':'Trip created. Start with flights or accommodation in Bookings.','Viaje duplicado con las fechas nuevas.':'Trip duplicated with the new dates.',
'Este es un viaje de ejemplo. Bórralo cuando quieras desde el historial.':'This is an example trip. Delete it from the history whenever you like.','Próximamente':'Coming up','Hoy':'Today','Mañana':'Tomorrow',
'El check-in online suele estar abierto: hazlo y guarda la tarjeta de embarque.':'Online check-in is usually open: do it and save your boarding pass.','Mañana a estas horas abre el check-in online (suele ser 24 h antes).':'Online check-in opens around this time tomorrow (usually 24 h before).','Llega al aeropuerto con tiempo.':'Get to the airport in good time.',
'La salida suele ser antes de las 11:00.':'Check-out is usually before 11:00.',
/* compartir y sin conexión */
'👪 Enlace para la familia':'👪 Family link','Enlace para la familia':'Family link','Crear enlace':'Create link','Dejar de compartir':'Stop sharing','Hecho':'Done','Se actualiza sola cuando cambiáis el viaje.':'It updates by itself when you change the trip.','Enlace desactivado: ya no se puede abrir.':'Link turned off: it can no longer be opened.',
'Quien tenga el enlace ve el plan día a día, los vuelos, el alojamiento y los sitios, sin poder cambiar nada y sin crearse una cuenta. No se ven localizadores, números de reserva, cuentas, documentos ni fotos.':'Anyone with the link sees the day-by-day plan, flights, accommodation and places, without being able to change anything and without an account. Booking codes, reservation numbers, expenses, documents and photos are not shown.',
'Sin conexión: ves la copia guardada en este dispositivo. Lo que cambies se enviará al volver la red.':'Offline: you’re seeing the copy saved on this device. Your changes will be sent when you’re back online.','Conexión recuperada: cambios enviados.':'Back online: changes sent.',
'Sin conexión: los ajustes se guardarán cuando vuelvas a tener red.':'Offline: settings will be saved when you’re back online.','Solo lectura':'Read only','Abriendo el viaje…':'Opening the trip…',
/* ajustes */
'Carpeta':'Folder','Frase de portada':'Cover phrase','Lo que planeamos, dónde dormimos y lo que recordamos.':'What we plan, where we sleep and what we remember.','Secciones':'Sections','Apaga lo que no uséis en esta carpeta; se puede volver a encender cuando queráis y no se borra nada.':'Turn off what you don’t use in this folder; you can turn it back on any time and nothing is deleted.',
'Presupuesto':'Budget','Lo previsto y lo pagado del viaje':'Planned and paid costs','Cuentas del grupo':'Group expenses','Quién pagó qué y quién debe a quién':'Who paid what and who owes whom','Tiempo y nieve':'Weather and snow','Previsión de cada día':'Daily forecast',
'Modo ahora':'Now mode','Pantalla rápida para durante el viaje':'Quick screen for during the trip','Documentos':'Documents','Pasaportes, billetes y reservas cifrados':'Encrypted passports, tickets and bookings','Preparativos':'Preparations','Pendientes y maleta':'To-dos and packing',
'Fotos':'Photos','Álbum del viaje':'Trip album','Historia y curiosidades':'History and trivia','Contactos':'Contacts','Fotos automáticas':'Automatic photos','Busca en Wikipedia la foto de cada sitio sin foto':'Finds a Wikipedia photo for each place without one','Pegatinas con frases':'Stickers with captions','Las caras con frases en cada sección':'Faces with captions in each section',
'Personajes':'Characters','Las caras que aparecen en las pegatinas con frases (los dos primeros). Sube una cara redonda y, si quieres, la ilustración de cuerpo entero.':'The faces shown in the captioned stickers (the first two). Upload a round face and, if you like, a full-body illustration.','+ Personaje':'+ Character','Cara':'Face','Cuerpo':'Body',
'Pegatinas':'Stickers','Mejor PNG con fondo transparente. Elige debajo de cada una en qué viaje sale; solo se reparte por ese viaje. Las caras de los personajes salen en todos.':'PNG with a transparent background works best. Under each one, choose which trip it appears in; it only appears in that trip. Character faces appear in all of them.','+ Subir pegatinas':'+ Upload stickers','Sin usar':'Unused',
'Guardado.':'Saved.','Color cambiado.':'Colour changed.','Nombre cambiado.':'Name changed.','Subiendo…':'Uploading…',
/* viaje */
'Empieza la cuenta atrás':'The countdown begins','Esta semana se hace la maleta':'Packing week','¡Mañana es el día!':'Tomorrow is the day!','¡Hoy empieza el viaje!':'The trip starts today!','Último día: aprovechadlo':'Last day: make it count','¡Qué viaje!':'What a trip!','Queda tiempo para soñarlo':'Plenty of time to dream','Hecho':'Done','✨ Ver el resumen':'✨ See the recap','¡Buen viaje!':'Bon voyage!','✨ Resumen del viaje':'✨ Trip recap','Ver resumen':'See recap','Días, kilómetros, cuentas y vuestros mejores momentos en un carrusel para Instagram.':'Days, kilometres, spending and your best moments in an Instagram carousel.','Ahora':'Now','Fotos':'Photos','Docs':'Docs','Plan y tiempo':'Plan & weather','Documentos':'Documents','Pasaportes y DNI':'Passports & IDs','Otros':'Other','Tu archivo está listo':'Your file is ready','Guardar o compartir':'Save or share','Descargar':'Download','Abrir':'Open','Estilo':'Style','Automático':'Automatic','Tropical':'Tropical','Nieve y montaña':'Snow & mountains','Japón':'Japan','Ciudad':'City','📱 Stories para Instagram':'📱 Instagram Stories','Compartir':'Share','Cerrar':'Close','Una imagen vertical por día, con el estilo del álbum. Toca «Compartir» y elige Instagram → Historia.':'One vertical image per day, in your album style. Tap “Share” and choose Instagram → Story.','Plan':'Plan','Reservas':'Bookings','Lugares':'Places','Cuentas':'Expenses','Info':'Info','Secciones del viaje':'Trip sections','Editar datos del viaje':'Edit trip details','días para salir':'days to go','día para salir':'day to go','Índice':'Contents','⚡ Ahora':'⚡ Now','Resumen':'Summary','Tiempo':'Weather','Mapa':'Map',
'Hoteles':'Hotels','Vuelos':'Flights','Restaurantes':'Restaurants','Historia':'History','Info práctica':'Practical info','Consejos':'Tips','Descargar PDF':'Download PDF','Lo próximo':'Next up','Primer plan':'First plan','📅 Sincronizar con Calendario':'📅 Sync with Calendar',
'Previsión día a día donde dormís cada noche. Se actualiza sola cada hora; los días aparecen unas dos semanas antes.':'Day-by-day forecast where you sleep each night. Updates hourly; days appear about two weeks ahead.','⚡ Modo ahora':'⚡ Now mode','Aún sin previsión':'No forecast yet','Datos:':'Data:',
'Día a día':'Day by day','Toca cualquier plan para editarlo. Lo marcado como sugerencia es una propuesta, no una reserva.':'Tap any plan to edit it. Anything marked as suggestion is an idea, not a booking.','Vuelta':'Return','pendiente':'pending','Ver en Google Maps ›':'See on Google Maps ›','Cómo llegar ›':'Directions ›',
'✍️ Diario del día (para escribir durante el viaje)':'✍️ Daily diary (to write during the trip)','Qué ha pasado hoy, lo mejor del día…':'What happened today, the best bit…','+ Añadir plan':'+ Add plan','Lo que vamos a ver':'What we’ll see','Toca un sitio para editarlo o ponerle vuestra propia foto.':'Tap a place to edit it or add your own photo.',
'+ Lugar':'+ Place','+ Vuelo':'+ Flight','Localizador':'Booking code','Alojamiento':'Accommodation','+ Hotel':'+ Hotel','noches':'nights','noche':'night','Mapa del viaje':'Trip map','Naranja: lugares, azul: hoteles, rosa: restaurantes. La línea discontinua sigue el orden de los lugares.':'Orange: places, blue: hotels, pink: restaurants. The dashed line follows the order of the places.',
'Ruta completa en Google Maps ›':'Full route on Google Maps ›','otro':'other','pueblo':'town','naturaleza':'nature','playa':'beach','aeropuerto':'airport','Fechas clave':'Key dates','Reservas y recomendaciones. Pon fecha y hora para que aparezcan en el calendario.':'Bookings and recommendations. Add a date and time so they show in the calendar.','+ Restaurante':'+ Restaurant',
'Lo que queda por hacer antes de salir y qué meter en la maleta. Marcad lo que ya esté.':'What’s left to do before leaving and what to pack. Tick what’s done.','Pendientes':'To-dos','Nueva tarea':'New task','Todo el viaje':'Whole trip','Añadir a la maleta':'Add to packing list','Maleta':'Packing','Grupo':'Group',
'Pasaportes, carnets, billetes y reservas. Van cifrados: solo los miembros de la carpeta pueden verlos. Nunca salen en el PDF.':'Passports, IDs, tickets and bookings. They’re encrypted: only folder members can see them. They never appear in the PDF.','Todavía no hay documentos. Añadid el primero abajo.':'No documents yet. Add the first one below.',
'Añadir documento':'Add document','Tipo':'Type','Pasaporte':'Passport','DNI':'ID card','Carnet de conducir':'Driving licence','Reserva':'Booking','Seguro':'Insurance','ESTA / visado':'ESTA / visa','Otro':'Other','De quién':'Whose','Ej.: Pasaporte':'E.g. Passport','Número':'Number','Caduca':'Expires','Notas':'Notes','Archivo (foto o PDF)':'File (photo or PDF)','Guardar cifrado':'Save encrypted',
'Todo se suma en euros con el cambio de abajo. Marcad lo que ya está pagado.':'Everything adds up in euros with the exchange rate below. Tick what’s already paid.','Total previsto':'Planned total','Pagado':'Paid','Falta por pagar':'Still to pay','Concepto':'Item','Importe':'Amount','En euros':'In euros','Sin gastos todavía.':'No expenses yet.','Moneda':'Currency','Conversor':'Converter','Euros':'Euros',
'Dólares por euro':'Dollars per euro','Colones por euro':'Colones per euro','Cambio aproximado: ponedlo al día antes de salir.':'Approximate rate: update it before you go.',
'Apuntad quién paga cada cosa y entre quién se reparte. La web calcula quién debe a quién con los mínimos pagos posibles.':'Note who pays for each thing and who shares it. The site works out who owes whom with as few payments as possible.','Gastado entre todos':'Spent by everyone','Tu saldo':'Your balance','Gastos apuntados':'Recorded expenses','Quién debe a quién':'Who owes whom','Estáis en paz. 🎉':'You’re all square. 🎉','Balance':'Balance',
'Nuevo gasto':'New expense','Concepto (cena, taxi, forfait…)':'Item (dinner, taxi, ski pass…)','Pagó':'Paid by','Para quién':'For whom','Apuntar gasto':'Add expense','Movimientos':'Transactions','Contactos útiles':'Useful contacts','Pulsa el teléfono para llamar.':'Tap the phone number to call.','Qué es (hotel, seguro…)':'What it is (hotel, insurance…)','Qué es':'What it is','Teléfono':'Phone','Web (https://…)':'Website (https://…)','Web':'Website',
'Sube las fotos del viaje; las verás aquí y en el PDF.':'Upload the trip photos; you’ll see them here and in the PDF.','+ Subir fotos':'+ Upload photos','📒 Álbum digital':'📒 Digital album','Vuestras fotos en un álbum tipo scrapbook: polaroids, cinta washi, notas a mano, stickers y el diario de cada día.':'Your photos in a scrapbook album: polaroids, washi tape, handwritten notes, stickers and each day’s diary.','Abrir el álbum':'Open the album',
'Todavía no hay fotos: las del viaje irán aquí.':'No photos yet: the trip photos will go here.','Antes de ir':'Before you go','Lo que conviene tener en cuenta. Edítalo desde “Editar datos del viaje”.':'Worth keeping in mind. Edit it from “Edit trip details”.',
'Día':'Day','Hora':'Time','Qué hacemos':'What we do','Dónde':'Where','Ruta (origen > parada > destino)':'Route (start > stop > end)','actividad':'activity','traslado':'transfer','comida':'meal','descanso':'rest','Estado':'Status','sugerencia':'suggestion','confirmado':'confirmed','reservado':'booked','hecho':'done','Enlace (https)':'Link (https)','Guardar':'Save',
'Pega un enlace de Google Maps':'Paste a Google Maps link','Latitud':'Latitude','Longitud':'Longitude','Ilustración':'Illustration','Automática':'Automatic','Volcán':'Volcano','Catarata':'Waterfall','Puentes colgantes':'Hanging bridges','Río turquesa':'Turquoise river','Pailas de barro':'Mud pots','Lago':'Lake','Playa':'Beach','Hotel':'Hotel','Comida':'Food','Aeropuerto':'Airport','Vuestra foto (opcional)':'Your photo (optional)',
'Fecha':'Date','Nº de vuelo':'Flight no.','Desde (código)':'From (code)','Hasta (código)':'To (code)','Sale':'Departs','Llega':'Arrives','Hora de salida anterior (si la cambiaron)':'Previous departure time (if changed)','Hora de llegada anterior (si la cambiaron)':'Previous arrival time (if changed)','Aerolínea':'Airline','Notas, asientos, equipaje':'Notes, seats, luggage',
'Zona':'Area','Entrada':'Check-in','Salida':'Check-out','Nº de reserva':'Booking no.','Habitación':'Room','Régimen (desayuno, todo incluido…)':'Board (breakfast, all inclusive…)','Dirección':'Address','Web (https)':'Website (https)','Día de la reserva':'Booking date','Por qué ir, qué pedir':'Why go, what to order',
'Viaje':'Trip','Destino':'Destination','Saludo':'Greeting','Lema':'Tagline','Quién viaja':'Who’s travelling','Consejos (uno por línea)':'Tips (one per line)','Vuelo':'Flight','Borrar':'Delete','Restaurante':'Restaurant','Lugar':'Place','Plan':'Plan',
'Lo siguiente':'Next','Primera noche en':'First night at','Llévame al hotel ›':'Take me to the hotel ›','🚕 Enseñar al taxista':'🚕 Show the taxi driver','hora local':'local time',
'Solo lectura':'Read only','No se pudo guardar. Reintenta en un momento.':'Couldn’t save. Try again in a moment.','No se pudo borrar. Reintenta en un momento.':'Couldn’t delete. Try again in a moment.',
/* correo, avatar y pegatinas del usuario */
'Tu correo':'Your email',
'Correo':'Email',
'y qué has aceptado recibir (alertas, noticias), con la fecha. No va cifrado: lo puede leer quien gestiona Wayfold, pero no otros usuarios.':'and what you agreed to receive (alerts, news), with the date. It is not encrypted: whoever runs Wayfold can read it, but other users can’t.',
'Tu avatar y tus stickers':'Your avatar and stickers',
', cifrados con una clave que solo tienes tú. Si los pones en una carpeta, también los ven sus miembros.':', encrypted with a key only you have. If you add them to a folder, its members can see them too.',
'Te escribiremos al correo solo para lo que hayas marcado. La base legal es tu consentimiento, y puedes retirarlo cuando quieras en «Perfil».':'We will only email you about what you ticked. The legal basis is your consent, and you can withdraw it at any time in “Profile”.',
'¿Qué quieres recibir?':'What would you like to receive?',
'Alertas sobre tu cuenta y el servicio':'Alerts about your account and the service',
'Noticias y novedades de Wayfold':'Wayfold news and updates',
'Para que te lleguen alertas y noticias de Wayfold. No sirve para entrar ni para recuperar la contraseña.':'So you can get Wayfold alerts and news. It can’t be used to sign in or recover your password.',
'Para que te lleguen alertas y noticias de Wayfold. No sirve para entrar ni para recuperar la contraseña. Es lo único que no va cifrado, porque hay que poder leerlo para escribirte.':'So you can get Wayfold alerts and news. It can’t be used to sign in or recover your password. It is the only thing that isn’t encrypted, because it has to be readable for us to write to you.',
'Guardar correo':'Save email',
'Quitar mi correo':'Remove my email',
'Correo guardado.':'Email saved.',
'Correo quitado.':'Email removed.',
'Escribe un correo válido.':'Enter a valid email.',
'Añade tu correo para recibir alertas y noticias de Wayfold.':'Add your email to get Wayfold alerts and news.',
'Añadir correo':'Add email',
'Todavía no está disponible. Vuelve en un rato.':'Not available yet. Come back in a while.',
'No se ha podido cargar. Vuelve a intentarlo cuando tengas conexión.':'Couldn’t load. Try again when you’re online.',
'Tu avatar':'Your avatar',
'Tu cara sale arriba en la página principal. Todo se guarda cifrado y solo lo ves tú, hasta que lo pongas en una carpeta.':'Your face appears at the top of the home page. Everything is stored encrypted and only you can see it, until you add it to a folder.',
'Subir cara':'Upload face',
'Cambiar cara':'Change face',
'Quitar cara':'Remove face',
'Subir cuerpo':'Upload body',
'Cambiar cuerpo':'Change body',
'Quitar cuerpo':'Remove body',
'Tus stickers':'Your stickers',
'Aún no tienes stickers. Créalos con ChatGPT y súbelos aquí.':'You have no stickers yet. Create them with ChatGPT and upload them here.',
'Subir stickers':'Upload stickers',
'Crear mi avatar y mis stickers con ChatGPT':'Create my avatar and stickers with ChatGPT',
'Copia el texto y pégalo en ChatGPT con una foto de tu cara y otra de cuerpo entero.':'Copy the text and paste it into ChatGPT with a photo of your face and a full-body one.',
'Escribe «siguiente» para que te haga cada imagen, y guárdalas en tu dispositivo.':'Write “next” to get each image, and save them to your device.',
'Vuelve aquí y súbelas: la 1 en Cara, la 2 en Cuerpo y el resto en Stickers.':'Come back and upload them: number 1 as Face, number 2 as Body and the rest as Stickers.',
'Tus aficiones':'Your hobbies',
'Un sticker por cada una, hasta cinco, separadas por comas. Por ejemplo: correr, esquí, guitarra.':'One sticker for each, up to five, separated by commas. For example: running, skiing, guitar.',
'Copiar texto':'Copy text',
'Abrir ChatGPT':'Open ChatGPT',
'Las fotos que subas a ChatGPT las trata OpenAI, no Wayfold.':'Photos you upload to ChatGPT are handled by OpenAI, not Wayfold.',
'Usar en una carpeta':'Use in a folder',
'Copia tu cara, tu cuerpo y tus stickers a la carpeta, y los verán sus miembros. Si ya tenías cara o cuerpo allí, se cambian por estos. Para que salgan en un viaje, abre sus Ajustes y añádelos en «Pegatinas».':'Copies your face, body and stickers to the folder, where its members will see them. If you already had a face or body there, these replace them. To show them in a trip, open its Settings and add them under “Stickers”.',
'Poner en la carpeta':'Add to the folder',
'Ya están en la carpeta.':'They’re in the folder now.',
'Solo un administrador de la carpeta puede cambiar sus personajes.':'Only a folder admin can change its characters.',
'Preparando…':'Preparing…',
'Preparando la imagen…':'Preparing the image…',
'Subiendo la imagen…':'Uploading the image…',
'Cara guardada.':'Face saved.',
'Cuerpo guardado.':'Body saved.',
'Imagen quitada.':'Image removed.',
'Sticker borrado.':'Sticker deleted.',
'Stickers guardados.':'Stickers saved.',
'Algunas imágenes no se han podido subir.':'Some images couldn’t be uploaded.',
'La imagen pesa demasiado. El máximo son 25 MB.':'The image is too big. The maximum is 25 MB.',
'No se puede abrir esta imagen. Prueba con un JPG o un PNG.':'This image can’t be opened. Try a JPG or PNG.',
'Elegir…':'Choose…',
'Correr':'Running',
'Bici':'Cycling',
'Nieve':'Snow',
'Agua':'Water',
'Montaña':'Mountain',
'Fiesta y música':'Party & music',
'Visitas':'Sightseeing',
'Descanso':'Rest',
'Viajes':'Travel',
'Elige para qué es cada uno y te saldrá en Travel, junto a los planes que encajen. En los viajes solo los ves tú.':'Choose what each one is for and it will show up in Travel, next to the plans it fits. Only you see them in trips.',
'Mis stickers en Travel':'My stickers in Travel',
/* viaje de ejemplo */
'Lisboa':'Lisbon','Olá, Lisboa':'Olá, Lisboa','Viaje de ejemplo · bórralo cuando quieras':'Example trip · delete it whenever you like','Desayuno incluido':'Breakfast included','Monasterio de los Jerónimos':'Jerónimos Monastery','Mirador de Santa Luzia':'Santa Luzia viewpoint',
'Dejar maletas y paseo por Chiado':'Drop the bags and stroll around Chiado','Tranvía 28 hasta Alfama':'Tram 28 to Alfama','Belém: torre, monasterio y pasteis':'Belém: tower, monastery and pastéis','Atardecer en el mirador de Santa Luzia':'Sunset at the Santa Luzia viewpoint','Tren a Sintra y palacio da Pena':'Train to Sintra and Pena Palace','Mercado y últimas compras':'Market and last shopping',
'Lleva calzado cómodo: Lisboa son cuestas y adoquines.':'Wear comfy shoes: Lisbon is all hills and cobbles.','Compra la tarjeta Viva Viagem para metro, tranvía y barcos.':'Get the Viva Viagem card for metro, trams and ferries.','Los pasteis de nata, mejor recién hechos.':'Pastéis de nata are best fresh from the oven.'
},[
[/^Hola, (.+)$/,'Hello, $1'],[/^Para qué es el sticker (\d+)$/,'What sticker $1 is for'],[/^Borrar sticker (\d+)$/,'Delete sticker $1'],[/^Puedes tener hasta (\d+) stickers\.$/,'You can have up to $1 stickers.'],[/^(.+), elige cómo empezar\.$/,'$1, choose where to start.'],[/^(✈️ )?Vuelo (.+)$/,'$1Flight $2'],[/^Llévame a (.+) ›$/,'Take me to $1 ›'],[/^Noches? en (.+)$/,'Night at $1'],[/^Ajustes de (.+)$/,'$1 settings'],[/^Miembros de (.+)$/,'Members of $1'],[/^Alias de (.+)$/,'Alias of $1'],[/^Abrir (.+)$/,'Open $1'],[/^Editar (.+)$/,'Edit $1'],[/^Eliminar (.+)$/,'Delete $1'],[/^Salir de (.+)$/,'Leave $1'],[/^Duplicar «(.+)»$/,'Duplicate “$1”'],[/^Duplicar (.+)$/,'Duplicate $1'],[/^Borrar (.+)$/,'Delete $1'],
[/^Nuevo: (.+)$/,'New: $1'],[/^Editar: (.+)$/,'Edit: $1'],[/^Viajan: (.+)$/,'Travelling: $1'],[/^Viaja: (.+)$/,'Travelling: $1'],[/^Noche en (.+)$/,'Night at $1'],[/^Diario del (.+)$/,'Diary for $1'],[/^Check-in: (.+)$/,'Check-in: $1'],
[/^(.+): todo lo que planeamos, dónde dormimos, lo que vemos y lo que recordamos\.$/,'$1: everything we plan, where we sleep, what we see and what we remember.'],[/^Todo lo que planeamos, dónde dormimos, lo que vemos y lo que recordamos\.$/,'Everything we plan, where we sleep, what we see and what we remember.'],
[/^@(.+) · tú$/,'@$1 · you'],[/^Enlace creado el (.+) · caduca el (.+)$/,'Link created on $1 · expires on $2'],
[/^Faltan (\d+) días(.*)$/,'$1 days to go$2'],[/^Falta (\d+) día(.*)$/,'$1 day to go$2'],[/^dentro de (\d+) días$/,'in $1 days'],[/^en (\d+) días$/,'in $1 days'],[/^(\d+) planes$/,'$1 plans'],[/^1 plan$/,'1 plan'],[/^(\d+) noches$/,'$1 nights'],
[/^(\w+), día (\d+)$/,'$1, day $2'],[/^Día (\d+) · (.+)$/,'Day $1 · $2'],[/^Lo siguiente · (.+)$/,'Next · $1'],[/^hora local · (.+)$/,'local time · $1'],[/^(.+) · sale (.+) · llega (.+)$/,'$1 · departs $2 · arrives $3'],[/^(.+) · llega (.+)$/,'$1 · arrives $2'],[/^llega (.+)$/,'arrives $1'],
[/^(Hoy|Mañana|.+?) sales a las (\S+) desde (.+)$/,function(m,a,b,c){return (a==='Hoy'?'Today':a==='Mañana'?'Tomorrow':a)+' you leave at '+b+' from '+c}],
[/^(Hoy|Mañana|.+?) entráis en (.+)$/,function(m,a,b){return (a==='Hoy'?'Today':a==='Mañana'?'Tomorrow':a)+' you check in at '+b}],
[/^(Hoy|Mañana|.+?) dejáis (.+)$/,function(m,a,b){return (a==='Hoy'?'Today':a==='Mañana'?'Tomorrow':a)+' you check out of '+b}],
[/^(Hoy|Mañana) a las (\S+): (.+)$/,function(m,a,b,c){return (a==='Hoy'?'Today':'Tomorrow')+' at '+b+': '+c}],
[/^Stories de (.+)$/,'$1 stories'],[/^Resumen de (.+)$/,'$1 recap'],[/^Compartir las (\d+) juntas$/,'Share all $1'],[/^Día (\d+) de (\d+)$/,'Day $1 of $2'],[/^Automático \((.+)\)$/,function(m,a){var c={'Ciudad':'City','Japón':'Japan','Tropical':'Tropical','Nieve y montaña':'Snow & mountains'};return 'Automatic ('+(c[a]||a)+')'}],[/^(.+) guarda los papeles$/,'$1 keeps the papers'],[/^Subiendo (\d+) de (\d+)…$/,'Uploading $1 of $2…'],[/^(\d+) pegatinas subidas\.$/,'$1 stickers uploaded.'],[/^«(.+)» borrado\.$/,'“$1” deleted.'],[/^Borrando (.+)…$/,'Deleting $1…']
]);
window.WFI18N.start();
