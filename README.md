# Wayfold

Portal de carpetas de viaje con usuarios. Cada persona se crea su usuario, crea carpetas (o la añaden a ellas) y diseña sus viajes. Todo se guarda en Supabase **cifrado en el navegador**: ni Supabase ni el dueño del proyecto pueden leer los viajes ni ven las contraseñas. No van cifrados el correo ni la ficha de cada usuario (nombre de usuario, alias, fecha de nacimiento y planes).

- `index.html`: la entrada. Tras iniciar sesión, el portal de entrada (`#`); dentro de Travel, Mis carpetas (`#travel`), Mapa (`#mapa`), Ajustes (`#perfil`, con cada apartado en `#perfil=datos`, `#perfil=stickers`, `#perfil=carpetas` y `#perfil=otros`), crear y editar carpetas (`#nueva`, `#editar=<id>`) y gestionar miembros. `?importar=ma` pasa la carpeta antigua de M&A a tu cuenta.
- `crear/`: alta de usuario.
- `f/?c=<id>`: la app de viajes de una carpeta. Se genera con `python3 tools/build-cloud.py` a partir de `ma-trips/index.html`. Con `&ajustes` se abre en los ajustes de esa carpeta. Lo común (portada, personajes) se guarda en la carpeta; lo que solo ve cada uno, en su dispositivo (`wf-pref-<clave>-<id>`), y si no lo ha tocado manda el de Ajustes (`wf-pref-<clave>`).
- `shared/wayfold.js`: cuentas, carpetas, miembros, viajes y fotos. `shared/wf-lock.js`: el cifrado (ECDH P-256, PBKDF2, HKDF, AES-GCM). `shared/cover.js`: las portadas (seis texturas o una foto). `shared/map.js`: el mapa del portal.
- Personajes de una carpeta (`meta.cast`): `castOf` (`shared/wayfold.js`) dice cuál es de cada miembro. Arriba salen todas las caras y en la portada todos los cuerpos (quien no tiene ni cara ni cuerpo no sale); dentro de un viaje, los cuerpos de quienes viajan. Al abrir la carpeta entran los tuyos de Ajustes y, si la administras, los que a otros miembros con cuenta les falten y ya tengan en otra carpeta tuya. En Ajustes de la carpeta → Personajes se suben o se eligen entre los stickers de los viajes.
- Dentro de un viaje hay cinco sitios: Ahora, Itinerario, Reservas, Explorar y Más (`tools/cloud-viaje.js` y `.css`, que `build-cloud.py` mete en `f/index.html`). Ahora cambia según el momento (antes, durante, después) y usa la hora del destino desde que aterriza el último vuelo de ida (en una escala, la de ese aeropuerto: tabla `AEROS`). Preparativos, Cuentas, Fotos, Documentos e Información práctica están en Más. La edición empieza apagada: tocar un sitio abre su ficha.
- La nota de la noche: desde las 21:00 (hora del destino), si hoy ya no queda nada con hora, «Ahora» enseña el día siguiente en una sola tarjeta. En Más → «Nota de la noche» se abre a cualquier hora; antes del viaje enseña el primer día.
- La tarjeta de invitación: el enlace para unirse a una carpeta enseña quién invita, el viaje, las fechas y una frase. Esos datos van en el enlace, detrás del #, y quien invita los revisa antes de crearlo. Los enlaces sin tarjeta siguen valiendo.
- Adaptarse al destino: con 3 horas o más de diferencia, un plan de sueño y luz calculado con los vuelos del viaje, dentro del itinerario en el día de salida y en el de la vuelta. La víspera sale en «Ahora» y el plan completo está en Más. Fuentes enlazadas en la propia ficha; las horas de luz salen de `luzDias()`.
- Listo para salir: la semana antes del viaje, «Ahora» enseña qué se abre sin cobertura en ese dispositivo (viajes, fotos y documentos) y guarda lo que falte. Solo se marca lo comprobado con `guardado()` de `shared/wayfold.js`. Se abre siempre en Más.
- «Enseñar destino» y «Mostrar al camarero» abren una pantalla para enseñar en el idioma del país, en inglés o en español. Funciona sin cobertura y nunca lleva reservas ni notas. El idioma elegido se guarda en el dispositivo (`wf-tx-<viaje>`).
- Campos opcionales de un viaje: `address` y `local` (nombre en el idioma del país) en hoteles, restaurantes y lugares; `conf` y `pedir` (`{id, txt, local, by}`) en restaurantes; `arrDate` en vuelos; `coverFoc` (`{x, y}`, en %) y `coverCast: 'no'` en el viaje. Los viajes sin ellos se ven igual. Para volver a una versión anterior basta con revertir el código: esa versión no enseña estos campos, pero el viaje se sigue leyendo.
- El enlace para la familia no lleva las notas de cada plan, lo que hay que pedir, los enlaces de reserva ni los localizadores; sí los consejos generales del viaje. Al entrar quien administra la carpeta, los enlaces antiguos se vuelven a guardar sin notas (`share.sinNotas`).
- `shared/unir.js`: une los cambios cuando varias personas guardan el mismo viaje. `saveTrip` solo escribe si nadie ha guardado antes; si no, une las dos versiones y reintenta. La página recoge lo de los demás cada 45 segundos.
- `shared/wayfold.css`: estilo común. `shared/marca`, `shared/fondos` y `shared/fuentes`: logos, texturas y DM Sans (licencia OFL). `tools/cloud-theme.css`: el mismo estilo dentro de las carpetas.
- `shared/inicio.js`, `shared/inicio.css` y `shared/inicio/`: el portal de entrada. Solo Travel tiene enlace; Plans, Dining, Directory, Community y Talks son tarjetas fijas «En desarrollo», sin frase propia hasta que se desarrollen. El saludo distingue el primer acceso (`crear/` deja la marca `wf-nuevo`) de los siguientes, y `FIRMA` es la frase fija de la marca; en los pies de `index.html` y `v/` va escrita a mano.
- `shared/perfil.js`: correo, avatar y pegatinas de cada usuario, con el texto para crearlos en ChatGPT.
- `shared/stickers.js`: para qué es cada sticker y con qué planes encaja. Dentro de los viajes, cada usuario ve solo los suyos.
- Fotos de un viaje preparadas aparte: `?fotos=<nombre>#k=<clave>` abre `imports/<nombre>.bin` (cifrado) y pone portada, foto de cada día, hoteles, restaurantes, lugares y la tira de fotos de los planes (`imgs`). No cambia las fotos que haya subido alguien en hoteles, restaurantes y lugares.
- Guías de un viaje (`t.guias`, en Más → «Guías y documentos»; `tools/cloud-guias.js`): el mensaje de quien ya ha ido, tal como se pega, ordenado al pintarlo en títulos y sitios con enlace al mapa. Las ven los miembros de la carpeta y no van en el enlace para la familia. `?guias=<nombre>#k=<clave>` abre `imports/<nombre>.bin` (cifrado) y añade las guías que falten y lo que hay que pedir en los restaurantes del viaje, sin tocar lo ya escrito.
- `tools/version.py`: pone una versión nueva a todos los archivos. Hay que ejecutarlo antes de publicar cualquier cambio, o el navegador puede mezclar piezas de dos versiones.
- `shared/config.js`: URL y clave publishable de Supabase (públicas por diseño).
- `supabase/schema.sql`: tablas, reglas de acceso y alta de usuarios. Se pega en el SQL Editor.
- `supabase/fix-3.sql`: correo de contacto (sin cifrar) y avatar (cifrado) de cada usuario. Se pega en el SQL Editor. Sin él, el alta y el portal funcionan igual, pero el correo no se guarda.
- `shared/usuarios.js`: la ficha de cada usuario y el panel de usuarios (`#usuarios`), que solo ve quien gestiona Wayfold.
- `supabase/fix-4.sql`: ficha, gestor y panel de usuarios. Se pega en el SQL Editor y, en otra consulta, se nombra al gestor con `select public.hacer_gestor('<usuario>');`. El permiso lo comprueba el servidor. Sin él, el alta y el portal funcionan igual, pero la ficha no se guarda.
- `supabase/alta-invitacion.sql`: el alta solo con una invitación vigente a una carpeta, comprobada en el servidor. Se pega en el SQL Editor, necesita `fix-2.sql` y trae al final cómo deshacerlo. Sin él, la web pide la invitación pero el servidor no la exige.
- `supabase/secciones.sql`: cierre en el servidor de las secciones nuevas. Se pega en el SQL Editor antes de desarrollar la primera (ver abajo).
- `ma-trips/`: la app antigua de M&A, ya sin viajes: su contenido se retiró porque se publicaba sin cifrar. Se conserva porque `f/` se genera desde ella y usa sus librerías. `?importar=ma` ya no encuentra nada que pasar.

