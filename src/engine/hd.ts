/**
 * Human Design Engine – reine Berechnung, ohne UI.
 * Validiert gegen zwei Referenzcharts (alle 26 Aktivierungen inkl. Linien, Variablen). Siehe tests/engine.test.ts.
 */
import * as Astronomy from 'astronomy-engine';

export type CenterId = 'head' | 'ajna' | 'throat' | 'g' | 'heart' | 'spleen' | 'sacral' | 'solar' | 'root';
export type PlanetId = 'sun' | 'earth' | 'nnode' | 'snode' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';
export type TypeId = 'manifestor' | 'generator' | 'mg' | 'projector' | 'reflector';
export type AuthorityId = 'emotional' | 'sacral' | 'splenic' | 'ego-manifested' | 'ego-projected' | 'self' | 'mental' | 'lunar';
export type DefinitionId = 'none' | 'single' | 'split' | 'triple' | 'quadruple';
export type Angle = 'rac' | 'jxt' | 'lax';
export type Side = 'p' | 'd';

/** Reihenfolge der Tore im Rad, beginnend bei Tor 41 (302° tropisch). */
export const WHEEL = [41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53,
  62, 56, 31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60];
export const WHEEL_START = 302;
export const GATE_SPAN = 360 / 64;

export const PLANETS: { id: PlanetId; name: string; glyph: string }[] = [
  { id: 'sun', name: 'Sonne', glyph: '☉' }, { id: 'earth', name: 'Erde', glyph: '⊕' },
  { id: 'nnode', name: 'Nordknoten', glyph: '☊' }, { id: 'snode', name: 'Südknoten', glyph: '☋' },
  { id: 'moon', name: 'Mond', glyph: '☽' }, { id: 'mercury', name: 'Merkur', glyph: '☿' },
  { id: 'venus', name: 'Venus', glyph: '♀' }, { id: 'mars', name: 'Mars', glyph: '♂' },
  { id: 'jupiter', name: 'Jupiter', glyph: '♃' }, { id: 'saturn', name: 'Saturn', glyph: '♄' },
  { id: 'uranus', name: 'Uranus', glyph: '♅' }, { id: 'neptune', name: 'Neptun', glyph: '♆' },
  { id: 'pluto', name: 'Pluto', glyph: '♇' },
];

export const CENTERS: CenterId[] = ['head', 'ajna', 'throat', 'g', 'heart', 'spleen', 'sacral', 'solar', 'root'];
export const MOTORS: CenterId[] = ['heart', 'sacral', 'solar', 'root'];
export const CENTER_GATES: Record<CenterId, number[]> = {
  head: [64, 61, 63], ajna: [47, 24, 4, 17, 43, 11], throat: [62, 23, 56, 35, 12, 45, 33, 8, 31, 20, 16],
  g: [1, 13, 25, 46, 2, 15, 10, 7], heart: [21, 40, 26, 51], spleen: [48, 57, 44, 50, 32, 28, 18],
  sacral: [5, 14, 29, 59, 9, 3, 42, 27, 34], solar: [6, 37, 22, 36, 49, 55, 30], root: [53, 60, 52, 19, 39, 41, 58, 38, 54],
};
export const GATE_CENTER: Record<number, CenterId> = {};
for (const c of CENTERS) for (const g of CENTER_GATES[c]) GATE_CENTER[g] = c;

