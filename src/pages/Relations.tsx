import { useMemo, useState } from 'preact/hooks';
import { Heart, UserPlus } from 'lucide-preact';
import * as C from '../data/content.de';
import { composite, type ChannelKind } from '../engine/relations';
import { Bodygraph, marksFrom, usePalette } from '../ui/Bodygraph';
import { Empty, Row, Section, Segmented, toast } from '../ui/kit';
import { openCenter, openChannel, openGate } from '../ui/details';
import { chartFor, useStore, type Profile } from '../lib/store';
import { go } from '../lib/router';

export const KINDS: [ChannelKind, string, string][] = [
  ['electromagnetic', 'Elektromagnetisch', 'Jede Person bringt ein Tor mit – gemeinsam entsteht der ganze Kanal. Oft als Anziehung erlebt, manchmal auch als Reibung.'],
  ['companionship', 'Begleitung', 'Beide haben diesen Kanal. Das schafft Vertrautheit und gegenseitiges Verständnis in diesem Thema.'],
  ['dominance', 'Dominanz', 'Nur eine Person hat den Kanal, die andere keines der Tore. Die zweite erlebt dieses Thema über die erste.'],
  ['compromise', 'Kompromiss', 'Eine Person hat den ganzen Kanal, die andere nur ein Tor davon. Das kann sich so anfühlen, als müsse sich eine Seite anpassen.'],
];
const CONTEXTS = [['partner', 'Partnerschaft'], ['familie', 'Familie'], ['freunde', 'Freundschaft'], ['beruf', 'Beruf'], ['eltern', 'Eltern & Kind']] as const;

