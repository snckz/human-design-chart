/**
 * 3D-Bodygraph: eigener, abhängigkeitsfreier Canvas-Renderer (Perspektive, Maler-Algorithmus, flache Schattierung).
 * Frontal entspricht er exakt dem klassischen Bodygraph; gedreht zeigt er die Zentren in räumlicher Staffelung.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { RotateCw, Pause, Crosshair, Plus, Minus } from 'lucide-preact';
import { CENTERS, CHANNELS, GATE_CENTER, structureOf, type CenterId, type Chart } from '../engine/hd';
import * as C from '../data/content.de';
import { GP, SHAPES, marksFrom, usePalette, type Mark, type Marks, type Pt } from '../ui/Bodygraph';
import { openCenter, openChannel } from '../ui/details';
import { Row, Segmented } from '../ui/kit';
import { useStore, type Profile } from '../lib/store';

type V3 = [number, number, number];
const DEPTH: Record<CenterId, number> = { head: 0, ajna: 14, throat: 8, g: 30, heart: 46, spleen: -16, sacral: 22, solar: -16, root: 0 };
const THICK = 14, CX = 200, CY = 330;
const toV = (p: Pt, z: number): V3 => [p[0] - CX, -(p[1] - CY), z];
function outline(c: CenterId): Pt[] {
  const s = SHAPES[c] as Pt[] | number[];
  if (typeof s[0] === 'number') { const [x, y, w, h] = s as number[]; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  return s as Pt[];
}
const OUT = Object.fromEntries(CENTERS.map((c) => [c, outline(c)])) as Record<CenterId, Pt[]>;
const gateZ = (g: number) => DEPTH[GATE_CENTER[g]] + THICK / 2 + 0.5;

interface Cam { yaw: number; pitch: number; zoom: number }
const DEFAULT_CAM: Cam = { yaw: -0.5, pitch: 0.12, zoom: 1 };
const hexA = (hex: string, a: number) => { const m = hex.replace('#', ''); if (m.length < 6) return hex; return `rgba(${parseInt(m.slice(0, 2), 16)},${parseInt(m.slice(2, 4), 16)},${parseInt(m.slice(4, 6), 16)},${a})`; };
const ink = (c: string) => { const m = c.replace('#', ''); if (m.length < 6) return '#FFFFFF'; const l = parseInt(m.slice(0, 2), 16) * 0.299 + parseInt(m.slice(2, 4), 16) * 0.587 + parseInt(m.slice(4, 6), 16) * 0.114; return l > 150 ? '#14182A' : '#FFFFFF'; };
const shade = (hex: string, k: number) => { const m = hex.replace('#', ''); if (m.length < 6) return hex; const f = (i: number) => Math.max(0, Math.min(255, Math.round(parseInt(m.slice(i, i + 2), 16) * k))); return `rgb(${f(0)},${f(2)},${f(4)})`; };

export function ThreeD({ profile, chart }: { profile: Profile; chart: Chart }) {
  const settings = useStore((s) => s.settings);
  const P = usePalette(settings.chartColors, document.documentElement.dataset.theme || 'dark');
  const [mode, setMode] = useState<'all' | 'd' | 'p'>('all');
  const [spin, setSpin] = useState(!(settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches));
  const canvas = useRef<HTMLCanvasElement>(null);
  const cam = useRef<Cam>({ ...DEFAULT_CAM });
  const hits = useRef<{ c: CenterId; poly: Pt[]; z: number }[]>([]);
  const chHits = useRef<{ k: string; a: Pt; b: Pt }[]>([]);
  const drawRef = useRef<() => void>(() => {});
  const marks: Marks = useMemo(() => marksFrom([
    ...(mode !== 'p' ? [{ mark: 'd' as Mark, gates: chart.des.map((a) => a.gate) }] : []),
    ...(mode !== 'd' ? [{ mark: 'p' as Mark, gates: chart.pers.map((a) => a.gate) }] : []),
  ]), [chart, mode]);
  const st = useMemo(() => structureOf(new Set(Object.keys(marks).map(Number))), [marks]);

  // Zeichnen
  useEffect(() => {
    const cv = canvas.current!; const ctx = cv.getContext('2d')!;
    const bg = P.bg || getComputedStyle(document.documentElement).getPropertyValue('--c-bg').trim() || '#080D1C';
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
      if (!W || !H) return;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      const { yaw, pitch, zoom } = cam.current;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const D = 2400, f = Math.min(W / 420, H / 690) * D * zoom;
      const rot = (v: V3): V3 => { const x = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy; const y = v[1] * cp - z1 * sp, z = v[1] * sp + z1 * cp; return [x, y, z]; };
      const proj = (v: V3): [number, number, number] => { const r = rot(v); const k = f / (D - r[2]); return [W / 2 + r[0] * k, H / 2 - r[1] * k, r[2]]; };
      type Item = { z: number; draw: () => void };
      const items: Item[] = [];
      hits.current = []; chHits.current = [];
      const light: V3 = [0.35, 0.55, 0.75];
      // Zentren als Prismen
      for (const c of CENTERS) {
        const z0 = DEPTH[c], pts = OUT[c], def = st.defined.includes(c);
        const front = pts.map((p) => toV(p, z0 + THICK / 2)), back = pts.map((p) => toV(p, z0 - THICK / 2));
        const base = def ? (P.classic ? ({ head: '#F2D873', ajna: '#9CC97A', throat: '#C79A6B', g: '#F2D873', heart: '#E58A80', spleen: '#C79A6B', sacral: '#E58A80', solar: '#C79A6B', root: '#C79A6B' } as Record<CenterId, string>)[c] : P.def) : P.undef;
        const faces: { vs: V3[]; n: V3 }[] = [{ vs: front, n: [0, 0, 1] }, { vs: [...back].reverse(), n: [0, 0, -1] }];
        for (let i = 0; i < pts.length; i++) {
          const j = (i + 1) % pts.length, a = front[i], b = front[j];
          const ex = b[0] - a[0], ey = b[1] - a[1], len = Math.hypot(ex, ey) || 1;
          faces.push({ vs: [front[i], front[j], back[j], back[i]], n: [ey / len, -ex / len, 0] });
        }
        for (const fc of faces) {
          const rn = rot(fc.n); if (rn[2] < -1e-6) continue; // Rückseiten weglassen (Kanten-Flächen bleiben antippbar)
          const pr = fc.vs.map(proj); const z = pr.reduce((s, p) => s + p[2], 0) / pr.length;
          const lum = 0.62 + 0.38 * Math.max(0, rn[0] * light[0] + rn[1] * light[1] + rn[2] * light[2]);
          const isFront = fc.n[2] === 1;
          items.push({ z: z - (isFront ? 0 : 0.01), draw: () => {
            ctx.beginPath(); pr.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
            ctx.fillStyle = shade(base.startsWith('#') ? base : '#1B2639', isFront ? lum : lum * 0.82); ctx.fill();
            ctx.strokeStyle = def ? hexA(P.classic ? '#7B6A55' : (P.def.startsWith('#') ? P.def : '#CDB27E'), 0.9) : P.line; ctx.lineWidth = 1; ctx.stroke();
          } });
          hits.current.push({ c, poly: pr.map((p) => [p[0], p[1]] as Pt), z });
        }
      }
      // Kanäle in Segmenten (für korrekte Tiefe)
      const SEG = 10;
      for (const [a, b] of CHANNELS) {
        const k = `${a}-${b}`, A = toV(GP[a].a, gateZ(a)), B = toV(GP[b].a, gateZ(b));
        const pa = proj(A), pb = proj(B); chHits.current.push({ k, a: [pa[0], pa[1]], b: [pb[0], pb[1]] });
        for (let i = 0; i < SEG; i++) {
          const t0 = i / SEG, t1 = (i + 1) / SEG, half = t1 <= 0.5 ? a : b;
          const p0 = proj([A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0, A[2] + (B[2] - A[2]) * t0]);
          const p1 = proj([A[0] + (B[0] - A[0]) * t1, A[1] + (B[1] - A[1]) * t1, A[2] + (B[2] - A[2]) * t1]);
          const ms = marks[half], k2 = f / D;
          items.push({ z: (p0[2] + p1[2]) / 2 - 1.5, draw: () => {
            ctx.lineCap = 'round';
            ctx.strokeStyle = ms?.length ? P[ms[0]] : hexA(P.channel.startsWith('#') ? P.channel : '#2A3548', 0.9);
            ctx.lineWidth = (ms?.length ? 5.2 : 4) * k2 * (D / (D - (p0[2] + p1[2]) / 2));
            ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
            if (ms && ms.length > 1) { ctx.strokeStyle = P[ms[1]]; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]); }
          } });
        }
      }
      // Aktivierte Tore als Punkte mit Nummer
      for (const g of Object.keys(marks).map(Number)) {
        const p = proj(toV(GP[g].l, gateZ(g) + 0.5)), ms = marks[g], r = 5.6 * (f / (D - p[2]));
        items.push({ z: p[2] + 0.05, draw: () => {
          ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fillStyle = P[ms[0]]; ctx.fill();
          if (ms[1]) { ctx.beginPath(); ctx.arc(p[0], p[1], r, -Math.PI / 2, Math.PI / 2); ctx.fillStyle = P[ms[1]]; ctx.fill(); }
          if (r > 4.5) { ctx.fillStyle = ink(P[ms[1] ?? ms[0]]); ctx.font = `600 ${Math.round(r * 1.25)}px Inter Variable, Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(g), p[0], p[1] + 0.5); }
        } });
      }
      items.sort((x, y) => x.z - y.z).forEach((it) => it.draw());
    };
    drawRef.current = draw;
    draw();
    const ro = new ResizeObserver(() => draw()); ro.observe(cv);
    return () => ro.disconnect();
  }, [marks, st, P]);

  // Automatisches Drehen
  useEffect(() => {
    if (!spin) return;
    let raf = 0, last = performance.now();
    const loop = (t: number) => { cam.current.yaw += (t - last) * 0.00035; last = t; drawRef.current(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [spin]);

  // Interaktion: Ziehen = drehen, Pinch/Strg+Mausrad = zoomen, Tippen = Zentrum/Kanal öffnen
  const ptrs = useRef(new Map<number, Pt>()), moved = useRef(false), pinch = useRef(0);
  const set = (fn: (c: Cam) => void) => { fn(cam.current); cam.current.pitch = Math.max(-1.2, Math.min(1.2, cam.current.pitch)); cam.current.zoom = Math.max(0.6, Math.min(3, cam.current.zoom)); drawRef.current(); };
  const onDown = (e: PointerEvent) => { try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* egal */ } ptrs.current.set(e.pointerId, [e.clientX, e.clientY]); moved.current = false; if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; pinch.current = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  const onMove = (e: PointerEvent) => {
    const prev = ptrs.current.get(e.pointerId); if (!prev) return;
    ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch.current) set((c) => { c.zoom *= d / pinch.current; }); pinch.current = d; moved.current = true; return; }
    const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
    if (Math.abs(dx) + Math.abs(dy) > 2) { moved.current = true; setSpin(false); }
    set((c) => { c.yaw += dx * 0.008; c.pitch += dy * 0.006; });
  };
  const onUp = (e: PointerEvent) => {
    ptrs.current.delete(e.pointerId); if (ptrs.current.size < 2) pinch.current = 0;
    if (moved.current || e.type !== 'pointerup') return;
    const r = canvas.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const inside = (poly: Pt[]) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) o = !o; } return o; };
    const hit = [...hits.current].sort((p, q) => q.z - p.z).find((h) => inside(h.poly)); // vorderste Fläche zuerst
    if (hit) { openCenter(chart, hit.c); return; }
    let best: { k: string; d: number } | null = null;
    for (const h of chHits.current) {
      const vx = h.b[0] - h.a[0], vy = h.b[1] - h.a[1], t = Math.max(0, Math.min(1, ((x - h.a[0]) * vx + (y - h.a[1]) * vy) / (vx * vx + vy * vy || 1)));
      const d = Math.hypot(x - (h.a[0] + vx * t), y - (h.a[1] + vy * t));
      if (d < 10 && (!best || d < best.d)) best = { k: h.k, d };
    }
    if (best) openChannel(chart, best.k);
  };
  const onWheel = (e: WheelEvent) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); set((c) => { c.zoom *= e.deltaY < 0 ? 1.1 : 1 / 1.1; }); };
  const onKey = (e: KeyboardEvent) => {
    const m: Record<string, (c: Cam) => void> = { ArrowLeft: (c) => { c.yaw -= 0.15; }, ArrowRight: (c) => { c.yaw += 0.15; }, ArrowUp: (c) => { c.pitch -= 0.1; }, ArrowDown: (c) => { c.pitch += 0.1; }, '+': (c) => { c.zoom *= 1.1; }, '-': (c) => { c.zoom /= 1.1; } };
    if (m[e.key]) { e.preventDefault(); setSpin(false); set(m[e.key]); }
  };
  const view = (yaw: number, pitch = 0) => { setSpin(false); set((c) => { c.yaw = yaw; c.pitch = pitch; c.zoom = 1; }); };
  const defined = st.defined.map((c) => C.CENTERS[c].name);

  return (
    <div class="page">
      <div style={{ marginTop: 12 }}><Segmented label="Ebene" value={mode} onChange={setMode} options={[['all', 'Gesamt'], ['d', 'Design'], ['p', 'Persönlichkeit']]} /></div>
      <div class="three">
        <canvas ref={canvas} tabIndex={0} role="img" aria-label={`3D-Bodygraph von ${profile.name || 'diesem Profil'}. Definierte Zentren: ${defined.join(', ') || 'keine'}. Kanäle: ${st.channels.map((c) => c.key).join(', ') || 'keine'}. Mit Pfeiltasten drehen, Plus und Minus zoomen.`}
          onPointerDown={onDown as any} onPointerMove={onMove as any} onPointerUp={onUp as any} onPointerCancel={onUp as any} onLostPointerCapture={onUp as any} onWheel={onWheel as any} onKeyDown={onKey as any} />
        <div class="three-tools" role="toolbar" aria-label="3D-Ansicht">
          <button type="button" class="iconbtn" aria-pressed={spin} aria-label={spin ? 'Drehen anhalten' : 'Automatisch drehen'} onClick={() => setSpin(!spin)}>{spin ? <Pause /> : <RotateCw />}</button>
          <button type="button" class="iconbtn" aria-label="Vergrößern" onClick={() => set((c) => { c.zoom *= 1.15; })}><Plus /></button>
          <button type="button" class="iconbtn" aria-label="Verkleinern" onClick={() => set((c) => { c.zoom /= 1.15; })}><Minus /></button>
          <button type="button" class="iconbtn" aria-label="Ansicht zurücksetzen" onClick={() => view(DEFAULT_CAM.yaw, DEFAULT_CAM.pitch)}><Crosshair /></button>
        </div>
      </div>
      <div class="chips" role="group" aria-label="Blickwinkel" style={{ marginTop: 12 }}>
        <button type="button" class="chip" onClick={() => view(0)}>Vorne</button>
        <button type="button" class="chip" onClick={() => view(Math.PI / 2)}>Seite</button>
        <button type="button" class="chip" onClick={() => view(-0.5, 0.12)}>Schräg</button>
        <button type="button" class="chip" onClick={() => view(0, 1.1)}>Von oben</button>
      </div>
      <p class="text2" style={{ marginTop: 14 }}>Ziehen zum Drehen, mit zwei Fingern zoomen. Tippe auf ein Zentrum oder einen Kanal für die Erklärung. Von vorne entspricht die Ansicht dem klassischen Bodygraph – die Tiefe ist eine räumliche Darstellung, keine zusätzliche Aussage.</p>
      <div class="list" style={{ marginTop: 8 }}>
        <Row title="Definierte Zentren" sub={defined.length ? defined.join(', ') : 'keine'} />
        <Row title="Kanäle" sub={st.channels.length ? st.channels.map((c) => `${c.key} ${C.CHANNELS[c.key][0]}`).join(' · ') : 'keine'} />
      </div>
    </div>
  );
}
