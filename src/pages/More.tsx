import { useMemo, useRef, useState } from 'preact/hooks';
import { Users, BookOpen, Settings as Cog, Shield, Info, Search, Star, UserPlus, Check, Copy, Pencil, Trash2, Download, Upload, Sparkles } from 'lucide-preact';
import * as C from '../data/content.de';
import { ARTICLE, CATS, searchArticles, type Cat } from '../data/academy';
import { CENTERS, GATE_CENTER } from '../engine/hd';
import { Empty, Row, Section, Segmented, Switch, confirmSheet, sheet, toast } from '../ui/kit';
import { ProfileForm, type FormValue } from '../ui/ProfileForm';
import { addProfile, chartFor, deleteProfile, duplicateProfile, exportData, importData, markRead, setActive, setDefault, setSettings, toggleFavorite, updateProfile, useStore, wipeAll, type Profile } from '../lib/store';
import { go } from '../lib/router';
import { birthLine } from './ChartPage';

export const VERSION = '2.0.0';

export function More() {
  return (
    <div class="page">
      <div class="list">
        <Row icon={<Users />} title="Meine Profile" sub="Anlegen, wechseln, bearbeiten" href="#profile" />
        <Row icon={<BookOpen />} title="Human Design Akademie" sub="Wissen, Suche, Favoriten" href="#akademie" />
      </div>
      <div class="list" style={{ marginTop: 20 }}>
        <Row icon={<Cog />} title="Einstellungen" sub="Darstellung, Datensicherung" href="#einstellungen" />
        <Row icon={<Shield />} title="Datenschutz" href="#datenschutz" />
        <Row icon={<Info />} title="Über die App" sub={`Version ${VERSION}`} href="#ueber" />
      </div>
      <p class="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 18 }}>Journal, Meditation, PDF-Reports und der 3D-Bodygraph folgen in den nächsten Ausbaustufen.</p>
    </div>
  );
}

/* ---------- Profile ---------- */
export function openNewProfile() {
  sheet.open({ title: 'Neues Profil', eyebrow: 'Geburtsdaten', key: 'new' + Date.now(), body: <ProfileForm nameRequired submitLabel="Profil anlegen" onSubmit={(v) => { addProfile(v, true); sheet.close(); toast('Profil angelegt'); go('chart'); }} /> });
}
function editProfile(p: Profile) {
  sheet.open({ title: 'Profil bearbeiten', eyebrow: p.name || 'Ohne Namen', key: 'edit' + p.id, body: <ProfileForm nameRequired initial={p} submitLabel="Speichern" onSubmit={(v: FormValue) => { updateProfile(p.id, v); sheet.close(); toast('Gespeichert'); }} /> });
}
function profileActions(p: Profile, isActive: boolean, isDefault: boolean) {
  sheet.open({ title: p.name || 'Ohne Namen', eyebrow: birthLine(p), key: 'act' + p.id, body: (
    <div class="list">
      {!isActive && <Row icon={<Check />} title="Als aktives Profil verwenden" onClick={() => { setActive(p.id); sheet.close(); go('chart'); }} />}
      {!isDefault && <Row icon={<Sparkles />} title="Als Standardprofil festlegen" sub="Wird beim Start geöffnet" onClick={() => { setDefault(p.id); sheet.close(); toast('Standardprofil gesetzt'); }} />}
      <Row icon={<Star />} title={p.favorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten'} onClick={() => { updateProfile(p.id, { favorite: !p.favorite }); sheet.close(); }} />
      <Row icon={<Pencil />} title="Bearbeiten" onClick={() => editProfile(p)} />
      <Row icon={<Copy />} title="Duplizieren" onClick={() => { duplicateProfile(p.id); sheet.close(); toast('Kopie angelegt'); }} />
      <Row icon={<Trash2 />} title="Löschen" onClick={() => confirmSheet('Profil löschen?', `„${p.name || 'Ohne Namen'}“ wird von diesem Gerät entfernt.`, 'Löschen', () => { deleteProfile(p.id); toast('Gelöscht'); })} />
    </div>) });
}
export function Profiles({ param }: { param: string }) {
  const { profiles, activeId, defaultId } = useStore((s) => s);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'name' | 'new'>('name');
  const opened = useRef(false);
  if (param === 'neu' && !opened.current) { opened.current = true; setTimeout(openNewProfile, 50); }
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return profiles.filter((p) => !n || (p.name || '').toLowerCase().includes(n) || (p.place || '').toLowerCase().includes(n))
      .sort((a, b) => +b.favorite - +a.favorite || (sort === 'name' ? (a.name || '').localeCompare(b.name || '', 'de') : b.createdAt - a.createdAt));
  }, [profiles, q, sort]);
  return (
    <div class="page">
      <button class="btn primary block" type="button" onClick={openNewProfile}><UserPlus />Neues Profil</button>
      {profiles.length > 3 && <div class="field search" style={{ marginTop: 14 }}><Search /><input type="search" placeholder="Suchen" aria-label="Profile durchsuchen" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></div>}
      <div style={{ marginTop: 14 }}><Segmented label="Sortierung" value={sort} onChange={setSort} options={[['name', 'Nach Name'], ['new', 'Zuletzt angelegt']]} /></div>
      <div class="list" style={{ marginTop: 14 }}>
        {list.map((p) => { const { chart } = chartFor(p); return (
          <Row key={p.id} icon={<span style={{ fontWeight: 600 }}>{(p.name || '?').charAt(0).toUpperCase()}</span>} title={<>{p.name || 'Ohne Namen'} {p.favorite && <Star size={14} fill="currentColor" style={{ color: 'var(--c-gold)', verticalAlign: '-2px' }} />}</>}
            sub={`${C.TYPES[chart.type].name} · ${chart.profile} · ${birthLine(p)}`} end={<>{p.id === activeId && <span class="tag gold">aktiv</span>}{p.id === defaultId && p.id !== activeId && <span class="tag">Standard</span>}</>}
            onClick={() => profileActions(p, p.id === activeId, p.id === defaultId)} />); })}
        {!list.length && <div class="row"><span class="t"><b>Kein Treffer</b></span></div>}
      </div>
    </div>
  );
}

