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
export function go(route: Route, param = '') {
  const h = '#' + route + (param ? '/' + encodeURIComponent(param) : '');
  if (location.hash !== h) location.hash = h; else window.dispatchEvent(new HashChangeEvent('hashchange'));
}
export function useRoute() {
  const [r, setR] = useState(parse);
  useEffect(() => { const f = () => { setR(parse()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return r;
}
