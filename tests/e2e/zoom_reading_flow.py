"""E2E Zoom (Pinch, Gummiband, Vollbild) und Chart in Worten: python3 tests/e2e/zoom_reading_flow.py <url>"""
import asyncio, json, sys
U = sys.argv[1] if len(sys.argv) > 1 else U
from playwright.async_api import async_playwright
ST={"v":2,"profiles":[{"id":"c","name":"Carmen Alina","y":2000,"mo":11,"d":19,"h":16,"mi":8,"tz":"Europe/Vienna","place":"Wien","noTime":False,"favorite":False,"createdAt":1}],"activeId":"c","defaultId":"c","onboarded":True,"favorites":[],"read":[]}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg); errs=[]; ok=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        def check(n,c): (ok if c else errs).append(n)
        await pg.goto(U); await pg.evaluate(f"localStorage.setItem('hdc.state.v2', {json.dumps(json.dumps(ST))})")
        await pg.goto(U + '#chart'); await pg.reload(); await pg.wait_for_timeout(1500)
        sec = pg.locator('#main .reading').first
        await sec.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#main .reading')
        check('Kurzfassung Eckdaten', all(x in t for x in ['Energietyp','Projektor','Autorität','Kreuz der Ansteckung','Offene Zentren','Kurz zusammengefasst']))
        
        await pg.locator('#main').get_by_role('button', name='Ausführlich').tap(); await pg.wait_for_timeout(300)
        await pg.locator('#main .reading').first.scroll_into_view_if_needed()
        await pg.locator('#main .part-head').filter(has_text='Aktivierte Tore').tap(); await pg.wait_for_timeout(200)
        check('Tore aufgeklappt', 'Schatten' in await pg.inner_text('#ra-tore'))
        await pg.locator('#ra-tore .linkish').first.tap(); await pg.wait_for_timeout(500)
        check('Tor-Link öffnet Fenster', await pg.locator('.sheet').count()==1)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        # Zoom
        await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(200)
        bg = await pg.locator('#main .bgwrap').first.bounding_box(); cx, cy = bg['x']+bg['width']/2, bg['y']+bg['height']*0.4
        await cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':cx-20,'y':cy,'id':1},{'x':cx+20,'y':cy,'id':2}]})
        for i in range(1,13):
            await cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':cx-20-i*7,'y':cy,'id':1},{'x':cx+20+i*7,'y':cy,'id':2}]}); await pg.wait_for_timeout(16)
        await cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]}); await pg.wait_for_timeout(500)
        tr = await pg.evaluate("document.querySelector('#main .bgwrap svg').style.transform")
        check('Pinch zoomt per Transform', 'scale' in tr and await pg.locator('#main svg[data-zoomed]').count()==1); 
        # Pan bis weit nach rechts -> muss am Rand einrasten
        await cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':cx-100,'y':cy}]})
        for i in range(1,16):
            await cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':cx-100+i*30,'y':cy+i*30}]}); await pg.wait_for_timeout(16)
        await cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]}); await pg.wait_for_timeout(900)
        r = await pg.evaluate("(()=>{const s=document.querySelector('#main .bgwrap svg');const w=s.parentElement.getBoundingClientRect();const m=new DOMMatrix(getComputedStyle(s).transform);return [m.a,m.e,m.f,w.width,w.height]})()")
        check('Kein leerer Rand nach Verschieben (Gummiband rastet ein)', r[1] <= 0.5 and r[2] <= 0.5 + 0)
        check('Seite bleibt auf Chart', await pg.evaluate('location.hash')=='#chart')
        await pg.get_by_role('button', name='Ansicht zurücksetzen').tap(); await pg.wait_for_timeout(500)
        check('Zurücksetzen', await pg.locator('#main svg[data-zoomed]').count()==0)
        # Vollbild: Inhalt mittig, kein Riesenrand
        await pg.get_by_role('button', name='Vollbild').tap(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='Vergrößern').tap(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='Vollbild beenden').tap(); await pg.wait_for_timeout(400)
        print('OK', ok); print('FEHLER', errs or 'keine')
        await b.close()
asyncio.run(main())