export function Relations({ activeId }: { activeId: string }) {
  const profiles = useStore((s) => s.profiles);
  const settings = useStore((s) => s.settings);
  const P = usePalette(settings.chartColors, document.documentElement.dataset.theme || 'dark');
  const [aId, setA] = useState(activeId);
  const [bId, setB] = useState(() => profiles.find((p) => p.id !== activeId)?.id ?? '');
  const [ctx, setCtx] = useState<(typeof CONTEXTS)[number][0]>('partner');
  const [view, setView] = useState<'composite' | 'side'>('composite');
  const A = profiles.find((p) => p.id === aId), B = profiles.find((p) => p.id === bId);
  const res = useMemo(() => {
    if (!A || !B || A.id === B.id) return null;
    const ca = chartFor(A).chart, cb = chartFor(B).chart;
    return { ca, cb, c: composite(ca, cb) };
  }, [A, B]);

  if (profiles.length < 2) return (
    <div class="page"><Empty icon={<Heart />} title="Zwei Profile nötig">
      <p>Lege ein zweites Profil an – zum Beispiel für Partner, Familie oder Freunde –, um eure Charts zu vergleichen.</p>
      <button class="btn primary" type="button" onClick={() => go('profile', 'neu')}><UserPlus />Profil hinzufügen</button>
    </Empty></div>
  );
  const nameOf = (p?: Profile) => p?.name || 'Ohne Namen';
  const select = (id: string, val: string, set: (v: string) => void, label: string) => (
    <div class="field"><label for={id}>{label}</label><select id={id} value={val} onChange={(e) => set((e.target as HTMLSelectElement).value)}>{profiles.map((p) => <option value={p.id} key={p.id}>{nameOf(p)}</option>)}</select></div>
  );
  const ctxLabel = CONTEXTS.find((c) => c[0] === ctx)![1];
  const copyReport = async () => {
    if (!res) return;
    const L = [`Human Design Chart – Beziehung (${ctxLabel})`, `${nameOf(A)} & ${nameOf(B)}`, '', `Gemeinsamer Typ (Composite): ${C.TYPES[res.c.type].name} · ${C.DEFINITIONS[res.c.definition][0]}`,
      `Gemeinsam definierte Zentren: ${res.c.sharedCenters.map((c) => C.CENTERS[c].name).join(', ') || 'keine'}`, `Neu durch die Verbindung: ${res.c.newCenters.map((c) => C.CENTERS[c].name).join(', ') || 'keine'}`, '',
      ...KINDS.flatMap(([k, n]) => { const l = res.c.channels.filter((x) => x.kind === k); return l.length ? [`${n}: ${l.map((x) => `${x.key} ${C.CHANNELS[x.key][0]}`).join(', ')}`] : []; }),
      '', 'Hinweis: beschreibt Energiedynamiken nach Human Design, keine Aussage über Qualität oder Zukunft einer Beziehung.'];
    try { await navigator.clipboard.writeText(L.join('\n')); toast('Beziehungsreport kopiert'); } catch { toast('Kopieren wird hier nicht unterstützt'); }
  };

  return (
    <div class="page">
      <div class="row2">{select('rel-a', aId, setA, 'Person A')}{select('rel-b', bId, setB, 'Person B')}</div>
      <div class="chips" role="group" aria-label="Beziehungsart" style={{ marginTop: 12 }}>{CONTEXTS.map(([k, l]) => <button type="button" class="chip" key={k} aria-pressed={ctx === k} onClick={() => setCtx(k)}>{l}</button>)}</div>
      {!res ? <p class="note" style={{ marginTop: 16 }}>Bitte zwei verschiedene Personen wählen.</p> : (
        <div class="split" style={{ marginTop: 16 }}>
          <div class="sticky">
            <Segmented label="Ansicht" value={view} onChange={setView} options={[['composite', 'Composite'], ['side', 'Nebeneinander']]} />
            {view === 'composite' ? (
              <div style={{ maxWidth: 400, margin: '12px auto 0' }}>
                <div class={`bgwrap${P.classic ? ' classic' : ''}`}><Bodygraph marks={marksFrom([{ mark: 'p', gates: res.c.gatesA }, { mark: 'b', gates: res.c.gatesB }])} palette={P} interactive zoomable label={`Composite von ${nameOf(A)} und ${nameOf(B)}`} onGate={(g) => openGate(null, g)} onCenter={(c) => openCenter(null, c)} onChannel={(k) => openChannel(null, k)} /></div>
                <div class="legend"><span><i class="dot p" />{nameOf(A)}</span><span><i class="dot t" />{nameOf(B)}</span><span><i class="dot pd" style={{ background: `linear-gradient(90deg, var(--hd-personality) 50%, var(--hd-person-b) 50%)` }} />beide</span></div>
              </div>
            ) : (
              <div class="grid2" style={{ marginTop: 12 }}>
                {[[A!, res.ca], [B!, res.cb]].map(([p, ch]) => <div key={(p as Profile).id}><div class={`bgwrap${P.classic ? ' classic' : ''}`}><Bodygraph marks={marksFrom([{ mark: 'd', gates: (ch as typeof res.ca).des.map((a) => a.gate) }, { mark: 'p', gates: (ch as typeof res.ca).pers.map((a) => a.gate) }])} palette={P} label={`Chart von ${nameOf(p as Profile)}`} /></div><p style={{ textAlign: 'center', marginTop: 8 }}><b>{nameOf(p as Profile)}</b><br /><span class="text2">{C.TYPES[(ch as typeof res.ca).type].name} · {(ch as typeof res.ca).profile}</span></p></div>)}
              </div>
            )}
          </div>
          <div>
            <div class="card">
              <span class="eyebrow">{ctxLabel}</span>
              <h3 style={{ marginTop: 6 }}>Zusammen: {C.TYPES[res.c.type].name}</h3>
              <p class="text2" style={{ margin: 0 }}>Im gemeinsamen Feld sind {res.c.defined.length} von 9 Zentren definiert ({C.DEFINITIONS[res.c.definition][0]}). {res.c.newCenters.length ? `Erst durch die Verbindung werden ${res.c.newCenters.map((c) => C.CENTERS[c].name).join(', ')} definiert.` : 'Durch die Verbindung entstehen keine zusätzlichen definierten Zentren.'}</p>
            </div>
            <div class="stats">{KINDS.slice(0, 3).map(([k, n]) => <div key={k}><b class="num">{res.c.channels.filter((x) => x.kind === k).length}</b><span>{n}</span></div>)}</div>
            {KINDS.map(([k, n, txt]) => { const l = res.c.channels.filter((x) => x.kind === k); if (!l.length) return null; return (
              <Section title={`${n} (${l.length})`} key={k}>
                <p class="text2" style={{ fontSize: 'var(--fs-sm)' }}>{txt}</p>
                <div class="list">{l.map((x) => <Row key={x.key} title={`${x.key} · ${C.CHANNELS[x.key][0]}`} sub={k === 'electromagnetic' ? `${nameOf(A)}: Tor ${res.c.gatesA.has(x.a) ? x.a : x.b} · ${nameOf(B)}: Tor ${res.c.gatesA.has(x.a) ? x.b : x.a}` : k === 'companionship' ? 'bei beiden definiert' : `Kanal von ${x.owner === 'A' ? nameOf(A) : nameOf(B)}`} onClick={() => openChannel(null, x.key)} />)}</div>
              </Section>); })}
            <Section title="Zentren">
              <div class="list">
                <Row title="Bei beiden definiert" sub={res.c.sharedCenters.map((c) => C.CENTERS[c].name).join(', ') || 'keine'} />
                <Row title={`Nur bei ${nameOf(A)}`} sub={res.ca.defined.filter((c) => !res.cb.defined.includes(c)).map((c) => C.CENTERS[c].name).join(', ') || 'keine'} />
                <Row title={`Nur bei ${nameOf(B)}`} sub={res.cb.defined.filter((c) => !res.ca.defined.includes(c)).map((c) => C.CENTERS[c].name).join(', ') || 'keine'} />
                <Row title="Offen bei beiden" sub={(['head', 'ajna', 'throat', 'g', 'heart', 'spleen', 'sacral', 'solar', 'root'] as const).filter((c) => !res.c.defined.includes(c)).map((c) => C.CENTERS[c].name).join(', ') || 'keine'} />
              </div>
            </Section>
            <button class="btn block" type="button" style={{ marginTop: 16 }} onClick={copyReport}>Beziehungsreport als Text kopieren</button>
            <p class="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 12 }}>Beschreibt Energiedynamiken nach Human Design – keine Aussage über Qualität oder Zukunft einer Beziehung.</p>
          </div>
        </div>
      )}
    </div>
  );
}
