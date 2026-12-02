# Human Design Chart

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
