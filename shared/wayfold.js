/* Wayfold · cuentas, carpetas y viajes guardados en Supabase, cifrados en el navegador.
   Supabase solo guarda datos ilegibles: la contraseña real nunca sale del dispositivo
   (a Supabase se le manda otra clave derivada de ella). Necesita shared/lib/supabase.js cargado antes. */
import { SUPABASE_URL, SUPABASE_KEY } from './config.js?v=82';
import { b64, unb64, rnd, userId, normUser, unlock, makeUser, wrapKey, aes, encWith, decWith, tx, openRaw, sealRaw, importPriv } from './wf-lock.js?v=82';
import { unir, igual } from './unir.js?v=82';
export { unir };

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
export const ROOT = new URL('../', import.meta.url).href;
const b64u = u => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => unb64(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4));

/* ---------- sin conexión: copia cifrada en el dispositivo ----------
   Se guarda lo mismo que manda Supabase (ilegible sin la llave). Si no hay red, se lee de aquí,
   y los cambios se guardan en una cola que se envía al volver la conexión. */
const cput = (k, v) => tx('readwrite', st => st.put(v, 'c:' + k)).catch(() => {});
const cget = k => tx('readonly', st => st.get('c:' + k)).catch(() => null);
const cdel = k => tx('readwrite', st => st.delete('c:' + k)).catch(() => {});
export const isNetErr = e => (typeof navigator !== 'undefined' && navigator.onLine === false) || /fetch|network|load failed|timeout|offline/i.test(String((e && (e.message || e)) || ''));
let offline = false;
const setOff = v => { if (v !== offline) { offline = v; try { dispatchEvent(new CustomEvent('wf-net', { detail: { offline: v } })) } catch (e) {} } };
export const isOffline = () => offline;

/* ---------- sesión ---------- */
let cur = null;
async function keep(s, remember) { cur = s; if (remember) await tx('readwrite', st => st.put({ name: s.name, uid: s.uid, pub: s.pub, priv: s.priv, id: s.id }, 'cloud')).catch(() => {}) }
/* inv: el id de la invitación. Sin una vigente, el servidor no crea el usuario (supabase/alta-invitacion.sql). */
export async function signup(name, pw, contacto, ficha, inv) {
  if (!ready) throw err('Wayfold aún no está conectado a su base de datos.', 'offline');
  if (normUser(name).length < 3) throw err('El usuario necesita al menos 3 letras.', 'short');
  if (!inv) throw err('Para crear tu usuario necesitas una invitación.', 'invite');
  const u = await makeUser(name, pw);
  const apw = await authPw(name, pw);
  let { error: e0 } = await sb.rpc('wayfold_signup', { u: u.uid, pw: apw, inv });
  /* mientras no se haya pegado alta-invitacion.sql, el servidor solo conoce el alta de antes */
  if (e0 && e0.code === 'PGRST202') ({ error: e0 } = await sb.rpc('wayfold_signup', { u: u.uid, pw: apw }));
  if (e0 && /invitaci/.test(e0.message)) throw err('La invitación ha caducado o ya no existe. Pide otra a quien te la mandó.', 'invite');
  if (e0) throw err(e0.code === '23505' || /existe/.test(e0.message) ? 'Ese usuario ya existe. Elige otro nombre.' : 'No se pudo crear: ' + e0.message, 'signup');
  const { data, error } = await sb.auth.signInWithPassword({ email: email(u.uid), password: apw });
  if (error) throw err('Usuario creado, pero no se pudo entrar: ' + error.message, 'signup');
  const { error: e2 } = await sb.from('profiles').insert({ id: data.user.id, uid: u.uid, pub: u.pub, kdf: u.kdf, wrap: u.wrap });
  if (e2) throw err('No se pudo guardar el usuario: ' + e2.message, 'profile');
  const s = { name: String(name).trim(), uid: u.uid, pub: u.pub, priv: await unlock(u, pw), id: data.user.id };
  await keep(s, true);
  /* si el correo no se puede guardar, el usuario ya está creado: el portal se lo vuelve a pedir */
  if (contacto) await saveContact(contacto).catch(() => {});
  if (ficha) await saveFicha(ficha).catch(() => {});
  return s;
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
  let data = { session: null };
  try { ({ data } = await sb.auth.getSession()) } catch (e) {}
  if (!data.session) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { try { const s = await tx('readonly', st => st.get('cloud')); if (s) { setOff(true); return cur = s } } catch (e) {} }
    return null;
  }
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
  let { data: ms, error } = await sb.from('members').select('folder_id,epk,salt,key,folders(id,owner,meta,created_at)').eq('user_id', s.id);
  if (error) { if (isNetErr(error) && (ms = await cget('m:' + s.id))) setOff(true); else throw err('No se pudieron cargar tus carpetas: ' + error.message, 'net') }
  else { setOff(false); cput('m:' + s.id, ms) }
  const out = [];
  for (const m of ms) { try { const k = await folderKey(s, m); out.push({ id: m.folder_id, owner: m.folders.owner === s.id, created: m.folders.created_at, ...(await decJ(k.key, m.folders.meta)) }) } catch (e) {} }
  return out.sort((a, b) => (a.created || '').localeCompare(b.created || ''));
}
export async function folder(id) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  let { data: m, error } = await sb.from('members').select('folder_id,epk,salt,key,folders(id,owner,meta,created_at)').eq('user_id', s.id).eq('folder_id', id).maybeSingle();
  if (error) { const ms = isNetErr(error) && await cget('m:' + s.id); if (ms) { setOff(true); m = ms.find(x => x.folder_id === id) || null } else throw err('No se pudo cargar la carpeta: ' + error.message, 'net') }
  else if (m) { setOff(false); const ms = (await cget('m:' + s.id)) || []; cput('m:' + s.id, ms.filter(x => x.folder_id !== id).concat(m)) }
  if (!m) throw err('No estás en esta carpeta.', 'not-member');
  const k = await folderKey(s, m);
  return { id, owner: m.folders.owner === s.id, created: m.folders.created_at, ...(await decJ(k.key, m.folders.meta)) };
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
export async function updateFolder(id, full) {
  const { id: _i, owner: _o, created: _c, ...meta } = full;
  const k = keys.get(id) || (await folder(id), keys.get(id));
  const enc = await encJ(k.key, meta);
  const { error } = await sb.from('folders').update({ meta: enc }).eq('id', id);
  if (error) throw err(isNetErr(error) ? 'Sin conexión: los ajustes se guardarán cuando vuelvas a tener red.' : 'No se pudo guardar la carpeta: ' + error.message, 'net');
  const s = await session(); if (s) { const ms = (await cget('m:' + s.id)) || []; ms.forEach(x => { if (x.folder_id === id && x.folders) x.folders.meta = enc }); cput('m:' + s.id, ms) }
}
/* Cambiar el nombre o la portada: parte de lo último guardado, para no pisar cambios de otros miembros.
   Un campo con valor null se borra. */
