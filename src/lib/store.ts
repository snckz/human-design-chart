/**
 * Lokale Persistenz (local-first). Profile + Einstellungen in localStorage, versioniert, mit Migration
 * aus der Vorgängerversion (hd-saved / hd-current). Keine Datenübertragung.
 */
import { useEffect, useState } from 'preact/hooks';
import { compute, type Chart } from '../engine/hd';
import { localToUTC, isValidTz, resolveTz, type TzNote } from '../engine/time';
import { LOCALES, type Locale } from '../i18n';

export interface BirthData { y: number; mo: number; d: number; h: number; mi: number; tz: string; place: string; noTime: boolean }
export interface Profile extends BirthData { id: string; name: string; favorite: boolean; createdAt: number; note?: string; group?: string; avatar?: string }
export interface Settings { theme: 'dark' | 'light' | 'system'; stars: boolean; reduceMotion: boolean; chartColors: 'cosmic' | 'classic'; textSize: 'normal' | 'large'; locale: Locale; bell: boolean }
/** Journal-Eintrag – mit Schnappschuss der Tagesenergie (Sonne/Erde/Mond als Tor.Linie). */
export interface JournalEntry { id: string; day: string; createdAt: number; updatedAt: number; profileId: string | null; text: string; mood: number | null; energy: number | null; tags: string[]; sky: { sun: string; earth: string; moon: string }; prompt?: string }
export interface MedSession { id: string; kind: string; at: number; sec: number }
export interface State { v: 2; profiles: Profile[]; activeId: string | null; defaultId: string | null; settings: Settings; onboarded: boolean; favorites: string[]; read: string[]; journal: JournalEntry[]; sessions: MedSession[] }

const KEY = 'hdc.state.v2';
export const DEFAULT_SETTINGS: Settings = { theme: 'dark', stars: true, reduceMotion: false, chartColors: 'cosmic', textSize: 'normal', locale: 'de', bell: true };
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function validBirth(b: Partial<BirthData>): b is BirthData {
  const n = (x: unknown, lo: number, hi: number) => typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi;
  return n(b.y, 1900, 2099) && n(b.mo, 1, 12) && n(b.d, 1, 31) && n(b.h, 0, 23) && n(b.mi, 0, 59) && typeof b.tz === 'string' && isValidTz(b.tz)
    && new Date(Date.UTC(b.y!, b.mo! - 1, b.d!)).getUTCDate() === b.d;
}
export function cleanProfile(raw: any): Profile | null {
  if (!raw || typeof raw !== 'object') return null;
  const p: Profile = {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 40) : uid(), name: String(raw.name ?? '').slice(0, 60).trim(),
    y: +raw.y, mo: +raw.mo, d: +raw.d, h: +raw.h, mi: +raw.mi, tz: resolveTz(String(raw.tz ?? '')) ?? String(raw.tz ?? ''), place: String(raw.place ?? '').slice(0, 80),
    noTime: !!raw.noTime, favorite: !!raw.favorite, createdAt: Number.isFinite(+raw.createdAt) ? +raw.createdAt : Date.now(),
    note: raw.note ? String(raw.note).slice(0, 500) : undefined,
    group: raw.group ? String(raw.group).slice(0, 30).trim() || undefined : undefined,
    avatar: typeof raw.avatar === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw.avatar) && raw.avatar.length <= 80_000 ? raw.avatar : undefined,
  };
  return validBirth(p) ? p : null;
}

const tag = (x: unknown) => String(x ?? '').replace(/[#,]/g, '').trim().slice(0, 24);
const sky = (x: any) => ({ sun: String(x?.sun ?? '').slice(0, 6), earth: String(x?.earth ?? '').slice(0, 6), moon: String(x?.moon ?? '').slice(0, 6) });
const scale = (x: unknown) => (typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= 5 ? x : null);
export function cleanEntry(raw: any): JournalEntry | null {
  if (!raw || typeof raw !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(String(raw.day))) return null;
  const text = String(raw.text ?? '').slice(0, 8000);
  const now = Date.now();
  return { id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 40) : uid(), day: raw.day, createdAt: Number.isFinite(+raw.createdAt) ? +raw.createdAt : now, updatedAt: Number.isFinite(+raw.updatedAt) ? +raw.updatedAt : now,
    profileId: typeof raw.profileId === 'string' && raw.profileId ? raw.profileId.slice(0, 40) : null, text, mood: scale(raw.mood), energy: scale(raw.energy),
    tags: (Array.isArray(raw.tags) ? raw.tags : []).map(tag).filter(Boolean).slice(0, 12), sky: sky(raw.sky), prompt: raw.prompt ? String(raw.prompt).slice(0, 300) : undefined };
}
export function cleanSession(raw: any): MedSession | null {
  if (!raw || typeof raw !== 'object' || !Number.isFinite(+raw.at) || !Number.isFinite(+raw.sec)) return null;
  return { id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 40) : uid(), kind: String(raw.kind ?? '').slice(0, 40), at: +raw.at, sec: Math.max(0, Math.min(4 * 3600, Math.round(+raw.sec))) };
}
const cleanSettings = (x: any): Settings => {
  const s = { ...DEFAULT_SETTINGS, ...(x && typeof x === 'object' ? x : {}) };
  if (!(LOCALES as string[]).includes(s.locale)) s.locale = 'de';
  return s;
};

