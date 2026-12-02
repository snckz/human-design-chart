import pathlib, json, subprocess, hashlib
d=pathlib.Path('/home/claude/hdapp'); out=pathlib.Path('/home/claude/hd-pages')
subprocess.run(['python3',str(d/'assemble.py')],check=True,capture_output=True,cwd=d)
subprocess.run(['python3',str(d/'build.py')],check=True,capture_output=True,cwd=d)
s=(d/'dist/index.html').read_text()
head='''<meta name="theme-color" content="#06171a">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Human Design Chart">
<meta name="description" content="Human Design Chart berechnen – mit Bodygraph, Mandala und verständlicher Auswertung.">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-startup-image" href="splash/splash-1320x2868.png" media="(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-1206x2622.png" media="(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-1290x2796.png" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-1179x2556.png" media="(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-1284x2778.png" media="(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-1170x2532.png" media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-1125x2436.png" media="(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-828x1792.png" media="(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-750x1334.png" media="(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)">
<link rel="apple-touch-startup-image" href="splash/splash-1242x2688.png" media="(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
'''
s=s.replace('<meta name="color-scheme" content="dark">','<meta name="color-scheme" content="dark">\n'+head,1)
assert 'apple-touch-icon' in s
sw='''<script>if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}</script>
</body>'''
s=s.replace('</body>',sw,1)
(out/'index.html').write_text(s)
ver=hashlib.sha1(s.encode()).hexdigest()[:10]
(out/'manifest.webmanifest').write_text(json.dumps({
 "name":"Human Design Chart","short_name":"Human Design Chart","lang":"de","start_url":"./","scope":"./","display":"standalone",
 "background_color":"#06171a","theme_color":"#06171a","description":"Human Design Chart berechnen und verstehen.",
 "icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},
          {"src":"icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]},ensure_ascii=False,indent=2))
(out/'sw.js').write_text('''// Offline-Cache für Human Design Chart
const CACHE = 'hd-%s';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') { // App-Seite: Netz zuerst (Updates), offline aus dem Cache
    e.respondWith(fetch(req).then((r) => { if (r.ok && (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html'))) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', cp)); } return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  if (url.origin === location.origin || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; })));
  }
});
''' % ver)
(out/'.nojekyll').write_text('')
(out/'README.md').write_text('''# Human Design Chart

Web-App zum Berechnen und Verstehen des eigenen Human-Design-Charts – animierter Bodygraph, Mandala-Ansicht, Kurz- und Detailauswertung (deutsch).

**Live:** über GitHub Pages dieses Repositorys.

## Auf dem iPhone installieren
1. Seite in **Safari** öffnen.
2. Teilen-Symbol → **„Zum Home-Bildschirm“**.
3. Die App startet danach im Vollbild und funktioniert auch offline.

## Technik
- Eine einzige `index.html` ohne Build-Schritt; Berechnung komplett im Browser.
- Planetenpositionen: [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT), wahrer Mondknoten, Design-Zeitpunkt bei 88° Sonnenbogen.
- Validiert gegen zwei Referenz-Charts (alle 26 Aktivierungen inkl. Linien exakt).
- `sw.js` cacht die App für die Offline-Nutzung; `manifest.webmanifest` + Icons für den Home-Bildschirm.
- Gespeicherte Charts bleiben nur im Browser (localStorage), es werden keine Daten übertragen.

Human Design ist ein spirituelles Selbsterkenntnis-System und wissenschaftlich nicht belegt.
''')
print('ok', ver, len(s))