/* ---------- Akademie ---------- */
export function Academy({ param, relevant }: { param: string; relevant: Set<string> }) {
  const favs = useStore((s) => s.favorites), read = useStore((s) => s.read);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Cat | 'fav' | null>(null);
  const opened = useRef('');
  if (param && opened.current !== param && ARTICLE[param]) { opened.current = param; setTimeout(() => openArticle(param, relevant), 50); }
  const items = cat === 'fav' ? favs.map((id) => ARTICLE[id]).filter(Boolean) : searchArticles(q, cat);
  const total = Object.keys(ARTICLE).length, done = read.filter((r) => ARTICLE[r]).length;
  return (
    <div class="page">
      <div class="field search"><Search /><input type="search" placeholder="Tore, Kanäle, Begriffe suchen" aria-label="Akademie durchsuchen" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></div>
      <div class="chips" role="group" aria-label="Kategorien" style={{ marginTop: 12 }}>
        <button type="button" class="chip" aria-pressed={cat === null} onClick={() => setCat(null)}>Alle</button>
        <button type="button" class="chip" aria-pressed={cat === 'fav'} onClick={() => setCat('fav')}><Star />Gemerkt</button>
        {CATS.map(([k, l]) => <button type="button" class="chip" key={k} aria-pressed={cat === k} onClick={() => setCat(k)}>{l}</button>)}
      </div>
      <p class="muted" style={{ fontSize: 'var(--fs-xs)', margin: '12px 0' }}>Lernfortschritt: {done} von {total} Artikeln gelesen · <span class="dot" style={{ background: 'var(--c-gold)' }} /> betrifft dein Chart</p>
      {items.length ? <div class="list">{items.slice(0, 200).map((a) => (
        <Row key={a.id} title={<>{a.title} {relevant.has(a.id) && <span class="dot" style={{ background: 'var(--c-gold)', marginLeft: 4 }} aria-label="betrifft dein Chart" />}</>} sub={a.sub} end={read.includes(a.id) ? <Check size={16} aria-label="gelesen" /> : null} onClick={() => openArticle(a.id, relevant)} />))}</div>
        : <Empty icon={<Search />} title={cat === 'fav' ? 'Noch nichts gemerkt' : 'Nichts gefunden'}>{cat === 'fav' ? <p>Tippe in einem Tor oder Artikel auf „Merken“.</p> : <p>Versuche einen anderen Begriff.</p>}</Empty>}
    </div>
  );
}
function openArticle(id: string, relevant: Set<string>) {
  const a = ARTICLE[id]; if (!a) return; markRead(id);
  sheet.open({ eyebrow: CATS.find((c) => c[0] === a.cat)![1] + (relevant.has(id) ? ' · in deinem Chart' : ''), title: a.title, key: 'art' + id, body: () => <ArticleBody id={id} relevant={relevant} /> });
}
function ArticleBody({ id, relevant }: { id: string; relevant: Set<string> }) {
  const a = ARTICLE[id], favs = useStore((s) => s.favorites);
  return (
    <div>
      <p class="lead">{a.sub}</p>
      {a.body.map((p, i) => <p key={i}>{p}</p>)}
      {a.related.length > 0 && <><h4>Verwandt</h4><div class="tags">{a.related.filter((r) => ARTICLE[r]).map((r) => <button type="button" class={`tag${relevant.has(r) ? ' gold' : ''}`} key={r} onClick={() => openArticle(r, relevant)}>{ARTICLE[r].title}</button>)}</div></>}
      <button class="btn block" type="button" style={{ marginTop: 20 }} aria-pressed={favs.includes(id)} onClick={() => toggleFavorite(id)}><Star fill={favs.includes(id) ? 'currentColor' : 'none'} />{favs.includes(id) ? 'Gemerkt' : 'Merken'}</button>
    </div>
  );
}
export function relevantArticles(chart: { type: string; authority: string; profile: string; gates: Record<number, unknown>; channels: { key: string }[]; defined: string[]; definition: string }) {
  const s = new Set<string>(['typ-' + chart.type, 'autoritaet-' + chart.authority, 'profil-' + chart.profile.replace('/', '-'), 'definition-' + chart.definition]);
  Object.keys(chart.gates).forEach((g) => s.add('tor-' + g)); chart.channels.forEach((c) => s.add('kanal-' + c.key));
  CENTERS.forEach((c) => s.add('zentrum-' + c)); void GATE_CENTER;
  return s;
}

