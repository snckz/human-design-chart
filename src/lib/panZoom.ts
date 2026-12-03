/**
 * Natürlicher Zoom für den Bodygraph – Verhalten wie in der Fotos-App:
 * - Zwei Finger: zoomen um den Punkt zwischen den Fingern und gleichzeitig verschieben
 * - Ein Finger (nur vergrößert): verschieben, beim Loslassen mit Schwung auslaufen
 * - Ränder federn nach (Gummiband) und rasten weich ein; unter 100 % springt es zurück
 * Umgesetzt als GPU-Transform direkt am Element (kein Neuzeichnen pro Bewegung) – darum flüssig.
 */

export interface PanZoom {
  zoomBy(factor: number): void;
  reset(animate?: boolean): void;
  /** Wurde in der letzten Berührung verschoben/gezoomt? (dann kein Tipp auf Tor/Zentrum auslösen) */
  dragged(): boolean;
  destroy(): void;
}

export const MAX_SCALE = 6;
const RUBBER = 0.35; // Widerstand außerhalb der Grenzen
const SETTLE_MS = 280;
const EASE = 'cubic-bezier(.22,.8,.24,1)';
const FRICTION = 0.0045; // Abbremsen des Schwungs pro ms
const DRAG_PX = 6;

interface View { s: number; x: number; y: number }
const rubber = (v: number, lo: number, hi: number) => (v < lo ? lo - (lo - v) * RUBBER : v > hi ? hi + (v - hi) * RUBBER : v);