export const CHANNELS: [number, number][] = [
  [1, 8], [2, 14], [3, 60], [4, 63], [5, 15], [6, 59], [7, 31], [9, 52], [10, 20], [10, 34], [10, 57], [11, 56], [12, 22], [13, 33],
  [16, 48], [17, 62], [18, 58], [19, 49], [20, 34], [20, 57], [21, 45], [23, 43], [24, 61], [25, 51], [26, 44], [27, 50], [28, 38],
  [29, 46], [30, 41], [32, 54], [34, 57], [35, 36], [37, 40], [39, 55], [42, 53], [47, 64],
];
export const channelKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** Familien der rechtwinkligen Kreuze (Sonne/Erde Persönlichkeit, Sonne/Erde Design). */
const RAC: [string, number[]][] = [
  ['der Sphinx', [13, 7, 1, 2]], ['des Gefäßes der Liebe', [15, 10, 25, 46]], ['der Erklärung', [49, 4, 43, 23]], ['von Eden', [36, 6, 11, 12]],
  ['des Bewusstseins', [63, 64, 5, 35]], ['der vier Wege', [24, 44, 19, 33]], ['der Gesetze', [3, 50, 60, 56]], ['der Maya', [32, 42, 62, 61]],
  ['der Durchdringung', [51, 57, 54, 53]], ['der Planung', [37, 40, 9, 16]], ['des Dienstes', [17, 18, 58, 52]], ['des schlafenden Phönix', [55, 59, 34, 20]],
  ['der Spannung', [39, 38, 21, 48]], ['des Unerwarteten', [27, 28, 41, 31]], ['der Ansteckung', [30, 29, 14, 8]], ['der Herrschaft', [45, 26, 22, 47]],
];
/** Juxtapositionskreuze – benannt nach dem Tor der bewussten Sonne (64 Kreuze). */
const JXT: Record<number, string> = {
  1: 'der Selbstdarstellung', 2: 'des Antriebs', 3: 'der Mutation', 4: 'der Formulierung', 5: 'der Gewohnheiten', 6: 'des Konflikts', 7: 'der Interaktion', 8: 'des Beitrags',
  9: 'des Fokus', 10: 'des Verhaltens', 11: 'der Ideen', 12: 'der Artikulation', 13: 'des Zuhörens', 14: 'der Ermächtigung', 15: 'der Extreme', 16: 'des Experimentierens',
  17: 'der Meinungen', 18: 'der Korrektur', 19: 'des Bedürfnisses', 20: 'des Jetzt', 21: 'der Kontrolle', 22: 'der Anmut', 23: 'der Assimilation', 24: 'der Rationalisierung',
  25: 'der Unschuld', 26: 'des Tricksters', 27: 'der Fürsorge', 28: 'des Risikos', 29: 'der Hingabe an Verpflichtungen', 30: 'der Schicksale', 31: 'des Einflusses', 32: 'der Bewahrung',
  33: 'des Rückzugs', 34: 'der Kraft', 35: 'der Erfahrung', 36: 'der Krise', 37: 'der Abmachungen', 38: 'der Opposition', 39: 'der Provokation', 40: 'der Verweigerung',
  41: 'der Fantasie', 42: 'der Vollendung', 43: 'der Einsicht', 44: 'der Wachsamkeit', 45: 'des Besitzes', 46: 'der glücklichen Fügung', 47: 'der Bedrückung', 48: 'der Tiefe',
  49: 'der Prinzipien', 50: 'der Werte', 51: 'des Schocks', 52: 'der Stille', 53: 'der Anfänge', 54: 'des Ehrgeizes', 55: 'der Stimmungen', 56: 'der Anregung',
  57: 'der Intuition', 58: 'der Vitalität', 59: 'der Strategie', 60: 'der Begrenzung', 61: 'des Denkens', 62: 'des Details', 63: 'der Zweifel', 64: 'der Verwirrung',
};
/** Linkswinklige Kreuze – je ein Paar gegenüberliegender Tore teilt sich ein Kreuz (32 Kreuze). */
const LAX: [string, [number, number]][] = [
  ['des Trotzes', [1, 2]], ['der Wünsche', [3, 50]], ['der Revolution', [4, 49]], ['der Trennung', [5, 35]], ['der Ebene', [6, 36]], ['der Masken', [7, 13]],
  ['der Ungewissheit', [8, 14]], ['der Identifikation', [9, 16]], ['der Vorbeugung', [10, 15]], ['der Bildung', [11, 12]], ['des Umbruchs', [17, 18]], ['der Verfeinerung', [19, 33]],
  ['der Dualität', [20, 34]], ['des Bestrebens', [21, 48]], ['des Informierens', [22, 47]], ['der Hingabe', [23, 43]], ['der Inkarnation', [24, 44]], ['der Heilung', [25, 46]],
  ['der Konfrontation', [26, 45]], ['der Ausrichtung', [27, 28]], ['des Fleißes', [29, 30]], ['des Alpha', [31, 41]], ['der Begrenzung', [32, 42]], ['der Migration', [37, 40]],
  ['des Individualismus', [38, 39]], ['des Weckrufs', [51, 57]], ['der Ansprüche', [52, 58]], ['der Zyklen', [53, 54]], ['des Geistes', [55, 59]], ['der Ablenkung', [56, 60]],
  ['der Verdunkelung', [61, 62]], ['der Dominanz', [63, 64]],
];
export const CROSS_TABLES = { RAC, JXT, LAX };