export async function editFolder(id, patch) {
  const old = await folder(id), meta = { ...old, ...patch };
  for (const k in patch) if (patch[k] === null) delete meta[k];
  await updateFolder(id, meta);
  if (old.coverImg && old.coverImg !== meta.coverImg) deleteImg(id, old.coverImg).catch(() => {});
}
/* Quién puede cambiar la carpeta: quien la creó y los administradores que nombró */
export const canEditFolder = (f, uid) => !!(f.owner || (uid && (f.admins || []).includes(uid)));
export async function deleteFolder(id) { const { error } = await sb.from('folders').delete().eq('id', id); if (error) throw err('No se pudo borrar: ' + error.message, 'net') }
/* Personas de la carpeta (meta.people): { name, user, uid }. Quien aún no tiene cuenta es { name, k }: sale en los viajes
   y en las cuentas, pero no puede abrir nada. En los viajes cada persona se guarda por su clave: uid, k o, en las
   carpetas antiguas, el nombre. Al ponerle su cuenta la clave pasa a ser el uid y la anterior se queda en «antes»,
   para que siga siendo la misma persona en los viajes ya guardados. */
export const personKey = p => p.uid || p.k || p.name;
export function linkPerson(ps, who, user, uid, alias) {
  const dup = ps.find(x => x !== who && x.uid === uid), { k: _k, antes, ...rest } = who;
  const old = [...new Set([...(antes || []), ...((dup && dup.antes) || []), ...(who.uid ? [] : [personKey(who)])])];
  const p = { ...rest, name: alias || who.name, user, uid }; if (old.length) p.antes = old;
  return ps.filter(x => x !== dup).map(x => x === who ? p : x);
}
/* Añadir a alguien que todavía no tiene cuenta */
export async function addPending(id, name) {
  const f = await folder(id), ps = f.people || [], nm = String(name || '').trim().replace(/\s+/g, ' ');
  if (!nm) throw err('Escribe su nombre.', 'name');
  if (ps.some(x => normUser(x.name) === normUser(nm))) throw err(`Ya hay alguien que se llama «${nm}» en esta carpeta.`, 'dup');
  await updateFolder(id, { ...f, people: ps.concat({ name: nm, k: 'p-' + b64u(rnd(9)) }) });
}
/* Añadir a alguien por su nombre de usuario (tiene que haberse creado el usuario antes).
   alias: el nombre con el que sale en los viajes (si no se pone, el de usuario).
   pend: la clave de la persona sin cuenta a la que pertenece ese usuario, para que pase a ser la misma */
export async function addMember(id, name, alias, pend) {
  const f = await folder(id); const k = keys.get(id);
  const user = String(name).trim(), uid = await userId(user);
  const { data: p } = await sb.from('profiles').select('id,uid,pub').eq('uid', uid).maybeSingle();
  if (!p) throw err(`No existe el usuario «${user}».`, 'no-user');
  const ps = f.people || [], who = pend && ps.find(x => !x.uid && personKey(x) === pend), s = await session();
  if (pend && !who) throw err('Esa persona ya no está en la lista. Cierra y vuelve a abrir los miembros.', 'gone');
  if (pend && uid === s.uid) throw err('Ese es tu propio usuario. Escribe el de la otra persona.', 'self');
  const { error } = await sb.from('members').insert(await memberRow(k.raw, id, p));
  if (error && error.code !== '23505') throw err('No se pudo añadir: ' + error.message, 'net');
  const nm = String(alias || '').trim() || user, ya = ps.find(x => x.uid === uid);
  const same = who || ya || ps.find(x => !x.uid && [normUser(nm), normUser(user)].includes(normUser(x.name)));
  const people = same ? linkPerson(ps, same, user, uid, who ? who.name : nm) : ps.concat({ name: nm, user, uid });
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
  if (!ps[idx].uid && !ps[idx].k) ps[idx].k = ps[idx].name; // su clave no cambia aunque cambie el nombre
  ps[idx] = { ...ps[idx], user: ps[idx].user || (ps[idx].uid ? ps[idx].name : undefined), name: nm };
  const { id: _i, owner: _o, ...meta } = f; await updateFolder(id, { ...meta, people: ps });
}

/* ---------- viajes y fotos de una carpeta ---------- */
/* Varias personas pueden cambiar un viaje a la vez. BASE recuerda la última versión guardada que conoce este dispositivo.
   Al guardar, si alguien ha guardado antes, se unen los dos cambios (unir.js) en vez de pisar el suyo.
   VEZ cuenta los guardados de cada viaje, para descartar una lectura que empezó antes. */
