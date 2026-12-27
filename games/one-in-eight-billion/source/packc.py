# OSM -> compact binary: local metres (x east, z south) from the home, quarter-metre steps
import json,math,base64,struct,random,collections
LAT,LON=30.042266,31.258602;KX=111320*math.cos(math.radians(LAT));KZ=110640;LIM=4300
L=lambda n:json.load(open(f'cairo/osm/{n}.json',encoding='utf8'))['elements']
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
def outers(e,role='outer'):
    seg=[P(m['geometry']) for m in e['members'] if m.get('role')==role and m.get('geometry')];out=[]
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
ISL=[]
for e in L('water'):
    if e['type']=='relation' and e['tags'].get('natural')=='water':
        for g in outers(e,'inner'):
            if len(g)>3 and abs(area(g))>1500 and near(g):
                ISL.append(g);g=ring(clip(g),.8)
                if len(g)>2:c['island']+=put(3,7,g)
for e in L('parks'):
    t=e['tags'];k=t.get('leisure') or t.get('landuse')
    for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])]):
        if near(g) and len(g)>3:
            g=clip(g);g=ring(g,.8) if g else g
            if len(g)>2:c['green']+=put(3,{'park':0,'garden':0,'forest':0,'grass':1,'pitch':2,'golf_course':1,'farmland':1,'cemetery':4}.get(k,1),g)
W={'motorway':(0,18),'trunk':(1,16),'primary':(1,14),'secondary':(1,12),'tertiary':(2,9),'motorway_link':(0,8),'trunk_link':(1,7),'primary_link':(1,7),'residential':(3,6),'unclassified':(3,6),'living_street':(3,5),'service':(3,4),'pedestrian':(4,4),'footway':(4,2.4)}
for n in('streets','roads'):
    for e in L(n):
        g=P(e['geometry']);t=e['tags']
        if not near(g) or t.get('tunnel')=='yes':continue
        k,w=W[t['highway']]
        if t['highway']=='footway' and ((t.get('footway') in('sidewalk','crossing')) or not near(g,1600)):continue
        if t['highway'] in('residential','unclassified') and near(g,1300):
            nm=t.get('name:en','');w=6 if 'Street' in nm else 3.4 if 'Alley' in nm or 'Zuqaq' in nm or 'Atafet' in nm or 'Darb' in nm else 4.4
            if 'Al Darb Al Ahmar' in nm or 'Moez' in nm:w=6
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
def cx_(g,k=0):return sum(q[k] for q in g)/len(g)
def ht(t):
    try:
        h=float(t.get('height','0').split()[0])
        if h>2:return h
    except:pass
    try:return float(t['building:levels'].split(';')[0])*3.4+.6
    except:return 0
rnd=random.Random(5);tall=0;BL=[]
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
            if cx_(g)>900 and cx_(g,1)<700 and a<160:h=rnd.choice((3.2,3.6,4,6.6))
            elif a<45:h=rnd.choice((3.8,7,7,10))
            elif a<140:h=rnd.choice((7.2,10.6,10.6,13.8,14))
            elif a<500:h=rnd.choice((7.5,10.8,14.2,17.6,21))
            elif a<2500:h=rnd.choice((11,14.5,21,28,35))
            else:h=rnd.choice((12,16,22,30))
        if h>45:kind=4;tall+=1
        elif kind==0 and h<34 and a<900 and rnd.random()<.34:kind=1
        cx=sum(q[0] for q in g)/len(g);cz=sum(q[1] for q in g)/len(g)
        BL.append(g);c['bld']+=1;put(16+kind,min(255,round(h/1.3)),g)

from PIL import Image,ImageDraw
M=4096;S=8000/M;occ=Image.new('L',(M,M),0);D=ImageDraw.Draw(occ);pt=lambda p:[((x+4000)/S,(z+4000)/S) for x,z in p]
for g in BL:
    if len(g)>2:D.polygon(pt(g),fill=255)
for e in L('water'):
    if e['tags'].get('natural')=='water':
        for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])]):
            if len(g)>2:D.polygon(pt(g),fill=255)
for g in ISL:D.polygon(pt(g),fill=0)
for g in BL:
    if len(g)>2:D.polygon(pt(g),fill=255)
for e in L('parks'):
    for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])]):
        if len(g)>2:D.polygon(pt(g),fill=255)
