/** Geburtsdaten-Formular (Onboarding, Profil anlegen und bearbeiten). Validierung + historisch korrekte Zeitzone. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ImagePlus, X } from 'lucide-preact';
import { localToUTC } from '../engine/time';
import { exactPlace, loadWorld, placeHint, searchPlaces, worldReady, type Place } from '../lib/places';
import { groupsOf, useStore, type BirthData } from '../lib/store';
import { Avatar } from './Avatar';

let ZONES: string[] = [];
try { ZONES = (Intl as any).supportedValuesOf('timeZone'); } catch { ZONES = ['Europe/Vienna', 'Europe/Berlin', 'Europe/Zurich']; }
if (!ZONES.includes('UTC')) ZONES = ['UTC', ...ZONES];
const pad = (n: number) => String(n).padStart(2, '0');
export const DEFAULT_GROUPS = ['Familie', 'Freunde', 'Partnerschaft', 'Arbeit', 'Klienten'];

/** Bild quadratisch zuschneiden und verkleinern (lokal, ohne Upload). */
export async function resizeAvatar(file: File, size = 160): Promise<string> {
  if (!/^image\//.test(file.type)) throw new Error('Bitte wähle eine Bilddatei.');
  if (file.size > 25_000_000) throw new Error('Das Bild ist zu groß.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d')!; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

export interface FormValue extends BirthData { name: string; group?: string; avatar?: string }
export function ProfileForm({ initial, submitLabel, onSubmit, nameRequired, extras = true }: { initial?: Partial<FormValue>; submitLabel: string; onSubmit: (v: FormValue) => void; nameRequired?: boolean; extras?: boolean }) {
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Vienna';
  const profiles = useStore((s) => s.profiles);
  const groups = useMemo(() => [...new Set([...DEFAULT_GROUPS, ...groupsOf(profiles)])], [profiles]);
  const [name, setName] = useState(initial?.name ?? '');
  const [date, setDate] = useState(initial?.y ? `${initial.y}-${pad(initial.mo!)}-${pad(initial.d!)}` : '');
  const [time, setTime] = useState(initial?.y && !initial.noTime ? `${pad(initial.h!)}:${pad(initial.mi!)}` : '');
  const [noTime, setNoTime] = useState(!!initial?.noTime);
  const [place, setPlace] = useState(initial?.place ?? '');
  const [picked, setPicked] = useState(initial?.place ?? '');
  const [tz, setTz] = useState(initial?.tz ?? browserTz);
  const [manualTz, setManualTz] = useState(!!initial?.tz && !initial.place);
  const [showTz, setShowTz] = useState(false);
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(-1);
  const [err, setErr] = useState<Record<string, string>>({});
  const [group, setGroup] = useState(initial?.group ?? '');
  const [avatar, setAvatar] = useState(initial?.avatar ?? '');
  const [world, setWorld] = useState<'idle' | 'loading' | 'ready' | 'error'>(worldReady() ? 'ready' : 'idle');
  const fileRef = useRef<HTMLInputElement>(null);
  const ensureWorld = () => {
    if (worldReady() || world === 'loading') return;
    setWorld('loading');
    loadWorld().then(() => setWorld('ready'), () => setWorld('error'));
  };
  useEffect(() => { if (place.trim().length >= 2) ensureWorld(); }, [place]);
  const matches = useMemo(() => { const q = place.trim(); if (!q || q === picked) return []; return searchPlaces(q); }, [place, picked, world]);
  const pick = (m: Place) => { setPlace(m.label); setPicked(m.label); setTz(m.tz); setManualTz(false); setOpen(false); setErr((e) => ({ ...e, place: '' })); };

  const [busy, setBusy] = useState(false);
  const submit = async (e: Event) => {
    e.preventDefault();
    if (busy) return;
    const er: Record<string, string> = {};
    if (nameRequired && !name.trim()) er.name = 'Bitte gib einen Namen ein.';
    const [y, mo, d] = date.split('-').map(Number);
    if (!date || !y) er.date = 'Bitte gib das Geburtsdatum ein.'; else if (y < 1900 || y > 2099) er.date = 'Bitte ein Datum zwischen 1900 und 2099.';
    const [h, mi] = (noTime ? '12:00' : time).split(':').map(Number);
    if (!noTime && !time) er.time = 'Bitte gib die Uhrzeit ein – oder wähle „Uhrzeit unbekannt“.';
    let finalTz = tz, finalPlace = picked;
    if (place.trim() && place.trim() !== picked) {
      if (!worldReady()) { setBusy(true); try { await loadWorld(); setWorld('ready'); } catch { /* nur kuratierte Liste */ } finally { setBusy(false); } }
      const exact = exactPlace(place.trim());
      if (exact === 'ambiguous' && !manualTz) { er.place = 'Mehrere Orte heißen so – bitte wähle den richtigen aus der Liste.'; setOpen(true); }
      else if (exact && exact !== 'ambiguous') { finalTz = exact.tz; finalPlace = exact.label; }
      else if (manualTz) finalPlace = place.trim();
      else { er.place = 'Ort nicht gefunden. Wähle einen Vorschlag oder stelle die Zeitzone deines Geburtsorts unten ein.'; setShowTz(true); }
    }
    if (!place.trim() && !manualTz) { er.place = 'Bitte wähle den Geburtsort – oder stelle die Zeitzone manuell ein.'; setShowTz(true); }
    setErr(er);
    if (Object.values(er).some(Boolean)) return;
    onSubmit({ name: name.trim(), y, mo, d, h, mi, tz: finalTz, place: finalPlace.slice(0, 80), noTime, ...(extras ? { group: group.trim() || undefined, avatar: avatar || undefined } : {}) });
  };
  const gap = (() => { const [y, mo, d] = date.split('-').map(Number); const [h, mi] = (noTime ? '12:00' : time || '00:00').split(':').map(Number); if (!y || !time && !noTime) return null; try { return localToUTC(y, mo, d, h, mi, tz).note; } catch { return null; } })();
  const onPhoto = async (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = '';
    if (!f) return;
    try { setAvatar(await resizeAvatar(f)); setErr((x) => ({ ...x, avatar: '' })); } catch (er) { setErr((x) => ({ ...x, avatar: (er as Error).message || 'Bild konnte nicht gelesen werden.' })); }
  };

  return (
    <form class="form" onSubmit={submit} novalidate>
      {extras && (
        <div class="avatar-edit">
          <Avatar name={name} src={avatar} size={64} />
          <div class="avatar-actions">
            <button type="button" class="btn small" onClick={() => fileRef.current?.click()}><ImagePlus />{avatar ? 'Bild ändern' : 'Profilbild'}</button>
            {avatar && <button type="button" class="btn small ghost" onClick={() => setAvatar('')}><X />Entfernen</button>}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
          </div>
        </div>
      )}
      {err.avatar && <div class="err" role="alert">{err.avatar}</div>}
      <div class="field"><label for="pf-name">Name{nameRequired ? '' : ' (optional)'}</label><input id="pf-name" value={name} maxLength={60} autoComplete="off" onInput={(e) => setName((e.target as HTMLInputElement).value)} aria-invalid={!!err.name} />{err.name && <div class="err" role="alert">{err.name}</div>}</div>
      <div class="row2">
        <div class="field"><label for="pf-date">Geburtsdatum</label><input id="pf-date" type="date" min="1900-01-01" max="2099-12-31" value={date} onInput={(e) => setDate((e.target as HTMLInputElement).value)} aria-invalid={!!err.date} /></div>
        <div class="field"><label for="pf-time">Geburtszeit</label><input id="pf-time" type="time" value={noTime ? '' : time} disabled={noTime} onInput={(e) => setTime((e.target as HTMLInputElement).value)} aria-invalid={!!err.time} /></div>
      </div>
      {(err.date || err.time) && <div class="field" role="alert">{err.date && <div class="err">{err.date}</div>}{err.time && <div class="err">{err.time}</div>}</div>}
      <label class="check"><input type="checkbox" checked={noTime} onChange={(e) => setNoTime((e.target as HTMLInputElement).checked)} />Geburtszeit unbekannt</label>
      {noTime && <p class="note warn">Ohne Uhrzeit rechnet die App mit 12:00 Uhr. Typ und Kanäle stimmen meist trotzdem, aber Mond, Linien, Profil und Variablen können abweichen.</p>}
      <div class="field">
        <label for="pf-place">Geburtsort</label>
        <input id="pf-place" role="combobox" aria-expanded={open && matches.length > 0} aria-controls="pf-sugg" aria-autocomplete="list" autoComplete="off" value={place} placeholder="Stadt weltweit, z. B. Wien"
          aria-activedescendant={sel >= 0 ? `pf-o${sel}` : undefined} onFocus={ensureWorld}
          onInput={(e) => { setPlace((e.target as HTMLInputElement).value); setOpen(true); setSel(-1); }} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!open || !matches.length) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, Math.min(matches.length - 1, s + (e.key === 'ArrowDown' ? 1 : -1)))); }
            else if (e.key === 'Enter') { e.preventDefault(); pick(matches[Math.max(0, sel)]); } else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); }
          }} aria-invalid={!!err.place} />
        {open && matches.length > 0 && <ul class="suggest" id="pf-sugg" role="listbox">{matches.map((m, i) => <li id={`pf-o${i}`} role="option" aria-selected={i === sel} key={m.label + m.tz} onMouseDown={(e) => { e.preventDefault(); pick(m); }}>{m.name} <small>{placeHint(m)}</small></li>)}</ul>}
        {err.place && <div class="err" role="alert">{err.place}</div>}
        <div class="hint">{world === 'loading' ? 'Weltweite Ortsliste wird geladen … · ' : world === 'error' ? 'Weltweite Ortsliste nicht verfügbar (offline?) · ' : ''}Zeitzone: {tz.replace(/_/g, ' ')}{manualTz ? ' (manuell)' : ''} · <button type="button" class="btn ghost" style={{ minHeight: 32, padding: '0 4px', textDecoration: 'underline' }} onClick={() => setShowTz(!showTz)}>ändern</button></div>
      </div>
      {showTz && <div class="field"><label for="pf-tz">Zeitzone des Geburtsorts</label><select id="pf-tz" value={tz} onChange={(e) => { setTz((e.target as HTMLSelectElement).value); setManualTz(true); setErr((x) => ({ ...x, place: '' })); }}>{ZONES.map((z) => <option key={z}>{z}</option>)}</select><div class="hint">Historische Sommer- und Winterzeiten werden automatisch berücksichtigt.</div></div>}
      {gap === 'gap' && <p class="note warn">Diese Uhrzeit gab es wegen der Umstellung auf Sommerzeit nicht – sie wird um eine Stunde vorgerückt. Bitte prüfe die Geburtszeit.</p>}
      {gap === 'ambiguous' && <p class="note warn">Diese Uhrzeit gab es wegen der Zeitumstellung zweimal – berechnet wird die erste (Sommerzeit).</p>}
      {extras && <div class="field"><label for="pf-group">Gruppe (optional)</label><input id="pf-group" list="pf-groups" value={group} maxLength={30} placeholder="z. B. Familie" autoComplete="off" onInput={(e) => setGroup((e.target as HTMLInputElement).value)} /><datalist id="pf-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist></div>}
      <button class="btn primary block" type="submit" disabled={busy} aria-busy={busy}>{busy ? 'Ortsliste wird geladen …' : submitLabel}</button>
    </form>
  );
}
