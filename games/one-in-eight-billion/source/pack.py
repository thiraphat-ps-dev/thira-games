# OSM -> compact binary: local metres (x east, z south) from the home, quarter-metre steps
import json,math,base64,struct,random,collections
LAT,LON=13.73369,100.51307;KX=111320*math.cos(math.radians(LAT));KZ=110640;LIM=4300
L=lambda n:json.load(open(f'osm/{n}.json',encoding='utf8'))['elements']
P=lambda g:[((p['lon']-LON)*KX,(LAT-p['lat'])*KZ) for p in g]
def clip(p):
    for ax,s in((0,1),(0,-1),(1,1),(1,-1)):
        o=[];n=len(p)
        for i in range(n):
            a,b=p[i],p[(i+1)%n];da,db=LIM-s*a[ax],LIM-s*b[ax]
            if da>=0:o.append(a)
            if (da>=0)!=(db>=0):t=da/(da-db);o.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
        p=o
        if len(p)<3:return []
    return p
def dp(p,e):
    if len(p)<3:return p
    a,b=p[0],p[-1];dx,dz=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dz)
    m=0;k=0
    for i in range(1,len(p)-1):
        q=p[i];d=abs((q[0]-a[0])*dz-(q[1]-a[1])*dx)/l if l>1e-6 else math.hypot(q[0]-a[0],q[1]-a[1])
        if d>m:m,k=d,i
    return [a,b] if m<e else dp(p[:k+1],e)[:-1]+dp(p[k:],e)
def ring(p,e):
    if p[0]==p[-1]:p=p[:-1]
    if len(p)<3:return []
    k=max(range(len(p)),key=lambda i:math.hypot(p[i][0]-p[0][0],p[i][1]-p[0][1]))
    return dp(p[:k+1],e)[:-1]+dp(p[k:]+[p[0]],e)[:-1]
def area(p):return sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p)))/2
def outers(e):
    seg=[P(m['geometry']) for m in e['members'] if m.get('role')=='outer' and m.get('geometry')];out=[]
    while seg:
        c=seg.pop(0);go=1
        while go and c[0]!=c[-1]:
            go=0
            for s in seg:
                if s[0]==c[-1]:c=c+s[1:]
                elif s[-1]==c[-1]:c=c+s[::-1][1:]
                elif s[-1]==c[0]:c=s+c[1:]
                elif s[0]==c[0]:c=s[::-1]+c[1:]
                else:continue
                seg.remove(s);go=1;break
        out.append(c)
    return out
B=bytearray()
def vi(v):
    v=v*2 if v>=0 else -v*2-1
    while v>127:B.append(v&127|128);v>>=7
    B.append(v)
def put(kind,par,p):
    q=[(round(x*4),round(z*4)) for x,z in p];r=[q[0]]
    for a in q[1:]:
        if a!=r[-1]:r.append(a)
    if len(r)<2:return 0
    B.append(kind);B.append(par);vi(len(r));x=z=0
    for a in r:vi(a[0]-x);vi(a[1]-z);x,z=a
    return 1
near=lambda p,l=LIM:any(abs(x)<l and abs(z)<l for x,z in p)
c=collections.Counter()
for e in L('water'):
    t=e['tags']
    if t.get('natural')=='water':
        for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])]):
            if near(g) or len(g)>200:
                g=clip(g)
                if g:g=ring(g,.6)
                if len(g)>2:c['water']+=put(1,0,g)
    elif t.get('waterway')=='canal' and near(P(e['geometry'])) and 'tunnel' not in t:c['canal']+=put(2,8,dp(P(e['geometry']),.6))
for e in L('parks'):
    t=e['tags'];k=t.get('leisure') or t.get('landuse')
    for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])]):
        if near(g) and len(g)>3:
            g=clip(g);g=ring(g,.8) if g else g
            if len(g)>2:c['green']+=put(3,{'park':0,'garden':0,'forest':0,'grass':1,'pitch':2,'golf_course':1,'farmland':1}.get(k,1),g)
