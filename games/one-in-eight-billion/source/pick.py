import json
from PIL import Image,ImageDraw
B=(100.5085,13.7290,100.5185,13.7380);N=1500;H=int(N*(B[3]-B[1])/(B[2]-B[0])*1.03)
P=lambda g:[((p['lon']-B[0])/(B[2]-B[0])*N,(B[3]-p['lat'])/(B[3]-B[1])*H) for p in g]
L=lambda n:json.load(open(f'osm/{n}.json',encoding='utf8'))['elements']
i=Image.new('RGB',(N,H),(235,230,215));D=ImageDraw.Draw(i)
for e in L('water'):
    if e['type']=='way' and e['tags'].get('natural')=='water': D.polygon(P(e['geometry']),fill=(120,170,200))
    if e['type']=='relation':
        for m in e['members']:
            if m.get('geometry'): D.line(P(m['geometry']),fill=(40,90,200),width=5)
for n in('streets','roads'):
    for e in L(n): D.line(P(e['geometry']),fill=(255,255,255) if n=='streets' else (240,190,90),width=6 if n=='streets' else 16)
for e in L('bld'):
    if e.get('geometry'):
        t=e['tags'];g=P(e['geometry']);D.polygon(g,fill=(190,120,90) if 'building:levels' in t else (170,170,170),outline=(60,60,60))
        nm=t.get('name:en')
        if nm and -50<g[0][0]<N and -50<g[0][1]<H: D.text(g[0],nm[:22],fill=(150,0,0))
i.save('o/pick.png')