export interface Activation { planet: PlanetId; gate: number; line: number; color: number; tone: number; base: number; lon: number }
export interface SidedActivation extends Activation { side: Side }
export interface GateState { gate: number; p: boolean; d: boolean; acts: SidedActivation[] }
export interface Channel { a: number; b: number; key: string; ca: CenterId; cb: CenterId }
export interface Variable { color: number; tone: number; base: number; dir: 'L' | 'R' }
export interface Chart {
  birthUTC: Date; designUTC: Date; pers: Activation[]; des: Activation[];
  gates: Record<number, GateState>; channels: Channel[]; defined: CenterId[]; components: CenterId[][];
  type: TypeId; authority: AuthorityId; definition: DefinitionId; profile: string; angle: Angle;
  crossGates: number[]; crossName: string | null;
  variables: { digestion: Variable; environment: Variable; motivation: Variable; perspective: Variable };
  bridges: { have: number | null; need: string | number }[];
  hanging: { gate: number; partners: number[] }[];
  openCenters: CenterId[];
}

const norm = (x: number) => ((x % 360) + 360) % 360;

export function gateOf(lon: number) {
  const d = norm(lon - WHEEL_START);
  const idx = Math.floor(d / GATE_SPAN);
  const inGate = (d - idx * GATE_SPAN) / GATE_SPAN;
  const lf = inGate * 6, line = Math.floor(lf) + 1;
  const cf = (lf - (line - 1)) * 6, color = Math.floor(cf) + 1;
  const tf = (cf - (color - 1)) * 6, tone = Math.floor(tf) + 1;
  const bf = (tf - (tone - 1)) * 5, base = Math.floor(bf) + 1;
  return { gate: WHEEL[idx], line, color, tone, base, lon: norm(lon) };
}

const sunLon = (t: Astronomy.AstroTime) => Astronomy.SunPosition(t).elon;

function trueNode(t: Astronomy.AstroTime) {
  const st = Astronomy.GeoMoonState(t);
  const rot = Astronomy.Rotation_EQJ_ECT(t);
  const r = Astronomy.RotateVector(rot, new Astronomy.Vector(st.x, st.y, st.z, t));
  const v = Astronomy.RotateVector(rot, new Astronomy.Vector(st.vx, st.vy, st.vz, t));
  const hx = r.y * v.z - r.z * v.y, hy = r.z * v.x - r.x * v.z;
  return norm(Math.atan2(hx, -hy) * 180 / Math.PI);
}

const BODY: Partial<Record<PlanetId, Astronomy.Body>> = {
  mercury: Astronomy.Body.Mercury, venus: Astronomy.Body.Venus, mars: Astronomy.Body.Mars, jupiter: Astronomy.Body.Jupiter,
  saturn: Astronomy.Body.Saturn, uranus: Astronomy.Body.Uranus, neptune: Astronomy.Body.Neptune, pluto: Astronomy.Body.Pluto,
};