const BASE = new Map(), VEZ = new Map(), TURNO = new Map(), EN_COLA = new Set();
const kv = (id, tid) => id + '/' + tid, copia = o => JSON.parse(JSON.stringify(o));
const sinId = o => { const c = copia(o); delete c.id; return c };
/* Los guardados del mismo viaje van de uno en uno */
function porTurno(k, fn) {
  const sumar = () => VEZ.set(k, (VEZ.get(k) || 0) + 1); sumar();
  const p = (TURNO.get(k) || Promise.resolve()).then(fn).finally(sumar); TURNO.set(k, p.catch(() => {})); return p;
}
/* Los cambios en cola guardan también de qué versión salieron. Las colas antiguas solo tienen los datos. */
const deCola = v => typeof v === 'string' ? { data: v } : v;
async function baseDeCola(key, v) { return v.base ? { at: v.at, obj: await decJ(key, v.base) } : null }
async function leer(id) {
  if (!keys.has(id)) await folder(id);
  const { key } = keys.get(id);
  let { data, error } = await sb.from('trips').select('id,data,updated_at').eq('folder_id', id);
  if (error) { if (isNetErr(error) && (data = await cget('t:' + id))) setOff(true); else throw err('No se pudieron cargar los viajes: ' + error.message, 'net') }
  else { setOff(false); cput('t:' + id, data) }
  const rows = new Map();
  for (const r of data) { let o; try { o = await decJ(key, r.data) } catch (e) {} rows.set(r.id, { at: r.updated_at, obj: o }) }
  return { key, rows, red: !error };
}
export async function trips(id) {
  const { key, rows, red } = await leer(id), out = {};
  const q = (await cget('q:' + id)) || {};
  for (const [tid, r] of rows) if (r.obj && !q[tid]) { out[tid] = copia(r.obj); if (!BASE.has(kv(id, tid))) BASE.set(kv(id, tid), r) }
  for (const tid in q) {
    try { const v = deCola(q[tid]); out[tid] = await decJ(key, v.data); EN_COLA.add(kv(id, tid)); const b = await baseDeCola(key, v); if (b && !BASE.has(kv(id, tid))) BASE.set(kv(id, tid), b) } catch (e) {}
  }
  if (red) flush();
  return out;
}
/* Trae lo que han cambiado otros. actual(tid) da lo que tiene ahora la página.
   Devuelve los viajes que cambian, ya unidos, y los que ha borrado otra persona. */
