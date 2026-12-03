/** Journal: Notizen mit Schnappschuss der Tagesenergie, Stimmung/Energie, Schlagworten und Rückblick nach Sonnentor. */
import { useMemo, useRef, useState } from 'preact/hooks';
import { NotebookPen, Search, Pencil, Trash2, Sparkles, Sun } from 'lucide-preact';
import { activationsAt, type Chart } from '../engine/hd';
import * as C from '../data/content.de';
import { dailyImpulse } from '../lib/analysis';
import { deleteEntry, saveEntry, useStore, type JournalEntry, type Profile } from '../lib/store';
import { Empty, Row, Section, Segmented, confirmSheet, sheet, toast } from '../ui/kit';
import { fmtDate } from '../i18n';

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayDate = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
/** Ob ein Eintrag zum Profil gehört (Einträge ohne Profil zählen nur, wenn es genau ein Profil gibt). */
export const belongsTo = (e: JournalEntry, profileId: string, profileCount: number) => e.profileId === profileId || (e.profileId === null && profileCount <= 1);
export function skyFor(day: string) {
  const today = dayKey(new Date()) === day;
  const a = activationsAt(today ? new Date() : dayDate(day));
  const f = (x: (typeof a)[number]) => `${x.gate}.${x.line}`;
  return { sun: f(a[0]), earth: f(a[1]), moon: f(a[4]) };
}
const MOODS = ['sehr schwer', 'schwer', 'neutral', 'gut', 'sehr gut'];
const ENERGY = ['erschöpft', 'niedrig', 'mittel', 'hoch', 'sehr hoch'];
export function streak(entries: JournalEntry[], from = new Date()) {
  const days = new Set(entries.map((e) => e.day));
  const d = new Date(from); let n = 0;
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // heute noch offen → ab gestern zählen
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function Scale({ label, value, onChange, names }: { label: string; value: number | null; onChange: (v: number | null) => void; names: string[] }) {
  return (
    <div class="field">
      <span class="label" id={'sc-' + label}>{label}{value ? ` · ${names[value - 1]}` : ''}</span>
      <div class="scale" role="group" aria-labelledby={'sc-' + label}>
        {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-pressed={value === n} aria-label={`${label}: ${names[n - 1]}`} onClick={() => onChange(value === n ? null : n)}>{n}</button>)}
      </div>
    </div>
  );
}

