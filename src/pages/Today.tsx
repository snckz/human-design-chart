import { useEffect, useMemo, useState } from 'preact/hooks';
import { Orbit, Heart, BookOpen, ArrowRight, NotebookPen, Wind } from 'lucide-preact';
import { activationsAt, nextGateChange, type Chart } from '../engine/hd';
import * as C from '../data/content.de';
import { Bodygraph, marksFrom, usePalette } from '../ui/Bodygraph';
import { Row, Section } from '../ui/kit';
import { openAuthority, openChannel, openGate, openProfile, openType } from '../ui/details';
import { dailyImpulse, greeting, personalTransit } from '../lib/analysis';
import { go } from '../lib/router';
import { useStore, type Profile } from '../lib/store';
import { belongsTo } from './Journal';

const fmtDay = new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtWhen = (d: Date) => { const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); const t = d.toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' }); return days === 0 ? `heute, ${t}` : days === 1 ? `morgen, ${t}` : `${d.toLocaleDateString('de-AT', { weekday: 'short', day: 'numeric', month: 'short' })}, ${t}`; };

export function Today({ profile, chart }: { profile: Profile; chart: Chart }) {
  const settings = useStore((s) => s.settings);
  const P = usePalette(settings.chartColors, document.documentElement.dataset.theme || 'dark');
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  const transit = useMemo(() => activationsAt(now), [Math.floor(now.getTime() / 600000)]);
  const sun = transit[0], earth = transit[1], moon = transit[4];
  const pt = useMemo(() => personalTransit(chart, transit), [chart, transit]);
  const imp = dailyImpulse(chart, sun.gate, now);
  const next = useMemo(() => ({ sun: nextGateChange('sun', now), moon: nextGateChange('moon', now, 3) }), [Math.floor(now.getTime() / 600000)]);
  const marks = useMemo(() => marksFrom([{ mark: 'd', gates: chart.des.map((a) => a.gate) }, { mark: 'p', gates: chart.pers.map((a) => a.gate) }, { mark: 't', gates: transit.map((a) => a.gate) }]), [chart, transit]);
  const T = C.TYPES[chart.type];
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const todayEntry = useStore((s) => s.journal.some((e) => e.day === todayKey && belongsTo(e, profile.id, s.profiles.length)));

  return (
    <div class="page">
      <p class="greet">{greeting(now)}{profile.name ? `, ${profile.name}` : ''}</p>
      <p class="text2" style={{ marginBottom: 20 }}>{fmtDay.format(now)}</p>

      <div class="split">
        <div>
          <button type="button" class="card link hero" onClick={() => openGate(chart, sun.gate, { planet: 'sun', side: 't' })} aria-label={`Tagesenergie: Sonne in Tor ${sun.gate}`}>
            <span class="gatebadge num">{sun.gate}</span>
            <span style={{ flex: 1 }}>
              <span class="eyebrow">Tagesenergie · Sonne {sun.gate}.{sun.line}</span>
              <h3 style={{ marginTop: 4 }}>{C.GATES[sun.gate][0]}</h3>
              <span class="text2" style={{ fontSize: 'var(--fs-sm)' }}>Erde {earth.gate} · {C.GATES[earth.gate][0]} &nbsp;·&nbsp; Mond {moon.gate} · {C.GATES[moon.gate][0]}</span>
            </span>
          </button>

          <div class="card">
            <span class="eyebrow">Impuls für heute</span>
            {imp.lines.map((l, i) => <p key={i} style={{ marginTop: i ? 0 : 8 }} class={i ? 'text2' : ''}>{l}</p>)}
            <p class="quote">„{imp.question}“</p>
          </div>

          <Section title="Für dich heute">
            <div class="list">
              {pt.newChannels.length === 0 && pt.echoes.length === 0 && <div class="row"><span class="t"><b>Ruhiger Tag</b><small>Heute vervollständigen keine Transite einen deiner Kanäle.</small></span></div>}
              {pt.newChannels.map((c) => <Row key={c.key} icon={<Orbit />} title={`Kanal ${c.key} · ${C.CHANNELS[c.key][0]}`} sub={`${c.viaTransitOnly ? 'Ganz durch Transite' : 'Ergänzt dein hängendes Tor'} · ${c.by.join(', ')}`} onClick={() => openChannel(chart, c.key)} />)}
              {pt.echoes.slice(0, 4).map((a) => <Row key={'e' + a.planet} icon={<span class="num" style={{ fontWeight: 600 }}>{a.gate}</span>} title={`${C.GATES[a.gate][0]} wird verstärkt`} sub={`Transit-${planetLabel(a.planet)} trifft dein Tor ${a.gate}`} onClick={() => openGate(chart, a.gate, { planet: a.planet, side: 't' })} />)}
            </div>
          </Section>

          <Section title="Als Nächstes">
            <div class="list">
              {next.sun && <Row icon={<span class="sym">☉︎</span>} title={`Sonne wechselt in Tor ${next.sun.gate}`} sub={`${fmtWhen(next.sun.at)} · ${C.GATES[next.sun.gate][0]}`} onClick={() => go('transite')} />}
              {next.moon && <Row icon={<span class="sym">☽︎</span>} title={`Mond wechselt in Tor ${next.moon.gate}`} sub={`${fmtWhen(next.moon.at)} · ${C.GATES[next.moon.gate][0]}`} onClick={() => go('transite')} />}
            </div>
          </Section>
        </div>

        <div>
          <div class="card">
            <div class="mini">
              <button type="button" class="bgwrap" style={{ border: 0, padding: 0, background: P.bg || 'transparent', cursor: 'pointer' }} onClick={() => go('chart')} aria-label="Zum Chart">
                <Bodygraph marks={marks} palette={P} label="Kompakte Vorschau: dein Chart mit heutigen Transiten" />
              </button>
              <div>
                <span class="eyebrow">{profile.name || 'Aktives Profil'}</span>
                <h3 style={{ margin: '4px 0 8px' }}>{T.name}</h3>
                <div class="legend" style={{ justifyContent: 'flex-start', marginTop: 0 }}><span><i class="dot p" />bewusst</span><span><i class="dot d" />unbewusst</span><span><i class="dot t" />Transit heute</span></div>
              </div>
            </div>
          </div>
          <div class="grid2" style={{ marginTop: 12 }}>
            <button type="button" class="fact" onClick={() => openType(chart)}><span class="k">Strategie</span><span class="v">{T.strategy}</span></button>
            <button type="button" class="fact" onClick={() => openAuthority(chart)}><span class="k">Autorität</span><span class="v">{C.AUTHORITIES[chart.authority].name}</span></button>
            <button type="button" class="fact" onClick={() => openProfile(chart)}><span class="k">Profil</span><span class="v num">{chart.profile}</span></button>
            <button type="button" class="fact" onClick={() => openType(chart)}><span class="k">Signatur</span><span class="v">{T.signature}</span></button>
          </div>
          <Section title="Schnellzugriff">
            <div class="list">
              <Row icon={<NotebookPen />} title={todayEntry ? 'Journal' : 'Heute notieren'} sub={todayEntry ? 'Eintrag für heute vorhanden' : 'Mit Impuls und Tagesenergie'} onClick={() => go('journal', todayEntry ? '' : 'neu')} />
              <Row icon={<Wind />} title="Meditation" sub={`Tagestor ${sun.gate}, Typ und Autorität`} onClick={() => go('meditation')} />
              <Row icon={<Orbit />} title="Transite" sub="Planeten jetzt und Zeitreise" onClick={() => go('transite')} />
              <Row icon={<Heart />} title="Beziehungen" sub="Zwei Charts vergleichen" onClick={() => go('beziehungen')} />
              <Row icon={<BookOpen />} title="Akademie" sub="Grundlagen, Tore, Kanäle" onClick={() => go('akademie')} />
              <Row icon={<ArrowRight />} title="Dein vollständiges Chart" sub="Bodygraph und Auswertung" onClick={() => go('chart')} />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
const PL: Record<string, string> = { sun: 'Sonne', earth: 'Erde', nnode: 'Nordknoten', snode: 'Südknoten', moon: 'Mond', mercury: 'Merkur', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptun', pluto: 'Pluto' };
const planetLabel = (id: string) => PL[id] ?? id;