/* ---------- Einstellungen ---------- */
export function SettingsPage() {
  const s = useStore((x) => x.settings), profiles = useStore((x) => x.profiles), defaultId = useStore((x) => x.defaultId);
  const file = useRef<HTMLInputElement>(null);
  const doExport = async () => {
    const blob = new Blob([exportData()], { type: 'application/json' }), name = `human-design-chart-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    const f = new File([blob], name, { type: 'application/json' }), nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
    if (nav.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Datensicherung' }); return; } catch { /* Download */ } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Sicherung gespeichert');
  };
  const doImport = async (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    if (f.size > 2_000_000) { toast('Datei zu groß'); return; }
    try { const r = importData(await f.text()); toast(`${r.added} Profile übernommen${r.skipped ? `, ${r.skipped} übersprungen` : ''}`); } catch (er) { toast(er instanceof SyntaxError ? 'Die Datei ist keine gültige Sicherung.' : (er as Error).message || 'Datei konnte nicht gelesen werden'); }
    (e.target as HTMLInputElement).value = '';
  };
  return (
    <div class="page">
      <Section title="Darstellung">
        <div class="card flat" style={{ display: 'grid', gap: 14 }}>
          <div><div class="field"><span class="label">Erscheinungsbild</span></div><Segmented label="Erscheinungsbild" value={s.theme} onChange={(v) => setSettings({ theme: v })} options={[['dark', 'Dunkel'], ['light', 'Hell'], ['system', 'System']]} /></div>
          <div><div class="field"><span class="label">Chart-Farben</span></div><Segmented label="Chart-Farben" value={s.chartColors} onChange={(v) => setSettings({ chartColors: v })} options={[['cosmic', 'Cosmic'], ['classic', 'Klassisch']]} /></div>
          <div><div class="field"><span class="label">Schriftgröße</span></div><Segmented label="Schriftgröße" value={s.textSize} onChange={(v) => setSettings({ textSize: v })} options={[['normal', 'Normal'], ['large', 'Groß']]} /></div>
        </div>
        <div class="list" style={{ marginTop: 12 }}>
          <Row title="Sternenhintergrund" sub="Sehr dezent, statisch" end={<Switch label="Sternenhintergrund" checked={s.stars} onChange={(v) => setSettings({ stars: v })} />} />
          <Row title="Animationen reduzieren" sub="Auch über die Systemeinstellung" end={<Switch label="Animationen reduzieren" checked={s.reduceMotion} onChange={(v) => setSettings({ reduceMotion: v })} />} />
        </div>
      </Section>
      <Section title="Profile">
        <div class="field"><label for="def-p">Standardprofil beim Start</label><select id="def-p" value={defaultId ?? ''} onChange={(e) => setDefault((e.target as HTMLSelectElement).value)}>{profiles.map((p) => <option key={p.id} value={p.id}>{p.name || 'Ohne Namen'}</option>)}</select></div>
      </Section>
      <Section title="Datensicherung">
        <div class="list">
          <Row icon={<Download />} title="Daten exportieren" sub="Alle Profile als JSON-Datei" onClick={doExport} />
          <Row icon={<Upload />} title="Daten importieren" sub="Sicherung wiederherstellen (wird ergänzt, nichts überschrieben)" onClick={() => file.current?.click()} />
          <Row icon={<Trash2 />} title="Alle Daten löschen" sub="Profile, Merkliste und Einstellungen auf diesem Gerät" onClick={() => confirmSheet('Alle Daten löschen?', 'Alle Profile, Merkliste und Einstellungen werden von diesem Gerät entfernt. Das kann nicht rückgängig gemacht werden – exportiere vorher eine Sicherung.', 'Endgültig löschen', () => { wipeAll(); go('heute'); })} />
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={doImport} />
      </Section>
      <p class="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 16 }}>Benachrichtigungen: Zuverlässige Erinnerungen bei geschlossener App bräuchten einen Push-Server und damit laufende Kosten. Darauf verzichtet die App bewusst.</p>
    </div>
  );
}

export function Privacy() {
  return (
    <div class="page card" style={{ marginTop: 16 }}>
      <h3>Deine Daten bleiben bei dir</h3>
      <p class="text2">Geburtsdaten, Profile, Merkliste und Einstellungen werden ausschließlich lokal auf diesem Gerät gespeichert (Browser-Speicher). Es gibt kein Benutzerkonto, keinen Server, kein Tracking, keine Werbung und keine künstliche Intelligenz.</p>
      <p class="text2">Alle Berechnungen – Planetenpositionen, Chart, Transite, Beziehungen – laufen direkt auf deinem Gerät. Externe Anfragen gibt es nur beim Laden der App selbst über GitHub Pages.</p>
      <p class="text2">Du kannst jederzeit unter Einstellungen → Datensicherung alle Daten exportieren oder vollständig löschen. Beim Löschen der Website-Daten im Browser gehen lokale Profile verloren – lege daher regelmäßig eine Sicherung an.</p>
      <p class="text2" style={{ margin: 0 }}>Human Design ist ein spirituelles Selbstreflexionssystem und wissenschaftlich nicht belegt. Die Texte sind Denkanstöße, keine medizinische oder psychologische Beratung.</p>
    </div>
  );
}
export function About() {
  return (
    <div class="page">
      <div class="card" style={{ marginTop: 16 }}>
        <h3>Human Design Chart</h3>
        <p class="text2">Version {VERSION} · lokal, KI-frei, ohne Betriebskosten.</p>
        <p class="text2" style={{ margin: 0 }}>Berechnung: geozentrische, scheinbare Positionen, wahrer Mondknoten, Design-Zeitpunkt bei 88° Sonnenbogen, Tor 41 ab 302° Tierkreislänge. Geprüft gegen zwei Referenzcharts (alle 26 Aktivierungen inkl. Linien und Variablen).</p>
      </div>
      <Section title="Open-Source-Lizenzen">
        <div class="list">
          {[['astronomy-engine', 'MIT', 'Planetenpositionen'], ['Preact', 'MIT', 'Oberfläche'], ['Lucide', 'ISC', 'Icons'], ['Inter', 'SIL OFL 1.1', 'Schrift'], ['Cormorant Garamond', 'SIL OFL 1.1', 'Schrift'], ['Vite', 'MIT', 'Build']].map(([n, l, u]) => <Row key={n} title={n} sub={u} end={<span>{l}</span>} />)}
        </div>
      </Section>
      <p class="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 16 }}>Genschlüssel-Begriffe nach Richard Rudd; alle Texte in dieser App sind eigene Kurzbeschreibungen.</p>
    </div>
  );
}
