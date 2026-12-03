/** Geburtsdaten-Formular (Onboarding, Profil anlegen und bearbeiten). Validierung + historisch korrekte Zeitzone. */
import { useMemo, useState } from 'preact/hooks';
import { CITIES } from '../data/cities';
import { localToUTC } from '../engine/time';
import type { BirthData } from '../lib/store';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const LIST = CITIES.map(([n, c, tz]) => ({ n, c, tz, k: norm(n + ' ' + c) }));
let ZONES: string[] = [];
try { ZONES = (Intl as any).supportedValuesOf('timeZone'); } catch { ZONES = [...new Set(LIST.map((c) => c.tz))].sort(); }
if (!ZONES.includes('UTC')) ZONES = ['UTC', ...ZONES];
const pad = (n: number) => String(n).padStart(2, '0');

export interface FormValue extends BirthData { name: string }
export function ProfileForm({ initial, submitLabel, onSubmit, nameRequired }: { initial?: Partial<FormValue>; submitLabel: string; onSubmit: (v: FormValue) => void; nameRequired?: boolean }) {
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Vienna';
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
  const matches = useMemo(() => { const q = norm(place.trim()); if (!q || q === norm(picked)) return []; return LIST.filter((c) => c.k.includes(q)).sort((a, b) => +!norm(a.n).startsWith(q) - +!norm(b.n).startsWith(q)).slice(0, 8); }, [place, picked]);
  const pick = (m: (typeof LIST)[number]) => { setPlace(m.n); setPicked(m.n); setTz(m.tz); setManualTz(false); setOpen(false); setErr((e) => ({ ...e, place: '' })); };

  const submit = (e: Event) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (nameRequired && !name.trim()) er.name = 'Bitte gib einen Namen ein.';
    const [y, mo, d] = date.split('-').map(Number);
    if (!date || !y) er.date = 'Bitte gib das Geburtsdatum ein.'; else if (y < 1900 || y > 2099) er.date = 'Bitte ein Datum zwischen 1900 und 2099.';
    const [h, mi] = (noTime ? '12:00' : time).split(':').map(Number);
    if (!noTime && !time) er.time = 'Bitte gib die Uhrzeit ein – oder wähle „Uhrzeit unbekannt“.';
    let finalTz = tz, finalPlace = picked;
    if (place.trim() && norm(place.trim()) !== norm(picked)) {
      const exact = LIST.find((c) => norm(c.n) === norm(place.trim()));
      if (exact) { finalTz = exact.tz; finalPlace = exact.n; }
      else if (manualTz) finalPlace = place.trim();
      else { er.place = 'Ort nicht in der Liste. Wähle einen Vorschlag oder stelle die Zeitzone deines Geburtsorts unten ein.'; setShowTz(true); }
    }
    if (!place.trim() && !manualTz) { er.place = 'Bitte wähle den Geburtsort – oder stelle die Zeitzone manuell ein.'; setShowTz(true); }
    setErr(er);
    if (Object.values(er).some(Boolean)) return;
    onSubmit({ name: name.trim(), y, mo, d, h, mi, tz: finalTz, place: finalPlace, noTime });
  };
  const gap = (() => { const [y, mo, d] = date.split('-').map(Number); const [h, mi] = (noTime ? '12:00' : time || '00:00').split(':').map(Number); if (!y || !time && !noTime) return null; try { return localToUTC(y, mo, d, h, mi, tz).note; } catch { return null; } })();

  return (
    <form class="form" onSubmit={submit} novalidate>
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
        <input id="pf-place" role="combobox" aria-expanded={open && matches.length > 0} aria-controls="pf-sugg" aria-autocomplete="list" autoComplete="off" value={place} placeholder="z. B. Wien"
          aria-activedescendant={sel >= 0 ? `pf-o${sel}` : undefined}
          onInput={(e) => { setPlace((e.target as HTMLInputElement).value); setOpen(true); setSel(-1); }} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!open || !matches.length) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, Math.min(matches.length - 1, s + (e.key === 'ArrowDown' ? 1 : -1)))); }
            else if (e.key === 'Enter') { e.preventDefault(); pick(matches[Math.max(0, sel)]); } else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); }
          }} aria-invalid={!!err.place} />
        {open && matches.length > 0 && <ul class="suggest" id="pf-sugg" role="listbox">{matches.map((m, i) => <li id={`pf-o${i}`} role="option" aria-selected={i === sel} key={m.n + m.c} onMouseDown={(e) => { e.preventDefault(); pick(m); }}>{m.n} <small>{m.c}</small></li>)}</ul>}
        {err.place && <div class="err" role="alert">{err.place}</div>}
        <div class="hint">Zeitzone: {tz.replace(/_/g, ' ')}{manualTz ? ' (manuell)' : ''} · <button type="button" class="btn ghost" style={{ minHeight: 32, padding: '0 4px', textDecoration: 'underline' }} onClick={() => setShowTz(!showTz)}>ändern</button></div>
      </div>
      {showTz && <div class="field"><label for="pf-tz">Zeitzone des Geburtsorts</label><select id="pf-tz" value={tz} onChange={(e) => { setTz((e.target as HTMLSelectElement).value); setManualTz(true); setErr((x) => ({ ...x, place: '' })); }}>{ZONES.map((z) => <option key={z}>{z}</option>)}</select><div class="hint">Historische Sommer- und Winterzeiten werden automatisch berücksichtigt.</div></div>}
      {gap === 'gap' && <p class="note warn">Diese Uhrzeit gab es wegen der Umstellung auf Sommerzeit nicht – sie wird um eine Stunde vorgerückt. Bitte prüfe die Geburtszeit.</p>}
      {gap === 'ambiguous' && <p class="note warn">Diese Uhrzeit gab es wegen der Zeitumstellung zweimal – berechnet wird die erste (Sommerzeit).</p>}
      <button class="btn primary block" type="submit">{submitLabel}</button>
    </form>
  );
}