MS=json.load(open('cairo/osm/misc.json',encoding='utf8'))['elements']
CIT=[P(e['geometry']) for e in MS if e['tags'].get('name:en')=='Salah El Din Citadel'][0];D.polygon(pt(CIT),fill=255)
# rail yards and wide roads stay open; everything finer than 2 m is tested against a second, sharper map near the house
RD=[]
for n in('streets','roads'):
    for e in L(n):
        t=e['tags']
        if t.get('footway') in('sidewalk','crossing') or t.get('tunnel')=='yes':continue
        g=P(e['geometry']);w=W[t['highway']][1];nm=t.get('name:en','')
        if t['highway'] in('residential','unclassified') and near(g,1300):w=6 if 'Street' in nm else 3.4 if 'Alley' in nm or 'Zuqaq' in nm or 'Atafet' in nm or 'Darb' in nm else 4.4
        if 'Al Darb Al Ahmar' in nm or 'Moez' in nm:w=6
        if near(g,4000):D.line(pt(g),fill=255,width=max(1,round(w/S)));RD.append((w,g,t['highway'],t))
for e in L('rail'):
    if e['tags']['railway']!='subway' and e['tags'].get('tunnel')!='yes':D.line(pt(P(e['geometry'])),fill=255,width=5)
FM=4000;FS=1200/FM;fo=occ.crop((int(3400/S),int(3400/S),int(4600/S),int(4600/S))).resize((FM,FM),Image.NEAREST);fo=Image.new('L',(FM,FM),0);FD=ImageDraw.Draw(fo);fp=lambda p:[((x+600)/FS,(z+600)/FS) for x,z in p]
for g in BL:
    if len(g)>2 and near(g,650):FD.polygon(fp(g),fill=255)
for e in L('parks'):
    for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])]):
        if len(g)>2 and near(g,650):FD.polygon(fp(g),fill=255)
for w,g,hw,t in RD:
    if near(g,700):FD.line(fp(g),fill=255,width=round((w+.6)/FS))
px=occ.load();fx=fo.load()
def free(q):
    fine=all(abs(x)<590 and abs(z)<590 for x,z in q);na,nb=(9,9) if fine else (6,6)
    for a in range(na):
        for b in range(nb):
            u,v=.03+.94*a/(na-1),.03+.94*b/(nb-1);X=(q[0][0]*(1-u)+q[1][0]*u)*(1-v)+(q[3][0]*(1-u)+q[2][0]*u)*v;Z=(q[0][1]*(1-u)+q[1][1]*u)*(1-v)+(q[3][1]*(1-u)+q[2][1]*u)*v
            if fine:
                if fx[int((X+600)/FS),int((Z+600)/FS)]:return 0
            else:
                X=int((X+4000)/S);Z=int((Z+4000)/S)
                if not(0<=X<M and 0<=Z<M) or px[X,Z]:return 0
    return 1
def mark(q):D.polygon(pt(q),fill=255);FD.polygon(fp(q),fill=255)
HA=2.579;sn,cs=math.sin(HA),math.cos(HA);H=lambda x,z:(x*cs+z*sn,-x*sn+z*cs)
mark([H(-3.12,.2),H(3.12,.2),H(3.12,-16.7),H(-3.12,-16.7)]);made=[];R0=c.copy()
def lot(q,H_,K):
    mark(q)
    if area(q)<0:q=q[::-1]
    c['made']+=1;made.append((q,H_,K))
