/**
 * Erzeugt src/data/places.gen.ts aus GeoNames-Daten (Paket all-the-cities, CC BY 4.0)
 * und ordnet jedem Ort offline seine IANA-Zeitzone zu (@photostructure/tz-lookup, CC0).
 * Aufruf: node scripts/build-places.mjs   (nur nötig, wenn die Ortsdaten aktualisiert werden sollen)
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const cities = require('all-the-cities');
const tzlookup = require('@photostructure/tz-lookup');

const LOCAL = new Set(['AT', 'DE', 'CH', 'LI', 'LU']); // feinere Abdeckung im deutschsprachigen Raum
const seen = new Set();
const rows = [];
const zones = [];
const zi = new Map();
for (const c of cities.slice().sort((a, b) => b.population - a.population)) {
  if (c.population < (LOCAL.has(c.country) ? 3000 : 15000)) continue;
  const [lon, lat] = c.loc.coordinates;
  let tz;
  try { tz = tzlookup(lat, lon); } catch { continue; }
  if (!tz || /^Etc\//.test(tz)) continue;
  const name = c.name.replace(/[|\n]/g, ' ').trim();
  const k = name + '|' + c.country + '|' + tz;
  if (seen.has(k)) continue; // gleicher Name, Land und Zeitzone → für Human Design identisch
  seen.add(k);
  if (!zi.has(tz)) { zi.set(tz, zones.length); zones.push(tz); }
  rows.push(`${name}|${c.country}|${zi.get(tz).toString(36)}`);
}
const out = `/* Automatisch erzeugt von scripts/build-places.mjs – nicht von Hand bearbeiten.
 * Quelle: GeoNames (geonames.org), Lizenz CC BY 4.0, über das Paket all-the-cities; Zeitzonen über tz-lookup (CC0).
 * Format je Zeile: Name|Ländercode|Zeitzonen-Index (Basis 36), nach Einwohnerzahl absteigend. */
export const ZONES: string[] = ${JSON.stringify(zones)};
export const PLACES = ${JSON.stringify(rows.join('\n'))};
`;
writeFileSync(new URL('../src/data/places.gen.ts', import.meta.url), out);
console.log(rows.length, 'Orte,', zones.length, 'Zeitzonen,', (out.length / 1024).toFixed(0), 'KB');
