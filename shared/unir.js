/* Wayfold · une los cambios que dos personas hacen a la vez en el mismo viaje.
   base: lo último que las dos tenían en común; mio: lo que hay en este dispositivo; suyo: lo que hay guardado.
   Lo que solo ha cambiado una persona se respeta. Si las dos cambian el mismo dato, queda el último en guardarse (mio).
   Si una borra algo que la otra ha cambiado, se conserva. Sin base (null) no se borra nada. */
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export function igual(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => igual(x, b[i]));
  if (!obj(a) || !obj(b)) return false;
  const claves = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...claves].every(k => igual(a[k], b[k]));
}
const conId = L => L.every(x => obj(x) && x.id != null) && new Set(L.map(x => x.id)).size === L.length;
const simple = L => L.every(x => x === null || typeof x !== 'object') && new Set(L).size === L.length;
function listas(base, mio, suyo, clave, une) {
  const mapa = L => new Map(L.map(x => [clave(x), x])), B = mapa(base), M = mapa(mio), S = mapa(suyo);
  /* el orden es el mío solo si lo he cambiado yo; lo nuevo de la otra parte va detrás */
  const orden = (L, o) => L.map(clave).filter(k => B.has(k) && o.has(k)).join('\n');
  const [uno, otro] = orden(mio, B) !== orden(base, M) ? [M, S] : [S, M];
  const out = [];
  for (const k of new Set([...uno.keys(), ...otro.keys()])) { const v = une(B.get(k), M.get(k), S.get(k)); if (v !== undefined) out.push(v) }
  return out;
}
export function unir(base, mio, suyo) {
  if (igual(mio, suyo) || igual(base, suyo)) return mio;
  if (igual(base, mio)) return suyo;
  if (mio === undefined) return suyo;
  if (suyo === undefined) return mio;
  if (Array.isArray(mio) && Array.isArray(suyo)) {
    const b = Array.isArray(base) ? base : [], todas = [b, mio, suyo];
    if (todas.every(conId)) return listas(b, mio, suyo, x => x.id, unir);
    if (todas.every(simple)) return listas(b, mio, suyo, x => x, unir);
    return mio;
  }
  if (obj(mio) && obj(suyo)) {
    const b = obj(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(suyo), ...Object.keys(mio)])) { const v = unir(b[k], mio[k], suyo[k]); if (v !== undefined) out[k] = v }
    return out;
  }
  return mio;
}