# the two neighbours lean on the house itself
lot([H(-12.4,-.3),H(-3.14,.1),H(-3.14,-14),H(-12.4,-14)],13.4,0);lot([H(3.14,.1),H(11,-.2),H(11,-13),H(3.14,-13)],10.2,1)
for row in range(4):
    for w,g,hw,t in RD:
        if hw.startswith('motor') or hw in('trunk','trunk_link','primary_link') or t.get('bridge'):continue
        for i in range(len(g)-1):
            ax,az=g[i];dx,dz=g[i+1][0]-ax,g[i+1][1]-az;l=math.hypot(dx,dz)
            if l<5:continue
            dx/=l;dz/=l;old=math.hypot(ax,az)<1500
            for sd in(1,-1):
                nx,nz=-dz*sd,dx*sd;t_=rnd.uniform(0,2.5)
                while t_<l-3:
                    W1=rnd.uniform(6,11.5) if old else rnd.uniform(9,16);o=w/2+rnd.uniform(.4,.9)+row*(13 if old else 15);ok=0
                    for dp_ in((15,11.5,8.5,6) if row==0 else (13,9,6)):
                        q=[(ax+dx*t_+nx*o,az+dz*t_+nz*o),(ax+dx*(t_+W1)+nx*o,az+dz*(t_+W1)+nz*o)];q+=[(q[1][0]+nx*dp_,q[1][1]+nz*dp_),(q[0][0]+nx*dp_,q[0][1]+nz*dp_)]
                        if t_+W1<l+4 and free(q):ok=1;break
                    if ok:
                        lv=rnd.choice((2,3,3,4,4,5,5,6)) if old else rnd.choice((4,5,5,6,7,8,9,10,11));near_=math.hypot(ax,az)<140
                        if near_:lv=min(lv,4)
                        lot(q,lv*3.2+.8,1 if rnd.random()<(.24 if old else .42) else 0);t_+=W1+.05
                    else:t_+=1.6
for q,H_,K in made:put(16+K,round(H_/1.3),q)
# the bread round: down the street, through the old gate, up the long market street
import heapq
G={};nd={}
for n in('streets',):
    for e in L(n):
        if e['tags'].get('footway') in('sidewalk','crossing'):continue
        for a,b_,pa,pb in zip(e['nodes'],e['nodes'][1:],P(e['geometry']),P(e['geometry'])[1:]):
            if abs(pa[0])<700 and abs(pa[1])<700:
                d=math.hypot(pa[0]-pb[0],pa[1]-pb[1])*(1 if 'Moez' in e['tags'].get('name:en','') or 'Darb Al Ahmar' in e['tags'].get('name:en','') else 1.6);nd[a]=pa;nd[b_]=pb;G.setdefault(a,[]).append((b_,d));G.setdefault(b_,[]).append((a,d))
def way(a,b_):
    s0=min(nd,key=lambda k:math.dist(nd[k],a));s1=min(nd,key=lambda k:math.dist(nd[k],b_));Q=[(0,s0)];D_={s0:0};pr={}
    while Q:
        d,n=heapq.heappop(Q)
        if n==s1:break
        for m,w in G[n]:
            if d+w<D_.get(m,1e9):D_[m]=d+w;pr[m]=n;heapq.heappush(Q,(d+w,m))
    r=[s1]
    while r[-1]!=s0:r.append(pr[r[-1]])
    return [nd[k] for k in r[::-1]]
RT=[H(0,4.0)]+[p for p in way((-11,-12),(28,-255))];RT=dp(RT,.4)
print('route',len(RT),sum(math.dist(a,b_) for a,b_ in zip(RT,RT[1:])),RT[:6],RT[-1])
ms=[]
for w in json.load(open('cairo/osm/worship.json',encoding='utf8'))['elements']:
    q=w.get('center') or w;x=(q['lon']-LON)*KX;z=(LAT-q['lat'])*KZ;t=w['tags']
    if abs(x)<4100 and abs(z)<4100:ms.append([round(x),round(z),1 if t.get('religion')=='christian' else 0,t.get('name:en','')])
print(len(ms),'holy places')
B_=[e for e in L('bld') if e.get('geometry') and e['tags'].get('name:en') in('Bab Zuweila','Mosque of Muhammad Ali')]
for e in B_:print(e['tags'].get('name:en'),[(round(x),round(z)) for x,z in P(e['geometry'])][:40])
WL=[[[round(x),round(z)] for x,z in dp(P(e['geometry']),1.5)] for e in MS if e['tags'].get('historic')=='citywalls' and near(P(e['geometry']),4000)]
json.dump({'route':[[round(x,1),round(z,1)] for x,z in RT],'holy':ms,'cit':[[round(x),round(z)] for x,z in ring(CIT,3)],'walls':WL},open('cairo/out/extra.json','w'),separators=(',',':'),ensure_ascii=False)
print(c,'tall',tall,'bytes',len(B))
import zlib;print('gz',len(zlib.compress(bytes(B),9)))
open('cairo/out/city.b64','w').write(base64.b64encode(zlib.compress(bytes(B),9)).decode())