export function bodyLon(id: PlanetId, t: Astronomy.AstroTime): number {
  switch (id) {
    case 'sun': return sunLon(t);
    case 'earth': return norm(sunLon(t) + 180);
    case 'moon': return Astronomy.EclipticGeoMoon(t).lon;
    case 'nnode': return trueNode(t);
    case 'snode': return norm(trueNode(t) + 180);
    default: return Astronomy.Ecliptic(Astronomy.GeoVector(BODY[id]!, t, true)).elon;
  }
}

export function activationsAt(date: Date): Activation[] {
  const t = Astronomy.MakeTime(date);
  return PLANETS.map((p) => ({ planet: p.id, ...gateOf(bodyLon(p.id, t)) }));
}

/** Zeitpunkt, an dem die Sonne 88° vor der Geburtsposition stand. */
export function designTime(birth: Date): Date {
  const bt = Astronomy.MakeTime(birth);
  const target = norm(sunLon(bt) - 88);
  let t = bt.AddDays(-88);
  for (let i = 0; i < 40; i++) {
    let diff = norm(sunLon(t) - target);
    if (diff > 180) diff -= 360;
    if (Math.abs(diff) < 1e-7) break;
    t = t.AddDays(-diff / 0.9856);
  }
  return t.date;
}

/** Struktur (Kanäle, Zentren, Typ …) aus beliebigen Tor-Aktivierungen – auch für Transit-Overlay und Composite. */
export function structureOf(gateSet: Set<number>) {
  const channels: Channel[] = CHANNELS.filter(([a, b]) => gateSet.has(a) && gateSet.has(b))
    .map(([a, b]) => ({ a, b, key: `${a}-${b}`, ca: GATE_CENTER[a], cb: GATE_CENTER[b] }));
  const adj = {} as Record<CenterId, Set<CenterId>>;
  CENTERS.forEach((c) => (adj[c] = new Set()));
  channels.forEach((ch) => { adj[ch.ca].add(ch.cb); adj[ch.cb].add(ch.ca); });
  const defined = CENTERS.filter((c) => adj[c].size > 0);
  const comp: Partial<Record<CenterId, number>> = {};
  const components: CenterId[][] = [];
  for (const c of defined) {
    if (comp[c] !== undefined) continue;
    const stack = [c], members: CenterId[] = []; comp[c] = components.length;
    while (stack.length) { const x = stack.pop()!; members.push(x); for (const y of adj[x]) if (comp[y] === undefined) { comp[y] = components.length; stack.push(y); } }
    components.push(members);
  }
  const isDef = (c: CenterId) => defined.includes(c);
  const connected = (a: CenterId, b: CenterId) => isDef(a) && isDef(b) && comp[a] === comp[b];
  const motorToThroat = MOTORS.some((m) => connected(m, 'throat'));
  let type: TypeId;
  if (!defined.length) type = 'reflector';
  else if (isDef('sacral')) type = motorToThroat ? 'mg' : 'generator';
  else type = motorToThroat ? 'manifestor' : 'projector';
  let authority: AuthorityId;
  if (type === 'reflector') authority = 'lunar';
  else if (isDef('solar')) authority = 'emotional';
  else if (isDef('sacral')) authority = 'sacral';
  else if (isDef('spleen')) authority = 'splenic';
  else if (isDef('heart')) authority = type === 'manifestor' ? 'ego-manifested' : 'ego-projected';
  else if (connected('g', 'throat')) authority = 'self';
  else authority = 'mental';
  const defNames: DefinitionId[] = ['none', 'single', 'split', 'triple', 'quadruple'];
  const definition = defNames[Math.min(components.length, 4)];
  return { channels, defined, components, comp, type, authority, definition, motorToThroat };
}