function load(): State {
  const base: State = { v: 2, profiles: [], activeId: null, defaultId: null, settings: { ...DEFAULT_SETTINGS }, onboarded: false, favorites: [], read: [], journal: [], sessions: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const profiles = (Array.isArray(s.profiles) ? s.profiles : []).map(cleanProfile).filter(Boolean) as Profile[];
      const has = (id: unknown) => profiles.some((p) => p.id === id);
      return { ...base, profiles, activeId: has(s.activeId) ? s.activeId : profiles[0]?.id ?? null, defaultId: has(s.defaultId) ? s.defaultId : null,
        settings: cleanSettings(s.settings), onboarded: !!s.onboarded || profiles.length > 0,
        favorites: Array.isArray(s.favorites) ? s.favorites.filter((x: unknown) => typeof x === 'string').slice(0, 500) : [],
        read: Array.isArray(s.read) ? s.read.filter((x: unknown) => typeof x === 'string').slice(0, 1000) : [],
        journal: (Array.isArray(s.journal) ? s.journal : []).map(cleanEntry).filter(Boolean) as JournalEntry[],
        sessions: (Array.isArray(s.sessions) ? s.sessions : []).map(cleanSession).filter(Boolean).slice(-2000) as MedSession[] };
    }
    // Migration aus Version 1 (hd-saved / hd-current) – Altdaten bleiben unangetastet liegen.
    const old = JSON.parse(localStorage.getItem('hd-saved') || '[]');
    const cur = JSON.parse(localStorage.getItem('hd-current') || 'null');
    const list = (Array.isArray(old) ? old : []).map(cleanProfile).filter(Boolean) as Profile[];
    const curP = cur ? cleanProfile(cur) : null;
    if (curP && !list.some((p) => same(p, curP))) list.unshift(curP);
    if (list.length) {
      const active = (curP && list.find((p) => same(p, curP))) || list[0];
      return { ...base, profiles: list, activeId: active.id, defaultId: active.id, onboarded: true };
    }
  } catch { /* defekte Daten → leerer Start, nichts wird überschrieben, solange nicht gespeichert wird */ }
  return base;
}
const same = (a: BirthData & { name?: string }, b: BirthData & { name?: string }) =>
  a.name === b.name && a.y === b.y && a.mo === b.mo && a.d === b.d && a.h === b.h && a.mi === b.mi && a.tz === b.tz;

let state: State = load();
const subs = new Set<() => void>();
let storageOk: 'ok' | 'blocked' | 'full' = 'ok';
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = 'ok'; }
  catch (e) { const n = (e as DOMException)?.name; storageOk = n === 'QuotaExceededError' || n === 'NS_ERROR_DOM_QUOTA_REACHED' || (e as DOMException)?.code === 22 ? 'full' : 'blocked'; }
}
export const isStorageOk = () => storageOk === 'ok';
export const storageProblem = () => storageOk;
export function getState() { return state; }
export function setState(fn: (s: State) => State) { state = fn(state); persist(); subs.forEach((f) => f()); }
export function useStore<T>(sel: (s: State) => T): T {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return sel(state);
}

