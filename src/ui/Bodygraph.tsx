/**
 * Bodygraph als präzises SVG. Farben werden als Attribute gesetzt (nicht per CSS), damit der PNG/SVG-Export identisch aussieht.
 * Ebenen: p = bewusst, d = unbewusst, t = Transit, b = zweite Person (Composite).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CENTERS, CHANNELS, CENTER_GATES, GATE_CENTER, structureOf, type CenterId } from '../engine/hd';

export type Mark = 'p' | 'd' | 't' | 'b';
export type Marks = Record<number, Mark[]>;
export type Pt = [number, number];
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/* ---------- Geometrie (validiert, kollisionsfrei) ---------- */
export const SHAPES: Record<CenterId, Pt[] | [number, number, number, number]> = {
  head: [[200, 16], [152, 94], [248, 94]], ajna: [[152, 112], [248, 112], [200, 192]],
  throat: [161, 210, 78, 82], g: [[200, 300], [245, 345], [200, 390], [155, 345]],
  heart: [[252, 408], [334, 372], [324, 438]], spleen: [[36, 432], [36, 548], [132, 490]],
  sacral: [161, 450, 78, 80], solar: [[364, 432], [364, 548], [268, 490]], root: [161, 570, 78, 80],
};
const isRect = (s: Pt[] | number[]): s is [number, number, number, number] => typeof s[0] === 'number';
const CENTROID: Record<CenterId, Pt> = { head: [200, 68], ajna: [200, 139], throat: [200, 251], g: [200, 345], heart: [303.3, 406], spleen: [68, 490], sacral: [200, 490], solar: [332, 490], root: [200, 610] };
export const GP: Record<number, { a: Pt; l: Pt }> = {};
const put = (g: number, a: Pt, o: Pt) => (GP[g] = { a, l: [a[0] + o[0], a[1] + o[1]] });
const toward = (g: number, a: Pt, c: CenterId, d = 10.5) => { const dx = CENTROID[c][0] - a[0], dy = CENTROID[c][1] - a[1], n = Math.hypot(dx, dy); put(g, a, [dx / n * d, dy / n * d]); };
([[64, 174], [61, 200], [63, 226]] as const).forEach(([g, x]) => put(g, [x, 94], [0, -11]));
([[47, 174], [24, 200], [4, 226]] as const).forEach(([g, x]) => put(g, [x, 112], [0, 11]));
put(17, [176, 152], [8.6, -5.1]); put(11, [224, 152], [-8.6, -5.1]); put(43, [200, 192], [0, -14]);
([[62, 182], [23, 200], [56, 218]] as const).forEach(([g, x]) => put(g, [x, 210], [0, 11]));
([[31, 182], [8, 200], [33, 218]] as const).forEach(([g, x]) => put(g, [x, 292], [0, -11]));
put(16, [161, 238], [11, 0]); put(20, [161, 266], [11, 0]);
([[35, 234], [12, 252], [45, 270]] as const).forEach(([g, y]) => put(g, [239, y], [-11, 0]));
put(1, [200, 300], [0, 12]); put(7, [182, 318], [7, 7]); put(13, [218, 318], [-7, 7]); put(10, [155, 345], [12, 0]);
put(25, [245, 345], [-12, 0]); put(15, [182, 372], [7, -7]); put(2, [200, 390], [0, -12]); put(46, [218, 372], [-7, -7]);
{ const [v0, v1, v2] = SHAPES.heart as Pt[]; toward(51, lerp(v0, v1, .25), 'heart'); toward(21, lerp(v0, v1, .7), 'heart'); toward(26, lerp(v0, v2, .35), 'heart'); toward(40, lerp(v1, v2, .55), 'heart'); }
{ const [v0, v1, ap] = SHAPES.spleen as Pt[]; ([[48, .14], [57, .34], [44, .54], [50, .74]] as const).forEach(([g, t]) => toward(g, lerp(v0, ap, t), 'spleen', 11));
  ([[32, .26], [28, .46], [18, .66]] as const).forEach(([g, t]) => toward(g, lerp(ap, v1, t), 'spleen', 11)); }
{ const [v0, v1, ap] = SHAPES.solar as Pt[]; ([[36, .14], [22, .34], [37, .54], [6, .74]] as const).forEach(([g, t]) => toward(g, lerp(v0, ap, t), 'solar', 11));
  ([[49, .26], [55, .46], [30, .66]] as const).forEach(([g, t]) => toward(g, lerp(ap, v1, t), 'solar', 11)); }
