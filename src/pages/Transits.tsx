import { useEffect, useMemo, useState } from 'preact/hooks';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Orbit } from 'lucide-preact';
import { activationsAt, nextGateChange, PLANETS, type Chart, type PlanetId } from '../engine/hd';
import * as C from '../data/content.de';
import { Bodygraph, marksFrom, usePalette } from '../ui/Bodygraph';
import { Mandala } from '../ui/Mandala';
import { Row, Section, Segmented } from '../ui/kit';
import { openCenter, openChannel, openGate } from '../ui/details';
import { personalTransit } from '../lib/analysis';
import { useStore } from '../lib/store';

const pad = (n: number) => String(n).padStart(2, '0');
const toInput = (d: Date) => ({ date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` });
type View = 'transit' | 'overlay' | 'mandala';

export function Transits({ chart, name }: { chart: Chart; name: string }) {
  const settings = useStore((s) => s.settings);
  const P = usePalette(settings.chartColors, document.documentElement.dataset.theme || 'dark');
  const [at, setAt] = useState(() => new Date());
  const [live, setLive] = useState(true);
  const [view, setView] = useState<View>('overlay');
  useEffect(() => { if (!live) return; const t = setInterval(() => setAt(new Date()), 60000); return () => clearInterval(t); }, [live]);
  const shift = (ms: number) => { setLive(false); setAt((d) => new Date(d.getTime() + ms)); };
  const transit = useMemo(() => activationsAt(at), [at.getTime()]);
  const pt = useMemo(() => personalTransit(chart, transit), [chart, transit]);
  const changes = useMemo(() => (['sun', 'moon', 'mercury', 'venus', 'mars'] as PlanetId[]).map((p) => ({ p, n: nextGateChange(p, at, p === 'moon' ? 3 : 60) })).filter((x) => x.n).sort((a, b) => a.n!.at.getTime() - b.n!.at.getTime()), [at.getTime()]);
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(at); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); const a = activationsAt(d); return { d, sun: a[0], moon: a[4] }; }), [at.toDateString()]);
  const marks = useMemo(() => marksFrom([
    ...(view === 'overlay' ? [{ mark: 'd' as const, gates: chart.des.map((a) => a.gate) }, { mark: 'p' as const, gates: chart.pers.map((a) => a.gate) }] : []),
    { mark: 't' as const, gates: transit.map((a) => a.gate) }]), [chart, transit, view]);
  const v = toInput(at);
  const setFrom = (date: string, time: string) => { const [y, mo, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number); if (!y || isNaN(h)) return; setLive(false); setAt(new Date(y, mo - 1, d, h, mi)); };

  return (
    <div class="page">
      <div class="split">
        <div class="sticky">
          <div class="card flat" style={{ padding: 12 }}>
            <div class="row2">
              <div class="field"><label for="tr-d">Datum</label><input id="tr-d" type="date" value={v.date} onChange={(e) => setFrom((e.target as HTMLInputElement).value, v.time)} /></div>
              <div class="field"><label for="tr-t">Uhrzeit</label><input id="tr-t" type="time" value={v.time} onChange={(e) => setFrom(v.date, (e.target as HTMLInputElement).value)} /></div>
            </div>
            <div class="toolbar" role="toolbar" aria-label="Zeitreise">
              <button class="iconbtn round" type="button" aria-label="Einen Tag zurück" onClick={() => shift(-864e5)}><ChevronsLeft /></button>
              <button class="iconbtn round" type="button" aria-label="Eine Stunde zurück" onClick={() => shift(-36e5)}><ChevronLeft /></button>
              <button class={`btn${live ? ' primary' : ''}`} type="button" onClick={() => { setLive(true); setAt(new Date()); }} aria-pressed={live}>Jetzt</button>
              <button class="iconbtn round" type="button" aria-label="Eine Stunde vor" onClick={() => shift(36e5)}><ChevronRight /></button>
              <button class="iconbtn round" type="button" aria-label="Einen Tag vor" onClick={() => shift(864e5)}><ChevronsRight /></button>
            </div>
          </div>
          <div style={{ marginTop: 12 }}><Segmented label="Ansicht" value={view} onChange={setView} options={[['overlay', 'Mit Chart'], ['transit', 'Nur Transit'], ['mandala', 'Mandala']]} /></div>
          <div style={{ maxWidth: view === 'mandala' ? 520 : 400, margin: '12px auto 0' }}>
            {view === 'mandala'
              ? <div class="mandala"><Mandala outer={transit} inner={{ p: chart.pers, d: chart.des }} palette={P} label="Mandala mit Transiten (außen) und deinem Chart (innen)" onGate={(g, a, ring) => openGate(chart, g, a ? { planet: a.planet, side: ring === 't' ? 't' : ring } : undefined)} /></div>
              : <div class={`bgwrap${P.classic ? ' classic' : ''}`}><Bodygraph marks={marks} palette={P} interactive zoomable label={`Transit-Bodygraph ${view === 'overlay' ? 'mit dem Chart von ' + (name || 'diesem Profil') : ''}`} onGate={(g) => openGate(chart, g)} onCenter={(c) => openCenter(chart, c)} onChannel={(k) => openChannel(chart, k)} /></div>}
          </div>
          <div class="legend">{view !== 'transit' && <><span><i class="dot p" />bewusst</span><span><i class="dot d" />unbewusst</span></>}<span><i class="dot t" />Transit</span></div>
        </div>
        <div>
          {view !== 'transit' && <Section title="Kanalaktivierungen">
            <div class="list">
              {pt.newChannels.length ? pt.newChannels.map((c) => <Row key={c.key} icon={<Orbit />} title={`${c.key} · ${C.CHANNELS[c.key][0]}`} sub={`${c.viaTransitOnly ? 'Ganz durch Transite' : 'Ergänzt dein Tor'} · ${c.by.join(', ')}`} onClick={() => openChannel(chart, c.key)} />)
                : <div class="row"><span class="t"><b>Keine neuen Kanäle</b><small>Zu diesem Zeitpunkt vervollständigen Transite keinen deiner Kanäle.</small></span></div>}
            </div>
          </Section>}
          <Section title="Planeten">
            <div class="list">
              {transit.map((a) => { const pl = PLANETS.find((x) => x.id === a.planet)!; return <Row key={a.planet} icon={<span class="sym" style={{ fontSize: 17 }}>{pl.glyph}{'︎'}</span>} title={<><span class="num">{a.gate}.{a.line}</span> · {C.GATES[a.gate][0]}</>} sub={pl.name + (chart.gates[a.gate] ? ' · trifft dein Tor' : '')} onClick={() => openGate(chart, a.gate, { planet: a.planet, side: 't' })} />; })}
            </div>
          </Section>
          <Section title="Torwechsel">
            <div class="list">{changes.map(({ p, n }) => { const pl = PLANETS.find((x) => x.id === p)!; return <Row key={p} icon={<span class="sym">{pl.glyph}{'︎'}</span>} title={`${pl.name} → Tor ${n!.gate}`} sub={`${n!.at.toLocaleString('de-AT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${C.GATES[n!.gate][0]}`} onClick={() => { setLive(false); setAt(new Date(n!.at.getTime() + 60000)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />; })}</div>
          </Section>
          <Section title="Woche">
            <div class="list">{week.map((w) => <Row key={w.d.toDateString()} title={w.d.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'short' })} sub={`Sonne ${w.sun.gate}.${w.sun.line} ${C.GATES[w.sun.gate][0]} · Mond ${w.moon.gate}`} onClick={() => { setLive(false); setAt(w.d); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />)}</div>
          </Section>
          <p class="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 16 }}>Alle Positionen werden lokal astronomisch berechnet (geozentrisch, scheinbar; wahrer Mondknoten). Zeiten in deiner Gerätezeitzone.</p>
        </div>
      </div>
    </div>
  );
}
