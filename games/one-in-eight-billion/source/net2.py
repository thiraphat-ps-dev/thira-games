import json,math,collections,io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from net import *
S1=near(296,62,lambda t:name(t)=='Maha Phruettharam Road')[1]
st=near(324,-272,lambda t:name(t)=='Maha Phruettharam Road')[1]
en=nn(494624940,-1)
R=[];RW=[]
for a,b in((st,S1),(S1,S2),(S2,S3),(S3,en)):
    o=dij(a,b,ok);R+=o[1][:-1];RW+=o[2]
R.append(en);LS=set(R)
# keep main streets that touch the route, out to 230 m
dist={n:0 for n in R};q=[(0,n) for n in R];heapq.heapify(q);keep=set()
while q:
    d,n=heapq.heappop(q)
    if d>dist[n]:continue
    for m,l,w,fw in A.get(n,[]):
        if not ok(W[w][0]) or W[w][0]['highway']=='tertiary' and name(W[w][0]) in('?',):continue
        nd=d+l
        if nd<240 and nd<dist.get(m,1e9):dist[m]=nd;heapq.heappush(q,(nd,m))
E=collections.defaultdict(list)  # directed edges
for w,(t,nd) in W.items():
    if not ok(t):continue
    for a,b in zip(nd,nd[1:]):
        if a in dist and b in dist and P(a)!=P(b):
            ow=t.get('oneway')=='yes'
            ln=int(t.get('lanes','0').split(';')[0] or 0) or {'primary':3,'secondary':3,'tertiary':2}.get(t['highway'],1)
            if not ow:ln=max(1,round(ln/2))
            c=cls[t['highway']]
            for u,v in((a,b),) if ow else ((a,b),(b,a)):
                E[u].append((v,ln,c,name(t),0 if ow else 1))
In=collections.defaultdict(list)
for u in E:
    for e in E[u]:In[e[0]].append((u,)+e[1:])
nodes=set(E)|set(In)
def nb(n):return {e[0] for e in E[n]}|{e[0] for e in In[n]}
def J(n):
    if n in(st,en):return True
    if n in(S1,S2,S3):return False
    if len(nb(n))!=2:return True
    ln={(e[1],e[4]) for e in E[n]}|{(e[1],e[4]) for e in In[n]}
    return len({x[1] for x in ln})>1
L=[]
for u in nodes:
    if not J(u):continue
    for e in E[u]:
        p=[u,e[0]];ls=[(math.dist(P(u),P(e[0])),e[1])];c=e[2];nm=e[3];tw=e[4]
        while not J(p[-1]):
            nx=[f for f in E[p[-1]] if f[0]!=p[-2]]
            if not nx:break
            f=nx[0];ls.append((math.dist(P(p[-1]),P(f[0])),f[1]));p.append(f[0])
        T=sum(x for x,_ in ls);L.append(dict(p=p,n=max(1,round(sum(x*y for x,y in ls)/T)),c=c,nm=nm,tw=tw,l=T))
L=[x for x in L if x['l']>1]
by=collections.defaultdict(list)
for i,x in enumerate(L):by[x['p'][0]].append(i)
for x in L:x['nx']=[j for j in by[x['p'][-1]] if not(L[j]['p'][-1]==x['p'][0] and L[j]['p'][1]==x['p'][-2])]
# bus route as links
i=0;rt=[]
def cover(k):
    for j in by[R[k]]:
        p=L[j]['p']
        if R[k:k+len(p)]==p:return j,len(p)-1
        if p[:len(R)-k]==R[k:]:return j,len(R)-k-1
s=0
while not by.get(R[s]) or not cover(s):s+=1
print('route starts at',s)
k=s
while k<len(R)-1:
    c=cover(k)
    if not c:print('gap at',P(R[k]));k+=1;continue
    rt.append(c[0]);k+=c[1]
def at(n):
    for j in rt:
        if n in L[j]['p']:
            p=L[j]['p'];i=p.index(n);return[j,round(sum(math.dist(P(a),P(b)) for a,b in zip(p[:i],p[1:i+1])),1)]
print('links',len(L),'route',[(j,L[j]['nm'],round(L[j]['l']),L[j]['n'],L[j]['tw']) for j in rt]);print('stops',at(S1),at(S2),at(S3))
deg=collections.Counter()
for x in L:deg[x['p'][-1]]+=1
print('merging nodes on route',[(tuple(round(v) for v in P(L[j]['p'][-1])),[(L[i]['nm'],round(L[i]['l'])) for i in range(len(L)) if L[i]['p'][-1]==L[j]['p'][-1]]) for j in rt if deg[L[j]['p'][-1]]>1])
print('short',[(x['nm'],round(x['l'],1)) for x in L if x['l']<14])
def walk(a,b):
    o=dij(a,b,lambda t:1,0);return[[round(P(n)[0],1),round(P(n)[1],1)] for n in o[1]]
fr=nn(23609995,0)
front=near(-5.6,6.4,lambda t:t['highway'] in('residential','service','living_street','pedestrian','unclassified'))[1]
# what stands near the office stop
x,z=P(S2);B=[]
for e in json.load(open('osm/bld.json',encoding='utf8'))['elements']:
    g=e.get('geometry')
    if not g:continue
    pts=[((p['lon']-LO)*KX,-(p['lat']-LA)*KZ2) for p in g][:-1];cx=sum(p[0] for p in pts)/len(pts);cz=sum(p[1] for p in pts)/len(pts)
    if math.dist((cx,cz),(x,z))<75:
        a=abs(sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(pts,pts[1:]+pts[:1])))/2;B.append((round(math.dist((cx,cz),(x,z))),round(cx),round(cz),round(a),len(pts),e['tags'].get('building:levels'),[(round(p[0]),round(p[1])) for p in pts][:6]))
for b in sorted(B)[:14]:print(b)
print('S2',P(S2),'dir',P(R[R.index(S2)+1]))
out=dict(L=[dict(q=[round(v,1) for n in x['p'] for v in P(n)],n=x['n'],c=x['c'],w=x['tw'],nx=x['nx'],nm=x['nm']) for x in L],R=rt,S=[at(S1),at(S2),at(S3)],W1=walk(front,S1),W3=walk(S3,front))
open('src/bkk/net.js','w',encoding='utf8').write('/* the streets of one bus line, taken from the map: links, lanes, directions, stops, footways */\nconst NET='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
import os;print(os.path.getsize('src/bkk/net.js'),out['W1'])
