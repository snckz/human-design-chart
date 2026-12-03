/** Minimaler Hash-Router: #tab oder #tab/param (z. B. #akademie/tor-16). */
import { useEffect, useState } from 'preact/hooks';

export type Tab = 'heute' | 'chart' | 'transite' | 'beziehungen' | 'mehr';
export type Route = Tab | 'profile' | 'akademie' | 'journal' | 'meditation' | 'reports' | 'dreid' | 'favoriten' | 'einstellungen' | 'datenschutz' | 'ueber';
const SUB: Route[] = ['profile', 'akademie', 'journal', 'meditation', 'reports', 'dreid', 'favoriten', 'einstellungen', 'datenschutz', 'ueber'];
const ROUTES: Route[] = ['heute', 'chart', 'transite', 'beziehungen', 'mehr', ...SUB];
export const TAB_OF = Object.fromEntries(ROUTES.map((r) => [r, (SUB.includes(r) ? 'mehr' : r) as Tab])) as Record<Route, Tab>;

function parse(): { route: Route; param: string } {
  let h = '';
  try { h = decodeURIComponent(location.hash.slice(1)); } catch { h = ''; }
  const [r, ...rest] = h.split('/');
  return { route: (ROUTES as string[]).includes(r) ? (r as Route) : 'heute', param: rest.join('/') };
}
import { isIos } from './tabSwipe';
export const TABS: Tab[] = ['heute', 'chart', 'transite', 'beziehungen', 'mehr'];
export const isTab = (r: Route): r is Tab => (TABS as Route[]).includes(r);

/**
 * Seite wechseln. iPhone/iPad: ohne neuen Verlaufseintrag (wie im Beyblade X Planer) – sonst blättert iOS bei einem
 * Wisch vom Bildschirmrand selbst durch den Verlauf und schiebt Standbilder übereinander; so gehört der Wisch der App.
 */
export function go(route: Route, param = '') {
  const h = '#' + route + (param ? '/' + encodeURIComponent(param) : '');
  if (location.hash === h) { window.dispatchEvent(new HashChangeEvent('hashchange')); return; }
  if (isIos()) { history.replaceState(history.state, '', location.pathname + location.search + h); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else location.hash = h;
}
/** Interne Links (#…) über `go` leiten – damit gilt die Verlaufsregel auch für Leiste und Verknüpfungen. */
export function routeLinks() {
  const f = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a || a.target) return;
    e.preventDefault();
    let h = ''; try { h = decodeURIComponent(a.getAttribute('href')!.slice(1)); } catch { /* ungültig */ }
    const [r, ...rest] = h.split('/');
    go((ROUTES as string[]).includes(r) ? (r as Route) : 'heute', rest.join('/'));
  };
  document.addEventListener('click', f);
  return () => document.removeEventListener('click', f);
}
export function useRoute() {
  const [r, setR] = useState(parse);
  useEffect(() => { const f = () => { setR(parse()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return r;
}
