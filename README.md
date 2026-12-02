# Human Design Chart

Bodygraph, Transite, Beziehungen und Wissen – als installierbare Web-App (PWA).
**Lokal, ohne Konto, ohne Tracking, ohne KI, ohne laufende Kosten.**

## Funktionen
- **Heute** – Tagesenergie (Sonnen-, Erd- und Mondtor), regelbasierter Impuls, persönliche Transite, nächste Torwechsel
- **Chart** – präziser SVG-Bodygraph (9 Zentren, 64 Tore, 36 Kanäle, Variablen-Pfeile), Gesamt/Design/Persönlichkeit, Zoom, Verschieben, Vollbild, PNG-Export, Detail-Sheets für Tore, Zentren, Kanäle, Planeten und Variablen
- **Transite** – Positionen zu jedem Zeitpunkt, Zeitreise, Overlay mit dem eigenen Chart, Mandala, Kanalaktivierungen, Torwechsel, Wochenübersicht
- **Beziehungen** – Composite, Kanal-Einordnung (elektromagnetisch, Begleitung, Dominanz, Kompromiss), Zentrenvergleich, Report als Text
- **Akademie** – 151 Artikel mit Volltextsuche, Kategorien, Merkliste, Lernfortschritt, Bezug zum eigenen Chart
- **Profile** – beliebig viele, Standard- und aktives Profil, Favoriten, Duplizieren, Datensicherung (Export/Import)
- **Einstellungen** – Dunkel/Hell/System, Cosmic- oder klassische Chart-Farben, Schriftgröße, Sternenhintergrund, reduzierte Animationen

## Berechnung
Geozentrische, scheinbare Positionen ([astronomy-engine](https://github.com/cosinekitty/astronomy), MIT), wahrer Mondknoten, Design-Zeitpunkt bei 88° Sonnenbogen, Tor 41 ab 302°. Historische Zeitzonen inkl. Sommerzeit-Lücken. Validiert gegen zwei Referenzcharts (alle 26 Aktivierungen inkl. Linien und Variablen) – siehe `tests/engine.test.ts`.

## Entwicklung
```bash
npm install
npm run dev        # Entwicklungsserver
npm run check      # Typen + Tests + Build
python3 tests/e2e/app_flow.py http://localhost:4173/   # Ablauftest (Playwright, nach `npm run preview`)
```

## Struktur
```
src/engine/     Human-Design-Engine (hd.ts), Zeitzonen (time.ts), Beziehungen (relations.ts)
src/data/       Wissensdatenbank (content.de.ts, academy.ts), Orte (cities.ts)
src/lib/        Persistenz/Migration (store.ts), Router, regelbasierte Auswertungen
src/ui/         Komponenten: Bodygraph, Mandala, Sheets, Formular, Detailansichten
src/pages/      Heute, Chart, Transite, Beziehungen, Mehr (Profile, Akademie, Einstellungen …)
src/styles/     Design-Tokens (tokens.css) und Komponenten (app.css)
```

## Deployment
GitHub Actions baut bei jedem Push auf `main` und veröffentlicht auf GitHub Pages (Einstellung *Pages → Source: GitHub Actions*).

Human Design ist ein spirituelles Selbstreflexionssystem und wissenschaftlich nicht belegt.
