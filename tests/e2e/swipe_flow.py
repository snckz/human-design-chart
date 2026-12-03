"""E2E Wischgesten (echte Touch-Ereignisse über CDP): python3 tests/e2e/swipe_flow.py <url> [screenshot-dir]"""
import asyncio, sys, json
from playwright.async_api import async_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8770/'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
ST = {"v": 2, "profiles": [{"id": "c", "name": "Carmen Alina", "y": 2000, "mo": 11, "d": 19, "h": 16, "mi": 8, "tz": "Europe/Vienna", "place": "Wien", "noTime": False, "favorite": False, "createdAt": 1}],
      "activeId": "c", "defaultId": "c", "onboarded": True, "favorites": [], "read": []}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg); errs = []; ok = []
        pg.on('pageerror', lambda e: errs.append('JS: ' + str(e)))
        def check(n, c): (ok if c else errs).append(n)
        async def drag(x0, y0, x1, y1, ms=220, steps=12, shot=None):
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
            for i in range(1, steps + 1):
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * i / steps, 'y': y0 + (y1 - y0) * i / steps}]})
                await pg.wait_for_timeout(ms / steps)
                if shot and i == steps // 2 and SHOTS: await pg.screenshot(path=f'{SHOTS}/{shot}.png')
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            await pg.wait_for_timeout(600)
        hash_ = lambda: pg.evaluate('location.hash')
        await pg.goto(U); await pg.evaluate(f"localStorage.setItem('hdc.state.v2', {json.dumps(json.dumps(ST))})")
        await pg.goto(U + '#heute'); await pg.reload(); await pg.wait_for_timeout(1500)
        check('Nachbarseite vorbereitet', await pg.locator('.tab-page.is-side').count() == 1)
        await drag(330, 420, 70, 425, shot='s1-wisch-mitte')
        check('Heute → Chart per Wisch nach links', await hash_() == '#chart')
        check('Leiste zeigt Chart', 'Chart' in await pg.inner_text('.tabbar a[aria-current=page]'))
        await pg.wait_for_timeout(400)
        check('Chart: beide Nachbarn', await pg.locator('.tab-page.is-side').count() == 2)
        bg = await pg.locator('#main .bgwrap').first.bounding_box()
        cx, cy = bg['x'] + bg['width'] / 2, bg['y'] + bg['height'] / 2
        # Zwei-Finger-Zoom auf dem Bodygraph
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx - 30, 'y': cy, 'id': 1}, {'x': cx + 30, 'y': cy, 'id': 2}]})
        for i in range(1, 11):
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx - 30 - i * 8, 'y': cy, 'id': 1}, {'x': cx + 30 + i * 8, 'y': cy, 'id': 2}]}); await pg.wait_for_timeout(20)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(400)
        check('Zwei-Finger-Zoom im Bodygraph', await pg.locator('#main svg[data-zoomed]').count() == 1)
        check('Seite selbst nicht gezoomt', await pg.evaluate('visualViewport.scale') == 1)
        await drag(cx + 100, cy, cx - 100, cy)
        check('Vergrößert: Wisch verschiebt die Grafik statt die Seite', await hash_() == '#chart')
        await pg.get_by_role('button', name='Ansicht zurücksetzen').first.tap(); await pg.wait_for_timeout(300)
        await drag(cx - 120, cy, cx + 120, cy + 4)
        check('Nicht vergrößert: Wisch über den Bodygraph blättert (Chart → Heute)', await hash_() == '#heute')
        await drag(330, 420, 70, 425)
        await drag(70, 150, 330, 152)
        check('Chart → Heute per Wisch nach rechts', await hash_() == '#heute')
        await pg.goto(U + '#chart'); await pg.wait_for_timeout(800)
        bg = await pg.locator('#main .bgwrap').first.bounding_box()
        sy0 = await pg.evaluate('scrollY')
        await drag(195, bg['y'] + bg['height'] * 0.8, 195, bg['y'] + bg['height'] * 0.3, ms=300)
        check('Senkrecht über dem Bodygraph scrollt die Seite', await pg.evaluate('scrollY') > sy0 + 50 and await hash_() == '#chart')
        await pg.goto(U + '#heute'); await pg.wait_for_timeout(600)
        await drag(200, 600, 205, 300)
        check('Senkrecht = scrollen, kein Wechsel', await hash_() == '#heute')
        await drag(330, 420, 308, 421, ms=500)
        check('Zu kurzer langsamer Wisch federt zurück', await hash_() == '#heute')
        await drag(120, 420, 330, 420)
        check('Am Anfang (Heute) kein Wechsel nach rechts', await hash_() == '#heute')
        # Mehr ist die letzte Seite
        await pg.goto(U + '#mehr'); await pg.wait_for_timeout(700)
        await drag(330, 300, 70, 300)
        check('Am Ende (Mehr) kein Wechsel nach links', await hash_() == '#mehr')
        # Zurückwischen vom Rand auf Unterseiten
        await pg.goto(U + '#journal'); await pg.wait_for_timeout(700)
        await drag(6, 400, 300, 402, ms=260, shot='s2-zurueck-mitte')
        check('Journal → Mehr per Randwisch', await hash_() == '#mehr')
        await pg.goto(U + '#einstellungen'); await pg.wait_for_timeout(700)
        await drag(150, 400, 380, 400)
        check('Wisch in der Mitte einer Unterseite: kein Zurück', await hash_() == '#einstellungen')
        await pg.get_by_role('button', name='Zurück').tap(); await pg.wait_for_timeout(800)
        check('Zurück-Knopf', await hash_() == '#mehr')
        # Offenes Fenster blockiert
        await pg.goto(U + '#heute'); await pg.wait_for_timeout(700)
        await pg.locator('.header .iconbtn').last.tap(); await pg.wait_for_timeout(500)
        await drag(330, 600, 70, 600)
        check('Bei offenem Fenster kein Seitenwechsel', await hash_() == '#heute')
        print('OK:', len(ok), '|', '; '.join(ok)); print('FEHLER:', '; '.join(errs) or 'keine')
        await b.close()
asyncio.run(main())