([[5, 182], [14, 200], [29, 218]] as const).forEach(([g, x]) => put(g, [x, 450], [0, 11]));
([[42, 182], [3, 200], [9, 218]] as const).forEach(([g, x]) => put(g, [x, 530], [0, -11]));
put(34, [161, 480], [11, 0]); put(27, [161, 508], [11, 0]); put(59, [239, 496], [-11, 0]);
([[53, 182], [60, 200], [52, 218]] as const).forEach(([g, x]) => put(g, [x, 570], [0, 11]));
([[54, 596], [38, 616], [58, 636]] as const).forEach(([g, y]) => put(g, [161, y], [11, 0]));
([[19, 596], [39, 616], [41, 636]] as const).forEach(([g, y]) => put(g, [239, y], [-11, 0]));
const CURVE: Record<string, Pt> = { '20-34': [118, 370], '35-36': [398, 270], '12-22': [382, 296] };
const f = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
function halves(a: number, b: number) {
  const A = GP[a].a, B = GP[b].a, c = CURVE[`${a}-${b}`];
  if (!c) { const m = lerp(A, B, .5); return { [a]: `M${f(A)}L${f(m)}`, [b]: `M${f(B)}L${f(m)}`, full: `M${f(A)}L${f(B)}` } as Record<string, string>; }
  const p01 = lerp(A, c, .5), p12 = lerp(c, B, .5), m = lerp(p01, p12, .5);
  return { [a]: `M${f(A)}Q${f(p01)} ${f(m)}`, [b]: `M${f(B)}Q${f(p12)} ${f(m)}`, full: `M${f(A)}Q${f(c)} ${f(B)}` } as Record<string, string>;
}
const HALVES = Object.fromEntries(CHANNELS.map(([a, b]) => [`${a}-${b}`, halves(a, b)]));

