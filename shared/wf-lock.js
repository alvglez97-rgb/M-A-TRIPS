/* Wayfold · usuarios y carpetas cifradas.
   Funciona igual en el navegador y en Node (globalThis.crypto).

   - Cada persona se crea su usuario en /crear/ con su contraseña. Su navegador genera un par de
     llaves (ECDH P-256) y guarda la privada cifrada con la contraseña (PBKDF2 + AES-GCM).
     Esa es su «llave de usuario»: no contiene la contraseña y sin ella no sirve.
   - Cada carpeta se cifra con una clave propia (AES-GCM). Esa clave se guarda cifrada una vez
     para cada miembro de la carpeta, con su llave pública (ECDH + HKDF).
   - Publicar no necesita ninguna contraseña; abrir una carpeta, la de uno de sus miembros. */

const C = globalThis.crypto;
const S = C.subtle;
const TE = new TextEncoder(), TD = new TextDecoder();
const ITER = 600000;

export const b64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s) };
export const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const rnd = n => C.getRandomValues(new Uint8Array(n));
const hex = u => [...new Uint8Array(u)].map(x => x.toString(16).padStart(2, '0')).join('');

/* Nombre de usuario normalizado e identificador público (no revela el nombre) */
export const normUser = u => String(u || '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
export const userId = async u => hex(await S.digest('SHA-256', TE.encode('wayfold-user:' + normUser(u)))).slice(0, 20);

async function kek(pw, salt, iter) {
  const base = await S.importKey('raw', TE.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return S.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/* /crear/: genera la llave de un usuario nuevo a partir de su contraseña */
export async function makeUser(name, pw) {
  const kp = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pkcs8 = new Uint8Array(await S.exportKey('pkcs8', kp.privateKey));
  const pub = new Uint8Array(await S.exportKey('raw', kp.publicKey));
  const salt = rnd(16), iv = rnd(12);
  const k = await kek(pw, salt, ITER);
  const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: pub }, k, pkcs8));
  const user = { wayfold: 2, user: String(name).trim(), uid: await userId(name), made: new Date().toISOString().slice(0, 10), pub: b64(pub), kdf: { iter: ITER, salt: b64(salt) }, wrap: { iv: b64(iv), ct: b64(ct) } };
  await unlock(user, pw); /* comprobación */
  return user;
}

/* Abre la llave con la contraseña. Devuelve la llave privada (no exportable) o lanza 'bad-password'. */
export async function unlock(user, pw) {
  const k = await kek(pw, unb64(user.kdf.salt), user.kdf.iter);
  let pkcs8;
  try { pkcs8 = await S.decrypt({ name: 'AES-GCM', iv: unb64(user.wrap.iv), additionalData: unb64(user.pub) }, k, unb64(user.wrap.ct)) }
  catch (e) { const x = new Error('Contraseña incorrecta'); x.code = 'bad-password'; throw x }
  return S.importKey('pkcs8', pkcs8, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
}

/* Llave privada en bruto (para volver a cifrarla con otra contraseña o con el código de recuperación) */
export async function openRaw(user, pw, kdf = user.kdf, wrap = user.wrap) {
  const k = await kek(pw, unb64(kdf.salt), kdf.iter);
  try { return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: unb64(wrap.iv), additionalData: unb64(user.pub) }, k, unb64(wrap.ct))) }
  catch (e) { const x = new Error('Contraseña incorrecta'); x.code = 'bad-password'; throw x }
}
export async function sealRaw(pkcs8, secret, pub, iter = ITER) {
  const salt = rnd(16), iv = rnd(12), k = await kek(secret, salt, iter);
  const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: unb64(pub) }, k, pkcs8));
  return { kdf: { iter, salt: b64(salt) }, wrap: { iv: b64(iv), ct: b64(ct) } };
}
export const importPriv = pkcs8 => S.importKey('pkcs8', pkcs8, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);

export async function wrapKey(priv, peerRaw, salt) {
  const peer = await S.importKey('raw', peerRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const bits = await S.deriveBits({ name: 'ECDH', public: peer }, priv, 256);
  const hk = await S.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: TE.encode('wayfold-member-v2') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export const aes = raw => S.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
export const encWith = async (key, bytes) => { const iv = rnd(12); const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, key, bytes)); const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out };
export const decWith = async (key, buf) => { const u = new Uint8Array(buf); return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12))) };

/* Publicar (Node): cifra una carpeta para sus miembros (lista de llaves de usuario) */
export async function sealer(users) {
  const raw = rnd(32), key = await aes(raw);
  const members = [];
  for (const u of users) {
    const eph = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const salt = rnd(16);
    const k = await wrapKey(eph.privateKey, unb64(u.pub), salt);
    members.push({ uid: u.uid, pub: u.pub, epk: b64(await S.exportKey('raw', eph.publicKey)), salt: b64(salt), key: b64(await encWith(k, raw)) });
  }
  return { head: { wayfold: 2, members }, bytes: b => encWith(key, b), json: async o => b64(await encWith(key, TE.encode(JSON.stringify(o)))) };
}

/* Leer (navegador): con la llave privada del usuario abre la carpeta, si es miembro */
export async function opener(priv, session, vault) {
  const m = (vault.members || []).find(x => x.uid === session.uid && x.pub === session.pub);
  if (!m) { const e = new Error('No tienes acceso a esta carpeta.'); e.code = 'not-member'; throw e }
  const raw = await decWith(await wrapKey(priv, unb64(m.epk), unb64(m.salt)), unb64(m.key));
  const key = await aes(raw);
  return { bytes: b => decWith(key, b), json: async s => JSON.parse(TD.decode(await decWith(key, unb64(s)))) };
}

/* Sesión en este dispositivo: la llave privada queda guardada sin poder exportarse */
const DB = () => new Promise((ok, ko) => { const r = indexedDB.open('wayfold', 2); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('keys')) d.createObjectStore('keys') }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error) });
export const tx = async (mode, fn) => { const db = await DB(); return new Promise((ok, ko) => { const t = db.transaction('keys', mode); const r = fn(t.objectStore('keys')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ko(t.error) }) };
let mem = null; /* sesión sin recordar: solo mientras la pestaña está abierta */
export async function login(name, pw, remember, base = './') {
  const uid = await userId(name);
  const r = await fetch(base + 'users/' + uid + '.json', { cache: 'no-cache' });
  if (!r.ok) { const e = new Error(r.status === 404 ? 'Ese usuario no existe todavía.' : 'No se pudo comprobar el usuario.'); e.code = r.status === 404 ? 'no-user' : 'net'; throw e }
  const user = await r.json();
  const priv = await unlock(user, pw);
  const s = { name: String(name).trim(), uid, pub: user.pub, priv };
  mem = s;
  if (remember) await tx('readwrite', st => st.put(s, 'session')).catch(() => {});
  else sessionStorage.setItem('wayfold.tab', '1');
  return s;
}
export async function session() { if (mem) return mem; try { return (await tx('readonly', st => st.get('session'))) || null } catch (e) { return null } }
export async function logout() { mem = null; sessionStorage.removeItem('wayfold.tab'); await tx('readwrite', st => st.delete('session')).catch(() => {}) }
