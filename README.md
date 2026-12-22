# Wayfold

Portal de carpetas de viaje con usuarios. Cada persona se crea su usuario, crea carpetas (o la añaden a ellas) y diseña sus viajes. Todo se guarda en Supabase **cifrado en el navegador**: ni Supabase ni el dueño del proyecto pueden leer los viajes ni ven las contraseñas.

- `index.html`: el portal. Entrar, Mis carpetas (`#`), Mapa (`#mapa`), Perfil (`#perfil`), crear y editar carpetas (`#nueva`, `#editar=<id>`) y gestionar miembros. `?importar=ma` pasa la carpeta antigua de M&A a tu cuenta.
- `crear/`: alta de usuario.
- `f/?c=<id>`: la app de viajes de una carpeta. Se genera con `python3 tools/build-cloud.py` a partir de `ma-trips/index.html`.
- `shared/wayfold.js`: cuentas, carpetas, miembros, viajes y fotos. `shared/wf-lock.js`: el cifrado (ECDH P-256, PBKDF2, HKDF, AES-GCM). `shared/cover.js`: las portadas (seis texturas o una foto). `shared/map.js`: el mapa del portal.
- `shared/wayfold.css`: estilo común. `shared/marca`, `shared/fondos` y `shared/fuentes`: logos, texturas y DM Sans (licencia OFL). `tools/cloud-theme.css`: el mismo estilo dentro de las carpetas.
- `shared/config.js`: URL y clave publishable de Supabase (públicas por diseño).
- `supabase/schema.sql`: tablas, reglas de acceso y alta de usuarios. Se pega en el SQL Editor.
- `ma-trips/`: la app antigua de M&A (estática), hasta pasarla a la cuenta.