W={'motorway':(0,18),'trunk':(1,16),'primary':(1,14),'secondary':(1,12),'tertiary':(2,9),'motorway_link':(0,8),'trunk_link':(1,7),'primary_link':(1,7),'residential':(3,6),'unclassified':(3,6),'living_street':(3,5),'service':(3,4),'pedestrian':(4,4)}
for n in('streets','roads'):
    for e in L(n):
        g=P(e['geometry']);t=e['tags']
        if not near(g) or t.get('tunnel')=='yes':continue
        k,w=W[t['highway']];
        if 'lanes' in t:
            try:w=max(w*.6,min(24,int(t['lanes'])*3.3+1))
            except:pass
        run=[]
        for q in dp(g,.5):
            if abs(q[0])<6000 and abs(q[1])<6000:run.append(q)
        up=t.get('bridge') and k==0 or t.get('layer','0') in('1','2','3') and k<2
        if len(run)>1:c['road']+=put(4+(8 if up else 0),k*32+min(31,round(w)),run)
for e in L('rail'):
    g=P(e['geometry']);t=e['tags']
    if near(g) and t.get('tunnel')!='yes' and t['railway']!='subway':
        g=[q for q in dp(g,.5) if abs(q[0])<6000 and abs(q[1])<6000]
        if len(g)>1:c['rail']+=put(5 if t['railway']!='rail' or t.get('bridge') else 6,3,g)
def ht(t):
    try:
        h=float(t.get('height','0').split()[0])
        if h>2:return h
    except:pass
    try:return float(t['building:levels'].split(';')[0])*3.4+.6
    except:return 0
rnd=random.Random(5);tall=0
for e in L('bld'):
    t=e['tags'];b=t['building']
    if b in('roof','carport'):continue
    for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])] if e.get('geometry') else []):
        if len(g)<4 or not near(g,4000):continue
        g=ring(g,.55);
        if len(g)<3:continue
        a=area(g)
        if a<0:g=g[::-1];a=-a
        if a<14:continue
        h=ht(t);kind=0
        if b in('temple','monastery','shrine','chapel','church','mosque'):kind=2;h=h or 9
        elif b in('industrial','warehouse','hangar'):kind=3;h=h or 8
        elif b in('house','detached','bungalow','hut','shed'):kind=1;h=h or rnd.choice((4,6.8,6.8,7.4,10))
        if not h:
            if a<45:h=rnd.choice((3.8,7,7,10))
            elif a<140:h=rnd.choice((7.2,10.6,10.6,13.8,14))
            elif a<500:h=rnd.choice((7.5,10.8,14.2,17.6,21))
            elif a<2500:h=rnd.choice((11,14.5,21,28,35))
            else:h=rnd.choice((12,16,22,30))
        if h>45:kind=4;tall+=1
        elif h>24 and kind==0:kind=5
        cx=sum(q[0] for q in g)/len(g);cz=sum(q[1] for q in g)/len(g)
        c['bld']+=1;put(16+kind,min(255,round(h/1.3)),g)
print(c,'tall',tall,'bytes',len(B))
import zlib;print('gz',len(zlib.compress(bytes(B),9)))
open('src/city.b64','w').write(base64.b64encode(zlib.compress(bytes(B),9)).decode())
b=base64.b64encode
open('src/tex.js','w').write('window.TX={'+','.join('%s:"data:image/webp;base64,%s"'%(k,b(open(f'src/{k}.webp','rb').read()).decode()) for k in('day','nit','cld','reg','rnit','gulf','mid','midm'))+',city:"'+open('src/city.b64').read()+'"}')
# the row the home stands in
for e in L('bld'):
    if e.get('geometry'):
        g=P(e['geometry'])
        if all(abs(x)<34 and abs(z)<34 for x,z in g):print(e['tags'].get('building:levels'),[(round(x,1),round(z,1)) for x,z in g][:6])
