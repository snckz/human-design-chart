/**
 * Chart in Worten: Kurzfassung (Eckdaten + Zusammenfassung) und ausführliche Auswertung zum Durchlesen.
 * Regelbasiert aus der Wissensdatenbank zusammengesetzt – ohne KI.
 */
import { useState } from 'preact/hooks';
import { Copy, ChevronDown } from 'lucide-preact';
import { CENTERS, PLANETS, type CenterId, type Chart } from '../engine/hd';
import * as C from '../data/content.de';
import type { Profile } from '../lib/store';
import { crossLabel, openCenter, openChannel, openGate } from './details';
import { Segmented, toast } from './kit';

const firstSentence = (t: string) => (t.match(/^.*?[.!?](\s|$)/)?.[0] ?? t).trim();
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} und ${xs[xs.length - 1]}`);
const centerNames = (cs: CenterId[]) => cs.map((c) => C.CENTERS[c].name);

/** Eckdaten als Paare – für die Tabelle und den Text zum Kopieren. */
export function keyFacts(chart: Chart): [string, string][] {
  const T = C.TYPES[chart.type], A = C.AUTHORITIES[chart.authority];
  const open = CENTERS.filter((c) => !chart.defined.includes(c));
  return [
    ['Energietyp', T.name], ['Strategie', T.strategy], ['Autorität', A.name],
    ['Profil', `${chart.profile} · ${C.LINES[+chart.profile[0]].name} / ${C.LINES[+chart.profile[2]].name}`],
    ['Definition', C.DEFINITIONS[chart.definition][0]],
    ['Inkarnationskreuz', `${crossLabel(chart)} (${chart.crossGates.slice(0, 2).join('/')} | ${chart.crossGates.slice(2).join('/')})`],
    ['Signatur', T.signature], ['Nicht-Selbst', T.notSelf],
    ['Definierte Zentren', chart.defined.length ? list(centerNames(chart.defined)) : 'keine'],
    ['Offene Zentren', open.length ? list(centerNames(open)) : 'keine'],
    ['Kanäle', chart.channels.length ? chart.channels.map((c) => `${c.key} ${C.CHANNELS[c.key][0]}`).join(' · ') : 'keine'],
  ];
}

/** Zusammenfassung in wenigen Sätzen. */
export function summaryParagraphs(chart: Chart): string[] {
  const T = C.TYPES[chart.type], A = C.AUTHORITIES[chart.authority];
  const l1 = C.LINES[+chart.profile[0]], l2 = C.LINES[+chart.profile[2]];
  const open = CENTERS.filter((c) => !chart.defined.includes(c));
  const out = [
    T.short,
    `Deine Strategie: ${T.strategy}. Entscheidungen triffst du über deine Autorität (${A.name}): ${firstSentence(A.short)}`,
    `Mit dem Profil ${chart.profile} verbindest du ${l1.name} (bewusst) mit ${l2.name} (unbewusst): ${firstSentence(l1.short)} ${firstSentence(l2.short)}`,
  ];
  if (chart.defined.length) out.push(`Beständig verfügbar sind dir ${list(centerNames(chart.defined))}${chart.channels.length ? `, verbunden über ${chart.channels.length === 1 ? 'den Kanal' : 'die Kanäle'} ${list(chart.channels.map((c) => C.CHANNELS[c.key][0]))}` : ''}. ${open.length ? `Offen und damit besonders empfänglich bist du in ${list(centerNames(open))} – hier lernst du viel über andere, solltest dich aber nicht davon leiten lassen.` : ''}`);
  out.push(`Wenn du im Einklang lebst, spürst du ${T.signature}; ${T.notSelf} zeigt dir, dass du gegen deine Strategie handelst.`);
  return out;
}

export function summaryText(chart: Chart, profile: Profile): string {
  return [`Human Design – ${profile.name || 'Ohne Namen'}`, '', ...keyFacts(chart).map(([k, v]) => `${k}: ${v}`), '', ...summaryParagraphs(chart)].join('\n');
}

function Summary({ chart, profile }: { chart: Chart; profile: Profile }) {
  const copy = async () => { try { await navigator.clipboard.writeText(summaryText(chart, profile)); toast('Zusammenfassung kopiert'); } catch { toast('Kopieren nicht möglich'); } };
  return (
    <div class="reading">
      <dl class="facts-table">{keyFacts(chart).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <h3 class="reading-h">Kurz zusammengefasst</h3>
      {summaryParagraphs(chart).map((t, i) => <p key={i}>{t}</p>)}
      <button type="button" class="btn small" onClick={copy}><Copy />Als Text kopieren</button>
    </div>
  );
}

/** Aufklappbarer Abschnitt der ausführlichen Auswertung */
function Part({ id, title, sub, open: initial = false, children }: { id: string; title: string; sub?: string; open?: boolean; children: preact.ComponentChildren }) {
  const [open, setOpen] = useState(initial);
  return (
    <section class={`part${open ? ' open' : ''}`} id={'ra-' + id}>
      <button type="button" class="part-head" aria-expanded={open} aria-controls={'ra-b-' + id} onClick={() => setOpen(!open)}>
        <span><b>{title}</b>{sub && <small>{sub}</small>}</span><ChevronDown aria-hidden="true" />
      </button>
      {open && <div class="part-body" id={'ra-b-' + id}>{children}</div>}
    </section>
  );
}

function Detailed({ chart }: { chart: Chart }) {
  const T = C.TYPES[chart.type], A = C.AUTHORITIES[chart.authority];
  const l1 = +chart.profile[0], l2 = +chart.profile[2];
  const gates = Object.values(chart.gates).sort((a, b) => a.gate - b.gate);
  const planetName = (id: string) => PLANETS.find((p) => p.id === id)?.name ?? id;
  return (
    <div class="reading">
      <Part id="typ" title={`Energietyp: ${T.name}`} sub={`${T.share} der Menschen · Aura ${T.aura}`} open>
        <p class="lead">{T.short}</p>
        {T.detail.map((t, i) => <p key={i}>{t}</p>)}
        <h4>Im Alltag</h4>
        <ul>{T.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
        <p class="muted">Signatur: {T.signature} · Nicht-Selbst: {T.notSelf}</p>
      </Part>
      <Part id="strategie" title="Strategie & Autorität" sub={`${T.strategy} · ${A.name.split(' (')[0]}`}>
        <h4>Strategie: {T.strategy}</h4>
        <p>So gehst du mit Energie und Gelegenheiten am leichtesten um. Sie ersetzt keine Entscheidung, sondern bereitet sie vor.</p>
        <h4>Autorität: {A.name}</h4>
        <p class="lead">{A.short}</p>
        <p>{A.detail}</p>
      </Part>
      <Part id="profil" title={`Profil ${chart.profile}`} sub={`${C.LINES[l1].name} / ${C.LINES[l2].name}`}>
        <p class="lead">{C.PROFILES[chart.profile]}</p>
        <h4>Linie {l1} · {C.LINES[l1].name} (bewusst)</h4><p>{C.LINES[l1].short}</p>
        <h4>Linie {l2} · {C.LINES[l2].name} (unbewusst)</h4><p>{C.LINES[l2].short}</p>
      </Part>
      <Part id="definition" title={`Definition: ${C.DEFINITIONS[chart.definition][0]}`}>
        <p>{C.DEFINITIONS[chart.definition][1]}</p>
      </Part>
      <Part id="kreuz" title="Inkarnationskreuz" sub={crossLabel(chart)}>
        <p class="lead">{C.CROSS_ANGLE[chart.angle][0]}</p>
        <p>{C.CROSS_ANGLE[chart.angle][1]}</p>
        {chart.crossGates.map((g, i) => <p key={i}><b>{['Persönlichkeits-Sonne', 'Persönlichkeits-Erde', 'Design-Sonne', 'Design-Erde'][i]} · Tor {g} {C.GATES[g][0]}</b><br />{C.GATES[g][1]}</p>)}
      </Part>
      <Part id="zentren" title="Die neun Zentren" sub={`${chart.defined.length} definiert · ${9 - chart.defined.length} offen`}>
        {CENTERS.map((c) => { const def = chart.defined.includes(c), X = C.CENTERS[c]; return (
          <div class="item" key={c}>
            <h4><button type="button" class="linkish" onClick={() => openCenter(chart, c)}>{X.name}</button> <span class={`tag${def ? ' gold' : ''}`}>{def ? 'definiert' : 'offen'}</span></h4>
            <p class="muted">{X.theme}</p>
            <p>{def ? X.def : X.undef}</p>
            {!def && <p class="quote">{X.q}</p>}
          </div>
        ); })}
      </Part>
      <Part id="kanaele" title="Kanäle" sub={chart.channels.length ? `${chart.channels.length} definiert` : 'keine'}>
        {!chart.channels.length && <p>In deinem Chart ist kein Kanal definiert – alle Zentren sind offen. Typisch für Reflektoren: Du spiegelst dein Umfeld besonders klar.</p>}
        {chart.channels.map((ch) => { const [n, circ, mean] = C.CHANNELS[ch.key]; return (
          <div class="item" key={ch.key}>
            <h4><button type="button" class="linkish" onClick={() => openChannel(chart, ch.key)}>{ch.key} · {n}</button></h4>
            <p class="muted">{circ}</p><p>{mean}</p>
          </div>
        ); })}
      </Part>
      <Part id="tore" title="Aktivierte Tore" sub={`${gates.length} Tore mit Schatten, Gabe und Siddhi`}>
        {gates.map((g) => { const G = C.GATES[g.gate]; return (
          <div class="item" key={g.gate}>
            <h4><button type="button" class="linkish" onClick={() => openGate(chart, g.gate)}>Tor {g.gate} · {G[0]}</button></h4>
            <p class="muted">{g.acts.map((a) => `${planetName(a.planet)} ${a.side === 'p' ? 'bewusst' : 'unbewusst'} ${a.gate}.${a.line}`).join(' · ')}</p>
            <p>{G[1]}</p>
            <p class="gk"><span>Schatten <b>{G[2]}</b></span><span>Gabe <b>{G[3]}</b></span><span>Siddhi <b>{G[4]}</b></span></p>
          </div>
        ); })}
      </Part>
      {chart.hanging.length > 0 && <Part id="haengend" title="Hängende Tore" sub={`${chart.hanging.length} Tore suchen Ergänzung`}>
        <p>Ein hängendes Tor ist aktiviert, sein Gegenstück fehlt. Begegnest du jemandem mit dem Gegentor – oder läuft ein Transit darüber –, entsteht für diese Zeit ein ganzer Kanal.</p>
        <ul>{chart.hanging.map((h) => <li key={h.gate}>Tor {h.gate} ({C.GATES[h.gate][0]}) – sucht Tor {h.partners.join(' oder ')}</li>)}</ul>
      </Part>}
      <Part id="variablen" title="Variablen" sub="Fortgeschritten">
        {(['digestion', 'environment', 'motivation', 'perspective'] as const).map((k) => { const v = chart.variables[k], V = C.VARIABLES[k]; return (
          <div class="item" key={k}>
            <h4>{V.name}: {V.colors[v.color - 1]} · Pfeil {v.dir === 'L' ? 'links' : 'rechts'}</h4>
            <p class="muted">{V.from} · Farbe {v.color}, Ton {v.tone}</p>
            <p>{v.dir === 'L' ? V.L : V.R}</p>
          </div>
        ); })}
      </Part>
    </div>
  );
}

export function ChartReading({ chart, profile }: { chart: Chart; profile: Profile }) {
  const [view, setView] = useState<'short' | 'long'>('short');
  return (
    <div>
      <Segmented label="Auswertung" value={view} onChange={setView} options={[['short', 'Zusammenfassung'], ['long', 'Ausführlich']]} />
      {view === 'short' ? <Summary chart={chart} profile={profile} /> : <Detailed chart={chart} />}
    </div>
  );
}