## Abrir una sección

Las cinco secciones pendientes no tienen código, ruta ni datos, así que hoy no hay nada a lo que entrar. `supabase/secciones.sql` deja preparado el control en el servidor: cada sección empieza en `en_desarrollo`, y ningún usuario de la web, tampoco un administrador de carpetas, puede cambiarlo.

La web no tiene un papel de «propietario de la web». Por eso la apertura solo se puede autorizar desde el SQL Editor de Supabase, al que entra el propietario del proyecto. Da ese acceso solo a quien deba poder abrir secciones.

Para abrir una sección, cuando llegue el momento:

1. Desarrollarla. Sus tablas y funciones tienen que exigir `public.puede_entrar('<sección>')` en las reglas de acceso (RLS). La web solo pinta lo que el servidor permita.
2. En el SQL Editor, el propietario la autoriza:
   ```sql
   update public.secciones
      set implementado = true, autorizado_en = now(), estado = 'abierto'
    where id = 'plans';
   ```
3. Y da permiso a cada usuario (`user_id` es su id en Supabase → Authentication):
   ```sql
   insert into public.secciones_acceso (module_id, user_id) values ('plans', '<user_id>');
   ```
4. Cambiar su ficha en `shared/inicio.js` por un enlace.

Para cerrarla: `update public.secciones set estado = 'en_desarrollo', autorizado_en = null where id = 'plans';`. Nada se abre por fecha.
