/**
 * Ortssuche: kuratierte Liste mit deutschen Namen (sofort verfügbar) + weltweiter GeoNames-Datensatz
 * (~28 000 Orte mit Zeitzone), der erst bei Bedarf geladen wird und danach offline im Cache liegt.
 */
import { CITIES } from '../data/cities';
import { isValidTz } from '../engine/time';
import { countryName } from '../i18n';

export interface Place { name: string; country: string; cc: string; tz: string; label: string; world: boolean; k: string }
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[-‐–]/g, ' ').trim();

const CURATED: Place[] = CITIES.map(([n, c, tz]) => ({ name: n, country: c, cc: '', tz, label: n, world: false, k: norm(n) }));
let WORLD: Place[] | null = null;
let loading: Promise<Place[]> | null = null;
const multiZone = new Set<string>();

export function loadWorld(): Promise<Place[]> {
  if (WORLD) return Promise.resolve(WORLD);
  loading ||= import('../data/places.gen').then(({ PLACES, ZONES }) => {
    const valid = ZONES.map((z) => (isValidTz(z) ? z : null));
    const zonesByCountry = new Map<string, Set<string>>();
    const out: Place[] = [];
    for (const line of PLACES.split('\n')) {
      const [name, cc, zi] = line.split('|');
      const tz = valid[parseInt(zi, 36)];
      if (!tz) continue;
      (zonesByCountry.get(cc) ?? zonesByCountry.set(cc, new Set()).get(cc)!).add(tz);
      out.push({ name, country: cc, cc, tz, label: '', world: true, k: norm(name) });
    }
    zonesByCountry.forEach((z, cc) => { if (z.size > 1) multiZone.add(cc); });
    for (const p of out) { const c = countryName(p.country); p.label = `${p.name}, ${c}`; p.country = c; }
    WORLD = out;
    return out;
  }).catch((e) => { loading = null; throw e; });
  return loading;
}
export const worldReady = () => WORLD !== null;
/** Zusatzinfo für die Vorschlagsliste: Land, bei Ländern mit mehreren Zeitzonen auch die Zone. */
export function placeHint(p: Place): string {
  if (!p.world || !multiZone.has(p.cc)) return p.country;
  return `${p.country} · ${p.tz.split('/').pop()!.replace(/_/g, ' ')}`;
}

/** Bis zu `limit` Treffer: Wortanfang vor Teiltreffer, kuratierte (deutsche) Namen vor Weltdaten, sonst nach Größe. */
export function searchPlaces(q: string, limit = 8): Place[] {
  const n = norm(q);
  if (!n) return [];
  const score = (p: Place) => (p.k === n ? 0 : p.k.startsWith(n) ? 1 : p.k.split(' ').some((w) => w.startsWith(n)) ? 2 : p.k.includes(n) ? 3 : 9);
  const res: { p: Place; s: number; i: number }[] = [];
  CURATED.forEach((p, i) => { const s = score(p); if (s < 9) res.push({ p, s, i }); });
  if (WORLD) {
    const seen = new Set(res.map((r) => r.p.k + '|' + r.p.tz));
    for (let i = 0; i < WORLD.length; i++) {
      const p = WORLD[i]; if (n.length < 2 && !p.k.startsWith(n)) continue;
      const s = score(p); if (s >= 9) continue;
      if (seen.has(p.k + '|' + p.tz)) continue; // z. B. „Bangkok“ aus beiden Listen
      res.push({ p, s, i: 10000 + i });
      if (res.length > 400) break;
    }
  }
  return res.sort((a, b) => a.s - b.s || a.i - b.i).slice(0, limit).map((r) => r.p);
}
/** Exakter Treffer für Freitext (Name oder „Name, Land“). */
export function exactPlace(q: string): Place | null {
  const n = norm(q);
  return CURATED.find((p) => p.k === n) ?? WORLD?.find((p) => norm(p.label) === n || p.k === n) ?? null;
}