export function compute(utcDate: Date): Chart {
  const dDate = designTime(utcDate);
  const pers = activationsAt(utcDate), des = activationsAt(dDate);
  const gates: Record<number, GateState> = {};
  const add = (a: Activation, side: Side) => {
    const g = gates[a.gate] || (gates[a.gate] = { gate: a.gate, p: false, d: false, acts: [] });
    g[side] = true; g.acts.push({ side, ...a });
  };
  pers.forEach((a) => add(a, 'p')); des.forEach((a) => add(a, 'd'));
  const s = structureOf(new Set(Object.keys(gates).map(Number)));
  const isDef = (c: CenterId) => s.defined.includes(c);
  const ps = pers[0], ds = des[0];
  const profile = `${ps.line}/${ds.line}`;
  const angle: Angle = profile === '4/1' ? 'jxt' : ['5/1', '5/2', '6/2', '6/3'].includes(profile) ? 'lax' : 'rac';
  const crossGates = [pers[0].gate, pers[1].gate, des[0].gate, des[1].gate];
  let crossName: string | null = null;
  if (angle === 'rac') {
    const fam = RAC.find(([, gs]) => gs.includes(ps.gate));
    if (fam && crossGates.every((g) => fam[1].includes(g))) crossName = 'Rechtwinkliges Kreuz ' + fam[0];
  } else if (angle === 'jxt') {
    crossName = 'Juxtapositionskreuz ' + JXT[ps.gate];
  } else {
    const fam = LAX.find(([, gs]) => gs.includes(ps.gate));
    if (fam) crossName = 'Linkswinkliges Kreuz ' + fam[0];
  }
  const v = (a: Activation): Variable => ({ color: a.color, tone: a.tone, base: a.base, dir: a.tone <= 3 ? 'L' : 'R' });
  const bridges: Chart['bridges'] = [];
  if (s.components.length > 1) {
    CHANNELS.forEach(([a, b]) => {
      const ca = GATE_CENTER[a], cb = GATE_CENTER[b];
      if (!isDef(ca) || !isDef(cb) || s.comp[ca] === s.comp[cb]) return;
      if (gates[a] && !gates[b]) bridges.push({ have: a, need: b });
      else if (gates[b] && !gates[a]) bridges.push({ have: b, need: a });
      else if (!gates[a] && !gates[b]) bridges.push({ have: null, need: `${a}+${b}` });
    });
  }
  const hanging = Object.keys(gates).map(Number).filter((g) => !s.channels.some((c) => c.a === g || c.b === g))
    .map((g) => ({ gate: g, partners: CHANNELS.filter((c) => c.includes(g)).map((c) => (c[0] === g ? c[1] : c[0])) }));
  return {
    birthUTC: utcDate, designUTC: dDate, pers, des, gates, channels: s.channels, defined: s.defined, components: s.components,
    type: s.type, authority: s.authority, definition: s.definition, profile, angle, crossGates, crossName,
    variables: { digestion: v(ds), environment: v(des[2]), motivation: v(ps), perspective: v(pers[2]) },
    bridges, hanging, openCenters: CENTERS.filter((c) => !isDef(c) && !CENTER_GATES[c].some((g) => gates[g])),
  };
}

/** Nächster Zeitpunkt, an dem ein Planet das Tor wechselt (für Transit-Vorschau). */
export function nextGateChange(planet: PlanetId, from: Date, maxDays = 40): { at: Date; gate: number } | null {
  const step = planet === 'moon' ? 1 / 24 : planet === 'sun' || planet === 'earth' ? 0.25 : 1;
  const g0 = gateOf(bodyLon(planet, Astronomy.MakeTime(from))).gate;
  let lo = from.getTime(), t = lo;
  for (let i = 0; i < maxDays / step; i++) {
    t = lo + step * 864e5;
    const g = gateOf(bodyLon(planet, Astronomy.MakeTime(new Date(t)))).gate;
    if (g !== g0) {
      let a = lo, b = t;
      while (b - a > 60000) { const m = (a + b) / 2; if (gateOf(bodyLon(planet, Astronomy.MakeTime(new Date(m)))).gate === g0) a = m; else b = m; }
      return { at: new Date(b), gate: g };
    }
    lo = t;
  }
  return null;
}
