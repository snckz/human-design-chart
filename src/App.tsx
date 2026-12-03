import { useEffect, useMemo, useState } from 'preact/hooks';
import { Home, Triangle, Orbit, Heart, LayoutGrid, ChevronLeft, UserRound, Check, UserPlus } from 'lucide-preact';
import { go, TAB_OF, useRoute, type Route } from './lib/router';
import { chartFor, getState, isStorageOk, setActive, useStore } from './lib/store';
import { Row, SheetHost, ToastHost, sheet } from './ui/kit';
import { Logo } from './ui/Logo';
import { Today } from './pages/Today';
import { ChartPage, birthLine } from './pages/ChartPage';
import { Transits } from './pages/Transits';
import { Relations } from './pages/Relations';
import { About, Academy, More, Privacy, Profiles, SettingsPage, openNewProfile, relevantArticles } from './pages/More';
import { Onboarding } from './pages/Onboarding';
import * as C from './data/content.de';

const NAV: { id: Route; label: string; Icon: typeof Home }[] = [
  { id: 'heute', label: 'Heute', Icon: Home }, { id: 'chart', label: 'Chart', Icon: Triangle }, { id: 'transite', label: 'Transite', Icon: Orbit },
  { id: 'beziehungen', label: 'Beziehungen', Icon: Heart }, { id: 'mehr', label: 'Mehr', Icon: LayoutGrid },
];
const TITLES: Record<Route, string> = { heute: 'Heute', chart: 'Chart', transite: 'Transite', beziehungen: 'Beziehungen', mehr: 'Mehr', profile: 'Meine Profile', akademie: 'Akademie', einstellungen: 'Einstellungen', datenschutz: 'Datenschutz', ueber: 'Über die App' };

function openSwitcher() {
  sheet.open({ title: 'Profil wechseln', key: 'switch', body: () => <Switcher /> });
}
function Switcher() {
  const { profiles, activeId } = useStore((s) => s);
  return (
    <div>
      <div class="list">{profiles.map((p) => { const { chart } = chartFor(p); return <Row key={p.id} icon={<span style={{ fontWeight: 600 }}>{(p.name || '?').charAt(0).toUpperCase()}</span>} title={p.name || 'Ohne Namen'} sub={`${C.TYPES[chart.type].name} · ${chart.profile} · ${birthLine(p)}`} end={p.id === activeId ? <Check aria-label="aktiv" /> : null} onClick={() => { setActive(p.id); sheet.close(); }} />; })}</div>
      <button class="btn block" type="button" style={{ marginTop: 14 }} onClick={() => { sheet.close(); setTimeout(openNewProfile, 400); }}><UserPlus />Neues Profil</button>
    </div>
  );
}

export function App() {
  const { route, param } = useRoute();
  const state = useStore((s) => s);
  const active = state.profiles.find((p) => p.id === state.activeId) ?? state.profiles[0];
  const calc = useMemo(() => (active ? chartFor(active) : null), [active]);
  const relevant = useMemo(() => (calc ? relevantArticles(calc.chart) : new Set<string>()), [calc]);
  const [sys, setSys] = useState(() => matchMedia('(prefers-color-scheme: light)').matches);
  useEffect(() => { const m = matchMedia('(prefers-color-scheme: light)'); const f = () => setSys(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const theme = state.settings.theme === 'system' ? (sys ? 'light' : 'dark') : state.settings.theme;
  useEffect(() => {
    const r = document.documentElement; r.dataset.theme = theme; r.dataset.text = state.settings.textSize;
    r.classList.toggle('reduce-motion', state.settings.reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F6F2EA' : '#080D1C');
  }, [theme, state.settings.textSize, state.settings.reduceMotion]);
  // Beim Start das Standardprofil öffnen
  useEffect(() => { const s = getState(); if (s.defaultId && s.profiles.some((p) => p.id === s.defaultId)) setActive(s.defaultId); }, []);

  if (!active || !calc) return <><div class="sky stars" /><Onboarding /><SheetHost /><ToastHost /></>;
  const tab = TAB_OF[route], sub = tab !== route;
  const page = (() => {
    switch (route) {
      case 'heute': return <Today profile={active} chart={calc.chart} />;
      case 'chart': return <ChartPage profile={active} chart={calc.chart} note={calc.note} />;
      case 'transite': return <Transits chart={calc.chart} name={active.name} />;
      case 'beziehungen': return <Relations activeId={active.id} key={active.id} />;
      case 'profile': return <Profiles param={param} />;
      case 'akademie': return <Academy param={param} relevant={relevant} />;
      case 'einstellungen': return <SettingsPage />;
      case 'datenschutz': return <Privacy />;
      case 'ueber': return <About />;
      default: return <More />;
    }
  })();
  return (
    <>
      <div class={`sky${state.settings.stars ? ' stars' : ''}`} aria-hidden="true" />
      <div class="shell">
        <nav class="sidebar" aria-label="Hauptnavigation (Seitenleiste)">
          <div class="brand"><Logo size={30} />Human Design Chart</div>
          {NAV.map(({ id, label, Icon }) => <a key={id} href={'#' + id} aria-current={tab === id ? 'page' : undefined}><Icon />{label}</a>)}
          <div class="sep" />
          <a href="#profile" aria-current={route === 'profile' ? 'page' : undefined}><UserRound />Profile</a>
          <div class="foot">{active.name || 'Aktives Profil'} · {C.TYPES[calc.chart.type].name}</div>
        </nav>
        <div class="main">
          <header class="header">
            {sub ? <button class="iconbtn" type="button" aria-label="Zurück" onClick={() => go('mehr')}><ChevronLeft /></button> : <span class="brandless"><Logo size={26} /></span>}
            <h1><span class="t-mob">{route === 'heute' || route === 'chart' ? 'Human Design Chart' : TITLES[route]}</span><span class="t-desk">{TITLES[route]}</span><span class="sub">{route === 'chart' ? `${active.name || 'Ohne Namen'} · ${birthLine(active)}` : route === 'heute' ? '' : ''}</span></h1>
            <button class="iconbtn" type="button" aria-label={`Profil wechseln (aktiv: ${active.name || 'Ohne Namen'})`} onClick={openSwitcher}><UserRound /></button>
          </header>
          <main class="content" id="main" key={route}>
            {!isStorageOk() && <p class="note warn" style={{ marginTop: 12 }}>Speichern ist auf diesem Gerät blockiert (z. B. privater Modus). Änderungen gehen beim Schließen verloren.</p>}
            {page}
          </main>
        </div>
      </div>
      <nav class="tabbar" aria-label="Hauptnavigation">
        {NAV.map(({ id, label, Icon }) => <a key={id} href={'#' + id} aria-current={tab === id ? 'page' : undefined}><Icon />{label}</a>)}
      </nav>
      <SheetHost />
      <ToastHost />
    </>
  );
}