export async function novedades(id, actual) {
  const antes = new Map(VEZ), { rows, red } = await leer(id), cambios = {}, borrados = [];
  if (!red) return { cambios, borrados };
  const q = (await cget('q:' + id)) || {}, quieto = tid => !q[tid] && antes.get(kv(id, tid)) === VEZ.get(kv(id, tid));
  for (const [tid, r] of rows) {
    const k = kv(id, tid), b = BASE.get(k);
    if (!r.obj || !quieto(tid) || (b && b.at === r.at)) continue;
    const yo = actual(tid); BASE.set(k, r);
    const nuevo = yo ? unir(b ? b.obj : null, sinId(yo), r.obj) : r.obj;
    if (!yo || !igual(nuevo, sinId(yo))) cambios[tid] = copia(nuevo);
  }
  /* Supabase devuelve como mucho 1000 filas: con la lista cortada no se sabe qué falta */
  if (rows.size < 1000) for (const k of [...BASE.keys()]) {
    const tid = k.slice(id.length + 1);
    if (k.startsWith(id + '/') && !rows.has(tid) && quieto(tid)) { BASE.delete(k); borrados.push(tid) }
  }
  if (Object.keys(q).length) flush();
  return { cambios, borrados };
}
/* Guarda sobre la versión b y devuelve lo que ha quedado guardado. Solo escribe si nadie ha guardado entre medias. */
async function subir(id, tid, key, obj, b) {
  const t = () => sb.from('trips');
  for (let i = 0; i < 6; i++) {
    const data = await encJ(key, obj), updated_at = new Date().toISOString();
    if (b && b.at) {
      const { data: r, error } = await t().update({ data, updated_at }).eq('folder_id', id).eq('id', tid).eq('updated_at', b.at).select('updated_at');
      if (error) throw error;
      if (r && r.length) return { at: r[0].updated_at, obj, data };
    } else {
      const { data: r, error } = await t().insert({ folder_id: id, id: tid, data, updated_at }).select('updated_at');
      if (!error) return { at: r[0].updated_at, obj, data };
      if (error.code !== '23505') throw error;
    }
    const { data: s, error } = await t().select('data,updated_at').eq('folder_id', id).eq('id', tid).maybeSingle();
    if (error) throw error;
    if (!s) { if (b) throw err('Otra persona ha borrado este viaje.', 'gone'); continue }
    const suyo = await decJ(key, s.data);
    obj = unir(b ? b.obj : null, obj, suyo); b = { at: s.updated_at, obj: suyo };
  }
  throw err('No se pudo guardar: hay muchos cambios a la vez.', 'net');
}
async function aCache(id, tid, r) {
  const c = await cget('t:' + id); if (!c) return;
  const i = c.findIndex(x => x.id === tid), x = { id: tid, data: r.data, updated_at: r.at }; if (i >= 0) c[i] = x; else c.push(x);
  await cput('t:' + id, c);
}
async function fueraDeCola(id, tid) { const q = (await cget('q:' + id)) || {}; if (!q[tid]) return; delete q[tid]; Object.keys(q).length ? await cput('q:' + id, q) : await cdel('q:' + id) }
/* Devuelve { unido } si había cambios de otra persona: la página tiene que quedarse con esa versión */
export function saveTrip(id, tripId, o) {
  const obj = sinId(o), k = kv(id, tripId);
  return porTurno(k, async () => {
    const { key } = keys.get(id), b = BASE.get(k);
    try {
      const r = await subir(id, tripId, key, obj, b);
      BASE.set(k, { at: r.at, obj: copia(r.obj) }); setOff(false);
      await fueraDeCola(id, tripId); await aCache(id, tripId, r);
      return igual(r.obj, obj) ? undefined : { unido: copia(r.obj) };
    } catch (e) {
      if (e.code === 'gone') { BASE.delete(k); await fueraDeCola(id, tripId); throw e }
      if (!isNetErr(e)) throw err('No se pudo guardar: ' + e.message, 'net');
      const q = (await cget('q:' + id)) || {}, v = { data: await encJ(key, obj) };
      if (b) { v.base = await encJ(key, b.obj); v.at = b.at }
      q[tripId] = v; await cput('q:' + id, q); EN_COLA.add(k); setOff(true); return { queued: true };
    }
  });
}
/* Envía lo que se guardó sin conexión, unido a lo que hayan guardado otros mientras tanto */
let flushing = false;
export async function flush() {
  if (flushing || !sb) return; flushing = true;
  try {
    const ks = (await tx('readonly', st => st.getAllKeys()).catch(() => [])) || [];
    for (const ck of ks) {
      if (typeof ck !== 'string' || !ck.startsWith('c:q:')) continue;
      const fid = ck.slice(4);
      try { if (!keys.has(fid)) await folder(fid) } catch (e) { if (isNetErr(e)) return; continue }
      const { key } = keys.get(fid);
      for (const tid of Object.keys((await cget('q:' + fid)) || {})) {
        const sigue = await porTurno(kv(fid, tid), async () => {
          const q = (await cget('q:' + fid)) || {}; if (!q[tid]) return true;
          const v = deCola(q[tid]);
          try {
            const o = await decJ(key, v.data), r = await subir(fid, tid, key, o, await baseDeCola(key, v)), k = kv(fid, tid);
            await aCache(fid, tid, r);
            /* La página abierta parte de lo que envió. Si había cambios de otros, la fecha no coincide y novedades() los trae */
            if (EN_COLA.delete(k)) BASE.set(k, { at: igual(r.obj, o) ? r.at : '1970-01-01T00:00:00Z', obj: o });
          }
          catch (e) { if (isNetErr(e)) return false; if (e.code !== 'gone') return true }
          await fueraDeCola(fid, tid); return true;
        });
        if (!sigue) return;
      }
    }
    setOff(false);
  } finally { flushing = false }
}
export async function pendingCount(id) { const q = (await cget('q:' + id)) || {}; return Object.keys(q).length }
if (typeof addEventListener === 'function') addEventListener('online', () => flush());
export function deleteTrip(id, tripId) {
  return porTurno(kv(id, tripId), async () => {
    const { error } = await sb.from('trips').delete().eq('folder_id', id).eq('id', tripId); if (error) throw err('No se pudo borrar: ' + error.message, 'net');
    BASE.delete(kv(id, tripId)); await fueraDeCola(id, tripId);
  });
}
export async function docKey(id) { if (!keys.has(id)) await folder(id); return keys.get(id).key }
export async function uploadImg(id, blob) {
  const { key } = keys.get(id);
  const ext = ({ 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' })[blob.type] || 'jpg';
  const asset = crypto.randomUUID().replace(/-/g, '') + '.' + ext;
  const bytes = await encWith(key, new Uint8Array(await blob.arrayBuffer()));
  const { error } = await sb.storage.from('wayfold').upload(id + '/' + asset + '.bin', new Blob([bytes]), { contentType: 'application/octet-stream' });
  if (error) throw err('No se pudo subir la foto: ' + error.message, 'net');
  cput('i:' + id + '/' + asset + '.bin', bytes);
  return asset;
}
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
export async function img(id, asset) {
  const { key } = keys.get(id);
  const path = id + '/' + asset + '.bin';
  let bytes = null;
  const { data, error } = await sb.storage.from('wayfold').download(path);
  if (error) { bytes = await cget('i:' + path); if (!bytes) throw err('Foto no disponible', 'net') }
  else { bytes = new Uint8Array(await data.arrayBuffer()); cput('i:' + path, bytes) }
  return new Blob([await decWith(key, bytes)], { type: MIME[asset.split('.').pop()] || 'application/octet-stream' });
}
export async function deleteImg(id, asset) { await sb.storage.from('wayfold').remove([id + '/' + asset + '.bin']); cdel('i:' + id + '/' + asset + '.bin') }

/* ---------- listo para salir ----------
   guardado() mira qué hay en este dispositivo sin descargar nada. Las otras dos guardan lo que falta y, al revés que
   cput, avisan si no se ha podido (code 'sitio': el dispositivo no tiene espacio). */
export async function guardado(id, assets) {
  const s = await session(), K = new Set(await tx('readonly', st => st.getAllKeys())), ms = (s && await cget('m:' + s.id)) || [];
  return { viaje: K.has('c:t:' + id) && ms.some(m => m.folder_id === id), faltan: assets.filter(a => !K.has('c:i:' + id + '/' + a + '.bin')) };
}
const guarda = (k, v) => tx('readwrite', st => st.put(v, 'c:' + k)).catch(e => { throw err('No se pudo guardar en este dispositivo.', /quota/i.test((e && e.name) || '') ? 'sitio' : 'disco') });
export async function guardaImg(id, asset) {
  const path = id + '/' + asset + '.bin', { data, error } = await sb.storage.from('wayfold').download(path);
  if (error) throw err('No se pudo descargar.', isNetErr(error) ? 'net' : 'falta');
  await guarda('i:' + path, new Uint8Array(await data.arrayBuffer()));
}
export async function guardaCarpeta(id) {
  await folder(id);
  const { data, error } = await sb.from('trips').select('id,data,updated_at').eq('folder_id', id);
  if (error) throw err('No se pudieron cargar los viajes: ' + error.message, 'net');
  await guarda('t:' + id, data);
}

/* ---------- código de recuperación ----------
   La llave privada se guarda también cifrada con un código largo que solo tiene el usuario.
   Con el código se puede poner una contraseña nueva sin perder nada. */
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const newCode = () => [...rnd(20)].map(x => CODE_ABC[x % 32]).join('').match(/.{4}/g).join('-');
async function proofOf(name, code) {
  const base = await S.importKey('raw', TE.encode(normCode(code)), 'PBKDF2', false, ['deriveBits']);
  return b64(await S.deriveBits({ name: 'PBKDF2', salt: TE.encode('wayfold-recovery:' + normUser(name)), iterations: 200000, hash: 'SHA-256' }, base, 256));
}
async function myProfile() {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const { data: p, error } = await sb.from('profiles').select('*').eq('id', s.id).single();
  if (error || !p) throw err('No se pudo leer tu usuario.', 'profile');
  return { s, p };
}
export async function hasRecovery() { try { const { p } = await myProfile(); return !!p.rwrap } catch (e) { return false } }
/* Crea (o cambia) el código. Pide la contraseña para poder volver a cifrar la llave. */
export async function setRecovery(pw) {
  const { s, p } = await myProfile();
  const raw = await openRaw(p, pw);
  const code = newCode(), r = await sealRaw(raw, normCode(code), p.pub, 200000);
  const { error } = await sb.from('profiles').update({ rkdf: r.kdf, rwrap: r.wrap }).eq('id', s.id);
  if (error) throw err(/rwrap|rkdf|column/i.test(error.message) ? 'Falta un ajuste en la base de datos (fix-2.sql).' : 'No se pudo guardar el código: ' + error.message, 'net');
  const { error: e2 } = await sb.rpc('wayfold_set_recovery', { proof: await proofOf(s.name, code) });
  if (e2) throw err('No se pudo guardar el código: ' + e2.message, 'net');
  return code;
}
export async function recover(name, code, pw) {
  if (!ready) throw err('Wayfold aún no está conectado a su base de datos.', 'offline');
  const uid = await userId(name);
  const { data, error } = await sb.rpc('recover_key', { u: uid });
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) throw err('Ese usuario no existe o no tiene código de recuperación.', 'no-code');
  let raw; try { raw = await openRaw(row, normCode(code), row.rkdf, row.rwrap) } catch (e) { throw err('El código no es correcto.', 'bad-code') }
  const apw = await authPw(name, pw);
  const { data: ok, error: e2 } = await sb.rpc('wayfold_recover', { u: uid, proof: await proofOf(name, code), pw: apw });
  if (e2 || !ok) throw err('El código no es correcto.', 'bad-code');
  const { data: au, error: e3 } = await sb.auth.signInWithPassword({ email: email(uid), password: apw });
  if (e3) throw err('No se pudo entrar: ' + e3.message, 'signup');
  const w = await sealRaw(raw, pw, row.pub);
  await sb.from('profiles').update({ kdf: w.kdf, wrap: w.wrap }).eq('id', au.user.id);
  const s = { name: String(name).trim(), uid, pub: row.pub, priv: await importPriv(raw), id: au.user.id };
  await keep(s, true); return s;
}

/* ---------- invitar por enlace ----------
   La clave de la carpeta se guarda cifrada con otra clave que solo va en el enlace (tras el #, que no llega a ningún servidor). */
export async function createInvite(id) {
  if (!keys.has(id)) await folder(id);
  const ik = rnd(32), key = b64(await encWith(await aes(ik), keys.get(id).raw));
  const { data, error } = await sb.from('invites').insert({ folder_id: id, key }).select('id,expires_at').single();
  if (error) throw err(/invites|relation/i.test(error.message) ? 'Falta un ajuste en la base de datos (fix-2.sql).' : 'No se pudo crear la invitación: ' + error.message, 'net');
  return { id: data.id, expires: data.expires_at, link: ROOT + '?unirse=' + data.id + '#k=' + b64u(ik) };
}
export async function invites(id) { const { data } = await sb.from('invites').select('id,created_at,expires_at').eq('folder_id', id); return (data || []).filter(x => !x.expires_at || new Date(x.expires_at) > new Date()) }
export async function revokeInvite(inv) { const { error } = await sb.from('invites').delete().eq('id', inv); if (error) throw err('No se pudo anular: ' + error.message, 'net') }
export async function joinInvite(inv, k) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const sinRed = () => err('No hay conexión. Tu invitación sigue aquí: vuelve a intentarlo.', 'net');
  const { data, error: e0 } = await sb.rpc('invite_get', { i: inv });
  if (e0) throw isNetErr(e0) ? sinRed() : err('No se pudo abrir la invitación: ' + e0.message, 'net');
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw err('La invitación ha caducado o ya no existe. Pide otra a quien te la mandó.', 'expired');
  let raw; try { raw = await decWith(await aes(unb64u(k)), unb64(row.key)) } catch (e) { throw err('El enlace está incompleto. Ábrelo entero, tal y como te lo mandaron.', 'bad-link') }
  const m = await memberRow(raw, row.folder_id, s);
  const { error } = await sb.rpc('wayfold_join', { i: inv, epk: m.epk, salt: m.salt, k: m.key });
  if (error) throw isNetErr(error) ? sinRed() : err('No se pudo entrar en la carpeta: ' + error.message, 'net');
  keys.delete(row.folder_id);
  const f = await folder(row.folder_id);
  if (!(f.people || []).some(x => x.uid === s.uid)) {
    const ps = f.people || [], same = ps.find(x => !x.uid && normUser(x.name) === normUser(s.name));
    const people = same ? linkPerson(ps, same, s.name, s.uid) : ps.concat({ name: s.name, user: s.name, uid: s.uid });
    const { id: _i, owner: _o, ...meta } = f; await updateFolder(row.folder_id, { ...meta, people }).catch(() => {});
  }
  return row.folder_id;
}

