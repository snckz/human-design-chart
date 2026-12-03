import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Home, Triangle, Orbit, Heart, LayoutGrid, ChevronLeft, UserRound, Check, UserPlus, NotebookPen, Wind } from 'lucide-preact';
import { go, isTab, routeLinks, TAB_OF, TABS, useRoute, type Route, type Tab } from './lib/router';
import { TabPager } from './ui/TabPager';
import { attachEdgeBack, slideBack, type EdgeLayers } from './lib/edgeBack';
import { chartFor, getState, setActive, storageProblem, useStore } from './lib/store';
import { Row, SheetHost, ToastHost, sheet } from './ui/kit';
import { Logo } from './ui/Logo';
import { Today } from './pages/Today';
import { ChartPage, birthLine } from './pages/ChartPage';
import { Transits } from './pages/Transits';
import { Relations } from './pages/Relations';
import { About, Academy, More, Privacy, Profiles, SettingsPage, openNewProfile, relevantArticles } from './pages/More';
import { Journal } from './pages/Journal';
import { Meditation } from './pages/Meditation';
import { Reports } from './pages/Reports';
import { ThreeD } from './pages/ThreeD';
import { Favorites } from './pages/Favorites';
import { Avatar } from './ui/Avatar';
import { setLocale, t, type MsgKey } from './i18n';
import { Onboarding } from './pages/Onboarding';
import * as C from './data/content.de';

const NAV: { id: Route; Icon: typeof Home }[] = [
  { id: 'heute', Icon: Home }, { id: 'chart', Icon: Triangle }, { id: 'transite', Icon: Orbit }, { id: 'beziehungen', Icon: Heart }, { id: 'mehr', Icon: LayoutGrid },
];
const title = (r: Route) => t((TAB_OF[r] === r ? 'nav.' + r : 'title.' + r) as MsgKey);
const SUBS: Partial<Record<Route, MsgKey>> = {
  chart: 'sub.chart', transite: 'sub.transite', beziehungen: 'sub.beziehungen', mehr: 'sub.mehr', profile: 'more.profiles.sub', akademie: 'more.academy.sub',
  journal: 'more.journal.sub', meditation: 'more.meditation.sub', reports: 'more.reports.sub', dreid: 'more.dreid.sub', favoriten: 'more.favorites.sub',
  einstellungen: 'sub.einstellungen', datenschutz: 'sub.datenschutz', ueber: 'sub.ueber',
};
/** Großer Seitentitel am Seitenanfang (wie im Beyblade X Planer) – scrollt und wischt mit der Seite. */
function PageHead({ route, sub }: { route: Route; sub?: string }) {
  if (route === 'heute') return null; // „Heute“ begrüßt selbst
  return <div class="page-head"><h1>{title(route)}</h1>{(sub ?? (SUBS[route] ? t(SUBS[route]!) : '')) && <p>{sub ?? t(SUBS[route]!)}</p>}</div>;
}

function openSwitcher() {
  sheet.open({ title: t('common.switchProfile'), key: 'switch', body: () => <Switcher /> });
}
function Switcher() {
  const { profiles, activeId } = useStore((s) => s);
  return (
    <div>
      <div class="list">{profiles.map((p) => { const { chart } = chartFor(p); return <Row key={p.id} icon={<Avatar name={p.name} src={p.avatar} size={34} />} title={p.name || t('common.noName')} sub={`${C.TYPES[chart.type].name} · ${chart.profile} · ${birthLine(p)}`} end={p.id === activeId ? <Check aria-label="aktiv" /> : null} onClick={() => { setActive(p.id); sheet.close(); }} />; })}</div>
      <button class="btn block" type="button" style={{ marginTop: 14 }} onClick={() => { sheet.close(); setTimeout(openNewProfile, 400); }}><UserPlus />{t('common.newProfile')}</button>
    </div>
  );
}

