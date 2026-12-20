#!/usr/bin/env node
/* Publica una carpeta de Wayfold.

   node tools/publish.mjs <carpeta> [--src <dir>] [--members alvaro,maria]

   <dir> tiene el viaje sin cifrar: trips.json e img/. Nunca está en este repositorio
   (vive en los archivos privados del proyecto).

   - Con --members (usuarios que ya tienen su llave en users/), el viaje y las fotos se publican
     cifrados para esos usuarios: data/vault.json e img/*.bin. No se necesita ninguna contraseña.
     También se apuntan en folders.json para que el portal les enseñe la carpeta.
   - Sin --members, se publica tal cual (data/trips.json e img/).
   En los dos casos rehace sw.js para que el móvil descargue la versión nueva. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { sealer, userId } from '../shared/wf-lock.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const folder = args[0];
if (!folder) { console.error('Uso: node tools/publish.mjs <carpeta> [--src <dir>]'); process.exit(1) }
const si = args.indexOf('--src'), src = si > 0 ? path.resolve(args[si + 1]) : null;
const dir = path.join(ROOT, folder);
const P = (...a) => path.join(dir, ...a);
const ICONS = new Set(['favicon-32.png', 'icon-192.png', 'icon-512.png']);
const mi = args.indexOf('--members');
const memberNames = mi > 0 ? args[mi + 1].split(',').map(x => x.trim()).filter(Boolean) : [];
const users = [];
for (const n of memberNames) {
  const f = path.join(ROOT, 'users', (await userId(n)) + '.json');
  if (!fs.existsSync(f)) { console.error(`Falta la llave del usuario «${n}» (users/).`); process.exit(1) }
  users.push(JSON.parse(fs.readFileSync(f, 'utf8')));
}
const sealed = users.length > 0;
fs.mkdirSync(P('img'), { recursive: true }); fs.mkdirSync(P('data'), { recursive: true });

if (src) {
  const data = JSON.parse(fs.readFileSync(path.join(src, 'trips.json'), 'utf8'));
  const imgs = fs.existsSync(path.join(src, 'img')) ? fs.readdirSync(path.join(src, 'img')).filter(f => !f.startsWith('.')) : [];
  if (sealed) {
    const s = await sealer(users);
    const content = imgs.filter(f => !ICONS.has(f));
    /* fuera lo que quedara sin cifrar de esta carpeta */
    for (const f of fs.readdirSync(P('img'))) if (!ICONS.has(f)) fs.rmSync(P('img', f));
    fs.rmSync(P('data', 'trips.json'), { force: true });
    for (const f of content) fs.writeFileSync(P('img', f + '.bin'), await s.bytes(fs.readFileSync(path.join(src, 'img', f))));
    for (const f of imgs.filter(f => ICONS.has(f))) fs.copyFileSync(path.join(src, 'img', f), P('img', f));
    const vault = { ...s.head, version: data.version, imgs: content, data: await s.json(data.trips) };
    fs.writeFileSync(P('data', 'vault.json'), JSON.stringify(vault));
    console.log(`Cifrado para ${memberNames.join(', ')}: viaje + ${content.length} imágenes.`);
    const fj = path.join(ROOT, 'folders.json'), F = JSON.parse(fs.readFileSync(fj, 'utf8'));
    const e = F.folders.find(x => x.id === folder);
    if (e) { e.members = users.map(u => u.uid); e.state = 'open'; fs.writeFileSync(fj, JSON.stringify(F, null, 1) + '\n') }
  } else {
    fs.writeFileSync(P('data', 'trips.json'), JSON.stringify(data, null, 1) + '\n');
    for (const f of imgs) fs.copyFileSync(path.join(src, 'img', f), P('img', f));
    console.log(`Publicado sin cifrar (la carpeta aún no tiene llave): ${imgs.length} imágenes.`);
  }
} else if (sealed) {
  console.error('Para cifrar para unos miembros hace falta --src con el viaje.'); process.exit(1);
}

/* index.html sabe si la carpeta está cifrada */
const html = P('index.html');
if (fs.existsSync(html)) {
  const h = fs.readFileSync(html, 'utf8');
  fs.writeFileSync(html, h.replace(/SEALED=(true|false);/, `SEALED=${fs.existsSync(P('data', 'vault.json')) && !fs.existsSync(P('data', 'trips.json'))};`));
}

/* sw.js: lista de archivos y versión */
const files = [];
const walk = d => { for (const f of fs.readdirSync(P(d)).sort()) { const r = d ? d + '/' + f : f; if (f.startsWith('.') || r === 'sw.js' || f === 'README.md') continue; fs.statSync(P(r)).isDirectory() ? walk(r) : files.push(r) } };
walk('');
const h = crypto.createHash('sha256');
for (const f of files) h.update(f).update(fs.readFileSync(P(f)));
h.update(fs.readFileSync(path.join(ROOT, 'shared', 'wf-lock.js')));
const list = ['./', ...files, '../shared/wf-lock.js'];
const tpl = fs.readFileSync(path.join(ROOT, 'tools', 'sw-template.js'), 'utf8');
fs.writeFileSync(P('sw.js'), tpl.replace('__NAME__', folder).replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('__PREFIX__', 'wf-' + folder).replace('__FILES__', JSON.stringify(list, null, 1)));
console.log(`sw.js: ${list.length} archivos.`);
