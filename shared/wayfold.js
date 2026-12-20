/* Wayfold · cuentas, carpetas y viajes guardados en Supabase, cifrados en el navegador.
   Supabase solo guarda datos ilegibles: la contraseña real nunca sale del dispositivo
   (a Supabase se le manda otra clave derivada de ella). Necesita shared/lib/supabase.js cargado antes. */
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { b64, unb64, rnd, userId, normUser, unlock, makeUser, wrapKey, aes, encWith, decWith, tx } from './wf-lock.js';

const S = crypto.subtle, TE = new TextEncoder(), TD = new TextDecoder();
export const ready = !!(SUPABASE_URL && SUPABASE_KEY && globalThis.supabase);
export const sb = ready ? globalThis.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: 'wayfold-auth' } }) : null;

const email = uid => uid + '@users.wayfold.app';
async function authPw(name, pw) {
  const base = await S.importKey('raw', TE.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await S.deriveBits({ name: 'PBKDF2', salt: TE.encode('wayfold-auth:' + normUser(name)), iterations: 200000, hash: 'SHA-256' }, base, 256);
  return b64(bits);
}
const err = (msg, code) => { const e = new Error(msg); e.code = code; return e };

/* ---------- sesión ---------- */
let cur = null;
async function keep(s, remember) { cur = s; if (remember) await tx('readwrite', st => st.put({ name: s.name, uid: s.uid, pub: s.pub, priv: s.priv, id: s.id }, 'cloud')).catch(() => {}) }
export async function signup(name, pw) {
  if (!ready) throw err('Wayfold aún no está conectado a su base de datos.', 'offline');
  if (normUser(name).length < 3) throw err('El usuario necesita al menos 3 letras.', 'short');
  const u = await makeUser(name, pw);
  const apw = await authPw(name, pw);
  const { error: e0 } = await sb.rpc('wayfold_signup', { u: u.uid, pw: apw });
  if (e0) throw err(e0.code === '23505' || /existe/.test(e0.message) ? 'Ese usuario ya existe. Elige otro nombre.' : 'No se pudo crear: ' + e0.message, 'signup');
  const { data, error } = await sb.auth.signInWithPassword({ email: email(u.uid), password: apw });
  if (error) throw err('Usuario creado, pero no se pudo entrar: ' + error.message, 'signup');
  const { error: e2 } = await sb.from('profiles').insert({ id: data.user.id, uid: u.uid, pub: u.pub, kdf: u.kdf, wrap: u.wrap });
  if (e2) throw err('No se pudo guardar el usuario: ' + e2.message, 'profile');
  const s = { name: String(name).trim(), uid: u.uid, pub: u.pub, priv: await unlock(u, pw), id: data.user.id };
  await keep(s, true); return s;
}
export async function login(name, pw, remember = true) {
  if (!ready) throw err('Wayfold aún no está conectado a su base de datos.', 'offline');
  const uid = await userId(name);
  const { data, error } = await sb.auth.signInWithPassword({ email: email(uid), password: await authPw(name, pw) });
  if (error) throw err(/invalid/i.test(error.message) ? 'Usuario o contraseña incorrectos.' : 'No se pudo entrar: ' + error.message, 'bad-password');
  const { data: p, error: e2 } = await sb.from('profiles').select('*').eq('id', data.user.id).single();
  if (e2 || !p) throw err('Tu usuario no tiene llave guardada.', 'profile');
  const s = { name: String(name).trim(), uid, pub: p.pub, priv: await unlock(p, pw), id: data.user.id };
  await keep(s, remember); return s;
}
export async function session() {
  if (cur) return cur;
  if (!ready) return null;
  const { data } = await sb.auth.getSession();
  if (!data.session) return null;
  try { const s = await tx('readonly', st => st.get('cloud')); if (s && s.id === data.session.user.id) return cur = s } catch (e) {}
  return null;
}
export async function logout() { cur = null; await tx('readwrite', st => st.delete('cloud')).catch(() => {}); if (sb) await sb.auth.signOut().catch(() => {}) }

/* ---------- carpetas ---------- */
async function memberRow(rawKey, folderId, user) {
  const eph = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const salt = rnd(16);
  const k = await wrapKey(eph.privateKey, unb64(user.pub), salt);
  return { folder_id: folderId, user_id: user.id, epk: b64(await S.exportKey('raw', eph.publicKey)), salt: b64(salt), key: b64(await encWith(k, rawKey)) };
}
const keys = new Map();
async function folderKey(s, m) {
  if (keys.has(m.folder_id)) return keys.get(m.folder_id);
  const raw = await decWith(await wrapKey(s.priv, unb64(m.epk), unb64(m.salt)), unb64(m.key));
  const k = { raw, key: await aes(raw) }; keys.set(m.folder_id, k); return k;
}
const encJ = async (key, o) => b64(await encWith(key, TE.encode(JSON.stringify(o))));
const decJ = async (key, s) => JSON.parse(TD.decode(await decWith(key, unb64(s))));

export async function folders() {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const { data: ms, error } = await sb.from('members').select('folder_id,epk,salt,key,folders(id,owner,meta,created_at)').eq('user_id', s.id);
  if (error) throw err('No se pudieron cargar tus carpetas: ' + error.message, 'net');
  const out = [];
  for (const m of ms) { try { const k = await folderKey(s, m); out.push({ id: m.folder_id, owner: m.folders.owner === s.id, created: m.folders.created_at, ...(await decJ(k.key, m.folders.meta)) }) } catch (e) {} }
  return out.sort((a, b) => (a.created || '').localeCompare(b.created || ''));
}
export async function folder(id) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const { data: m, error } = await sb.from('members').select('folder_id,epk,salt,key,folders(id,owner,meta)').eq('user_id', s.id).eq('folder_id', id).maybeSingle();
  if (error) throw err('No se pudo cargar la carpeta: ' + error.message, 'net');
  if (!m) throw err('No estás en esta carpeta.', 'not-member');
  const k = await folderKey(s, m);
  return { id, owner: m.folders.owner === s.id, ...(await decJ(k.key, m.folders.meta)) };
}
export async function createFolder(meta) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const raw = rnd(32), key = await aes(raw), id = crypto.randomUUID();
  meta = { ...meta, people: meta.people || [{ name: s.name, uid: s.uid }] };
  let { error } = await sb.from('folders').insert({ id, owner: s.id, meta: await encJ(key, meta) });
  if (error) throw err('No se pudo crear la carpeta: ' + error.message, 'net');
  ({ error } = await sb.from('members').insert(await memberRow(raw, id, s)));
  if (error) throw err('No se pudo crear la carpeta: ' + error.message, 'net');
  keys.set(id, { raw, key }); return id;
}
export async function updateFolder(id, meta) {
  const k = keys.get(id) || (await folder(id), keys.get(id));
  const { error } = await sb.from('folders').update({ meta: await encJ(k.key, meta) }).eq('id', id);
  if (error) throw err('No se pudo guardar la carpeta: ' + error.message, 'net');
}
export async function deleteFolder(id) { const { error } = await sb.from('folders').delete().eq('id', id); if (error) throw err('No se pudo borrar: ' + error.message, 'net') }
/* Añadir a alguien por su nombre de usuario (tiene que haberse creado el usuario antes).
   alias: el nombre con el que sale en los viajes (si no se pone, el de usuario) */
