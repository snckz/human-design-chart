"""E2E Ausbaustufe 2 (Playwright, lokal): python3 tests/e2e/phase2_flow.py <url> [screenshot-dir]"""
import asyncio, sys, json, base64, os, subprocess
from playwright.async_api import async_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8770/'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
STATE = {"v": 2, "profiles": [
  {"id": "carmen", "name": "Carmen Alina", "y": 2000, "mo": 11, "d": 19, "h": 16, "mi": 8, "tz": "Europe/Vienna", "place": "Wien", "noTime": False, "favorite": True, "createdAt": 1},
  {"id": "fabian", "name": "Fabian", "y": 2000, "mo": 3, "d": 14, "h": 9, "mi": 30, "tz": "Europe/Vienna", "place": "Mödling", "noTime": False, "favorite": False, "createdAt": 2}],
  "activeId": "carmen", "defaultId": "carmen", "onboarded": True, "favorites": ["tor-16"], "read": []}
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, accept_downloads=True)
        pg = await ctx.new_page(); errs = []; ok = []
        pg.on('pageerror', lambda e: errs.append('JS: ' + str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append('Konsole: ' + m.text))
        def check(name, cond): (ok if cond else errs).append(name)
        async def shot(n):
            if SHOTS: await pg.screenshot(path=f'{SHOTS}/{n}.png')
        await pg.goto(U); await pg.evaluate(f"localStorage.clear(); localStorage.setItem('hdc.state.v2', {json.dumps(json.dumps(STATE))})"); await pg.reload(); await pg.wait_for_timeout(1500)
        # Mehr-Menü
        await pg.goto(U + '#mehr'); await pg.wait_for_timeout(500); await shot('01-mehr')
        body = await pg.inner_text('main')
        check('Mehr: alle Einträge', all(x in body for x in ['Journal', 'Meditation', 'PDF-Reports', '3D-Bodygraph', 'Favoriten', 'Einstellungen']))
        check('Mehr: kein Platzhaltertext', 'folgen in den nächsten' not in body)
        # Weltweite Ortssuche + Profilbild + Gruppe
        await pg.goto(U + '#profile'); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='Neues Profil').first.tap(); await pg.wait_for_timeout(500)
        await pg.fill('#pf-name', 'Sam Springfield'); await pg.fill('#pf-date', '1985-07-04'); await pg.fill('#pf-time', '08:15')
        await pg.locator('#pf-place').focus(); await pg.fill('#pf-place', 'Springfield'); await pg.wait_for_timeout(1500)
        sugg = await pg.inner_text('#pf-sugg') if await pg.locator('#pf-sugg').count() else ''
        check('Weltweite Orte: mehrere Springfields mit Zone', sugg.count('Springfield') >= 3 and '·' in sugg)
        await shot('02-ortssuche')
        await pg.locator('#pf-sugg li').filter(has_text='Chicago').first.dispatch_event('mousedown'); await pg.wait_for_timeout(200)
        check('Zeitzone übernommen', 'America/Chicago' in await pg.inner_text('.sheet'))
        sz0 = await pg.evaluate("document.querySelector('.avatar-edit .avatar').getBoundingClientRect().width")
        check('Initialen-Avatar 64px', abs(sz0 - 64) < 2)
        await pg.locator('.avatar-edit input[type=file]').set_input_files({'name': 'a.png', 'mimeType': 'image/png', 'buffer': PNG}); await pg.wait_for_timeout(500)
        sz = await pg.evaluate("document.querySelector('.avatar-edit .avatar').getBoundingClientRect().width")
        check('Avatar-Größe 64', abs(sz - 64) < 2)
        check('Profilbild-Vorschau', await pg.locator('.avatar-edit img.avatar').count() == 1)
        await pg.fill('#pf-group', 'Familie')
        await shot('03-profilform')
        await pg.get_by_role('button', name='Profil anlegen').tap(); await pg.wait_for_timeout(1200)
        await pg.goto(U + '#profile'); await pg.wait_for_timeout(500)
        check('Gruppen-Chips', await pg.get_by_role('button', name='Familie', exact=True).count() == 1)
        await pg.get_by_role('button', name='Familie', exact=True).tap(); await pg.wait_for_timeout(200)
        check('Gruppenfilter', await pg.locator('#main .list .row').count() == 1)
        await shot('04-profile')
        # Mehrdeutiger Ort ohne Auswahl wird nicht still aufgelöst
        await pg.get_by_role('button', name='Neues Profil').first.tap(); await pg.wait_for_timeout(500)
        await pg.fill('#pf-name', 'Ana'); await pg.fill('#pf-date', '1990-01-01'); await pg.fill('#pf-time', '10:00'); await pg.fill('#pf-place', 'Córdoba'); await pg.locator('#pf-name').focus(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='Profil anlegen').tap(); await pg.wait_for_timeout(400)
        check('Mehrdeutiger Ort verlangt Auswahl', 'Mehrere Orte heißen so' in await pg.inner_text('.sheet'))
        await pg.get_by_role('button', name='Schließen').tap(); await pg.wait_for_timeout(500)
        # Kreuzname für jedes Profil vorhanden
        await pg.goto(U + '#chart'); await pg.wait_for_timeout(800)
        check('Kreuzname angezeigt', 'Kreuz' in await pg.inner_text('main'))
        # Journal
        await pg.goto(U + '#journal'); await pg.wait_for_timeout(500); await shot('05-journal-leer')
        await pg.get_by_role('button', name='Heute notieren').tap(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='Als Leitfrage verwenden').tap()
        await pg.fill('#j-text', 'Heute auf eine Einladung gewartet – fühlte sich richtig an.')
        await pg.get_by_role('button', name='Stimmung: gut').tap(); await pg.get_by_role('button', name='Energie: mittel').tap()
        await pg.fill('#j-tag', 'Arbeit'); await pg.keyboard.press('Enter')
        await shot('06-journal-editor')
        await pg.get_by_role('button', name='Speichern').tap(); await pg.wait_for_timeout(700)
        txt = await pg.inner_text('main')
        check('Journal-Eintrag gespeichert', 'Einladung' in txt and '#Arbeit' in txt)
        await shot('07-journal-liste')
        await pg.locator('#main .list .row').filter(has_text='Einladung').first.tap(); await pg.wait_for_timeout(500)
        check('Eintrag-Ansicht mit Tagesenergie', 'Sonne' in await pg.inner_text('.sheet'))
        await pg.get_by_role('button', name='Löschen').tap(); await pg.wait_for_timeout(500)
        await pg.locator('.sheet').get_by_role('button', name='Löschen').last.tap(); await pg.wait_for_timeout(700)
        check('Eintrag gelöscht', 'Noch keine Einträge' in await pg.inner_text('main'))
        # Meditation
        await pg.goto(U + '#meditation'); await pg.wait_for_timeout(500); await shot('08-meditation')
        check('Meditationen personalisiert', 'Für deinen Typ: Manifestierender Generator' in await pg.inner_text('main'))
        await pg.goto(U + '#meditation/box'); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='3 Min.').tap(); await pg.get_by_role('button', name='Starten').tap(); await pg.wait_for_timeout(2500)
        check('Atemphase läuft', 'Einatmen' in await pg.inner_text('.breath') or 'Halten' in await pg.inner_text('.breath'))
        await shot('09-meditation-player')
        await pg.get_by_role('button', name='Pause').tap(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='Beenden').tap(); await pg.wait_for_timeout(300)
        check('Meditation abgeschlossen', 'Abgeschlossen' in await pg.inner_text('main'))
        # 3D
        await pg.goto(U + '#dreid'); await pg.wait_for_timeout(1200); await shot('10-3d')
        var = await pg.evaluate("(()=>{const c=document.querySelector('.three canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s=new Set();for(let i=0;i<d.length;i+=400)s.add(d[i]+','+d[i+1]+','+d[i+2]);return s.size})()")
        check('3D-Canvas gezeichnet', var > 20)
        await pg.get_by_role('button', name='Vorne').tap(); await pg.wait_for_timeout(300); await shot('11-3d-vorne')
        box = await pg.locator('.three canvas').bounding_box()
        await pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] * 0.53); await pg.wait_for_timeout(600)
        check('3D: Zentrum antippen öffnet Erklärung', await pg.locator('.sheet').count() == 1)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        # Reports
        await pg.goto(U + '#reports'); await pg.wait_for_timeout(500); await pg.select_option('#rp-a', 'carmen'); await shot('12-reports')
        async with pg.expect_download(timeout=30000) as dl:
            await pg.get_by_role('button', name='PDF erstellen').tap()
        d = await dl.value; path = '/tmp/report-chart.pdf'; await d.save_as(path)
        txt = subprocess.run(['pdftotext', path, '-'], capture_output=True, text=True).stdout
        check('Chart-PDF: Inhalte', all(x in txt for x in ['Carmen Alina', 'Projektor', 'Kreuz der Ansteckung', 'Aktivierte Tore', 'Schatten', 'Seite 1 von']))
        check('Chart-PDF: Umlaute und Anführungszeichen', 'Persönlichkeit' in txt and '„' in txt)
        await pg.get_by_role('button', name='Beziehung').tap(); await pg.wait_for_timeout(200); await pg.select_option('#rp-b', 'fabian')
        async with pg.expect_download(timeout=30000) as dl:
            await pg.get_by_role('button', name='PDF erstellen').tap()
        d = await dl.value; await d.save_as('/tmp/report-rel.pdf')
        txt = subprocess.run(['pdftotext', '/tmp/report-rel.pdf', '-'], capture_output=True, text=True).stdout
        check('Beziehungs-PDF', 'Carmen Alina & Fabian' in txt.replace('\n', ' '))
        await pg.get_by_role('button', name='Transite').last.tap(); await pg.wait_for_timeout(200)
        async with pg.expect_download(timeout=30000) as dl:
            await pg.get_by_role('button', name='PDF erstellen').tap()
        d = await dl.value; await d.save_as('/tmp/report-transit.pdf')
        check('Transit-PDF', 'Tagesenergie' in subprocess.run(['pdftotext', '/tmp/report-transit.pdf', '-'], capture_output=True, text=True).stdout)
        # Favoriten, Einstellungen
        await pg.goto(U + '#favoriten'); await pg.wait_for_timeout(500); await shot('13-favoriten')
        fav = await pg.inner_text('main')
        check('Favoriten: Profil und Tor', 'Carmen Alina' in fav and 'Tor 16' in fav)
        await pg.goto(U + '#einstellungen'); await pg.wait_for_timeout(500)
        check('Sprache angezeigt', 'App-Sprache' in await pg.inner_text('main') and await pg.get_attribute('html', 'lang') == 'de')
        # Heute: Schnellzugriff Journal
        await pg.goto(U + '#heute'); await pg.wait_for_timeout(800)
        check('Heute: Journal-Schnellzugriff', 'Heute notieren' in await pg.inner_text('main'))
        # Light Mode Screens
        await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('hdc.state.v2'));s.settings.theme='light';localStorage.setItem('hdc.state.v2',JSON.stringify(s))})()"); await pg.reload(); await pg.wait_for_timeout(1000)
        await pg.goto(U + '#meditation/ankommen'); await pg.wait_for_timeout(500); await shot('14-light-meditation')
        await pg.goto(U + '#dreid'); await pg.wait_for_timeout(1000); await shot('15-light-3d')
        # Desktop
        await pg.set_viewport_size({'width': 1280, 'height': 860}); await pg.goto(U + '#journal'); await pg.wait_for_timeout(700); await shot('16-desktop-journal')
        print('OK:', len(ok), '|', '; '.join(ok)); print('FEHLER:', '; '.join(errs) or 'keine')
        await b.close()
asyncio.run(main())
