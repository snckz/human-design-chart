/** Beziehungen: Composite zweier Charts mit klassischer Kanal-Einordnung (deterministisch). */
import { CHANNELS, GATE_CENTER, structureOf, type Chart, type CenterId } from './hd';

export type ChannelKind = 'electromagnetic' | 'dominance' | 'compromise' | 'companionship';
export interface CompositeChannel { a: number; b: number; key: string; ca: CenterId; cb: CenterId; kind: ChannelKind; owner: 'A' | 'B' | 'AB' }

export function composite(A: Chart, B: Chart) {
  const ga = new Set(Object.keys(A.gates).map(Number)), gb = new Set(Object.keys(B.gates).map(Number));
  const all = new Set([...ga, ...gb]);
  const s = structureOf(all);
  const channels: CompositeChannel[] = CHANNELS.filter(([x, y]) => all.has(x) && all.has(y)).map(([x, y]) => {
    const ia = +ga.has(x) + +ga.has(y), ib = +gb.has(x) + +gb.has(y);
    let kind: ChannelKind, owner: 'A' | 'B' | 'AB' = 'AB';
    if (ia === 2 && ib === 2) kind = 'companionship';
    else if (ia === 2 || ib === 2) { owner = ia === 2 ? 'A' : 'B'; kind = (ia === 2 ? ib : ia) === 0 ? 'dominance' : 'compromise'; }
    else kind = 'electromagnetic';
    return { a: x, b: y, key: `${x}-${y}`, ca: GATE_CENTER[x], cb: GATE_CENTER[y], kind, owner };
  });
  const sharedCenters = A.defined.filter((c) => B.defined.includes(c));
  const newCenters = s.defined.filter((c) => !A.defined.includes(c) && !B.defined.includes(c));
  return { gatesA: ga, gatesB: gb, channels, defined: s.defined, type: s.type, definition: s.definition, sharedCenters, newCenters };
}
