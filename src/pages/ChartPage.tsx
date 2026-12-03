import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ZoomIn, ZoomOut, Maximize2, Minimize2, RotateCcw, Share2, Zap, Compass, Users, ChevronRight, Layers, Target, Grid3x3, GitCommitHorizontal, Clock, CircleDot, Hash, Unlink, ArrowLeftRight } from 'lucide-preact';
import { CENTERS, CENTER_GATES, PLANETS, structureOf, type Chart, type PlanetId, type Side } from '../engine/hd';
import * as C from '../data/content.de';
import { Bodygraph, exportPng, marksFrom, usePalette, type Focus } from '../ui/Bodygraph';
import { ChartReading } from '../ui/ChartReading';
import { Segmented, sheet, toast, Row, Section } from '../ui/kit';
import { openAuthority, openCenter, openChannel, openCross, openDefinition, openGate, openProfile, openType, openVariable, crossLabel } from '../ui/details';
import { useStore, type Profile } from '../lib/store';
import { sensitivity } from '../lib/analysis';
import type { TzNote } from '../engine/time';

type Mode = 'all' | 'd' | 'p';
const pad = (n: number) => String(n).padStart(2, '0');
export const birthLine = (p: Profile) => `${pad(p.d)}.${pad(p.mo)}.${p.y} · ${p.noTime ? 'Zeit unbekannt' : `${pad(p.h)}:${pad(p.mi)}`} · ${p.place || p.tz.replace(/_/g, ' ')}`;

function PlanetCol({ chart, side, dim, focusGate, onPick }: { chart: Chart; side: Side; dim: boolean; focusGate: number | null; onPick: (pl: PlanetId, g: number, s: Side) => void }) {
  const acts = side === 'd' ? chart.des : chart.pers;
  return (
    <div class={`pcol ${side}${dim ? ' dim' : ''}`} role="group" aria-label={side === 'd' ? 'Design-Aktivierungen (unbewusst)' : 'Persönlichkeits-Aktivierungen (bewusst)'}>
      <h3 aria-hidden="true">{side === 'd' ? 'Design' : 'Pers.'}</h3>
      {acts.map((a) => { const pl = PLANETS.find((x) => x.id === a.planet)!; return (
        <button type="button" key={a.planet} class={focusGate === a.gate ? 'on' : ''} aria-label={`${pl.name}: Tor ${a.gate}, Linie ${a.line}`} onClick={() => onPick(a.planet, a.gate, side)}>
          <span class="sym" aria-hidden="true">{pl.glyph}{'︎'}</span><span class="num">{a.gate}.{a.line}</span>
        </button>); })}
    </div>
  );
}

