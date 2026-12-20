#!/usr/bin/env node
/* Publica una carpeta de Wayfold.

   node tools/publish.mjs <carpeta> [--src <dir>]

   <dir> tiene el viaje sin cifrar: trips.json e img/. Nunca está en este repositorio
   (vive en los archivos privados del proyecto).

   - Si la carpeta tiene data/lock.json (la llave que creó su dueña en /crear/), el viaje y
     las fotos se publican cifrados: data/vault.json e img/*.bin. No se necesita la contraseña.
   - Si no la tiene, se publica tal cual (data/trips.json e img/).
   En los dos casos rehace sw.js para que el móvil descargue la versión nueva. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { sealer } from '../shared/wf-lock.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const folder = args[0];
if (!folder) { console.error('Uso: node tools/publish.mjs <carpeta> [--src <dir>]'); process.exit(1) }
const si = args.indexOf('--src'), src = si > 0 ? path.resolve(args[si + 1]) : null;
const dir = path.join(ROOT, folder);
const P = (...a) => path.join(dir, ...a);
const ICONS = new Set(['favicon-32.png', 'icon-192.png', 'icon-512.png']);
const lockPath = P('data', 'lock.json');
const sealed = fs.existsSync(lockPath);
fs.mkdirSync(P('img'), { recursive: true }); fs.mkdirSync(P('data'), { recursive: true });

if (src) {
  const data = JSON.parse(fs.readFileSync(path.join(src, 'trips.json'), 'utf8'));
  const imgs = fs.existsSync(path.join(src, 'img')) ? fs.readdirSync(path.join(src, 'img')).filter(f => !f.startsWith('.')) : [];
  if (sealed) {
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    const s = await sealer(lock);
    const content = imgs.filter(f => !ICONS.has(f));
    /* fuera lo que quedara sin cifrar de esta carpeta */
    for (const f of fs.readdirSync(P('img'))) if (!ICONS.has(f)) fs.rmSync(P('img', f));
    fs.rmSync(P('data', 'trips.json'), { force: true });
    for (const f of content) fs.writeFileSync(P('img', f + '.bin'), await s.bytes(fs.readFileSync(path.join(src, 'img', f))));
    for (const f of imgs.filter(f => ICONS.has(f))) fs.copyFileSync(path.join(src, 'img', f), P('img', f));
    const vault = { ...s.head, version: data.version, imgs: content, data: await s.json(data.trips) };
    fs.writeFileSync(P('data', 'vault.json'), JSON.stringify(vault));
    console.log(`Cifrado para «${lock.folder}»: viaje + ${content.length} imágenes.`);
  } else {
    fs.writeFileSync(P('data', 'trips.json'), JSON.stringify(data, null, 1) + '\n');
    for (const f of imgs) fs.copyFileSync(path.join(src, 'img', f), P('img', f));
    console.log(`Publicado sin cifrar (la carpeta aún no tiene llave): ${imgs.length} imágenes.`);
  }
} else if (sealed && fs.existsSync(P('data', 'trips.json'))) {
  console.error('Esta carpeta ya tiene llave: publica con --src para cifrar el viaje.'); process.exit(1);
}

/* index.html sabe si la carpeta está cifrada */
const html = P('index.html');
if (fs.existsSync(html)) {
  const h = fs.readFileSync(html, 'utf8');
  fs.writeFileSync(html, h.replace(/SEALED=(true|false);/, `SEALED=${sealed && fs.existsSync(P('data', 'vault.json'))};`));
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
