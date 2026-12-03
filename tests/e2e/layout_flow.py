"""E2E: Keine Seite ist breiter als der Bildschirm (iPhone SE bis Pro Max): python3 tests/e2e/layout_flow.py <url>"""
import asyncio, json, sys
from playwright.async_api import async_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8770/'
ST = {"v": 2, "profiles": [{"id": "c", "name": "Carmen Alina Mustermann-Langname", "y": 2000, "mo": 11, "d": 19, "h": 16, "mi": 8, "tz": "Europe/Vienna", "place": "Wien", "noTime": False, "favorite": False, "createdAt": 1},
      {"id": "f", "name": "Fabian", "y": 2000, "mo": 3, "d": 14, "h": 9, "mi": 30, "tz": "Europe/Vienna", "place": "Wien", "noTime": False, "favorite": False, "createdAt": 2}],
      "activeId": "c", "defaultId": "c", "onboarded": True, "favorites": [], "read": []}
ROUTES = ['heute', 'chart', 'transite', 'beziehungen', 'mehr', 'profile', 'akademie', 'journal', 'meditation', 'reports', 'dreid', 'favoriten', 'einstellungen', 'datenschutz', 'ueber']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []; n = 0
        for w, h in [(320, 568), (390, 844), (430, 932)]:
            pg = await b.new_page(viewport={'width': w, 'height': h})
            await pg.goto(U); await pg.evaluate(f"localStorage.setItem('hdc.state.v2', {json.dumps(json.dumps(ST))})")
            for r in ROUTES:
                await pg.goto(U + '#' + r); await pg.reload(); await pg.wait_for_timeout(900)
                wide = await pg.evaluate("(()=>{const m=document.querySelector('main.content');const out=[];m.querySelectorAll('*').forEach(e=>{if(e.closest('.is-side,.chips,.suggest'))return;const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&r.width>0&&out.length<3)out.push(e.tagName+'.'+String(e.className.baseVal??e.className).slice(0,30)+' right='+Math.round(r.right))});return out})()")
                n += 1
                if wide: errs.append(f'{w}px #{r}: {wide}')
            await pg.close()
        print('OK:', n - len(errs), 'von', n); print('FEHLER:', '; '.join(errs) or 'keine')
        await b.close()
asyncio.run(main())
