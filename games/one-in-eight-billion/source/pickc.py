import json,sys
from PIL import Image,ImageDraw
B=tuple(map(float,sys.argv[1].split(',')));N=int(sys.argv[2]) if len(sys.argv)>2 else 1500;H=int(N*(B[3]-B[1])/(B[2]-B[0])*1.155)
P=lambda g:[((p['lon']-B[0])/(B[2]-B[0])*N,(B[3]-p['lat'])/(B[3]-B[1])*H) for p in g]
L=lambda n:json.load(open(f'cairo/osm/{n}.json',encoding='utf8'))['elements']
i=Image.new('RGB',(N,H),(235,230,215));D=ImageDraw.Draw(i)
for e in L('water'):
    if e['type']=='way' and e['tags'].get('natural')=='water': D.polygon(P(e['geometry']),fill=(120,170,200))
    if e['type']=='relation':
        for m in e['members']:
            if m.get('geometry'): D.line(P(m['geometry']),fill=(40,90,200),width=3)
for e in L('streets'):D.line(P(e['geometry']),fill=(255,255,255),width=5);
n=0
for e in L('bld'):
    if e.get('geometry'):
        t=e['tags'];g=P(e['geometry'])
        if len(g)>2:D.polygon(g,fill=(90,150,90) if t['building'] in('mosque','church') else (190,120,90) if 'building:levels' in t else (150,150,150),outline=(60,60,60));n+=1
        nm=t.get('name:en') or ''
        if nm and N>1000 and (B[2]-B[0])<.012: D.text(g[0],nm.encode('ascii','ignore').decode()[:24],fill=(150,0,0))
if (B[2]-B[0])<.012:
    for e in L('streets'):
        nm=e['tags'].get('name:en') or ''
        if nm:g=P(e['geometry']);D.text(g[len(g)//2],nm.encode('ascii','ignore').decode()[:24],fill=(0,0,160))
i.save('o/pick.png');print(n,i.size)