/* Profile */
export function addProfile(b: BirthData & { name: string }, makeActive = true): Profile {
  const p: Profile = { ...b, id: uid(), favorite: false, createdAt: Date.now() };
  setState((s) => ({ ...s, profiles: [...s.profiles, p], activeId: makeActive ? p.id : s.activeId, defaultId: s.defaultId ?? p.id, onboarded: true }));
  return p;
}
export function updateProfile(id: string, patch: Partial<Profile>) { setState((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === id ? { ...p, ...patch, id } : p)) })); }
export function duplicateProfile(id: string) {
  const p = state.profiles.find((x) => x.id === id); if (!p) return;
  const c: Profile = { ...p, id: uid(), name: `${p.name || 'Profil'} (Kopie)`, createdAt: Date.now(), favorite: false };
  setState((s) => ({ ...s, profiles: [...s.profiles, c] }));
}
export function deleteProfile(id: string) {
  setState((s) => {
    const profiles = s.profiles.filter((p) => p.id !== id);
    const pick = (x: string | null) => (x && profiles.some((p) => p.id === x) ? x : profiles[0]?.id ?? null);
    return { ...s, profiles, journal: s.journal.map((e) => (e.profileId === id ? { ...e, profileId: null } : e)), activeId: pick(s.activeId === id ? s.defaultId : s.activeId), defaultId: s.defaultId === id ? profiles[0]?.id ?? null : s.defaultId };
  });
}
export const setActive = (id: string) => setState((s) => ({ ...s, activeId: id }));
export const setDefault = (id: string) => setState((s) => ({ ...s, defaultId: id }));
export const toggleFavorite = (id: string) => setState((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id] }));
export const markRead = (id: string) => { if (!state.read.includes(id)) setState((s) => ({ ...s, read: [...s.read, id].slice(-1000) })); };
export const setSettings = (patch: Partial<Settings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
export const groupsOf = (profiles: Profile[]) => [...new Set(profiles.map((p) => p.group).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'de'));

/* Journal */
export function saveEntry(e: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): JournalEntry {
  const now = Date.now();
  const existing = e.id ? state.journal.find((x) => x.id === e.id) : undefined;
  const entry = cleanEntry({ ...existing, ...e, id: existing?.id ?? uid(), createdAt: existing?.createdAt ?? now, updatedAt: now })!;
  setState((s) => ({ ...s, journal: existing ? s.journal.map((x) => (x.id === entry.id ? entry : x)) : [...s.journal, entry] }));
  return entry;
}
export const deleteEntry = (id: string) => setState((s) => ({ ...s, journal: s.journal.filter((x) => x.id !== id) }));

/* Meditation */
export const logSession = (kind: string, sec: number) => { if (sec >= 30) setState((s) => ({ ...s, sessions: [...s.sessions, { id: uid(), kind, at: Date.now(), sec: Math.round(sec) }].slice(-2000) })); };

/* Berechnung mit Cache – eine Engine für alles */
const cache = new Map<string, { chart: Chart; note: TzNote }>();
export function chartFor(b: BirthData): { chart: Chart; note: TzNote } {
  const k = `${b.y}-${b.mo}-${b.d}-${b.h}-${b.mi}-${b.tz}`;
  let hit = cache.get(k);
  if (!hit) { const { date, note } = localToUTC(b.y, b.mo, b.d, b.h, b.mi, b.tz); hit = { chart: compute(date), note }; cache.set(k, hit); }
  return hit;
}

/* Datensicherung */
export function exportData(): string {
  return JSON.stringify({ app: 'Human Design Chart', format: 2, exportedAt: new Date().toISOString(), profiles: state.profiles, settings: state.settings, defaultId: state.defaultId,
    favorites: state.favorites, read: state.read, journal: state.journal, sessions: state.sessions }, null, 2);
}
export function importData(text: string): { added: number; skipped: number; entries: number } {
  const j = JSON.parse(text);
  if (!j || typeof j !== 'object' || !Array.isArray(j.profiles)) throw new Error('Keine gültige Sicherungsdatei.');
  const incoming = j.profiles.slice(0, 2000).map(cleanProfile).filter(Boolean) as Profile[];
  const entries = (Array.isArray(j.journal) ? j.journal.slice(0, 20000) : []).map(cleanEntry).filter(Boolean) as JournalEntry[];
  const sess = (Array.isArray(j.sessions) ? j.sessions.slice(0, 5000) : []).map(cleanSession).filter(Boolean) as MedSession[];
  const strs = (x: unknown) => (Array.isArray(x) ? x.filter((v) => typeof v === 'string').map((v) => v.slice(0, 60)) : []);
  let added = 0, newEntries = 0;
  setState((s) => {
    const profiles = [...s.profiles];
    const idMap = new Map<string, string>();
    for (const p of incoming) {
      const dup = profiles.find((x) => same(x, p));
      if (dup) { idMap.set(p.id, dup.id); continue; }
      const id = profiles.some((x) => x.id === p.id) ? uid() : p.id;
      idMap.set(p.id, id); profiles.push({ ...p, id }); added++;
    }
    const journal = [...s.journal];
    for (const e of entries) {
      if (journal.some((x) => x.id === e.id || (x.day === e.day && x.text === e.text))) continue;
      journal.push({ ...e, profileId: e.profileId ? idMap.get(e.profileId) ?? (profiles.some((p) => p.id === e.profileId) ? e.profileId : null) : null }); newEntries++;
    }
    const sessions = [...s.sessions]; for (const x of sess) if (!sessions.some((y) => y.id === x.id)) sessions.push(x);
    return { ...s, profiles, journal, sessions: sessions.slice(-2000), favorites: [...new Set([...s.favorites, ...strs(j.favorites)])].slice(0, 500), read: [...new Set([...s.read, ...strs(j.read)])].slice(-1000),
      activeId: s.activeId ?? profiles[0]?.id ?? null, defaultId: s.defaultId ?? profiles[0]?.id ?? null, onboarded: s.onboarded || profiles.length > 0 };
  });
  return { added, skipped: j.profiles.length - added, entries: newEntries };
}
export function wipeAll() {
  try { localStorage.removeItem(KEY); localStorage.removeItem('hd-saved'); localStorage.removeItem('hd-current'); localStorage.removeItem('hd-mode'); localStorage.removeItem('hd-details'); } catch { /* egal */ }
  cache.clear();
  state = { v: 2, profiles: [], activeId: null, defaultId: null, settings: { ...DEFAULT_SETTINGS }, onboarded: false, favorites: [], read: [], journal: [], sessions: [] };
  subs.forEach((f) => f());
}
