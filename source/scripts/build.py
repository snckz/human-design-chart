import pathlib
d=pathlib.Path(__file__).parent
import sys
src=sys.argv[1] if len(sys.argv)>1 else 'app.full.src.html'
s=(d/src).read_text()
def safe(t): return t.replace('</script','<\\/script')
s=s.replace('/*ASTRONOMY*/',safe((d/'node_modules/astronomy-engine/astronomy.browser.min.js').read_text()),1)
for k,f in [('CORE','core.js'),('CONTENT','content.js'),('CITIES','cities.js')]:
    s=s.replace('/*%s*/'%k,safe((d/f).read_text()),1)
(d/'dist').mkdir(exist_ok=True)
(d/'dist/index.html').write_text(s)
print(len(s))
