# Wayfold · Design your trip

Portal de carpetas de viaje con usuarios. Cada persona entra con su usuario y ve solo las carpetas en las que está (M&A TRIPS, VX TRIPS…). Cada carpeta es una app instalable en el iPhone.

- `index.html`: el portal. Entrar con usuario y contraseña y ver tus carpetas (`folders.json`).
- `crear/`: alta de usuario. La persona elige usuario y contraseña; su navegador fabrica su **llave**, que no contiene la contraseña.
- `users/`: las llaves de los usuarios dados de alta (`node tools/add-user.mjs <llave.json>`).
- `shared/wf-lock.js`: el cifrado (ECDH P-256 + PBKDF2 + HKDF + AES-GCM, con WebCrypto).
- `ma-trips/`, `vx-trips/`: cada carpeta.
- `tools/publish.mjs`: publica una carpeta. `node tools/publish.mjs vx-trips --src <dir> --members alvaro,maria` cifra el viaje (`<dir>/trips.json` y `<dir>/img/`) para esos usuarios y los apunta en `folders.json`. Sin `--members` la publica sin cifrar. Rehace también su `sw.js`.

El repositorio es público: el viaje sin cifrar de una carpeta con miembros nunca se sube aquí. Vive en los archivos privados del proyecto.