export function ChartPage({ profile, chart, note }: { profile: Profile; chart: Chart; note: TzNote }) {
  const settings = useStore((s) => s.settings);
  const themeKey = document.documentElement.dataset.theme || 'dark';
  const P = usePalette(settings.chartColors, themeKey);
  const [mode, setMode] = useState<Mode>('all');
  const [focus, setFocus] = useState<Focus>(null);
  const [full, setFull] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null), viewRef = useRef<{ zoom: (f: number) => void; reset: () => void } | null>(null);
  const [anim, setAnim] = useState(true);
  useEffect(() => { setAnim(true); const t = setTimeout(() => setAnim(false), 1400); return () => clearTimeout(t); }, [profile.id]);
  useEffect(() => { setFocus(null); }, [profile.id]);
  useEffect(() => { if (!full) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false); window.addEventListener('keydown', k); document.documentElement.style.overflow = 'hidden'; return () => { window.removeEventListener('keydown', k); document.documentElement.style.overflow = ''; }; }, [full]);

  const marks = useMemo(() => marksFrom([
    ...(mode !== 'p' ? [{ mark: 'd' as const, gates: chart.des.map((a) => a.gate) }] : []),
    ...(mode !== 'd' ? [{ mark: 'p' as const, gates: chart.pers.map((a) => a.gate) }] : []),
  ]), [chart, mode]);
  const st = useMemo(() => structureOf(new Set(Object.keys(marks).map(Number))), [marks]);
  const sens = useMemo(() => sensitivity(chart.birthUTC, chart), [chart]);

  const pickGate = (g: number, pl?: PlanetId, s?: Side) => { setFocus({ kind: 'gate', id: g }); openGate(chart, g, pl ? { planet: pl, side: s } : undefined); };
  const share = async () => { if (!svgRef.current) return; setFocus(null); await new Promise((r) => setTimeout(r, 60)); try { const bg = P.bg || getComputedStyle(document.documentElement).getPropertyValue('--c-bg').trim() || '#080D1C'; const r = await exportPng(svgRef.current!, `human-design-chart-${(profile.name || 'chart').toLowerCase().replace(/[^a-z0-9äöüß]+/gi, '-')}`, bg); toast(r === 'shared' ? 'Geteilt' : 'Bild gespeichert'); } catch { toast('Export ist hier nicht möglich'); } };
  const T = C.TYPES[chart.type], A = C.AUTHORITIES[chart.authority];

  const graph = (
    <div class={`bgwrap${P.classic ? ' classic' : ''}${full ? ' full' : ''}`}>
      <Bodygraph marks={marks} palette={P} focus={focus} animate={anim} interactive zoomable full={full} svgRef={svgRef} viewRef={viewRef}
        label={`Bodygraph von ${profile.name || 'diesem Profil'}: ${T.name}, definierte Zentren: ${st.defined.map((c) => C.CENTERS[c].name).join(', ') || 'keine'}`}
        variables={mode === 'all' ? chart.variables : undefined}
        onGate={(g) => pickGate(g)} onCenter={(c) => { setFocus({ kind: 'center', id: c }); openCenter(chart, c); }}
        onChannel={(k) => { setFocus({ kind: 'channel', id: k }); openChannel(chart, k); }} onVariable={(k) => openVariable(chart, k)} />
    </div>
  );
  const tools = (
    <div class={full ? 'fullbar' : 'toolbar'} role="toolbar" aria-label="Ansicht steuern">
      <button class="iconbtn round" type="button" aria-label="Verkleinern" onClick={() => viewRef.current?.zoom(1 / 1.35)}><ZoomOut /></button>
      <button class="iconbtn round" type="button" aria-label="Vergrößern" onClick={() => viewRef.current?.zoom(1.35)}><ZoomIn /></button>
      <button class="iconbtn round" type="button" aria-label="Ansicht zurücksetzen" onClick={() => { viewRef.current?.reset(); setFocus(null); }}><RotateCcw /></button>
      <button class="iconbtn round" type="button" aria-label={full ? 'Vollbild beenden' : 'Vollbild'} onClick={() => setFull(!full)}>{full ? <Minimize2 /> : <Maximize2 />}</button>
      {!full && <button class="iconbtn round" type="button" aria-label="Chart als Bild teilen" onClick={share}><Share2 /></button>}
    </div>
  );

  const lists = {
    centers: () => sheet.open({ title: 'Zentren', eyebrow: `${chart.defined.length} von 9 definiert`, body: <div class="list">{CENTERS.map((c) => { const s = chart.defined.includes(c) ? 'definiert' : chart.openCenters.includes(c) ? 'offen' : 'undefiniert'; return <Row key={c} title={C.CENTERS[c].name} sub={C.CENTERS[c].theme} end={<span class={`tag${s === 'definiert' ? ' gold' : ''}`}>{s}</span>} onClick={() => openCenter(chart, c)} />; })}</div> }),
    channels: () => sheet.open({ title: 'Kanäle', eyebrow: `${chart.channels.length} definiert`, body: chart.channels.length ? <div class="list">{chart.channels.map((c) => <Row key={c.key} title={`${c.key} · ${C.CHANNELS[c.key][0]}`} sub={C.CHANNELS[c.key][2]} onClick={() => openChannel(chart, c.key)} />)}</div> : <p>Kein Kanal ist definiert – du bist für die Energie anderer besonders offen.</p> }),
    gates: () => sheet.open({ title: 'Aktivierte Tore', eyebrow: `${Object.keys(chart.gates).length} Tore aus 26 Positionen`, body: <div class="list">{Object.values(chart.gates).sort((a, b) => a.gate - b.gate).map((g) => <Row key={g.gate} icon={<span class="num" style={{ fontWeight: 600 }}>{g.gate}</span>} title={C.GATES[g.gate][0]} sub={`${C.CENTERS[CENTERS.find((c) => CENTER_GATES[c].includes(g.gate))!].name} · Gabe: ${C.GATES[g.gate][3]}`} end={<span class={`dot ${g.p && g.d ? 'pd' : g.p ? 'p' : 'd'}`} />} onClick={() => openGate(chart, g.gate)} />)}</div> }),
    hanging: () => sheet.open({ title: 'Hängende Tore', eyebrow: 'Was andere in dir anstoßen', body: <div><p>Ein hängendes Tor ist aktiviert, sein Gegenstück fehlt. Hat jemand das Gegentor, entsteht zwischen euch ein vollständiger Kanal.</p><div class="list">{chart.hanging.map((h) => <Row key={h.gate} icon={<span class="num" style={{ fontWeight: 600 }}>{h.gate}</span>} title={C.GATES[h.gate][0]} sub={h.partners.map((p) => `Tor ${p} → ${C.CHANNELS[[h.gate, p].sort((x, y) => x - y).join('-')][0]}`).join(' · ')} onClick={() => openGate(chart, h.gate)} />)}</div></div> }),
    variables: () => sheet.open({ title: 'Variablen', eyebrow: 'Fortgeschritten', body: <div class="list">{(['digestion', 'environment', 'motivation', 'perspective'] as const).map((k) => { const v = chart.variables[k], X = C.VARIABLES[k]; return <Row key={k} title={X.name} sub={`${X.colors[v.color - 1]} · Farbe ${v.color}, Ton ${v.tone}, Basis ${v.base}`} end={<span aria-label={v.dir === 'L' ? 'links' : 'rechts'}>{v.dir === 'L' ? '←' : '→'}</span>} onClick={() => openVariable(chart, k)} />; })}</div> }),
    accuracy: () => sheet.open({ title: 'Genauigkeit', eyebrow: 'Wie stabil ist dieses Chart?', body: <div>
      {profile.noTime && <p class="note warn">Die Geburtszeit ist unbekannt (gerechnet mit 12:00). Mond, Linien, Profil und Variablen sind unsicher.</p>}
      {note === 'gap' && <p class="note warn">Die angegebene Uhrzeit fiel in die Umstellung auf Sommerzeit und wurde um eine Stunde vorgerückt.</p>}
      {note === 'ambiguous' && <p class="note warn">Die Uhrzeit gab es wegen der Zeitumstellung zweimal – berechnet wurde die erste.</p>}
      <p>Zusätzlich berechnet für ±15 Minuten:</p>{sens.length ? sens.map((s, i) => <p key={i}>• {s}</p>) : <p>Typ, Autorität, Profil, Kanäle und alle Tore bleiben gleich.</p>}
      <p class="muted">Geburt (UTC): {chart.birthUTC.toISOString().slice(0, 16).replace('T', ' ')} · Design (UTC): {chart.designUTC.toISOString().slice(0, 16).replace('T', ' ')}</p></div> }),
  };

  return (
    <div class="page">
      <div class="split">
        <div class="sticky">
          <Segmented label="Aktivierungen" value={mode} onChange={(m) => { setMode(m); setFocus(null); }} options={[['all', 'Gesamt'], ['d', 'Design'], ['p', 'Persönlichkeit']]} />
          <div class="chart-grid">
            <PlanetCol chart={chart} side="d" dim={mode === 'p'} focusGate={focus?.kind === 'gate' ? focus.id : null} onPick={(pl, g, s) => pickGate(g, pl, s)} />
            <div>{graph}</div>
            <PlanetCol chart={chart} side="p" dim={mode === 'd'} focusGate={focus?.kind === 'gate' ? focus.id : null} onPick={(pl, g, s) => pickGate(g, pl, s)} />
          </div>
          {tools}
          <div class="legend" aria-label="Legende">
            <span><i class="dot p" />Persönlichkeit · bewusst</span><span><i class="dot d" />Design · unbewusst</span><span><i class="dot pd" />beides</span>
            {focus && <button type="button" class="tag gold" onClick={() => setFocus(null)}>Hervorhebung aufheben ×</button>}
          </div>
        </div>
        <div>
          <button type="button" class="hero-fact" style={{ marginTop: 16 }} onClick={() => openType(chart)}>
            <span><span class="k">Energietyp</span><span class="v" style={{ display: 'block' }}>{T.name}</span></span><span class="chev"><ChevronRight /></span>
          </button>
          <div class="grid3" style={{ marginTop: 10 }}>
            <button type="button" class="fact" onClick={() => openType(chart)}><span class="k"><Compass />Strategie</span><span class="v">{T.strategy.replace(/ \(.*\)/, '').replace(', dann informieren', ' + informieren')}</span></button>
            <button type="button" class="fact" onClick={() => openAuthority(chart)}><span class="k"><Zap />Autorität</span><span class="v">{A.name.split(' (')[0]}</span></button>
            <button type="button" class="fact" onClick={() => openProfile(chart)}><span class="k"><Users />Profil</span><span class="v num">{chart.profile}</span></button>
          </div>
          <div class="stats" aria-label="Statistik">
            <div><b class="num">{st.defined.length}</b><span>Zentren definiert</span></div>
            <div><b class="num">{st.channels.length}</b><span>{st.channels.length === 1 ? 'Kanal' : 'Kanäle'} definiert</span></div>
            <div><b class="num">{Object.keys(marks).length}</b><span>Tore aktiviert</span></div>
          </div>
          <Section title="Dein Chart in Worten">
            <ChartReading chart={chart} profile={profile} />
          </Section>
          <Section title="Einzelne Themen">
            <div class="list">
              <Row icon={<Layers />} title="Definition" sub={C.DEFINITIONS[chart.definition][0]} onClick={() => openDefinition(chart)} />
              <Row icon={<Target />} title="Inkarnationskreuz" sub={`${crossLabel(chart)} · ${chart.crossGates.slice(0, 2).join('/')} | ${chart.crossGates.slice(2).join('/')}`} onClick={() => openCross(chart)} />
              <Row icon={<CircleDot />} title="Signatur & Nicht-Selbst" sub={`${T.signature} / ${T.notSelf}`} onClick={() => openType(chart)} />
              <Row icon={<Grid3x3 />} title="Zentren" sub={`${chart.defined.length} definiert · ${9 - chart.defined.length} offen oder undefiniert`} onClick={lists.centers} />
              <Row icon={<GitCommitHorizontal />} title="Kanäle" sub={chart.channels.map((c) => c.key).join(' · ') || 'keine'} onClick={lists.channels} />
              <Row icon={<Hash />} title="Aktivierte Tore" sub={`${Object.keys(chart.gates).length} Tore`} onClick={lists.gates} />
              <Row icon={<Unlink />} title="Hängende Tore" sub={`${chart.hanging.length} Tore suchen Ergänzung`} onClick={lists.hanging} />
              <Row icon={<ArrowLeftRight />} title="Variablen" sub={(['digestion', 'environment', 'motivation', 'perspective'] as const).map((k) => chart.variables[k].dir).join(' ')} onClick={lists.variables} />
              <Row icon={<Clock />} title="Genauigkeit" sub={profile.noTime ? 'Geburtszeit unbekannt' : sens.length ? 'Einige Werte hängen an der genauen Uhrzeit' : 'Stabil bei ±15 Minuten'} onClick={lists.accuracy} />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
