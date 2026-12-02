import json, math
t=open('app.src.html').read(); P=json.load(open('parts.json'))
cx,cy=200,331
def pol(r,lon):
    a=math.radians(180-lon); return (cx+r*math.cos(a), cy-r*math.sin(a))
sv=['<svg viewBox="-200 -69 800 800" aria-hidden="true">',
    '<circle class="sp-ring" cx="200" cy="331" r="374" pathLength="100"/>',
    '<circle class="sp-ring2" cx="200" cy="331" r="340" pathLength="100"/>','<g class="sp-ticks">']
for i in range(64):
    l=302+i*5.625; a=pol(340,l); b=pol(374,l)
    sv.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}"/>')
sv.append('</g>')
chs=[((200,94),(200,112),'b',1.0),((200,292),(200,300),'',1.08),((200,390),(200,450),'b',1.12),((200,530),(200,570),'',1.18),((161,238),(50,440),'',1.22),((239,252),(328,458),'b',1.26)]
for (a,b,c,dl) in chs:
    sv.append(f'<line class="sp-ch {c}" x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" pathLength="100" style="animation-delay:{dl}s"/>')
shapes=[('head',[[200,16],[152,94],[248,94]],True),('ajna',[[152,112],[248,112],[200,192]],False),('throat','R161,210,78,82',True),
 ('g',[[200,300],[245,345],[200,390],[155,345]],True),('heart',[[252,408],[334,372],[324,438]],False),('spleen',[[36,432],[36,548],[132,490]],True),
 ('sacral','R161,450,78,80',False),('solar',[[364,432],[364,548],[268,490]],True),('root','R161,570,78,80',False)]
for i,(n,s,f) in enumerate(shapes):
    cls='sp-c f' if f else 'sp-c'; st=f'style="animation-delay:{.45+i*.08:.2f}s"'
    if isinstance(s,str):
        x,y,w,h=map(int,s[1:].split(',')); sv.append(f'<rect class="{cls}" x="{x}" y="{y}" width="{w}" height="{h}" rx="9" {st}/>')
    else: sv.append(f'<path class="{cls}" d="M{"L".join(f"{p[0]},{p[1]}" for p in s)}Z" {st}/>')
for k,(lon,col) in enumerate([(20,'#ff6b5b'),(95,'#ebe4d6'),(160,'#ff6b5b'),(215,'#ebe4d6'),(280,'#ff6b5b'),(330,'#ebe4d6')]):
    p=pol(392,lon); sv.append(f'<circle class="sp-pl" cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="10" fill="{col}" style="animation-delay:{1.15+k*.07:.2f}s"/>')
sv.append('<circle class="sp-dot" cx="200" cy="490" r="10"/></svg>')
t=t.replace('{{SPLASH}}','\n'.join(sv))
t=t.replace('stroke-dasharray:2250;stroke-dashoffset:2250;','stroke-dasharray:100;stroke-dashoffset:100;').replace('stroke-dasharray:2350;stroke-dashoffset:2350;','stroke-dasharray:100;stroke-dashoffset:100;')
draw=P['draw'].replace("$('#kurzKick').textContent = state.sample ? 'Kurz erklärt · Beispiel' : 'Kurz erklärt';","$('#kurzKick').textContent = state.sample ? 'Beispiel-Chart' : (name || 'Dein Chart');")
for k,v in [('PRE',P['pre']),('DRAW',draw),('BASICS',P['basics']),('INPUT',P['input']),('SENS',P['sens']),('PLAIN',P['plain'])]:
    t=t.replace('{{%s}}'%k,v)
t=t.replace("document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openSheet && !$('#sugg').hidden === false) hideSheet(); });",
            "document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openSheet && $('#sugg').hidden) hideSheet(); });")
assert '{{' not in t
a="placeIn.addEventListener('keydown', (e) => {\n  if (sugg.hidden || !matches.length) {"
assert a in t, 'kd'
t=t.replace(a,"placeIn.addEventListener('keydown', (e) => {\n  if (e.key === 'Escape' && !sugg.hidden) e.stopPropagation();\n  if (sugg.hidden || !matches.length) {")
open('app.full.src.html','w').write(t); print('assembled',len(t))
