import asyncio, random
from playwright.async_api import async_playwright
U='http://localhost:8765/'
async def newchart(pg,name,date,time,place):
    await pg.tap('#newBtn'); await pg.wait_for_timeout(450)
    await pg.fill('#f-name',name); await pg.fill('#f-date',date); await pg.fill('#f-time',time)
    await pg.fill('#f-place',place); await pg.wait_for_timeout(80); await pg.keyboard.press('Enter')
    await pg.tap('#form button[type=submit]'); await pg.wait_for_timeout(500)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
        pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
        await pg.goto(U); await pg.wait_for_timeout(2800)
        print('splash removed:', await pg.evaluate("!document.getElementById('splash')"))
        await newchart(pg,'Carmen','2000-11-19','16:08','Wien')
        P=await pg.evaluate("[...document.querySelectorAll('#plP button span:last-child')].map(e=>e.textContent).join(' ')")
        D=await pg.evaluate("[...document.querySelectorAll('#plD button span:last-child')].map(e=>e.textContent).join(' ')")
        print('P ok:', P=='14.4 8.4 53.2 54.2 40.5 44.2 58.5 48.1 16.2 8.4 13.5 41.3 5.1', '| D ok:', D=='29.6 30.6 62.4 61.4 8.1 29.6 47.3 7.1 16.4 20.1 13.6 41.3 9.5')
        random.seed(5); types={}
        for i in range(15):
            y=random.randint(1930,2025); m=random.randint(1,12); d=random.randint(1,28)
            await newchart(pg,f'P{i}',f'{y}-{m:02d}-{d:02d}',f'{random.randint(0,23):02d}:{random.randint(0,59):02d}','Graz')
            t=(await pg.inner_text('#chips')).split('\n')[0]; types[t]=types.get(t,0)+1
        print('types', types)
        await pg.tap('#tabbar a[data-tab=charts]'); await pg.wait_for_timeout(500)
        n=await pg.locator('.prow').count(); print('saved rows', n)
        await pg.locator('.prow .del').first.tap(); await pg.wait_for_timeout(150); await pg.locator('.prow .del').first.tap(); await pg.wait_for_timeout(300)
        print('after delete', await pg.locator('.prow').count())
        await pg.locator('.prow .open').last.tap(); await pg.wait_for_timeout(600)
        print('loaded:', await pg.inner_text('#who'), '| tab', await pg.evaluate('location.hash'))
        # Fehlerfälle
        await pg.tap('#newBtn'); await pg.wait_for_timeout(400)
        await pg.fill('#f-place','Atlantis'); await pg.keyboard.press('Escape'); await pg.tap('#form button[type=submit]'); await pg.wait_for_timeout(200)
        print('unknown place:', await pg.inner_text('#err'))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        print('sheet closed by Esc:', not await pg.evaluate("document.getElementById('formSheet').classList.contains('on')"))
        # Info-Sheet per Tastatur
        await pg.focus('#svg .gl[data-g="1"] circle.hit'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
        print('info sheet:', (await pg.inner_text('#infoTitle')))
        await pg.tap('#backdrop', position={'x':195,'y':80}); await pg.wait_for_timeout(500)
        # Wischen
        await pg.evaluate("""()=>{const m=document.getElementById('main');const mk=(t,x)=>new TouchEvent(t,{bubbles:true,touches:t==='touchend'?[]:[new Touch({identifier:1,target:m,clientX:x,clientY:400})],changedTouches:[new Touch({identifier:1,target:m,clientX:x,clientY:400})]});m.dispatchEvent(mk('touchstart',300));m.dispatchEvent(mk('touchend',120));}""")
        await pg.wait_for_timeout(400); print('after swipe tab:', await pg.evaluate('location.hash'))
        await pg.reload(); await pg.wait_for_timeout(3000); print('reload who:', await pg.inner_text('#who'))
        print(errs or 'no page errors'); await b.close()
asyncio.run(main())