/* ---------- enlace de solo lectura ----------
   Copia del viaje sin localizadores, cuentas, documentos ni diario, cifrada con una clave que solo va en el enlace. */
export function shareClean(t) {
  const drop = o => { const c = { ...o }; ['conf', 'room', 'notes', 'transferTip', 'transferSource', 'url', 'pedir', 'blurb', 'img', 'imgs', 'tira', 'imgBy', 'imgSrc', 'wpic', 'cost', 'price', 'paid', 'amount'].forEach(k => delete c[k]); return c };
  const out = {};
  ['name', 'greeting', 'subtitle', 'start', 'end', 'travellers', 'notes', 'utcOffset'].forEach(k => { if (t[k] != null) out[k] = t[k] });
  ['events', 'flights', 'hotels', 'restaurants', 'places'].forEach(k => { out[k] = (t[k] || []).map(drop) });
  return out;
}
export async function shareTrip(id, tripId, t, share) {
  if (!keys.has(id)) await folder(id);
  const sk = share ? unb64u(share.k) : rnd(32);
  const data = b64(await encWith(await aes(sk), TE.encode(JSON.stringify({ v: 1, folder: (await folder(id)).name || '', at: new Date().toISOString(), trip: shareClean(t) }))));
  if (share) { const { error } = await sb.from('shares').update({ data, updated_at: new Date().toISOString() }).eq('id', share.id); if (error) throw err('No se pudo actualizar el enlace: ' + error.message, 'net'); return share }
  const { data: r, error } = await sb.from('shares').insert({ folder_id: id, trip_id: tripId, data }).select('id').single();
  if (error) throw err(/shares|relation/i.test(error.message) ? 'Falta un ajuste en la base de datos (fix-2.sql).' : 'No se pudo crear el enlace: ' + error.message, 'net');
  return { id: r.id, k: b64u(sk) };
}
export const shareLink = sh => ROOT + 'v/?s=' + sh.id + '#k=' + sh.k;
export async function unshare(shareId) { const { error } = await sb.from('shares').delete().eq('id', shareId); if (error) throw err('No se pudo quitar el enlace: ' + error.message, 'net') }
export async function readShare(sid, k) {
  const { data, error } = await sb.rpc('share_get', { i: sid });
  if (error || !data) throw err('Este enlace ya no está disponible.', 'gone');
  try { return JSON.parse(TD.decode(await decWith(await aes(unb64u(k)), unb64(data)))) } catch (e) { throw err('El enlace está incompleto. Ábrelo entero, tal y como te lo mandaron.', 'bad-link') }
}