function Editor({ entry, profileId, chart }: { entry?: JournalEntry; profileId: string | null; chart: Chart }) {
  const all = useStore((s) => s.journal);
  const [day, setDay] = useState(entry?.day ?? dayKey(new Date()));
  const [text, setText] = useState(entry?.text ?? '');
  const [mood, setMood] = useState<number | null>(entry?.mood ?? null);
  const [energy, setEnergy] = useState<number | null>(entry?.energy ?? null);
  const [tags, setTags] = useState<string[]>(entry?.tags ?? []);
  const [tagIn, setTagIn] = useState('');
  const [err, setErr] = useState('');
  const sky = useMemo(() => (entry && entry.day === day ? entry.sky : skyFor(day)), [day]);
  const prompt = useMemo(() => dailyImpulse(chart, +sky.sun.split('.')[0], dayDate(day)).question, [sky, chart]);
  const [usedPrompt, setUsedPrompt] = useState(entry?.prompt ?? '');
  const known = useMemo(() => [...new Set(all.flatMap((e) => e.tags))].filter((t) => !tags.includes(t)).slice(0, 12), [all, tags]);
  const addTag = (raw: string) => { const t = raw.replace(/[#,]/g, '').trim().slice(0, 24); if (t && !tags.includes(t) && tags.length < 12) setTags([...tags, t]); setTagIn(''); };
  const save = (e: Event) => {
    e.preventDefault();
    if (!text.trim() && !mood && !energy) { setErr('Schreib ein paar Worte oder wähle Stimmung bzw. Energie.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { setErr('Bitte wähle ein Datum.'); return; }
    const pending = tagIn.trim() ? [...tags, tagIn.replace(/[#,]/g, '').trim().slice(0, 24)] : tags;
    saveEntry({ id: entry?.id, day, text: text.trim(), mood, energy, tags: [...new Set(pending)].slice(0, 12), sky, profileId: entry ? entry.profileId : profileId, prompt: usedPrompt || undefined });
    sheet.close(); toast(entry ? 'Eintrag aktualisiert' : 'Eintrag gespeichert');
  };
  const sunGate = +sky.sun.split('.')[0];
  return (
    <form class="form" onSubmit={save} novalidate>
      <div class="field"><label for="j-day">Datum</label><input id="j-day" type="date" value={day} max={dayKey(new Date())} onInput={(e) => { const v = (e.target as HTMLInputElement).value; if (/^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(+dayDate(v))) setDay(v); }} /></div>
      <p class="hint" style={{ margin: '-6px 0 4px' }}>Tagesenergie: Sonne {sky.sun} · {C.GATES[sunGate]?.[0]} · Mond {sky.moon}</p>
      <div class="card flat" style={{ padding: 'var(--s-3) var(--s-4)' }}>
        <span class="eyebrow">Impuls</span>
        <p style={{ margin: '6px 0 8px' }}>{prompt}</p>
        {usedPrompt !== prompt && <button type="button" class="btn small" onClick={() => { setUsedPrompt(prompt); setText((x) => (x.trim() ? x : '')); document.getElementById('j-text')?.focus(); }}><Sparkles />Als Leitfrage verwenden</button>}
        {usedPrompt === prompt && <span class="tag gold">Leitfrage gewählt</span>}
      </div>
      <div class="field"><label for="j-text">Notiz</label><textarea id="j-text" rows={7} maxLength={8000} value={text} placeholder="Was hast du heute bemerkt? Wo hast du reagiert, gewartet, informiert …" onInput={(e) => { setText((e.target as HTMLTextAreaElement).value); setErr(''); }} /></div>
      <Scale label="Stimmung" value={mood} onChange={setMood} names={MOODS} />
      <Scale label="Energie" value={energy} onChange={setEnergy} names={ENERGY} />
      <div class="field">
        <label for="j-tag">Schlagworte</label>
        {tags.length > 0 && <div class="tags" style={{ marginBottom: 8 }}>{tags.map((t) => <button type="button" class="tag gold" key={t} aria-label={`Schlagwort ${t} entfernen`} onClick={() => setTags(tags.filter((x) => x !== t))}>#{t} ×</button>)}</div>}
        <input id="j-tag" value={tagIn} maxLength={24} placeholder="z. B. Arbeit, Entscheidung" autoComplete="off" onInput={(e) => setTagIn((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagIn); } }} onBlur={() => tagIn.trim() && addTag(tagIn)} />
        {known.length > 0 && <div class="tags" style={{ marginTop: 8 }}>{known.map((t) => <button type="button" class="tag" key={t} onClick={() => addTag(t)}>+ {t}</button>)}</div>}
      </div>
      {err && <div class="err" role="alert">{err}</div>}
      <button class="btn primary block" type="submit">Speichern</button>
    </form>
  );
}

export function openEditor(profileId: string | null, chart: Chart, entry?: JournalEntry) {
  sheet.open({ title: entry ? 'Eintrag bearbeiten' : 'Neuer Eintrag', eyebrow: 'Journal', key: 'jed' + (entry?.id ?? Date.now()), body: <Editor entry={entry} profileId={profileId} chart={chart} /> });
}
function openEntry(id: string, chart: Chart) {
  sheet.open({ eyebrow: 'Journal', title: 'Eintrag', key: 'jv' + id, body: () => <EntryView id={id} chart={chart} /> });
}
function EntryView({ id, chart }: { id: string; chart: Chart }) {
  const e = useStore((s) => s.journal.find((x) => x.id === id));
  const profiles = useStore((s) => s.profiles);
  if (!e) return <p class="text2">Dieser Eintrag wurde gelöscht.</p>;
  const sunGate = +e.sky.sun.split('.')[0], who = profiles.find((p) => p.id === e.profileId);
  return (
    <div>
      <p class="lead" style={{ marginBottom: 4 }}>{fmtDate(dayDate(e.day), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <p class="hint">{who ? who.name + ' · ' : ''}Sonne {e.sky.sun} · {C.GATES[sunGate]?.[0]} · Erde {e.sky.earth} · Mond {e.sky.moon}</p>
      {(e.mood || e.energy) && <p class="text2">{e.mood ? `Stimmung: ${MOODS[e.mood - 1]}` : ''}{e.mood && e.energy ? ' · ' : ''}{e.energy ? `Energie: ${ENERGY[e.energy - 1]}` : ''}</p>}
      {e.prompt && <p class="quote">„{e.prompt}“</p>}
      {e.text ? e.text.split(/\n{2,}/).map((p, i) => <p key={i} style={{ whiteSpace: 'pre-wrap' }}>{p}</p>) : <p class="muted">Ohne Notiz.</p>}
      {e.tags.length > 0 && <div class="tags">{e.tags.map((t) => <span class="tag" key={t}>#{t}</span>)}</div>}
      <div class="row2" style={{ marginTop: 20 }}>
        <button type="button" class="btn" onClick={() => openEditor(e.profileId, chart, e)}><Pencil />Bearbeiten</button>
        <button type="button" class="btn" onClick={() => confirmSheet('Eintrag löschen?', 'Der Eintrag wird von diesem Gerät entfernt.', 'Löschen', () => { deleteEntry(e.id); toast('Eintrag gelöscht'); })}><Trash2 />Löschen</button>
      </div>
    </div>
  );
}

export function Journal({ profile, chart, param }: { profile: Profile; chart: Chart; param: string }) {
  const journal = useStore((s) => s.journal), profiles = useStore((s) => s.profiles);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const opened = useRef(false);
  if (param === 'neu' && !opened.current) { opened.current = true; history.replaceState(null, '', '#journal'); setTimeout(() => openEditor(profile.id, chart), 50); }
  const todaySun = useMemo(() => activationsAt(new Date())[0].gate, []);
  const scoped = useMemo(() => journal.filter((e) => scope === 'all' || belongsTo(e, profile.id, profiles.length)), [journal, scope, profile.id, profiles.length]);
  const tags = useMemo(() => { const m = new Map<string, number>(); scoped.forEach((e) => e.tags.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1))); return [...m].sort((a, b) => b[1] - a[1]).map(([t]) => t); }, [scoped]);
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return scoped.filter((e) => (!tag || e.tags.includes(tag)) && (!n || e.text.toLowerCase().includes(n) || e.tags.some((t) => t.toLowerCase().includes(n)) || C.GATES[+e.sky.sun.split('.')[0]]?.[0].toLowerCase().includes(n)))
      .sort((a, b) => b.day.localeCompare(a.day) || b.createdAt - a.createdAt);
  }, [scoped, q, tag]);
  const echo = useMemo(() => scoped.filter((e) => +e.sky.sun.split('.')[0] === todaySun && e.day !== dayKey(new Date())).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 3), [scoped, todaySun]);
  const months = useMemo(() => { const m = new Map<string, JournalEntry[]>(); list.forEach((e) => { const k = e.day.slice(0, 7); (m.get(k) ?? m.set(k, []).get(k)!).push(e); }); return [...m]; }, [list]);
  const avg = (k: 'mood' | 'energy') => { const v = scoped.map((e) => e[k]).filter(Boolean) as number[]; return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1).replace('.', ',') : '–'; };
  const hasToday = scoped.some((e) => e.day === dayKey(new Date()));

  return (
    <div class="page">
      <button class="btn primary block" type="button" onClick={() => openEditor(profile.id, chart)}><NotebookPen />{hasToday ? 'Weiteren Eintrag schreiben' : 'Heute notieren'}</button>
      {profiles.length > 1 && <div style={{ marginTop: 14 }}><Segmented label="Einträge anzeigen" value={scope} onChange={setScope} options={[['mine', profile.name || 'Dieses Profil'], ['all', 'Alle Profile']]} /></div>}
      {scoped.length > 0 && <div class="stats" style={{ marginTop: 16 }}>
        <div><b class="num">{scoped.length}</b><span>Einträge</span></div>
        <div><b class="num">{streak(scoped)}</b><span>Tage in Folge</span></div>
        <div><b class="num">{avg('mood')}</b><span>Ø Stimmung</span></div>
        <div><b class="num">{avg('energy')}</b><span>Ø Energie</span></div>
      </div>}
      {echo.length > 0 && <Section title={`Als die Sonne in Tor ${todaySun} stand`}>
        <p class="text2" style={{ marginTop: -4 }}>Die Sonne steht wieder in {C.GATES[todaySun][0]}. Das hast du damals notiert:</p>
        <div class="list">{echo.map((e) => <Row key={e.id} icon={<Sun />} title={fmtDate(dayDate(e.day))} sub={e.text.slice(0, 90) || 'Ohne Notiz'} onClick={() => openEntry(e.id, chart)} />)}</div>
      </Section>}
      {scoped.length > 2 && <div class="field search" style={{ marginTop: 16 }}><Search /><input type="search" placeholder="Einträge durchsuchen" aria-label="Journal durchsuchen" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></div>}
      {tags.length > 0 && <div class="chips" role="group" aria-label="Schlagworte" style={{ marginTop: 12 }}>
        <button type="button" class="chip" aria-pressed={tag === null} onClick={() => setTag(null)}>Alle</button>
        {tags.slice(0, 20).map((t) => <button type="button" class="chip" key={t} aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>#{t}</button>)}
      </div>}
      {months.map(([m, es]) => (
        <Section key={m} title={fmtDate(dayDate(m + '-01'), { month: 'long', year: 'numeric' })}>
          <div class="list">{es.map((e) => (
            <Row key={e.id} icon={<span class="num" style={{ fontWeight: 600 }}>{e.day.slice(8)}</span>}
              title={e.text ? e.text.split('\n')[0].slice(0, 70) : e.prompt ? e.prompt.slice(0, 70) : 'Ohne Notiz'}
              sub={`☉ ${e.sky.sun} · ☽ ${e.sky.moon}${e.mood ? ' · Stimmung ' + e.mood + '/5' : ''}${e.tags.length ? ' · #' + e.tags.join(' #') : ''}`}
              onClick={() => openEntry(e.id, chart)} />
          ))}</div>
        </Section>
      ))}
      {!scoped.length && <Empty icon={<NotebookPen />} title="Noch keine Einträge"><p>Notiere, wie du Strategie und Autorität im Alltag erlebst. Jeder Eintrag speichert automatisch die Tagesenergie – so erkennst du mit der Zeit deine Muster.</p></Empty>}
      {scoped.length > 0 && !list.length && <Empty icon={<Search />} title="Nichts gefunden"><p>Versuche einen anderen Begriff oder ein anderes Schlagwort.</p></Empty>}
    </div>
  );
}
