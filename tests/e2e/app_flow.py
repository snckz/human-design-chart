"""End-to-End-Test (Playwright, lokal): python3 tests/e2e/app_flow.py <url>"""
import asyncio, sys, json
from playwright.async_api import async_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8770/'
OLD = json.dumps([{"name": "Alt", "y": 1990, "mo": 4, "d": 12, "h": 9, "mi": 30, "tz": "Europe/Vienna", "place": "Wien", "noTime": False}])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs = []; ok = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        def check(name, cond): (ok if cond else errs).append(name)
        # 1) Migration aus Version 1
        await pg.goto(U); await pg.evaluate(f"localStorage.clear(); localStorage.setItem('hd-saved', {OLD!r})"); await pg.reload(); await pg.wait_for_timeout(1500)
        check('Migration: altes Profil übernommen', 'Alt' in await pg.inner_text('body'))
        # 2) Neues Profil über Mehr → Profile
        await pg.goto(U + '#profile'); await pg.wait_for_timeout(600)
        await pg.get_by_role('button', name='Neues Profil').first.tap(); await pg.wait_for_timeout(500)
        await pg.fill('#pf-name', 'Carmen'); await pg.fill('#pf-date', '2000-11-19'); await pg.fill('#pf-time', '16:08'); await pg.fill('#pf-place', 'Wien'); await pg.wait_for_timeout(100); await pg.keyboard.press('Enter')
        await pg.get_by_role('button', name='Profil anlegen').tap(); await pg.wait_for_timeout(1200)
        D = await pg.evaluate("[...document.querySelectorAll('.pcol.d button')].map(b=>b.textContent.slice(2)).join(' ')")
        check('Chart Carmen korrekt (Design)', D == '29.6 30.6 62.4 61.4 8.1 29.6 47.3 7.1 16.4 20.1 13.6 41.3 9.5')
        # 3) Validierung: unbekannter Ort
        await pg.goto(U + '#profile'); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='Neues Profil').first.tap(); await pg.wait_for_timeout(500)
        await pg.fill('#pf-name', 'X'); await pg.fill('#pf-date', '1999-01-01'); await pg.fill('#pf-time', '10:00'); await pg.fill('#pf-place', 'Qwertzhausen'); await pg.locator('#pf-name').focus(); await pg.wait_for_timeout(250)
        await pg.get_by_role('button', name='Profil anlegen').tap(); await pg.wait_for_timeout(300)
        check('Unbekannter Ort wird abgelehnt', 'Ort nicht gefunden' in await pg.inner_text('.sheet'))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        check('Escape schließt Sheet', await pg.locator('.sheet').count() == 0)
        # 4) Modi Design/Persönlichkeit
        await pg.goto(U + '#chart'); await pg.wait_for_timeout(800)
        await pg.get_by_role('button', name='Design', exact=True).tap(); await pg.wait_for_timeout(300)
        check('Modus Design filtert', (await pg.inner_text('.stats')).startswith('0') or 'Tore' in await pg.inner_text('.stats'))
        await pg.get_by_role('button', name='Gesamt').tap()
        # 5) Zentrum antippen → Sheet
        await pg.locator('.cshape').nth(2).tap(); await pg.wait_for_timeout(500)
        check('Zentrum-Sheet', 'Kehle' in await pg.inner_text('.sheet'))
        await pg.get_by_role('button', name='Schließen').tap(); await pg.wait_for_timeout(500)
        # 6) Transite: Zeitreise
        await pg.goto(U + '#transite'); await pg.wait_for_timeout(800)
        d0 = await pg.input_value('#tr-d'); await pg.get_by_role('button', name='Einen Tag vor').tap(); await pg.wait_for_timeout(300)
        check('Transit +1 Tag', await pg.input_value('#tr-d') != d0)
        # 7) Beziehungen mit 2 Profilen
        await pg.goto(U + '#beziehungen'); await pg.wait_for_timeout(900)
        check('Beziehungen: Composite', 'Zusammen:' in await pg.inner_text('main'))
        # 8) Akademie-Suche
        await pg.goto(U + '#akademie'); await pg.wait_for_timeout(600)
        await pg.fill('input[type=search]', 'Wellenlänge'); await pg.wait_for_timeout(300)
        check('Akademie-Suche', '16-48' in await pg.inner_text('#main .list'))
        # 9) Einstellungen: Hell
        await pg.goto(U + '#einstellungen'); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='Hell').tap(); await pg.wait_for_timeout(200)
        check('Light Mode aktiv', await pg.evaluate("document.documentElement.dataset.theme") == 'light')
        # 10) Profil löschen
        await pg.goto(U + '#profile'); await pg.wait_for_timeout(500)
        n0 = await pg.locator('#main .list .row').count()
        await pg.locator('#main .list .row').filter(has_text='Alt').tap(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='Löschen').tap(); await pg.wait_for_timeout(500)
        await pg.locator('.sheet .btn.danger').tap(); await pg.wait_for_timeout(500)
        check('Profil gelöscht', await pg.locator('#main .list .row').count() == n0 - 1)
        # 11) Neu laden: Daten bleiben
        await pg.reload(); await pg.wait_for_timeout(1500)
        check('Persistenz nach Neuladen', 'Carmen' in await pg.inner_text('body'))
        # 12) Regression: Tor-Sheet → Akademie öffnet den Artikel
        await pg.goto(U + '#chart'); await pg.wait_for_timeout(800)
        await pg.locator('.gl[aria-label^="Tor 16,"]').first.tap(); await pg.wait_for_timeout(500)
        await pg.locator('.sheet').get_by_role('button', name='Akademie').tap(); await pg.wait_for_timeout(900)
        check('Akademie-Artikel aus Tor-Sheet', await pg.locator('.sheet h2').count() == 1 and 'Tor 16' in await pg.inner_text('.sheet h2'))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        # 13) Regression: kaputter Link → keine weiße Seite
        await pg.goto(U + '#%E0%A4%A'); await pg.reload(); await pg.wait_for_timeout(1200)
        check('Ungültiger Hash zeigt App', await pg.locator('.tabbar').count() == 1)
        # 14) Regression: Vollbild-Werkzeugleiste nur einmal
        await pg.goto(U + '#chart'); await pg.wait_for_timeout(800)
        await pg.get_by_role('button', name='Vollbild').tap(); await pg.wait_for_timeout(300)
        check('Vollbild: eine Werkzeugleiste', await pg.locator('.fullbar').count() == 1)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        # 15) Fokus kehrt nach dem Schließen zurück
        await pg.locator('.fact').nth(1).focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(600)
        check('Fokus zurück auf Auslöser', await pg.evaluate("document.activeElement && document.activeElement.classList.contains('fact')"))
        print('OK:', len(ok), '|', '; '.join(ok)); print('FEHLER:', errs or 'keine'); await b.close()
asyncio.run(main())
