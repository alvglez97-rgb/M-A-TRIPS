/* Wayfold · para qué es cada sticker del usuario y con qué planes encaja.
   Lo usan Ajustes, en el portal, y las carpetas (f/). Cada usuario ve solo los suyos. */
/* [clave, nombre en Ajustes, palabras que lo reconocen en un plan o en el nombre del archivo].
   El orden importa: si un plan encaja con varios, gana el primero que el usuario tenga. */
export const TIPOS = [
  ['correr', 'Correr', /\b(correr|carrera|running|run|maraton|marathon|trail)\b/],
  ['bici', 'Bici', /\b(bici\w*|cicl\w*|bike|biking|cycling|mtb)\b/],
  ['nieve', 'Nieve', /\b(esqui\w*|ski|skiing|snow\w*|nieve|forfait|trineo)\b/],
  ['agua', 'Agua', /\b(nadar|nata\w*|swim\w*|piscina|pool|playas?|beach|snorkel\w*|buceo|diving|surf\w*|kayak)\b/],
  ['montana', 'Montaña', /\b(sender\w*|trek\w*|hik\w*|montana|volcan|volcano|caminata|cataratas?|cascadas?|waterfall)\b/],
  ['fiesta', 'Fiesta y música', /\b(fiesta|party|concierto|concert|festival|discoteca|guitarra|guitar|musica|music|brindis)\b/],
  ['comida', 'Comida', /\b(comida|comer|almuerzo|desayuno|cena|cenar|brunch|tapas|restaurante?|ramen|sushi|cafe|mercado|dining|food|lunch|dinner|breakfast)\b/],
  ['visita', 'Visitas', /\b(visitas?|museos?|museum|templos?|temple|catedral|cathedral|iglesia|castillo|castle|palacio|palace|monasterio|torre|tower|tour|paseo|barrio|excursion|directory|guia|guide|sightseeing)\b/],
  ['foto', 'Fotos', /\b(fotos?|photos?|camara|camera|mirador|viewpoint|atardecer|sunset)\b/],
  ['descanso', 'Descanso', /\b(spa|masaje|massage|relax|descanso|descansar|siesta|dormir|sleep|termas|onsen)\b/],
  ['viaje', 'Viajes', /\b(vuelos?|flight|aeropuerto|airport|tren|train|traslado|maletas?|suitcase|ferry|autobus|bus|coche|travel|viajes?|check-in|check-out)\b/]
];
const llano = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/_/g, ' ');
const segun = txt => { const s = llano(txt); return TIPOS.filter(t => t[2].test(s)).map(t => t[0]) };
export const tipoDeArchivo = nombre => segun(String(nombre || '').replace(/\.\w+$/, ''))[0] || '';
/* Tipos que encajan con un plan, de más a menos concreto. k: events, flights, restaurants, hotels */
export function tiposDePlan(k, clase, texto) {
  if (k === 'flights') return ['viaje'];
  if (k === 'restaurants') return ['comida'];
  if (k === 'hotels') return ['descanso', 'viaje'];
  const fijo = { comida: 'comida', traslado: 'viaje', descanso: 'descanso' }[clase], L = segun(texto);
  return [...new Set(fijo && fijo !== 'descanso' ? [fijo, ...L] : fijo ? [...L, fijo] : L)];
}
/* Un sticker del usuario para esos tipos, siempre el mismo para el mismo plan. p: sus datos personales */
export function elegir(p, tipos, semilla) {
  let h = 0; for (const c of String(semilla || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (const t of tipos) {
    const L = (p.pegatinas || []).filter(a => (p.tipos || {})[a] === t);
    if (L.length) return { tipo: t, a: L[h % L.length] };
  }
  return null;
}
