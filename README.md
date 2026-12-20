# Wayfold · Design your trip

Portal de carpetas de viaje. Cada carpeta (M&A TRIPS, VX TRIPS…) es una app instalable en el iPhone y se abre con su propia contraseña.

- `index.html`: el portal, con la lista de carpetas (`FOLDERS`).
- `crear/`: quien crea una carpeta elige nombre y contraseña; su navegador fabrica la **llave** (`lock.json`). La llave no contiene la contraseña y no sirve para abrir la carpeta.
- `shared/wf-lock.js`: el cifrado (ECDH P-256 + PBKDF2 + AES-GCM, con WebCrypto).
- `ma-trips/`, `vx-trips/`: cada carpeta. Su `data/lock.json` es la llave de la carpeta.
- `tools/publish.mjs`: publica una carpeta. `node tools/publish.mjs vx-trips --src <dir>` con el viaje sin cifrar en `<dir>/trips.json` y `<dir>/img/`. Si la carpeta tiene llave, publica `data/vault.json` e `img/*.bin` cifrados; si no, tal cual. Rehace también su `sw.js`.

El repositorio es público: el viaje sin cifrar de una carpeta con llave nunca se sube aquí. Vive en los archivos privados del proyecto.
