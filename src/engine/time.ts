/** Lokale Wandzeit (IANA-Zeitzone) → UTC, inkl. Sommerzeit-Lücken und Doppelstunden. */
export function tzOffsetMin(date: Date, tz: string): number {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p: Record<string, string> = {};
  f.formatToParts(date).forEach((x) => (p[x.type] = x.value));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - date.getTime()) / 60000;
}
export type TzNote = 'gap' | 'ambiguous' | null;
/** Sommerzeit-Lücke: Zeit wird vorgeschoben; doppelte Stunde: erste Variante (wie Temporal „compatible“). */
export function localToUTC(y: number, mo: number, d: number, h: number, mi: number, tz: string): { date: Date; note: TzNote } {
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const oA = tzOffsetMin(new Date(wall - 432e5), tz), oB = tzOffsetMin(new Date(wall + 432e5), tz);
  const cands = [...new Set([oA, oB])].map((o) => wall - o * 60000).filter((t) => (wall - t) / 60000 === tzOffsetMin(new Date(t), tz)).sort((x, z) => x - z);
  if (cands.length > 1) return { date: new Date(cands[0]), note: 'ambiguous' };
  if (cands.length === 1) return { date: new Date(cands[0]), note: null };
  return { date: new Date(wall - Math.min(oA, oB) * 60000), note: 'gap' };
}
export function isValidTz(tz: string): boolean { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } }
/** Neuere IANA-Namen, die ältere Browser (z. B. ältere iOS-Versionen) nur unter ihrem früheren Namen kennen. */
const TZ_ALIAS: Record<string, string> = {
  'Europe/Kyiv': 'Europe/Kiev', 'America/Ciudad_Juarez': 'America/Ojinaga', 'Pacific/Kanton': 'Pacific/Enderbury', 'America/Nuuk': 'America/Godthab',
  'Asia/Yangon': 'Asia/Rangoon', 'Asia/Kolkata': 'Asia/Calcutta', 'Asia/Ho_Chi_Minh': 'Asia/Saigon', 'Asia/Kathmandu': 'Asia/Katmandu', 'Atlantic/Faroe': 'Atlantic/Faeroe',
  'Europe/Kiev': 'Europe/Kyiv', 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Katmandu': 'Asia/Kathmandu',
};
/** Gibt eine im Browser gültige Schreibweise der Zeitzone zurück – oder null. */
export function resolveTz(tz: string): string | null { if (isValidTz(tz)) return tz; const a = TZ_ALIAS[tz]; return a && isValidTz(a) ? a : null; }