export async function addMember(id, name, alias) {
  const f = await folder(id); const k = keys.get(id);
  const user = String(name).trim(), uid = await userId(user);
  const { data: p } = await sb.from('profiles').select('id,uid,pub').eq('uid', uid).maybeSingle();
  if (!p) throw err(`No existe el usuario «${user}».`, 'no-user');
  const { error } = await sb.from('members').insert(await memberRow(k.raw, id, p));
  if (error && error.code !== '23505') throw err('No se pudo añadir: ' + error.message, 'net');
  const nm = String(alias || '').trim() || user;
  const ps = (f.people || []).filter(x => x.uid !== uid);
  const same = ps.find(x => !x.uid && [normUser(nm), normUser(user)].includes(normUser(x.name)));
  const people = same ? ps.map(x => x === same ? { name: nm, user, uid } : x) : ps.concat({ name: nm, user, uid });
  const { id: _i, owner: _o, ...meta } = f; await updateFolder(id, { ...meta, people });
}
/* Quitar a alguien: por su posición en la lista (sirve también para nombres sin usuario) */
export async function removeMember(id, idx) {
  const f = await folder(id), ps = (f.people || []).slice(), x = ps[idx];
  if (!x) return;
  const s = await session();
  if (x.uid && s && x.uid === s.uid) throw err('No puedes quitarte a ti mismo de tu carpeta.', 'self');
  if (x.uid) {
    const { data: p } = await sb.from('profiles').select('id').eq('uid', x.uid).maybeSingle();
    if (p) { const { error } = await sb.from('members').delete().eq('folder_id', id).eq('user_id', p.id); if (error) throw err('No se pudo quitar: ' + error.message, 'net') }
  }
  ps.splice(idx, 1);
  const { id: _i, owner: _o, ...meta } = f; await updateFolder(id, { ...meta, people: ps });
}
/* Cambiar el alias (el nombre que sale en los viajes) */
export async function renameMember(id, idx, alias) {
  const f = await folder(id), ps = (f.people || []).slice();
  if (!ps[idx]) return; const nm = String(alias || '').trim(); if (!nm) return;
  ps[idx] = { ...ps[idx], user: ps[idx].user || (ps[idx].uid ? ps[idx].name : undefined), name: nm };
  const { id: _i, owner: _o, ...meta } = f; await updateFolder(id, { ...meta, people: ps });
}

