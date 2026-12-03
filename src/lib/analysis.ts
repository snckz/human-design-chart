/** Regelbasierte Auswertungen (deterministisch, keine KI): Genauigkeit, Tagesimpuls, persönliche Transite. */
import { activationsAt, compute, structureOf, CHANNELS, type Activation, type Chart } from '../engine/hd';
import * as C from '../data/content.de';

export function sensitivity(utc: Date, r: Chart): string[] {
  const out: string[] = [];
  const sig = (x: Chart) => [x.type, x.authority, x.profile, x.definition, x.channels.map((c) => c.key).join(',')].join('|');
  for (const m of [-15, 15]) {
    const r2 = compute(new Date(utc.getTime() + m * 60000));
    const lab = m < 0 ? '15 Minuten früher' : '15 Minuten später';
    if (sig(r2) !== sig(r)) out.push(`${lab}: ${C.TYPES[r2.type].name}, ${C.AUTHORITIES[r2.authority].name}, Profil ${r2.profile}, Kanäle ${r2.channels.map((c) => c.key).join(' ') || 'keine'}.`);
    const diffs: string[] = [];
    const cmp = (a: Activation[], b: Activation[], s: string) => a.forEach((x, i) => { if (x.gate !== b[i].gate || x.line !== b[i].line) diffs.push(`${planetName(x.planet)} (${s}) ${x.gate}.${x.line} → ${b[i].gate}.${b[i].line}`); });
    cmp(r.pers, r2.pers, 'Pers.'); cmp(r.des, r2.des, 'Design');
    if (diffs.length) out.push(`${lab} ändern sich: ${diffs.join(', ')}.`);
  }
  return out;
}
const PN: Record<string, string> = { sun: 'Sonne', earth: 'Erde', nnode: 'Nordknoten', snode: 'Südknoten', moon: 'Mond', mercury: 'Merkur', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptun', pluto: 'Pluto' };
export const planetName = (id: string) => PN[id] ?? id;

/** Persönliche Transite: welche Kanäle entstehen heute durch Transit-Tore? */
export function personalTransit(chart: Chart, transit: Activation[]) {
  const mine = new Set(Object.keys(chart.gates).map(Number));
  const tset = new Set(transit.map((a) => a.gate));
  const union = new Set([...mine, ...tset]);
  const s = structureOf(union);
  const newChannels = s.channels.filter((c) => !chart.channels.some((x) => x.key === c.key)).map((c) => {
    const by = transit.filter((a) => (a.gate === c.a || a.gate === c.b) && !mine.has(a.gate));
    const viaTransitOnly = !mine.has(c.a) && !mine.has(c.b);
    return { ...c, by: [...new Set(by.map((a) => planetName(a.planet)))], viaTransitOnly };
  });
  const echoes = transit.filter((a) => mine.has(a.gate));
  const newCenters = s.defined.filter((c) => !chart.defined.includes(c));
  return { newChannels, echoes, newCenters, type: s.type };
}

const dayIndex = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/** Tagesimpuls: aus Transit-Sonnentor + persönlichem Typ/Autorität – nach festen Regeln zusammengesetzt. */
export function dailyImpulse(chart: Chart | null, sunGate: number, date: Date) {
  const g = C.GATES[sunGate];
  const lines: string[] = [`Die Sonne steht in Tor ${sunGate} – ${g[0]}. ${g[1]}`];
  let question = `Wo begegnet dir heute „${g[2]}“ – und wie könnte „${g[3]}“ aussehen?`;
  if (chart) {
    const T = C.TYPES[chart.type], A = C.AUTHORITIES[chart.authority];
    const tip = T.tips[dayIndex(date) % T.tips.length];
    lines.push(`Für dich als ${T.name}: ${tip}`);
    lines.push(`Entscheidungen: ${A.short}`);
    if (chart.gates[sunGate]) question = `Tor ${sunGate} ist auch in deinem Chart aktiviert. Wo spürst du dieses Thema heute besonders?`;
  }
  return { lines, question };
}

export function greeting(d: Date) { const h = d.getHours(); return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : h < 22 ? 'Guten Abend' : 'Gute Nacht'; }
export const transitNow = (d: Date) => activationsAt(d);
export const allChannelKeys = CHANNELS.map(([a, b]) => `${a}-${b}`);
