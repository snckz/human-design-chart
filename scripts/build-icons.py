"""
App-Icon, Favicon und iOS-Startbildschirme im Stil „Nachthimmel & Champagner“ erzeugen.
Eine einzige SVG-Vorlage → alle PNG-Größen (gerendert mit Chrome über Playwright).
Aufruf: python3 scripts/build-icons.py   (benötigt Playwright + Google Chrome)
"""
import asyncio, base64, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
NIGHT = '#060A16'

# Bodygraph-Zeichen im 64er-Raster (wie src/ui/Logo.tsx)
GLYPH = '''
  <path d="M32 11 38 20H26Z"/>
  <path d="M26 23H38L32 32Z"/>
  <rect x="27" y="35" width="10" height="9" rx="1.5"/>
  <path d="M32 46.5 36 50.5 32 54.5 28 50.5Z"/>
'''

def defs(p: str) -> str:
    return f'''
  <radialGradient id="{p}glow" cx="50%" cy="-6%" r="78%" fx="50%" fy="-6%">
    <stop offset="0" stop-color="#E7C98F" stop-opacity=".62"/>
    <stop offset=".38" stop-color="#B08A52" stop-opacity=".24"/>
    <stop offset=".72" stop-color="#5A4428" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="{p}blue" cx="108%" cy="0%" r="70%">
    <stop offset="0" stop-color="#6078D2" stop-opacity=".30"/>
    <stop offset="1" stop-color="#6078D2" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="{p}base" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#101A33"/><stop offset="1" stop-color="{NIGHT}"/>
  </linearGradient>
  <linearGradient id="{p}gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#F3E0B6"/><stop offset=".55" stop-color="#C9A66B"/><stop offset="1" stop-color="#A9844A"/>
  </linearGradient>
  <linearGradient id="{p}ring" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#F3E0B6" stop-opacity=".95"/><stop offset=".5" stop-color="#C9A66B" stop-opacity=".35"/><stop offset="1" stop-color="#E7C98F" stop-opacity=".8"/>
  </linearGradient>
  <radialGradient id="{p}halo" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="#D9B77B" stop-opacity=".30"/><stop offset="1" stop-color="#D9B77B" stop-opacity="0"/>
  </radialGradient>
  <filter id="{p}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>
'''

def mark(p: str, scale: float = 1.0) -> str:
    """Ring + gefülltes Gold-Zeichen, zentriert im 64er-Raster, skaliert um den Mittelpunkt."""
    return f'''<g transform="translate(32 32) scale({scale}) translate(-32 -32)">
    <circle cx="32" cy="32" r="22" fill="url(#{p}halo)"/>
    <circle cx="32" cy="32" r="26.5" fill="none" stroke="url(#{p}ring)" stroke-width="1.1"/>
    <g fill="#C9A66B" opacity=".55" filter="url(#{p}soft)">{GLYPH}</g>
    <g fill="url(#{p}gold)" stroke="#FFF3D6" stroke-opacity=".35" stroke-width=".35" stroke-linejoin="round">{GLYPH}</g>
    <path d="M32 20v3M32 32v3M32 44v2.5" stroke="#E7C98F" stroke-width="1" stroke-linecap="round" opacity=".75"/>
  </g>'''

def icon_svg(rounded: bool, scale: float, p: str = 'i') -> str:
    rx = 14 if rounded else 0
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>{defs(p)}<clipPath id="{p}clip"><rect width="64" height="64" rx="{rx}"/></clipPath></defs>
  <g clip-path="url(#{p}clip)">
    <rect width="64" height="64" fill="url(#{p}base)"/>
    <rect width="64" height="64" fill="url(#{p}glow)"/>
    <rect width="64" height="64" fill="url(#{p}blue)"/>
    {mark(p, scale)}
  </g>
  {'<rect x=".4" y=".4" width="63.2" height="63.2" rx="13.6" fill="none" stroke="#F3E0B6" stroke-opacity=".22" stroke-width=".8"/>' if rounded else ''}
</svg>'''

def splash_svg(w: int, h: int) -> str:
    """Startbildschirm: gleicher Himmel, Zeichen mittig, Wortmarke darunter (passt zum Splash in index.html)."""
    s = min(w, h) / 64 * 0.36
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
  <defs>{defs('s')}</defs>
  <rect width="{w}" height="{h}" fill="{NIGHT}"/>
  <rect width="{w}" height="{h}" fill="url(#sglow)" transform="scale(1 {h / w * 0.55})"/>
  <rect width="{w}" height="{h}" fill="url(#sblue)"/>
  <g transform="translate({w / 2 - 32 * s} {h / 2 - 32 * s - h * 0.02}) scale({s})">{mark('s')}</g>
  <text x="{w / 2}" y="{h / 2 + 32 * s + h * 0.025}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="{w * 0.062}" fill="#F5F1E8" letter-spacing="{w * 0.002}">Human Design Chart</text>
</svg>'''

SPLASH = [(1320, 2868), (1206, 2622), (1290, 2796), (1179, 2556), (1284, 2778), (1170, 2532), (1125, 2436), (828, 1792), (750, 1334), (1242, 2688)]

async def render(pg, svg: str, w: int, h: int, out: pathlib.Path):
    data = 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()
    await pg.set_viewport_size({'width': w, 'height': h})
    await pg.set_content(f'<html><body style="margin:0;background:{NIGHT}"><img src="{data}" width="{w}" height="{h}" style="display:block"></body></html>')
    await pg.wait_for_timeout(120)
    await pg.screenshot(path=str(out), clip={'x': 0, 'y': 0, 'width': w, 'height': h})

async def main():
    (PUB / 'icons' / 'favicon.svg').write_text(icon_svg(True, 1.0, 'f'))
    (PUB / 'icons' / 'icon.svg').write_text(icon_svg(False, 1.0, 'a'))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(device_scale_factor=1)
        await render(pg, icon_svg(False, 1.0), 180, 180, PUB / 'icons' / 'apple-touch-icon.png')   # iOS rundet selbst ab
        await render(pg, icon_svg(False, 1.0), 192, 192, PUB / 'icons' / 'icon-192.png')
        await render(pg, icon_svg(False, 1.0), 512, 512, PUB / 'icons' / 'icon-512.png')
        await render(pg, icon_svg(False, 0.78), 512, 512, PUB / 'icons' / 'icon-maskable-512.png')  # sichere Zone für Android
        await render(pg, icon_svg(False, 1.0), 1024, 1024, ROOT / 'scripts' / 'icon-preview-1024.png')
        for w, h in SPLASH:
            await render(pg, splash_svg(w, h), w, h, PUB / 'splash' / f'splash-{w}x{h}.png')
        await b.close()
    print('Icons und Startbildschirme erzeugt.')

asyncio.run(main())