/* ---------- Farben ---------- */
export interface Palette { p: string; d: string; t: string; b: string; def: string; defInk: string; undef: string; line: string; channel: string; ink: string; bg: string | null; classic: boolean }
const CLASSIC_CENTER: Record<CenterId, string> = { head: '#F2D873', ajna: '#9CC97A', throat: '#C79A6B', g: '#F2D873', heart: '#E58A80', spleen: '#C79A6B', sacral: '#E58A80', solar: '#C79A6B', root: '#C79A6B' };
export function usePalette(scheme: 'cosmic' | 'classic', themeKey: string): Palette {
  return useMemo(() => {
    if (scheme === 'classic') return { p: '#1B1F2A', d: '#C62828', t: '#2F6FB0', b: '#2F6FB0', def: '', defInk: '#1B1F2A', undef: '#FFFFFF', line: '#9AA0AA', channel: '#E4DFD4', ink: '#5D6370', bg: '#FBF8F1', classic: true };
    const cs = getComputedStyle(document.documentElement), v = (n: string) => cs.getPropertyValue(n).trim();
    return { p: v('--hd-personality'), d: v('--hd-design'), t: v('--hd-transit'), b: v('--hd-person-b'), def: v('--hd-center-def'), defInk: v('--hd-center-def-ink'), undef: v('--hd-center-undef'), line: v('--hd-center-line'), channel: v('--hd-channel'), ink: v('--hd-gate-ink'), bg: null, classic: false };
  }, [scheme, themeKey]);
}
const inkOn = (hex: string) => { const m = hex.replace('#', ''); if (m.length < 6) return '#fff'; const r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), b = parseInt(m.slice(4, 6), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#14182A' : '#FFFFFF'; };

export type Focus = { kind: 'gate'; id: number } | { kind: 'center'; id: CenterId } | { kind: 'channel'; id: string } | null;
export type VarKey = 'digestion' | 'environment' | 'motivation' | 'perspective';
interface Props {
  marks: Marks; palette: Palette; focus?: Focus; animate?: boolean; interactive?: boolean; zoomable?: boolean; full?: boolean; label: string;
  variables?: Record<VarKey, { dir: 'L' | 'R'; color: number; tone: number }>;
  onGate?: (g: number) => void; onCenter?: (c: CenterId) => void; onChannel?: (k: string) => void; onVariable?: (k: VarKey) => void;
  svgRef?: { current: SVGSVGElement | null }; viewRef?: { current: { zoom: (f: number) => void; reset: () => void } | null };
}
const BASE: [number, number, number, number] = [14, 4, 372, 652];

export function Bodygraph(p: Props) {
  const { marks, palette: P, focus } = p;
  const gateSet = useMemo(() => new Set(Object.keys(marks).map(Number)), [marks]);
  const st = useMemo(() => structureOf(gateSet), [gateSet]);
  const [vb, setVb] = useState(BASE);
  const svg = useRef<SVGSVGElement>(null);
  const ptrs = useRef(new Map<number, Pt>());
  const moved = useRef(false);
  const pinch = useRef<{ d: number; vb: typeof vb } | null>(null);

  const clampVb = (x: number, y: number, w: number, h: number): typeof vb => {
    w = Math.max(BASE[2] / 6, Math.min(BASE[2], w)); h = w * (BASE[3] / BASE[2]);
    x = Math.max(BASE[0] - w * .3, Math.min(BASE[0] + BASE[2] - w * .7, x)); y = Math.max(BASE[1] - h * .3, Math.min(BASE[1] + BASE[3] - h * .7, y));
    return [x, y, w, h];
  };
  const zoomAt = (factor: number, cx?: number, cy?: number) => setVb((v) => {
    const w = v[2] / factor; const px = cx ?? v[0] + v[2] / 2, py = cy ?? v[1] + v[3] / 2;
    return clampVb(px - (px - v[0]) * (w / v[2]), py - (py - v[1]) * (w / v[2]), w, 0);
  });
  useEffect(() => { if (p.viewRef) p.viewRef.current = { zoom: (fz) => zoomAt(fz), reset: () => setVb(BASE) }; });
  useEffect(() => { if (p.svgRef) p.svgRef.current = svg.current; });
  useEffect(() => { if (!p.zoomable) setVb(BASE); }, [p.zoomable]);

  const toSvg = (cx: number, cy: number): Pt => { const r = svg.current!.getBoundingClientRect(); const s = Math.max(vb[2] / r.width, vb[3] / r.height); const ox = (r.width * s - vb[2]) / 2, oy = (r.height * s - vb[3]) / 2; return [vb[0] - ox + (cx - r.left) * s, vb[1] - oy + (cy - r.top) * s]; };
  const onDown = (e: PointerEvent) => { if (!p.zoomable) return; try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* egal */ } ptrs.current.set(e.pointerId, [e.clientX, e.clientY]); moved.current = false; if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; pinch.current = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb }; } };
  const onMove = (e: PointerEvent) => {
    if (!p.zoomable || !ptrs.current.has(e.pointerId)) return;
    const prev = ptrs.current.get(e.pointerId)!; ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.current.size === 2 && pinch.current) {
      const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const c = toSvg((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      const pv = pinch.current.vb, fz = d / pinch.current.d, w = pv[2] / fz; moved.current = true;
      setVb(clampVb(c[0] - (c[0] - pv[0]) * (w / pv[2]), c[1] - (c[1] - pv[1]) * (w / pv[2]), w, 0)); return;
    }
    const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
    if (Math.abs(dx) + Math.abs(dy) > 2) moved.current = true;
    if (vb[2] < BASE[2] - 1) { const r = svg.current!.getBoundingClientRect(), s = Math.max(vb[2] / r.width, vb[3] / r.height); setVb((v) => clampVb(v[0] - dx * s, v[1] - dy * s, v[2], 0)); }
  };
  const onUp = (e: PointerEvent) => { ptrs.current.delete(e.pointerId); if (ptrs.current.size < 2) pinch.current = null; };
  const onWheel = (e: WheelEvent) => { if (!p.zoomable || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const c = toSvg(e.clientX, e.clientY); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, c[0], c[1]); };
  const guard = (fn?: () => void) => (e: Event) => { if (moved.current) { moved.current = false; e.stopPropagation(); return; } fn?.(); };
  const key = (fn?: () => void) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn?.(); } };

  const colorOf = (m: Mark) => P[m];
  const dim = (on: boolean) => (focus && !on ? 0.22 : 1);
  const inFocus = {
    gate: (g: number) => !focus || (focus.kind === 'gate' && focus.id === g) || (focus.kind === 'center' && GATE_CENTER[g] === focus.id) || (focus.kind === 'channel' && focus.id.split('-').map(Number).includes(g)),
    center: (c: CenterId) => !focus || (focus.kind === 'center' && focus.id === c) || (focus.kind === 'gate' && GATE_CENTER[focus.id] === c) || (focus.kind === 'channel' && focus.id.split('-').map(Number).some((g) => GATE_CENTER[g] === c)),
    channel: (k: string) => !focus || (focus.kind === 'channel' && focus.id === k) || (focus.kind === 'gate' && k.split('-').map(Number).includes(focus.id)) || (focus.kind === 'center' && k.split('-').map(Number).some((g) => GATE_CENTER[g] === focus.id)),
  };
  let order = 0;
  const anim = p.animate ? ' hd-anim' : '';
  return (
    <svg ref={svg} viewBox={vb.join(' ')} role={p.interactive ? 'group' : 'img'} aria-label={p.label} class={anim} data-zoomed={vb[2] < BASE[2] - 1 ? '' : undefined}
      onPointerDown={onDown as any} onPointerMove={onMove as any} onPointerUp={onUp as any} onPointerCancel={onUp as any} onLostPointerCapture={onUp as any} onWheel={onWheel as any}
      xmlns="http://www.w3.org/2000/svg" font-family="Inter Variable, Inter, -apple-system, Segoe UI, sans-serif">
      {P.bg && <rect x={BASE[0] - 400} y={BASE[1] - 400} width={BASE[2] + 800} height={BASE[3] + 800} fill={P.bg} />}
      {/* Kanäle: Grundlinie */}
      {CHANNELS.map(([a, b]) => { const k = `${a}-${b}`; return <path key={'b' + k} d={HALVES[k].full} fill="none" stroke={P.channel} stroke-width="7.5" stroke-linecap="round" opacity={dim(inFocus.channel(k))} />; })}
      {/* Kanäle: Aktivierungen (je Tor die halbe Linie) */}
      {CHANNELS.map(([a, b]) => {
        const k = `${a}-${b}`, def = st.channels.some((c) => c.key === k), op = dim(inFocus.channel(k));
        return [a, b].map((g) => {
          const ms = marks[g]; if (!ms?.length) return null;
          const i = order++, delay = `${(def ? 0.1 : 0.45) + i * 0.012}s`;
          return (
            <g key={k + g} opacity={op} class="hd-act" style={{ animationDelay: delay }}>
              <path d={HALVES[k][g]} fill="none" stroke={colorOf(ms[0])} stroke-width="5.4" stroke-linecap="round" />
              {ms[1] && <path d={HALVES[k][g]} fill="none" stroke={colorOf(ms[1])} stroke-width="5.4" stroke-dasharray="4 4" />}
            </g>
          );
        });
      })}
      {/* Klickflächen der Kanäle */}
      {p.interactive && CHANNELS.map(([a, b]) => { const k = `${a}-${b}`; return <path key={'h' + k} class="chhit" d={HALVES[k].full} fill="none" stroke="transparent" stroke-width="12" onClick={guard(() => p.onChannel?.(k))}><title>{`Kanal ${k}`}</title></path>; })}
      {/* Zentren */}
      {CENTERS.map((c) => {
        const s = SHAPES[c], def = st.defined.includes(c);
        const fill = def ? (P.classic ? CLASSIC_CENTER[c] : P.def) : P.undef, stroke = def ? (P.classic ? '#7B6A55' : P.def) : P.line;
        const common = { fill, stroke, 'stroke-width': 1.3, 'stroke-linejoin': 'round' as const, opacity: dim(inFocus.center(c)), class: p.onCenter ? 'cshape' : undefined, onClick: guard(() => p.onCenter?.(c)) };
        const ring = focus && focus.kind === 'center' && focus.id === c;
        return (
          <g key={c}>
            {isRect(s) ? <rect x={s[0]} y={s[1]} width={s[2]} height={s[3]} rx={8} {...common} /> : <path d={`M${(s as Pt[]).map(f).join('L')}Z`} {...common} />}
            {ring && (isRect(s) ? <rect x={s[0] - 3} y={s[1] - 3} width={s[2] + 6} height={s[3] + 6} rx={10} fill="none" stroke={P.classic ? '#A5803F' : '#C9A66B'} stroke-width="1.5" /> : <path d={`M${(s as Pt[]).map(f).join('L')}Z`} fill="none" stroke="#C9A66B" stroke-width="2.4" stroke-linejoin="round" />)}
          </g>
        );
      })}
      {/* Tore */}
      {Object.keys(GP).map(Number).map((g) => {
        const [x, y] = GP[g].l, ms = marks[g] || [], def = st.defined.includes(GATE_CENTER[g]);
        const txt = ms.length ? inkOn(colorOf(ms[0])) : def ? (P.classic ? '#3A3226' : P.defInk) : P.ink;
        return (
          <g key={g} class={p.onGate ? 'gl' : undefined} opacity={dim(inFocus.gate(g))} tabIndex={p.interactive && p.onGate ? 0 : -1} role={p.interactive && p.onGate ? 'button' : undefined}
            aria-label={`Tor ${g}${ms.length ? ', aktiviert' : ''}`} onClick={guard(() => p.onGate?.(g))} onKeyDown={key(() => p.onGate?.(g))}>
            {ms.length === 1 && <circle cx={x} cy={y} r={6.4} fill={colorOf(ms[0])} stroke={P.classic ? '#fff' : 'rgba(0,0,0,.25)'} stroke-width=".6" />}
            {ms.length > 1 && <>
              <path d={`M${x},${y - 6.4}A6.4 6.4 0 0 0 ${x},${y + 6.4}Z`} fill={colorOf(ms[0])} />
              <path d={`M${x},${y - 6.4}A6.4 6.4 0 0 1 ${x},${y + 6.4}Z`} fill={colorOf(ms[1])} />
              <circle cx={x} cy={y} r={6.4} fill="none" stroke="rgba(0,0,0,.25)" stroke-width=".6" />
            </>}
            <circle class="ring2" cx={x} cy={y} r={7.6} fill="transparent" stroke={focus && focus.kind === 'gate' && focus.id === g ? '#C9A66B' : 'none'} stroke-width="1.6" />
            <text x={x} y={y + 0.4} font-size="8" font-weight="600" text-anchor="middle" dominant-baseline="central" fill={ms.length > 1 ? '#FFFFFF' : txt} pointer-events="none">{g}</text>
          </g>
        );
      })}
      {/* Variablen-Pfeile */}
      {p.variables && (['digestion', 'environment', 'motivation', 'perspective'] as VarKey[]).map((k, i) => {
        const v = p.variables![k], left = i < 2, y = i % 2 === 0 ? 40 : 70, x = left ? 112 : 288, dir = v.dir === 'L' ? -1 : 1;
        const col = left ? P.d : P.p;
        return (
          <g key={k} class="gl" tabIndex={p.interactive ? 0 : -1} role={p.interactive ? 'button' : undefined} aria-label={`Variable ${k}: Pfeil nach ${v.dir === 'L' ? 'links' : 'rechts'}`}
            onClick={guard(() => p.onVariable?.(k))} onKeyDown={key(() => p.onVariable?.(k))}>
            <rect x={x - 22} y={y - 12} width={44} height={24} fill="transparent" />
            <path d={`M${x - 12 * dir},${y} H${x + 10 * dir} M${x + 4 * dir},${y - 6} L${x + 11 * dir},${y} L${x + 4 * dir},${y + 6}`} fill="none" stroke={col} stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            <text x={x - 15 * dir} y={y + 0.5} font-size="7" text-anchor="middle" dominant-baseline="central" fill={P.ink}>{v.color}{v.tone}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Marks aus Chart-Seiten bauen. */
export function marksFrom(sets: { mark: Mark; gates: Iterable<number> }[]): Marks {
  const m: Marks = {};
  for (const s of sets) for (const g of s.gates) { (m[g] ||= []); if (!m[g].includes(s.mark)) m[g].push(s.mark); }
  return m;
}
export const allGates = CENTERS.flatMap((c) => CENTER_GATES[c]);

/** SVG → PNG (Teilen oder Download). */
export async function exportPng(svgEl: SVGSVGElement, name: string, bg: string): Promise<'shared' | 'downloaded'> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('viewBox', BASE.join(' ')); clone.setAttribute('width', String(BASE[2] * 4)); clone.setAttribute('height', String(BASE[3] * 4));
  const xml = new XMLSerializer().serializeToString(clone);
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  await img.decode();
  const pad = 120, c = document.createElement('canvas'); c.width = BASE[2] * 4 + pad * 2; c.height = BASE[3] * 4 + pad * 2 + 120;
  const ctx = c.getContext('2d')!; ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, pad, pad);
  ctx.fillStyle = '#C9A66B'; ctx.font = '500 44px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('Human Design Chart', c.width / 2, c.height - 70);
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
  const file = new File([blob], `${name}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Human Design Chart' }); return 'shared'; } catch { /* abgebrochen → Download */ } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${name}.png`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}
