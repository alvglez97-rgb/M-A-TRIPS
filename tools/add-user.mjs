#!/usr/bin/env node
/* Da de alta a un usuario de Wayfold con la llave que creó en /crear/.
   node tools/add-user.mjs <llave.json>
   Guarda users/<id>.json (sin el nombre, que no hace falta en público). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { userId } from '../shared/wf-lock.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const raw = fs.readFileSync(process.argv[2], 'utf8');
const k = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
if (k.wayfold !== 2 || !k.user || !k.pub || !k.kdf || !k.wrap) { console.error('Esto no es una llave de usuario de Wayfold.'); process.exit(1) }
const uid = await userId(k.user);
if (uid !== k.uid) { console.error('La llave no corresponde a su nombre de usuario.'); process.exit(1) }
const out = { wayfold: 2, uid, made: k.made, pub: k.pub, kdf: { iter: k.kdf.iter, salt: k.kdf.salt }, wrap: { iv: k.wrap.iv, ct: k.wrap.ct } };
fs.mkdirSync(path.join(ROOT, 'users'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'users', uid + '.json'), JSON.stringify(out) + '\n');
console.log(`Alta de «${k.user}»: users/${uid}.json`);