export function App() {
  const { route, param } = useRoute();
  useEffect(routeLinks, []);
  const [preview, setPreview] = useState<Tab | null>(null);
  const state = useStore((s) => s);
  const active = state.profiles.find((p) => p.id === state.activeId) ?? state.profiles[0];
  const calc = useMemo(() => (active ? chartFor(active) : null), [active]);
  const relevant = useMemo(() => (calc ? relevantArticles(calc.chart) : new Set<string>()), [calc]);
  // Zurückwischen vom linken Rand (Unterseiten → Mehr), wie im Beyblade X Planer
  const mainRef = useRef<HTMLDivElement>(null);
  const subRef = useRef(false);
  subRef.current = TAB_OF[route] !== route;
  const layers = (): EdgeLayers | null => {
    const m = mainRef.current, page = m?.querySelector<HTMLElement>('.edge-stack > main.content'), under = m?.querySelector<HTMLElement>('.edge-under');
    if (!page || !under) return null;
    under.classList.add('is-peek');
    return { page, under };
  };
  const unpeek = () => mainRef.current?.querySelector('.edge-under')?.classList.remove('is-peek');
  useEffect(() => {
    const m = mainRef.current; if (!m) return;
    return attachEdgeBack(m, {
      canBack: () => subRef.current && !document.querySelector('.sheet') && document.documentElement.style.overflow !== 'hidden',
      start: layers,
      back: () => { go('mehr'); requestAnimationFrame(unpeek); },
      cancel: unpeek,
    });
  }, [!!active]);
  const back = () => void slideBack(async () => { const l = layers(); await new Promise((r) => requestAnimationFrame(r)); return l; }, () => { go('mehr'); requestAnimationFrame(unpeek); });
  const [sys, setSys] = useState(() => matchMedia('(prefers-color-scheme: light)').matches);
  useEffect(() => { const m = matchMedia('(prefers-color-scheme: light)'); const f = () => setSys(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  setLocale(state.settings.locale);
  const theme = state.settings.theme === 'system' ? (sys ? 'light' : 'dark') : state.settings.theme;
  useEffect(() => {
    const r = document.documentElement; r.dataset.theme = theme; r.dataset.text = state.settings.textSize;
    r.classList.toggle('reduce-motion', state.settings.reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F6F2EA' : '#060A16');
  }, [theme, state.settings.textSize, state.settings.reduceMotion]);
  // Beim Start das Standardprofil öffnen
  useEffect(() => { const s = getState(); if (s.defaultId && s.profiles.some((p) => p.id === s.defaultId)) setActive(s.defaultId); }, []);

  if (!active || !calc) return <><div class="sky stars" /><Onboarding /><SheetHost /><ToastHost /></>;
  const tab = TAB_OF[route], sub = tab !== route;
  const shownTab = preview ?? tab;
  const renderTab = (r: Tab) => <><PageHead route={r} sub={r === 'chart' ? `${active.name || t('common.noName')} · ${birthLine(active)}` : undefined} />{renderTabBody(r)}</>;
  const renderTabBody = (r: Tab) => {
    switch (r) {
      case 'heute': return <Today profile={active} chart={calc.chart} />;
      case 'chart': return <ChartPage profile={active} chart={calc.chart} note={calc.note} />;
      case 'transite': return <Transits chart={calc.chart} name={active.name} />;
      case 'beziehungen': return <Relations activeId={active.id} key={active.id} />;
      default: return <More />;
    }
  };
  const page = isTab(route) ? <TabPager tabs={TABS} current={route} render={renderTab} onChange={(next) => go(next)} onPreview={setPreview} swipeArea=".main" /> : (() => {
    switch (route) {
      case 'profile': return <Profiles param={param} />;
      case 'akademie': return <Academy param={param} relevant={relevant} />;
      case 'journal': return <Journal profile={active} chart={calc.chart} param={param} />;
      case 'meditation': return <Meditation chart={calc.chart} param={param} />;
      case 'reports': return <Reports activeId={active.id} />;
      case 'dreid': return <ThreeD profile={active} chart={calc.chart} />;
      case 'favoriten': return <Favorites relevant={relevant} />;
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
        <nav class="sidebar" aria-label={t('nav.sidebar')}>
          <div class="brand"><Logo size={30} />{t('app.name')}</div>
          {NAV.map(({ id, Icon }) => <a key={id} href={'#' + id} aria-current={tab === id ? 'page' : undefined}><Icon />{title(id)}</a>)}
          <div class="sep" />
          <a href="#profile" aria-current={route === 'profile' ? 'page' : undefined}><UserRound />{t('title.profile')}</a>
          <a href="#journal" aria-current={route === 'journal' ? 'page' : undefined}><NotebookPen />{t('title.journal')}</a>
          <a href="#meditation" aria-current={route === 'meditation' ? 'page' : undefined}><Wind />{t('title.meditation')}</a>
          <div class="foot">{active.name || 'Aktives Profil'} · {C.TYPES[calc.chart.type].name}</div>
        </nav>
        <div class="main" ref={mainRef}>
          <header class="header">
            {sub
              ? <button class="backlink" type="button" aria-label={`${t('common.back')}: ${title('mehr')}`} onClick={back}><ChevronLeft /><span>{title('mehr')}</span></button>
              : <a class="wordmark" href="#heute" aria-label={t('app.name')}><Logo size={24} /><span>{t('brand.word')}</span></a>}
            <span class="header-title" aria-hidden="true" />
            <button class="iconbtn" type="button" aria-label={t('common.switchProfileAria', { name: active.name || t('common.noName') })} onClick={openSwitcher}>{active.avatar ? <Avatar name={active.name} src={active.avatar} size={30} /> : <UserRound />}</button>
          </header>
          <div class="edge-stack">
          {sub && <div class="edge-under content" aria-hidden="true" inert><More /></div>}
          <main class="content" id="main" key={isTab(route) ? 'tabs' : route}>
            {storageProblem() !== 'ok' && <p class="note warn" role="alert" style={{ marginTop: 12 }}>{t(storageProblem() === 'full' ? 'storage.full' : 'storage.blocked')}</p>}
            {!isTab(route) && <PageHead route={route} />}
            {page}
          </main>
          </div>
        </div>
      </div>
      <nav class="tabbar" aria-label={t('nav.main')}>
        {NAV.map(({ id, Icon }) => <a key={id} href={'#' + id} aria-current={shownTab === id ? 'page' : undefined}><Icon />{title(id)}</a>)}
      </nav>
      <SheetHost />
      <ToastHost />
    </>
  );
}
