/**
 * Minimale, abhängigkeitsfreie Übersetzungsschicht.
 * - `t(key, vars)` liefert den Text der aktiven Sprache, sonst Deutsch, sonst den Schlüssel.
 * - `fmt*` kapseln Datums-/Zahlenformate, damit sie mit der Sprache wechseln.
 */
import de, { type Dict } from './de';

export type Locale = 'de';
export const LOCALES: Locale[] = ['de'];
export const LOCALE_NAMES: Record<Locale, string> = { de: 'Deutsch' };
const INTL: Record<Locale, string> = { de: 'de-DE' };
const DICTS: Record<Locale, Partial<Dict>> = { de };
export type MsgKey = keyof Dict;

let current: Locale = 'de';
export function setLocale(l: Locale) {
  current = LOCALES.includes(l) ? l : 'de';
  if (typeof document !== 'undefined') document.documentElement.lang = current;
}
export const getLocale = () => current;
export const intlLocale = () => INTL[current];

export function t(key: MsgKey, vars?: Record<string, string | number>): string {
  let s = DICTS[current][key] ?? de[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}
export const fmtDate = (d: Date, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) => d.toLocaleDateString(intlLocale(), o);
export const fmtTime = (d: Date) => d.toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' });
export const fmtNum = (n: number, o?: Intl.NumberFormatOptions) => n.toLocaleString(intlLocale(), o);
let regions: Intl.DisplayNames | null = null;
/** Ländername aus ISO-Code in der aktiven Sprache. */
export function countryName(code: string): string {
  try { regions ||= new Intl.DisplayNames([intlLocale()], { type: 'region' }); return regions.of(code) || code; } catch { return code; }
}
