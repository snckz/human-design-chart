/** Human-Design-Mandala: 64 Tore im Tierkreis mit Planetenpositionen (Transit außen, Persönlichkeit/Design innen). */
import { PLANETS, WHEEL, WHEEL_START, type Activation } from '../engine/hd';
import type { Palette } from './Bodygraph';

const pol = (r: number, lon: number): [number, number] => { const a = (180 - lon) * Math.PI / 180; return [r * Math.cos(a), -r * Math.sin(a)]; };
const f = (n: number) => n.toFixed(1);

export function Mandala({ outer, inner, palette: P, label, onGate }: { outer: Activation[]; inner?: { p: Activation[]; d: Activation[] }; palette: Palette; label: string; onGate?: (g: number, a?: Activation, ring?: 't' | 'p' | 'd') => void }) {
  const R1 = 150, R2 = 182;
  const active = new Set(outer.map((a) => a.gate));
  const spread = (acts: Activation[]) => {
    const items = acts.map((a) => ({ a, lon: a.lon })).sort((x, y) => x.lon - y.lon);
    for (let k = 0; k < 3; k++) for (let i = 1; i < items.length; i++) if (items[i].lon - items[i - 1].lon < 7) items[i].lon = items[i - 1].lon + 7;
    return items;
  };
  const marker = (acts: Activation[], r: number, col: string, ring: 't' | 'p' | 'd') => spread(acts).map(({ a, lon }) => {
    const [x, y] = pol(r, lon), [qx, qy] = pol(ring === 't' ? R2 : R1, a.lon), pl = PLANETS.find((p) => p.id === a.planet)!;
    return (
      <g key={ring + a.planet} style={{ cursor: 'pointer' }} onClick={() => onGate?.(a.gate, a, ring)} role="button" tabIndex={0} aria-label={`${pl.name}: Tor ${a.gate}.${a.line}`}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onGate?.(a.gate, a, ring); } }}>
        <line x1={f(qx)} y1={f(qy)} x2={f(x)} y2={f(y)} stroke={col} stroke-opacity=".5" stroke-width=".8" />
        <circle cx={f(x)} cy={f(y)} r="9.5" fill={col} />
        <text x={f(x)} y={f(y + 0.4)} font-size="11" text-anchor="middle" dominant-baseline="central" fill={ring === 'd' || ring === 't' ? '#fff' : '#14182A'} font-family="Apple Symbols, Segoe UI Symbol, Noto Sans Symbols, sans-serif">{pl.glyph}{'︎'}</text>
      </g>
    );
  });
  return (
    <svg viewBox="-235 -235 470 470" role="img" aria-label={label}>
      <circle r={R2} fill="none" stroke={P.line} stroke-width=".8" />
      <circle r={R1} fill="none" stroke={P.line} stroke-width=".8" />
      {WHEEL.map((g, i) => {
        const l0 = WHEEL_START + i * 360 / 64, l1 = l0 + 360 / 64, [ax, ay] = pol(R1, l0), [bx, by] = pol(R2, l0), [cx, cy] = pol(R2, l1), [dx, dy] = pol(R1, l1), [tx, ty] = pol((R1 + R2) / 2, l0 + 360 / 128);
        const on = active.has(g);
        return (
          <g key={g} onClick={() => onGate?.(g)} style={{ cursor: 'pointer' }}>
            <path d={`M${f(ax)},${f(ay)}L${f(bx)},${f(by)}A${R2} ${R2} 0 0 1 ${f(cx)},${f(cy)}L${f(dx)},${f(dy)}A${R1} ${R1} 0 0 0 ${f(ax)},${f(ay)}Z`} fill={on ? P.t : 'transparent'} fill-opacity={on ? 0.28 : 0} stroke={P.line} stroke-width=".5" />
            <text x={f(tx)} y={f(ty)} font-size="9" font-weight="600" text-anchor="middle" dominant-baseline="central" fill={P.ink}>{g}</text>
          </g>
        );
      })}
      {inner && marker(inner.d, 104, P.d, 'd')}
      {inner && marker(inner.p, 128, P.p, 'p')}
      {marker(outer, 206, P.t, 't')}
    </svg>
  );
}
