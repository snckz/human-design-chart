/** PDF-Reports: Chart (kompakt/ausführlich), Beziehung und Transite – lokal erzeugt, teilen oder speichern. */
import { useEffect, useState } from 'preact/hooks';
import { FileText, Loader2, Heart, Orbit, UserRound, Share2, Download, Check } from 'lucide-preact';
import { useStore } from '../lib/store';
import { Section, Segmented, toast } from '../ui/kit';
import { Avatar } from '../ui/Avatar';

const pad = (n: number) => String(n).padStart(2, '0');
const localInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const safe = (s: string) => (s || 'Profil').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'Profil';

export function Reports({ activeId }: { activeId: string }) {
  const profiles = useStore((s) => s.profiles);
  const [kind, setKind] = useState<'chart' | 'rel' | 'transit'>('chart');
  const [detail, setDetail] = useState<'full' | 'short'>('full');
  const [a, setA] = useState(activeId);
  const [b, setB] = useState(() => profiles.find((p) => p.id !== activeId)?.id ?? '');
  const [when, setWhen] = useState(() => localInput(new Date()));
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<{ blob: Blob; name: string; share: boolean } | null>(null);
  const pa = profiles.find((p) => p.id === a) ?? profiles[0];
  const pb = (() => { const x = profiles.find((p) => p.id === b); return x && x.id !== pa?.id ? x : profiles.find((p) => p.id !== pa?.id); })();

  const make = async () => {
    if (busy || !pa) return;
    setReady(null);
    if (kind === 'rel' && (!pb || pb.id === pa.id)) { toast('Bitte wähle zwei verschiedene Profile.'); return; }
    const t = new Date(when); if (kind === 'transit' && isNaN(+t)) { toast('Bitte wähle Datum und Uhrzeit.'); return; }
    setBusy(true);
    try {
      const pdf = await import('../lib/pdf');
      let blob: Blob, name: string;
      if (kind === 'chart') { blob = await pdf.chartReport(pa, detail === 'full'); name = `Human-Design-${safe(pa.name)}${detail === 'full' ? '' : '-kompakt'}.pdf`; }
      else if (kind === 'rel') { blob = await pdf.relationReport(pa, pb!); name = `Beziehung-${safe(pa.name)}-${safe(pb!.name)}.pdf`; }
      else { blob = await pdf.transitReport(pa, t); name = `Transite-${safe(pa.name)}-${when.slice(0, 10)}.pdf`; }
      if (pdf.canShareFile(blob, name)) setReady({ blob, name, share: true }); // Teilen braucht einen eigenen Tipp
      else { pdf.downloadPdf(blob, name); setReady({ blob, name, share: false }); toast('PDF heruntergeladen'); }
    } catch (e) {
      console.error(e); toast('Das PDF konnte nicht erstellt werden.');
    } finally { setBusy(false); }
  };
  useEffect(() => setReady(null), [a, b, detail, when]);
  const shareNow = async () => {
    if (!ready) return;
    const { sharePdf, downloadPdf } = await import('../lib/pdf');
    if (ready.share) { const r = await sharePdf(ready.blob, ready.name); if (r === 'failed') { downloadPdf(ready.blob, ready.name); toast('PDF heruntergeladen'); } }
    else downloadPdf(ready.blob, ready.name);
  };
  const pick = (id: string, set: (v: string) => void, label: string, exclude?: string, key = 'a') => (
    <div class="field"><label for={'rp-' + key}>{label}</label>
      <select id={'rp-' + key} value={id} onChange={(e) => set((e.target as HTMLSelectElement).value)}>
        {profiles.filter((p) => p.id !== exclude).map((p) => <option key={p.id} value={p.id}>{p.name || 'Ohne Namen'}</option>)}
      </select></div>
  );

  return (
    <div class="page">
      <p class="text2" style={{ marginTop: 12 }}>Erstelle einen gestalteten PDF-Report zum Speichern, Drucken oder Teilen. Er entsteht vollständig auf deinem Gerät.</p>
      <div style={{ marginTop: 8 }}><Segmented label="Report-Art" value={kind} onChange={(v) => { setKind(v); setReady(null); }} options={[['chart', 'Chart'], ['rel', 'Beziehung'], ['transit', 'Transite']]} /></div>
      <Section title={kind === 'chart' ? 'Chart-Report' : kind === 'rel' ? 'Beziehungs-Report' : 'Transit-Report'}>
        <div class="card flat form">
          {pick(pa?.id ?? '', setA, kind === 'rel' ? 'Person A' : 'Profil')}
          {kind === 'rel' && (profiles.length > 1 ? pick(pb?.id ?? '', setB, 'Person B', pa?.id, 'b') : <p class="note">Für einen Beziehungs-Report brauchst du mindestens zwei Profile.</p>)}
          {kind === 'chart' && <div class="field"><span class="label">Umfang</span><Segmented label="Umfang" value={detail} onChange={setDetail} options={[['full', 'Ausführlich'], ['short', 'Kompakt']]} /></div>}
          {kind === 'transit' && <div class="field"><label for="rp-when">Zeitpunkt</label><input id="rp-when" type="datetime-local" value={when} onInput={(e) => setWhen((e.target as HTMLInputElement).value)} /></div>}
          <div class="report-preview">
            {kind === 'rel' && pb ? <><Avatar name={pa.name} src={pa.avatar} size={40} /><Heart size={16} /><Avatar name={pb.name} src={pb.avatar} size={40} /></> : <Avatar name={pa?.name ?? ''} src={pa?.avatar} size={40} />}
            <span class="text2" style={{ fontSize: 'var(--fs-sm)' }}>{kind === 'chart' ? (detail === 'full' ? 'Typ, Autorität, Profil, Kreuz, alle Zentren, Kanäle, Tore mit Genschlüsseln, Variablen und Planetentabelle' : 'Bodygraph, Typ, Autorität, Profil, Zentren und Kanäle auf wenigen Seiten')
              : kind === 'rel' ? 'Composite-Bodygraph, Kanalarten, gemeinsame und neue Zentren, Strategien im Miteinander' : 'Tagesenergie, persönliche Kanal-Aktivierungen und alle Planetenpositionen'}</span>
          </div>
          <button type="button" class="btn primary block" onClick={make} disabled={busy || (kind === 'rel' && profiles.length < 2)} aria-busy={busy}>
            {busy ? <Loader2 class="spin" /> : kind === 'rel' ? <Heart /> : kind === 'transit' ? <Orbit /> : <FileText />}{busy ? 'PDF wird erstellt …' : 'PDF erstellen'}
          </button>
          {ready && <div class="report-ready" role="status">
            <span><Check />{ready.name}</span>
            <button type="button" class="btn block" onClick={shareNow}>{ready.share ? <><Share2 />Teilen oder in „Dateien“ sichern</> : <><Download />Erneut herunterladen</>}</button>
          </div>}
        </div>
      </Section>
      {profiles.length === 1 && kind !== 'chart' && <p class="muted" style={{ fontSize: 'var(--fs-xs)' }}><UserRound size={12} /> Weitere Profile legst du unter Mehr → Meine Profile an.</p>}
    </div>
  );
}
