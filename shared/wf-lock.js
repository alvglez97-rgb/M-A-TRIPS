/* Wayfold · candado de cada carpeta de viajes.
   Funciona igual en el navegador y en Node (globalThis.crypto).

   Cómo se protege una carpeta:
   - Quien crea la carpeta elige su contraseña en /crear/. Su navegador genera un par de
     llaves (ECDH P-256) y guarda la llave privada cifrada con la contraseña (PBKDF2 + AES-GCM).
     Eso es la «llave de la carpeta» (lock.json): no contiene la contraseña y sin ella no sirve.
   - Al publicar, el viaje y las fotos se cifran con la llave pública (ECDH + HKDF + AES-GCM).
     Para publicar no hace falta la contraseña; para leer, sí.
   - Nadie más, tampoco quien publica, puede ver la contraseña. */

const C = globalThis.crypto;
const S = C.subtle;
const TE = new TextEncoder(), TD = new TextDecoder();
const ITER = 600000;

export const b64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s) };
export const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => C.getRandomValues(new Uint8Array(n));

async function kek(pw, salt, iter) {
  const base = await S.importKey('raw', TE.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return S.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/* /crear/: genera la llave de una carpeta nueva a partir de la contraseña */
export async function makeLock(name, pw) {
  const kp = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pkcs8 = new Uint8Array(await S.exportKey('pkcs8', kp.privateKey));
  const pub = new Uint8Array(await S.exportKey('raw', kp.publicKey));
  const salt = rnd(16), iv = rnd(12);
  const k = await kek(pw, salt, ITER);
  const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: pub }, k, pkcs8));
  const lock = { wayfold: 1, folder: String(name).trim(), made: new Date().toISOString().slice(0, 10), pub: b64(pub), kdf: { iter: ITER, salt: b64(salt) }, wrap: { iv: b64(iv), ct: b64(ct) } };
  await unlock(lock, pw); /* comprobación: la llave se abre con esa contraseña */
  return lock;
}

/* Abre la llave con la contraseña. Devuelve la llave privada (no exportable) o lanza 'bad-password'. */
export async function unlock(lock, pw) {
  const k = await kek(pw, unb64(lock.kdf.salt), lock.kdf.iter);
  let pkcs8;
  try { pkcs8 = await S.decrypt({ name: 'AES-GCM', iv: unb64(lock.wrap.iv), additionalData: unb64(lock.pub) }, k, unb64(lock.wrap.ct)) }
  catch (e) { const x = new Error('Contraseña incorrecta'); x.code = 'bad-password'; throw x }
  return S.importKey('pkcs8', pkcs8, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
}

async function contentKey(priv, peerRaw, salt, usages) {
  const peer = await S.importKey('raw', peerRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const bits = await S.deriveBits({ name: 'ECDH', public: peer }, priv, 256);
  const hk = await S.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: TE.encode('wayfold-vault-v1') }, hk, { name: 'AES-GCM', length: 256 }, false, usages);
}

/* Publicar (Node): prepara el cifrado hacia la llave pública de la carpeta */
export async function sealer(lock) {
  const eph = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const epk = new Uint8Array(await S.exportKey('raw', eph.publicKey));
  const salt = rnd(16);
  const key = await contentKey(eph.privateKey, unb64(lock.pub), salt, ['encrypt']);
  const enc = async bytes => { const iv = rnd(12); const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, key, bytes)); const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out };
  return {
    head: { wayfold: 1, pub: lock.pub, epk: b64(epk), salt: b64(salt) },
    bytes: enc,
    json: async o => b64(await enc(TE.encode(JSON.stringify(o))))
  };
}

/* Leer (navegador): con la llave privada abre el viaje y las fotos */
export async function opener(priv, head) {
  const key = await contentKey(priv, unb64(head.epk), unb64(head.salt), ['decrypt']);
  const dec = async buf => { const u = new Uint8Array(buf); return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12))) };
  return { bytes: dec, json: async s => JSON.parse(TD.decode(await dec(unb64(s)))) };
}

/* Recordar la carpeta abierta en este dispositivo (la llave queda guardada sin poder exportarse) */
const DB = () => new Promise((ok, ko) => { const r = indexedDB.open('wayfold', 1); r.onupgradeneeded = () => r.result.createObjectStore('keys'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error) });
const tx = async (mode, fn) => { const db = await DB(); return new Promise((ok, ko) => { const t = db.transaction('keys', mode); const r = fn(t.objectStore('keys')); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error) }) };
export const remember = (folder, pub, priv) => tx('readwrite', s => s.put({ pub, priv }, folder)).catch(() => {});
export const recall = async (folder, pub) => { try { const v = await tx('readonly', s => s.get(folder)); return v && v.pub === pub ? v.priv : null } catch (e) { return null } };
export const forget = folder => tx('readwrite', s => s.delete(folder)).catch(() => {});
