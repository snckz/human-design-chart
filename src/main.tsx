import './lib/stylePx';
import './lib/noPageZoom';
import { render } from 'preact';
import '@fontsource-variable/inter';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/glass.css';
import { App } from './App';

// Dezenter, statischer Sternenhimmel (deterministisch, keine Daueranimation)
{
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let dots = '';
  for (let i = 0; i < 70; i++) dots += `<circle cx="${(rnd() * 420).toFixed(1)}" cy="${(rnd() * 420).toFixed(1)}" r="${(rnd() < 0.85 ? 0.5 : 0.9).toFixed(1)}" fill="white" opacity="${(0.25 + rnd() * 0.55).toFixed(2)}"/>`;
  document.documentElement.style.setProperty('--stars', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='420' height='420'>${dots}</svg>`)}")`);
}

render(<App />, document.getElementById('app')!);

// Startbildschirm ausblenden, sobald die App steht
const splash = document.getElementById('splash');
if (splash) { const t = Math.max(0, 1100 - performance.now()); setTimeout(() => { splash.classList.add('out'); setTimeout(() => splash.remove(), 500); }, t); }

if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}