/* ---------- borrar mi cuenta ----------
   Borra mis carpetas (con sus viajes y fotos), me quita de las carpetas de otros y borra el usuario. */
export async function deleteAccount(say = () => {}) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const fs = await folders();
  try { const { data } = await sb.storage.from('wayfold').list(s.id, { limit: 1000 }); if (data && data.length) await sb.storage.from('wayfold').remove(data.map(o => s.id + '/' + o.name)) } catch (e) {}
  for (const f of fs) {
    if (f.owner) {
      say('Borrando ' + (f.name || 'carpeta') + '…');
      try { const { data } = await sb.storage.from('wayfold').list(f.id, { limit: 1000 }); const ps = (data || []).map(o => f.id + '/' + o.name); for (let i = 0; i < ps.length; i += 100) await sb.storage.from('wayfold').remove(ps.slice(i, i + 100)) } catch (e) {}
      await deleteFolder(f.id);
    } else {
      try { const ps = (f.people || []).filter(x => x.uid !== s.uid); const { id: _i, owner: _o, created: _c, ...meta } = f; await updateFolder(f.id, { ...meta, people: ps }) } catch (e) {}
    }
  }
  say('Borrando tu usuario…');
  const { error } = await sb.rpc('wayfold_delete_me');
  if (error) throw err(/function|wayfold_delete_me/i.test(error.message) ? 'Falta un ajuste en la base de datos (fix-2.sql).' : 'No se pudo borrar el usuario: ' + error.message, 'net');
  try { const ks = (await tx('readonly', st => st.getAllKeys())) || []; for (const k of ks) if (String(k).startsWith('c:')) await tx('readwrite', st => st.delete(k)) } catch (e) {}
  await logout();
}

/* ---------- cuenta: contraseña, nombre visible, carpetas ---------- */
/* Cambiar la contraseña: se vuelve a cifrar la llave privada con la nueva y se cambia la de entrada. */
export async function changePassword(oldPw, newPw) {
  const { s, p } = await myProfile();
  const raw = await openRaw(p, oldPw);
  const w = await sealRaw(raw, newPw, p.pub);
  const { error } = await sb.from('profiles').update({ kdf: w.kdf, wrap: w.wrap }).eq('id', s.id);
  if (error) throw err('No se pudo cambiar: ' + error.message, 'net');
  const { error: e2 } = await sb.auth.updateUser({ password: await authPw(s.name, newPw) });
  if (e2) { await sb.from('profiles').update({ kdf: p.kdf, wrap: p.wrap }).eq('id', s.id); throw err('No se pudo cambiar: ' + e2.message, 'net') }
}
/* El nombre con el que sales en los viajes, en todas tus carpetas */
export async function setDisplayName(name) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const nm = String(name || '').trim(); if (!nm) return 0;
  let n = 0;
  for (const f of await folders()) { const i = (f.people || []).findIndex(x => x.uid === s.uid); if (i >= 0 && f.people[i].name !== nm) { await renameMember(f.id, i, nm); n++ } }
  return n;
}
/* Borrar una carpeta con todos sus viajes y fotos (solo quien la creó) */
export async function deleteFolderAll(id) {
  try { const { data } = await sb.storage.from('wayfold').list(id, { limit: 1000 }); const ps = (data || []).map(o => id + '/' + o.name); for (let i = 0; i < ps.length; i += 100) await sb.storage.from('wayfold').remove(ps.slice(i, i + 100)) } catch (e) {}
  await deleteFolder(id);
}
/* Salir de una carpeta de otra persona */
export async function leaveFolder(id) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  try { const f = await folder(id); const { id: _i, owner: _o, ...meta } = f; await updateFolder(id, { ...meta, people: (f.people || []).filter(x => x.uid !== s.uid), admins: (f.admins || []).filter(u => u !== s.uid) }) } catch (e) {}
  const { error } = await sb.from('members').delete().eq('folder_id', id).eq('user_id', s.id);
  if (error) throw err('No se pudo salir: ' + error.message, 'net');
  keys.delete(id);
}

