/** Minimaler Hash-Router: #tab oder #tab/param (z. B. #akademie/tor-16). */
import { useEffect, useState } from 'preact/hooks';

export type Route = 'heute' | 'chart' | 'transite' | 'beziehungen' | 'mehr' | 'profile' | 'akademie' | 'einstellungen' | 'datenschutz' | 'ueber';
const ROUTES: Route[] = ['heute', 'chart', 'transite', 'beziehungen', 'mehr', 'profile', 'akademie', 'einstellungen', 'datenschutz', 'ueber'];
export const TAB_OF: Record<Route, Route> = { heute: 'heute', chart: 'chart', transite: 'transite', beziehungen: 'beziehungen', mehr: 'mehr', profile: 'mehr', akademie: 'mehr', einstellungen: 'mehr', datenschutz: 'mehr', ueber: 'mehr' };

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