export function attachPanZoom(el: SVGSVGElement, onZoomed: (zoomed: boolean) => void): PanZoom {
  let v: View = { s: 1, x: 0, y: 0 };
  let zoomed = false;
  const ptrs = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; mx: number; my: number; v: View } | null = null;
  let last: { x: number; y: number; t: number } | null = null;
  let vel = { x: 0, y: 0 };
  let moved = 0, didDrag = false, raf = 0;

  el.style.transformOrigin = '0 0';
  const box = () => ({ W: el.clientWidth, H: el.clientHeight });
  /** Wo der Inhalt bei 100 % liegt (viewBox wird mittig eingepasst). */
  const content = () => {
    const { W, H } = box(), vb = el.viewBox.baseVal;
    const f = vb && vb.width ? Math.min(W / vb.width, H / vb.height) : 1;
    const cw = (vb?.width || W) * f, ch = (vb?.height || H) * f;
    return { cx: (W - cw) / 2, cy: (H - ch) / 2, cw, ch, W, H };
  };
  /** Erlaubter Bereich je Achse: größer als die Fläche → Ränder bündig, kleiner → mittig. */
  const bounds = (s: number) => {
    const c = content();
    const ax = (off: number, len: number, view: number) => (s * len <= view ? [(view - s * len) / 2 - s * off, (view - s * len) / 2 - s * off] : [view - s * (off + len), -s * off]);
    const [x0, x1] = ax(c.cx, c.cw, c.W), [y0, y1] = ax(c.cy, c.ch, c.H);
    return { x0, x1, y0, y1 };
  };
  const hard = (w: View): View => { const s = Math.max(1, Math.min(MAX_SCALE, w.s)), b = bounds(s); return { s, x: Math.min(b.x1, Math.max(b.x0, w.x)), y: Math.min(b.y1, Math.max(b.y0, w.y)) }; };
  const soft = (w: View): View => {
    const s = w.s < 1 ? 1 - (1 - w.s) * 0.5 : w.s > MAX_SCALE ? MAX_SCALE + (w.s - MAX_SCALE) * 0.3 : w.s;
    const b = bounds(Math.max(1, s));
    return { s, x: rubber(w.x, b.x0, b.x1), y: rubber(w.y, b.y0, b.y1) };
  };
  const apply = (w: View, animate = false) => {
    v = w;
    el.style.transition = animate ? `transform ${SETTLE_MS}ms ${EASE}` : 'none';
    el.style.transform = w.s === 1 && w.x === 0 && w.y === 0 ? '' : `translate3d(${w.x}px, ${w.y}px, 0) scale(${w.s})`;
    const z = w.s > 1.01;
    if (z !== zoomed) { zoomed = z; if (z) el.setAttribute('data-zoomed', ''); else el.removeAttribute('data-zoomed'); onZoomed(z); }
  };
  const settle = () => { const h = hard(v); if (h.s !== v.s || h.x !== v.x || h.y !== v.y) apply(h, true); el.style.willChange = ''; };
  const stopMomentum = () => { cancelAnimationFrame(raf); raf = 0; };

  const momentum = () => {
    let t0 = performance.now();
    const step = (t: number) => {
      const dt = Math.min(32, t - t0); t0 = t;
      const k = Math.exp(-FRICTION * dt);
      vel = { x: vel.x * k, y: vel.y * k };
      const b = bounds(v.s);
      let x = v.x + vel.x * dt, y = v.y + vel.y * dt;
      if (x < b.x0 || x > b.x1) { vel.x *= 0.6; x = rubber(x, b.x0, b.x1); }
      if (y < b.y0 || y > b.y1) { vel.y *= 0.6; y = rubber(y, b.y0, b.y1); }
      apply({ s: v.s, x, y });
      if (Math.hypot(vel.x, vel.y) > 0.02) raf = requestAnimationFrame(step); else { raf = 0; settle(); }
    };
    raf = requestAnimationFrame(step);
  };

  const local = (e: PointerEvent) => { const r = el.parentElement!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const startPinch = () => {
    const [a, b] = [...ptrs.values()];
    pinch = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, v: { ...v } };
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stopMomentum();
    if (ptrs.size === 0) { moved = 0; didDrag = false; }
    ptrs.set(e.pointerId, local(e));
    // Ein Finger auf 100 % gehört der Seite (scrollen, Wischen zwischen Seiten) – nicht festhalten
    if (ptrs.size === 1 && !zoomed) return;
    try { el.setPointerCapture(e.pointerId); } catch { /* egal */ }
    el.style.willChange = 'transform';
    if (ptrs.size === 2) { startPinch(); for (const id of ptrs.keys()) try { el.setPointerCapture(id); } catch { /* egal */ } }
    last = { ...local(e), t: e.timeStamp }; vel = { x: 0, y: 0 };
  };
  const move = (e: PointerEvent) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const q = local(e); ptrs.set(e.pointerId, q);
    if (ptrs.size >= 2 && pinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const s = pinch.v.s * (d / pinch.d);
      const cx = (pinch.mx - pinch.v.x) / pinch.v.s, cy = (pinch.my - pinch.v.y) / pinch.v.s; // Inhaltspunkt unter den Fingern
      apply(soft({ s, x: mx - s * cx, y: my - s * cy }));
      didDrag = true; return;
    }
    if (!zoomed && !pinch) return;
    const dx = q.x - p.x, dy = q.y - p.y;
    moved += Math.abs(dx) + Math.abs(dy); if (moved > DRAG_PX) didDrag = true;
    const b = bounds(v.s);
    // Gummiband: Bewegung außerhalb der Grenzen gedämpft
    const nx = v.x + (v.x < b.x0 || v.x > b.x1 ? dx * RUBBER : dx), ny = v.y + (v.y < b.y0 || v.y > b.y1 ? dy * RUBBER : dy);
    apply({ s: v.s, x: nx, y: ny });
    if (last) { const dt = Math.max(1, e.timeStamp - last.t); vel = { x: 0.8 * (dx / dt) + 0.2 * vel.x, y: 0.8 * (dy / dt) + 0.2 * vel.y }; }
    last = { ...q, t: e.timeStamp };
  };
  const up = (e: PointerEvent) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 1) { pinch = null; const [o] = [...ptrs.values()]; last = { ...o, t: e.timeStamp }; vel = { x: 0, y: 0 }; return; } // weiter mit einem Finger verschieben
    if (ptrs.size > 0) return;
    pinch = null;
    const b = bounds(Math.max(1, v.s));
    const inside = v.s >= 1 && v.s <= MAX_SCALE && v.x >= b.x0 && v.x <= b.x1 && v.y >= b.y0 && v.y <= b.y1;
    const fresh = last && e.timeStamp - last.t < 80;
    if (zoomed && inside && fresh && Math.hypot(vel.x, vel.y) > 0.15) momentum(); else settle();
    last = null;
  };
  const wheel = (e: WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault(); stopMomentum();
    const r = el.parentElement!.getBoundingClientRect();
    zoomAround(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top, false);
  };
  const zoomAround = (f: number, px: number, py: number, animate: boolean) => {
    const s = Math.max(1, Math.min(MAX_SCALE, v.s * f)), cx = (px - v.x) / v.s, cy = (py - v.y) / v.s;
    apply(hard({ s, x: px - s * cx, y: py - s * cy }), animate);
  };
  // Klicks nach einer Zieh- oder Zoombewegung nicht als Tipp werten
  const click = (e: MouseEvent) => { if (didDrag) { e.stopPropagation(); e.preventDefault(); didDrag = false; } };
  const ro = new ResizeObserver(() => apply(hard(v)));

  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
  el.addEventListener('wheel', wheel, { passive: false });
  el.addEventListener('click', click, true);
  if (el.parentElement) ro.observe(el.parentElement);

  return {
    zoomBy: (f) => { stopMomentum(); const { W, H } = box(); zoomAround(f, W / 2, H / 2, true); },
    reset: (animate = true) => { stopMomentum(); apply({ s: 1, x: 0, y: 0 }, animate); },
    dragged: () => didDrag,
    destroy: () => {
      stopMomentum(); ro.disconnect();
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up); el.removeEventListener('lostpointercapture', up); el.removeEventListener('wheel', wheel);
      el.removeEventListener('click', click, true);
      el.style.transform = ''; el.style.transition = ''; el.style.willChange = ''; el.removeAttribute('data-zoomed');
    },
  };
}