/* ---------- correo de contacto ----------
   No va cifrado: hay que poder leerlo para escribir. Cada usuario solo ve el suyo (supabase/fix-3.sql). */
const faltan = (error, que) => err(/^(PGRST205|42P01)$/.test(error.code || '') ? 'Todavía no está disponible. Vuelve en un rato.' : que + ': ' + error.message, /^(PGRST205|42P01)$/.test(error.code || '') ? 'no-table' : 'net');
export async function contact() {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const { data, error } = await sb.from('contactos').select('email,alertas,noticias').eq('id', s.id).maybeSingle();
  if (error) throw faltan(error, 'No se pudo cargar tu correo');
  return data || null;
}
export async function saveContact({ email: e, alertas, noticias }) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const m = String(e || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) throw err('Escribe un correo válido.', 'email');
  const c = { email: m, alertas: !!alertas, noticias: !!noticias };
  const { error } = await sb.from('contactos').upsert({ id: s.id, ...c });
  if (error) throw faltan(error, 'No se pudo guardar tu correo');
  return c;
}
export async function removeContact() {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const { error } = await sb.from('contactos').delete().eq('id', s.id);
  if (error) throw faltan(error, 'No se pudo quitar tu correo');
}

/* ---------- ficha del usuario y panel del gestor ----------
   La ficha tampoco va cifrada. Cada usuario solo ve la suya, y el gestor las ve todas (supabase/fix-4.sql). */
export async function ficha() {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const { data, error } = await sb.from('fichas').select('alias,nacimiento,planes').eq('id', s.id).maybeSingle();
  if (error) throw faltan(error, 'No se pudieron cargar tus datos');
  return data || null;
}
export async function saveFicha({ alias, nacimiento, planes }) {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const d = { alias: String(alias || '').trim() || null, nacimiento: nacimiento || null, planes: planes || [] };
  const { error } = await sb.from('fichas').upsert({ id: s.id, usuario: s.name, ...d });
  if (error) throw error.code === '23514' ? err('Revisa la fecha: hay que tener al menos 14 años.', 'fecha') : faltan(error, 'No se pudieron guardar tus datos');
  return d;
}
export async function removeFicha() {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  const { error } = await sb.from('fichas').delete().eq('id', s.id);
  if (error) throw faltan(error, 'No se pudieron quitar tus datos');
}
/* Solo sirve para enseñar el enlace: quien protege los datos es gestor_usuarios(), en el servidor */
export async function esGestor() { const { data, error } = await sb.rpc('es_gestor'); return !error && data === true }
export async function usuarios() {
  const { data, error } = await sb.rpc('gestor_usuarios');
  if (error) throw err(error.code === '42501' || error.code === 'PGRST202' ? 'Esta página es solo para quien gestiona Wayfold.' : isNetErr(error) ? 'Sin conexión. Vuelve a intentarlo cuando tengas red.' : 'No se pudieron cargar los usuarios: ' + error.message, 'net');
  return data || [];
}

/* ---------- avatar y pegatinas del usuario ----------
   Se cifran con una clave que sale de la llave privada del usuario (no cambia al cambiar la contraseña).
   Las imágenes van en una subcarpeta con su id, así que sirven uploadImg, img y deleteImg. */
async function myKey() {
  const s = await session(); if (!s) throw err('Sin sesión', 'no-session');
  if (!keys.has(s.id)) keys.set(s.id, { key: await wrapKey(s.priv, unb64(s.pub), TE.encode('wayfold-ajustes')) });
  return { s, key: keys.get(s.id).key };
}
export async function personal(fresh) {
  const { s, key } = await myKey();
  let { data, error } = await sb.from('ajustes').select('data').eq('id', s.id).maybeSingle();
  if (error) { const c = !fresh && isNetErr(error) && await cget('a:' + s.id); if (!c) throw faltan(error, 'No se pudo cargar tu avatar'); data = c }
  else if (data) cput('a:' + s.id, data); else cdel('a:' + s.id);
  return data ? decJ(key, data.data) : {};
}
/* change recibe lo último guardado y lo modifica, para no pisar cambios hechos en otro dispositivo */
export async function editPersonal(change) {
  const { s, key } = await myKey(), p = await personal(true);
  change(p);
  const row = { data: await encJ(key, p) };
  const { error } = await sb.from('ajustes').upsert({ id: s.id, ...row, updated_at: new Date().toISOString() });
  if (error) throw faltan(error, 'No se pudo guardar tu avatar');
  cput('a:' + s.id, row); return p;
}
export async function addMyImg(blob) { const { s } = await myKey(); return uploadImg(s.id, blob) }
export async function myImg(asset) { const { s } = await myKey(); return img(s.id, asset) }
export async function deleteMyImg(asset) { const { s } = await myKey(); await deleteImg(s.id, asset); cdel('i:' + s.id + '/' + asset + '.bin') }
/* Copia el avatar y las pegatinas a una carpeta, cifrados con la clave de esa carpeta.
   p.en recuerda qué copia corresponde a cada imagen, para no repetir las que ya están. */
