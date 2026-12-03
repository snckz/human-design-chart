/**
 * Lokale Persistenz (local-first). Profile + Einstellungen in localStorage, versioniert, mit Migration
 * aus der Vorgängerversion (hd-saved / hd-current). Keine Datenübertragung.
 */
import { useEffect, useState } from 'preact/hooks';
import { compute, type Chart } from '../engine/hd';
import { localToUTC, isValidTz, type TzNote } from '../engine/time';

export interface BirthData { y: number; mo: number; d: number; h: number; mi: number; tz: string; place: string; noTime: boolean }
export interface Profile extends BirthData { id: string; name: string; favorite: boolean; createdAt: number; note?: string }
export interface Settings { theme: 'dark' | 'light' | 'system'; stars: boolean; reduceMotion: boolean; chartColors: 'cosmic' | 'classic'; textSize: 'normal' | 'large' }
export interface State { v: 2; profiles: Profile[]; activeId: string | null; defaultId: string | null; settings: Settings; onboarded: boolean; favorites: string[]; read: string[] }

const KEY = 'hdc.state.v2';
export const DEFAULT_SETTINGS: Settings = { theme: 'dark', stars: true, reduceMotion: false, chartColors: 'cosmic', textSize: 'normal' };
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function validBirth(b: Partial<BirthData>): b is BirthData {
  const n = (x: unknown, lo: number, hi: number) => typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi;
  return n(b.y, 1900, 2099) && n(b.mo, 1, 12) && n(b.d, 1, 31) && n(b.h, 0, 23) && n(b.mi, 0, 59) && typeof b.tz === 'string' && isValidTz(b.tz)
    && new Date(Date.UTC(b.y!, b.mo! - 1, b.d!)).getUTCDate() === b.d;
}
export function cleanProfile(raw: any): Profile | null {
  if (!raw || typeof raw !== 'object') return null;
  const p: Profile = {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 40) : uid(), name: String(raw.name ?? '').slice(0, 60).trim(),
    y: +raw.y, mo: +raw.mo, d: +raw.d, h: +raw.h, mi: +raw.mi, tz: String(raw.tz ?? ''), place: String(raw.place ?? '').slice(0, 80),
    noTime: !!raw.noTime, favorite: !!raw.favorite, createdAt: Number.isFinite(+raw.createdAt) ? +raw.createdAt : Date.now(),
    note: raw.note ? String(raw.note).slice(0, 500) : undefined,
  };
  return validBirth(p) ? p : null;
}

function load(): State {
  const base: State = { v: 2, profiles: [], activeId: null, defaultId: null, settings: { ...DEFAULT_SETTINGS }, onboarded: false, favorites: [], read: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const profiles = (Array.isArray(s.profiles) ? s.profiles : []).map(cleanProfile).filter(Boolean) as Profile[];
      const has = (id: unknown) => profiles.some((p) => p.id === id);
      return { ...base, profiles, activeId: has(s.activeId) ? s.activeId : profiles[0]?.id ?? null, defaultId: has(s.defaultId) ? s.defaultId : null,
        settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}) }, onboarded: !!s.onboarded || profiles.length > 0,
        favorites: Array.isArray(s.favorites) ? s.favorites.filter((x: unknown) => typeof x === 'string').slice(0, 500) : [],
        read: Array.isArray(s.read) ? s.read.filter((x: unknown) => typeof x === 'string').slice(0, 1000) : [] };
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
let storageOk = true;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; } catch { storageOk = false; } }
export const isStorageOk = () => storageOk;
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
    return { ...s, profiles, activeId: pick(s.activeId === id ? s.defaultId : s.activeId), defaultId: s.defaultId === id ? profiles[0]?.id ?? null : s.defaultId };
  });
}
export const setActive = (id: string) => setState((s) => ({ ...s, activeId: id }));
export const setDefault = (id: string) => setState((s) => ({ ...s, defaultId: id }));
export const toggleFavorite = (id: string) => setState((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id] }));
export const markRead = (id: string) => { if (!state.read.includes(id)) setState((s) => ({ ...s, read: [...s.read, id].slice(-1000) })); };
export const setSettings = (patch: Partial<Settings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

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
  return JSON.stringify({ app: 'Human Design Chart', format: 1, exportedAt: new Date().toISOString(), profiles: state.profiles, settings: state.settings, defaultId: state.defaultId }, null, 2);
}
export function importData(text: string): { added: number; skipped: number } {
  const j = JSON.parse(text);
  if (!j || typeof j !== 'object' || !Array.isArray(j.profiles)) throw new Error('Keine gültige Sicherungsdatei.');
  const incoming = j.profiles.slice(0, 2000).map(cleanProfile).filter(Boolean) as Profile[];
  let added = 0;
  setState((s) => {
    const profiles = [...s.profiles];
    for (const p of incoming) {
      if (profiles.some((x) => same(x, p))) continue;
      profiles.push({ ...p, id: profiles.some((x) => x.id === p.id) ? uid() : p.id }); added++;
    }
    return { ...s, profiles, activeId: s.activeId ?? profiles[0]?.id ?? null, defaultId: s.defaultId ?? profiles[0]?.id ?? null, onboarded: s.onboarded || profiles.length > 0 };
  });
  return { added, skipped: j.profiles.length - added };
}
export function wipeAll() {
  try { localStorage.removeItem(KEY); localStorage.removeItem('hd-saved'); localStorage.removeItem('hd-current'); localStorage.removeItem('hd-mode'); localStorage.removeItem('hd-details'); } catch { /* egal */ }
  cache.clear();
  state = { v: 2, profiles: [], activeId: null, defaultId: null, settings: { ...DEFAULT_SETTINGS }, onboarded: false, favorites: [], read: [] };
  subs.forEach((f) => f());
}
