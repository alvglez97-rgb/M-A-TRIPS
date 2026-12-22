/* Wayfold · mapa sencillo con teselas de OpenStreetMap: arrastrar, acercar y chinchetas que se pueden pulsar.
   pins: [{lat, lng, html}] · devuelve {fit} */
const T = 256, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const px = (lng, z) => (lng + 180) / 360 * T * 2 ** z;
const py = (lat, z) => { const r = clamp(lat, -85, 85) * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * T * 2 ** z };
export function mountMap(el, pins) {
  el.innerHTML = '<div class="mp-t" aria-hidden="true"></div><div class="mp-p"></div><div class="mp-z"><button type="button" data-z="1" aria-label="Acercar">+</button><button type="button" data-z="-1" aria-label="Alejar">−</button></div><a class="mp-c" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
  const tl = el.querySelector('.mp-t'), pl = el.querySelector('.mp-p'), live = new Map();
  let z = 2, x = 0, y = 0;
  const nodes = pins.map(p => { const d = document.createElement('div'); d.className = 'mp-pin'; d.innerHTML = p.html; pl.appendChild(d); return d });
  const size = () => [el.clientWidth, el.clientHeight];
  function draw() {
    const [w, h] = size(), W = T * 2 ** z; if (!w) return;
    y = W > h ? clamp(y, h / 2, W - h / 2) : W / 2; x = ((x % W) + W) % W;
    const L = x - w / 2, Tp = y - h / 2, n = 2 ** z, want = new Set();
    for (let j = Math.floor(Tp / T); j <= Math.floor((Tp + h) / T); j++) { if (j < 0 || j >= n) continue;
      for (let i = Math.floor(L / T); i <= Math.floor((L + w) / T); i++) {
        const k = z + '/' + i + '/' + j; want.add(k); let im = live.get(k);
        if (!im) { im = new Image(T, T); im.alt = ''; im.draggable = false; im.src = `https://tile.openstreetmap.org/${z}/${((i % n) + n) % n}/${j}.png`; live.set(k, im); tl.appendChild(im) }
        im.style.transform = `translate(${Math.round(i * T - L)}px,${Math.round(j * T - Tp)}px)`;
      } }
    for (const [k, im] of live) if (!want.has(k)) { im.remove(); live.delete(k) }
    pins.forEach((p, i) => { let dx = px(p.lng, z) - x; dx -= Math.round(dx / W) * W; const X = Math.round(w / 2 + dx); nodes[i].style.transform = `translate(${X}px,${Math.round(py(p.lat, z) - Tp)}px)`;
      /* la etiqueta no se corta en los bordes */
      const b = nodes[i].querySelector('b'), m = b ? b.offsetWidth / 2 + 8 : 0; if (b) b.style.marginLeft = (X > 0 && X < w ? Math.max(0, m - X) - Math.max(0, X + m - w) : 0) + 'px' });
  }
  function zoom(d, cx, cy) {
    const [w, h] = size(), nz = clamp(z + d, 1, 16); if (nz === z) return;
    cx = cx ?? w / 2; cy = cy ?? h / 2; const k = 2 ** (nz - z);
    x = (x + cx - w / 2) * k - (cx - w / 2); y = (y + cy - h / 2) * k - (cy - h / 2); z = nz; draw();
  }
  function fit() {
    const [w, h] = size(); if (!pins.length || !w) { z = w > 700 ? 2 : 1; x = px(0, z); y = py(25, z); draw(); return }
    /* solo se cruza el meridiano 180 si así quedan mucho más juntas */
    const west = pins.map(p => ({ ...p })), shift = west.map(p => ({ ...p, lng: p.lng < 0 ? p.lng + 360 : p.lng }));
    const span = a => Math.max(...a.map(p => p.lng)) - Math.min(...a.map(p => p.lng)), P = span(west) > 240 && span(shift) < span(west) * .6 ? shift : west;
    const mm = f => [Math.min(...P.map(f)), Math.max(...P.map(f))];
    for (z = 6; z > 1; z--) { const [a, b] = mm(p => px(p.lng, z)), [c, d] = mm(p => py(p.lat, z)); if (b - a <= w - 120 && d - c <= h - 160) break }
    const [a, b] = mm(p => px(p.lng, z)), [c, d] = mm(p => py(p.lat, z)); x = (a + b) / 2; y = (c + d) / 2 - 20; draw();
  }
  const pts = new Map(); let gap = 0, moved = 0;
  el.addEventListener('pointerdown', e => { if (e.target.closest('.mp-z,.mp-c')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0 });
  el.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 6 && !el.hasPointerCapture(e.pointerId)) try { el.setPointerCapture(e.pointerId) } catch (_) {}
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]), r = el.getBoundingClientRect(); if (!gap) gap = g; else if (g > gap * 1.5 || g < gap / 1.5) { zoom(g > gap ? 1 : -1, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); gap = g } return }
    x -= dx; y -= dy; draw();
  });
  const up = e => { pts.delete(e.pointerId); gap = 0 }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; return } const b = e.target.closest('[data-z]'); if (b) zoom(+b.dataset.z) }, true);
  el.addEventListener('dragstart', e => e.preventDefault());
  let wt = 0; el.addEventListener('wheel', e => { e.preventDefault(); if (Date.now() - wt < 180) return; wt = Date.now(); const r = el.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top) }, { passive: false });
  let W0 = 0; new ResizeObserver(() => { const w = el.clientWidth; if (w !== W0) { W0 = w; fit() } else draw() }).observe(el);
  return { fit };
}
