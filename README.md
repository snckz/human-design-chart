# Human Design Chart

Bodygraph, Transite, Beziehungen und Wissen – als installierbare Web-App (PWA).
**Lokal, ohne Konto, ohne Tracking, ohne KI, ohne laufende Kosten.**

## Funktionen
- **Heute** – Tagesenergie (Sonnen-, Erd- und Mondtor), regelbasierter Impuls, persönliche Transite, nächste Torwechsel
- **Chart** – präziser SVG-Bodygraph (9 Zentren, 64 Tore, 36 Kanäle, Variablen-Pfeile), Gesamt/Design/Persönlichkeit, Zoom, Verschieben, Vollbild, PNG-Export, Detail-Sheets für Tore, Zentren, Kanäle, Planeten und Variablen
- **Transite** – Positionen zu jedem Zeitpunkt, Zeitreise, Overlay mit dem eigenen Chart, Mandala, Kanalaktivierungen, Torwechsel, Wochenübersicht
- **Beziehungen** – Composite, Kanal-Einordnung (elektromagnetisch, Begleitung, Dominanz, Kompromiss), Zentrenvergleich, Report als Text
- **Akademie** – 151 Artikel mit Volltextsuche, Kategorien, Merkliste, Lernfortschritt, Bezug zum eigenen Chart
- **Profile** – beliebig viele, Gruppen, Profilbilder (lokal verkleinert), Standard- und aktives Profil, Favoriten, Duplizieren
- **Geburtsort weltweit** – ~28 000 Orte (GeoNames) mit Zeitzone, offline nach dem ersten Laden; deutsche Namen für bekannte Städte
- **Journal** – Einträge mit Stimmung, Energie, Schlagworten und automatischem Schnappschuss der Tagesenergie; Rückblick „als die Sonne zuletzt in diesem Tor stand“
- **Meditation** – 7 geführte Übungen, abgestimmt auf Typ, Autorität, offene Zentren und Tagestor; Atemkreis, Klangschale (Web Audio), Verlauf
- **PDF-Reports** – Chart (kompakt/ausführlich), Beziehung, Transite; im Browser erzeugt (jsPDF)
- **3D-Bodygraph** – eigener Canvas-Renderer, drehen, zoomen, Zentren und Kanäle antippen
- **Favoriten** – gemerkte Tore/Artikel und Profile
- **Einstellungen** – Dunkel/Hell/System, Cosmic- oder klassische Chart-Farben, Schriftgröße, Sprache, Sternenhintergrund, reduzierte Animationen, Klangschale, Datensicherung (Export/Import inkl. Journal)

## Berechnung
Geozentrische, scheinbare Positionen ([astronomy-engine](https://github.com/cosinekitty/astronomy), MIT), wahrer Mondknoten, Design-Zeitpunkt bei 88° Sonnenbogen, Tor 41 ab 302°. Historische Zeitzonen inkl. Sommerzeit-Lücken. Validiert gegen zwei Referenzcharts (alle 26 Aktivierungen inkl. Linien und Variablen) – siehe `tests/engine.test.ts`.

## Entwicklung
```bash
npm install
npm run dev        # Entwicklungsserver
npm run check      # Typen + Tests + Build
python3 tests/e2e/app_flow.py http://localhost:4173/      # Ablauftest (Playwright, nach `npm run preview`)
python3 tests/e2e/phase2_flow.py http://localhost:4173/   # Journal, Meditation, Reports, 3D, Ortssuche
node scripts/build-places.mjs                              # Ortsdaten neu erzeugen (nur bei Bedarf)
```

### Weitere Sprache ergänzen
1. `src/i18n/xx.ts` mit denselben Schlüsseln wie `de.ts` anlegen und in `src/i18n/index.ts` (`LOCALES`, `LOCALE_NAMES`, `INTL`, `DICTS`) registrieren.
2. Inhalte analog zu `src/data/*.de.ts` übersetzen.

## Struktur
```
src/engine/     Human-Design-Engine (hd.ts, inkl. Kreuznamen), Zeitzonen (time.ts), Beziehungen (relations.ts)
src/data/       Wissensdatenbank (content.de.ts, academy.ts, meditations.de.ts), Orte (cities.ts, places.gen.ts)
src/i18n/       Oberflächentexte und Formatierung (Mehrsprachigkeit vorbereitet)
src/lib/        Persistenz/Migration (store.ts), Router, Ortssuche, PDF-Reports, regelbasierte Auswertungen
src/ui/         Komponenten: Bodygraph, Mandala, Sheets, Formular, Detailansichten
src/pages/      Heute, Chart, Transite, Beziehungen, Mehr (Profile, Akademie, Einstellungen …)
src/styles/     Design-Tokens (tokens.css) und Komponenten (app.css)
```

## Deployment
GitHub Actions baut bei jedem Push auf `main` und veröffentlicht auf GitHub Pages (Einstellung *Pages → Source: GitHub Actions*).

## Lizenzen der Daten
Ortsdaten: [GeoNames](https://www.geonames.org/) (CC BY 4.0) über `all-the-cities`; Zeitzonen-Zuordnung: `@photostructure/tz-lookup` (CC0).

Human Design ist ein spirituelles Selbstreflexionssystem und wissenschaftlich nicht belegt.
