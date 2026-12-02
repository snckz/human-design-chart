# Quellcode (Stand vor dem Redesign)

Gesicherter Quellstand der aktuell veröffentlichten Version (`main`).

- `engine/core.js` – Berechnungskern (astronomy-engine, wahrer Mondknoten, 88°-Design, Tore/Linien/Farbe/Ton/Basis, Kanäle, Zentren, Typ, Autorität, Profil, Definition, Kreuz, Variablen)
- `engine/content.js` – Texte (Typen, Autoritäten, Profile, Zentren, 36 Kanäle, 64 Tore inkl. Genschlüssel)
- `engine/cities.js` – Orte → IANA-Zeitzonen
- `ui/app.src.html` + `ui/parts.json` – App-Shell (wird per `scripts/assemble.py` zusammengesetzt)
- `scripts/` – Build (`build.py`, `build_pages.py`), Icon-Vorlage
- `tests/test.js` – Referenzchart A (alle 26 Aktivierungen), `tests/test5.js` – Referenzchart B inkl. Variablen, `tests/test_app.py` – UI-Regressionstest (Playwright)

Hinweis: Die Pfade in den Skripten zeigen noch auf die alte Arbeitsumgebung; das wird beim Umbau auf eine richtige Projektstruktur bereinigt.