/* ---------- viajes y fotos de una carpeta ---------- */
export async function trips(id) {
  if (!keys.has(id)) await folder(id);
  const { key } = keys.get(id);
  const { data, error } = await sb.from('trips').select('id,data,updated_at').eq('folder_id', id);
  if (error) throw err('No se pudieron cargar los viajes: ' + error.message, 'net');
  const out = {};
  for (const r of data) { try { out[r.id] = await decJ(key, r.data) } catch (e) {} }
  return out;
}
export async function saveTrip(id, tripId, obj) {
  const { key } = keys.get(id);
  const { error } = await sb.from('trips').upsert({ folder_id: id, id: tripId, data: await encJ(key, obj), updated_at: new Date().toISOString() });
  if (error) throw err('No se pudo guardar: ' + error.message, 'net');
}
export async function deleteTrip(id, tripId) { const { error } = await sb.from('trips').delete().eq('folder_id', id).eq('id', tripId); if (error) throw err('No se pudo borrar: ' + error.message, 'net') }
export async function docKey(id) { if (!keys.has(id)) await folder(id); return keys.get(id).key }
export async function uploadImg(id, blob) {
  const { key } = keys.get(id);
  const ext = ({ 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' })[blob.type] || 'jpg';
  const asset = crypto.randomUUID().replace(/-/g, '') + '.' + ext;
  const bytes = await encWith(key, new Uint8Array(await blob.arrayBuffer()));
  const { error } = await sb.storage.from('wayfold').upload(id + '/' + asset + '.bin', new Blob([bytes]), { contentType: 'application/octet-stream' });
  if (error) throw err('No se pudo subir la foto: ' + error.message, 'net');
  return asset;
}
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
export async function img(id, asset) {
  const { key } = keys.get(id);
  const { data, error } = await sb.storage.from('wayfold').download(id + '/' + asset + '.bin');
  if (error) throw err('Foto no disponible', 'net');
  return new Blob([await decWith(key, new Uint8Array(await data.arrayBuffer()))], { type: MIME[asset.split('.').pop()] || 'application/octet-stream' });
}
export async function deleteImg(id, asset) { await sb.storage.from('wayfold').remove([id + '/' + asset + '.bin']) }