/* Personajes (meta.cast): { name, uid | k, face, full }. Los antiguos solo llevan el nombre.
   Devuelve, para cada persona de la carpeta, la posición de su personaje, o -1. Nadie comparte personaje.
   face y full: null si alguien quitó la imagen. faceAuto y fullAuto: no la puso su dueño ni se subió para la carpeta
   (se copió de otra carpeta o de un viaje), así que la suya la sustituye cuando llegue. */
export function castOf(f) {
  const C = f.cast || [], ps = f.people || [], R = ps.map(() => -1), used = new Set();
  const pasada = ok => ps.forEach((p, i) => { if (R[i] >= 0) return; const n = C.findIndex((c, k) => !used.has(k) && ok(c, p)); if (n >= 0) { R[i] = n; used.add(n) } });
  const suelto = c => !c.uid && !c.k && !!c.name;
  pasada((c, p) => c.uid ? c.uid === p.uid : !!c.k && (c.k === p.k || (p.antes || []).includes(c.k)));
  pasada((c, p) => suelto(c) && [p.name, p.user, ...(p.antes || [])].filter(Boolean).map(normUser).includes(normUser(c.name)));
  return R;
}
/* auto: al entrar en una carpeta o crearla, pone tu cara y tu cuerpo si aún no los tienes en sus personajes
   (cualquier miembro puede ponerse a sí mismo; los stickers siguen siendo solo tuyos). */
export async function avatarToFolder(fid, say = () => {}, auto = false) {
  const { s } = await myKey(), p = await personal(true);
  const mine = f => {
    const n = (f.people || []).findIndex(o => o.uid === s.uid), x = f.people && f.people[n];
    if (x) return { name: x.name || s.name, i: castOf(f)[n] };
    return { name: s.name, i: (f.cast || []).findIndex(c => c.uid ? c.uid === s.uid : normUser(c.name) === normUser(s.name)) };
  };
  let f = await folder(fid); if (!auto && !canEditFolder(f, s.uid)) throw err('Solo un administrador de la carpeta puede cambiar sus personajes.', 'no-admin');
  const falta = (c, k) => !auto || c[k] === undefined || !!c[k + 'Auto'];
  const c0 = (f.cast || [])[mine(f).i] || {}, hay = new Set([c0.face, c0.full, ...(f.stickers || [])]), done = { ...((p.en || {})[fid] || {}) };
  const cara = falta(c0, 'face') && p.cara, cuerpo = falta(c0, 'full') && p.cuerpo;
  if (auto && !cara && !cuerpo) return false;
  const L = [cara, cuerpo, ...(auto ? [] : p.pegatinas || [])].filter(a => a && !(done[a] && hay.has(done[a]))); let n = 0;
  for (const a of L) { say(`Subiendo ${++n} de ${L.length}…`); done[a] = await uploadImg(fid, await myImg(a)) }
  f = await folder(fid); const { id: _i, owner: _o, created: _c, ...meta } = f, m = mine(f), cast = (meta.cast || []).slice();
  if (cara || cuerpo) {
    const c = { ...(cast[m.i] || { name: m.name }), uid: s.uid }; delete c.k;
    if (cara && falta(c, 'face')) { c.face = done[cara]; delete c.faceAuto }
    if (cuerpo && falta(c, 'full')) { c.full = done[cuerpo]; delete c.fullAuto }
    if (m.i >= 0) cast[m.i] = c; else cast.push(c); meta.cast = cast;
  }
  if (!auto) meta.stickers = [...new Set([...(meta.stickers || []), ...(p.pegatinas || []).map(a => done[a])])];
  await updateFolder(fid, meta);
  await editPersonal(q => { q.en = { ...(q.en || {}), [fid]: done } }).catch(() => {});
  return true;
}
/* A quien le falte la cara o el cuerpo en esta carpeta se le pone el que ya tenga en otra carpeta tuya.
   Solo entre usuarios con cuenta (mismo uid): dos personas pueden llamarse igual. */
export async function imagenesDeOtras(fid) {
  const s = await session(), all = await folders(), f = all.find(x => x.id === fid);
  if (!f || isOffline() || !canEditFolder(f, s.uid)) return false;
  const suyo = (g, uid) => { const n = (g.people || []).findIndex(p => p.uid === uid); return n < 0 ? {} : (g.cast || [])[castOf(g)[n]] || {} };
  const nuevas = [];
  for (const p of f.people || []) {
    if (!p.uid) continue;
    const c = suyo(f, p.uid);
    for (const k of ['face', 'full']) {
      if (c[k] !== undefined || (k === 'full' && c.ski)) continue;
      const g = all.find(x => x.id !== fid && suyo(x, p.uid)[k]); if (!g) continue;
      try { nuevas.push({ uid: p.uid, k, a: await uploadImg(fid, await img(g.id, suyo(g, p.uid)[k])) }) } catch (e) {}
    }
  }
  if (!nuevas.length) return false;
  const g = await folder(fid), cast = (g.cast || []).slice();
  for (const { uid, k, a } of nuevas) {
    const n = (g.people || []).findIndex(p => p.uid === uid); if (n < 0) continue;
    let i = castOf({ ...g, cast })[n]; if (i < 0) i = cast.push({ name: g.people[n].name, uid }) - 1;
    if (cast[i][k] === undefined) cast[i] = { ...cast[i], [k]: a, [k + 'Auto']: 1 };
  }
  await updateFolder(fid, { ...g, cast }); return true;
}
