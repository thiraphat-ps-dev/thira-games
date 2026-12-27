import json,math,heapq,sys
LA,LO=13.73369,100.51307
kx=111320*math.cos(math.radians(LA));kz=110600
N={};A={};W={}
def add(f,cls):
    for e in json.load(open(f'osm/{f}.json',encoding='utf8'))['elements']:
        t=e.get('tags',{});h=t.get('highway')
        if h not in cls:continue
        nd=e['nodes'];g=e['geometry']
        W[e['id']]=(t,nd)
        for n,p in zip(nd,g):N[n]=((p['lon']-LO)*kx,-(p['lat']-LA)*kz)
        ow=t.get('oneway')
        for a,b in zip(nd,nd[1:]):
            l=math.dist(N[a],N[b])
            A.setdefault(a,[]).append((b,l,e['id'],1 if ow!='-1' else 0));A.setdefault(b,[]).append((a,l,e['id'],0 if ow=='yes' else 1))
main={'trunk','primary','secondary','tertiary','primary_link','secondary_link'}
add('roads',main);add('streets',{'tertiary','residential','unclassified','living_street','primary_link','trunk_link','service','pedestrian'})
def near(x,z,ok=lambda t:1):
    return min((math.dist(N[n],(x,z)),n) for w,(t,nd) in W.items() if ok(t) for n in nd)
def dij(s,g,ok,dirn=1):
    D={s:0};P={};q=[(0,s)]
    while q:
        d,n=heapq.heappop(q)
        if n==g:break
        if d>D[n]:continue
        for m,l,w,fw in A.get(n,[]):
            if dirn and not fw:continue
            c=ok(W[w][0])
            if not c:continue
            if d+l*c<D.get(m,1e18):D[m]=d+l*c;P[m]=(n,w);heapq.heappush(q,(d+l*c,m))
    if g not in D:return None
    r=[g];ws=[]
    while r[-1]!=s:n,w=P[r[-1]];r.append(n);ws.append(w)
    return D[g],r[::-1],ws[::-1]
big=lambda t:1 if t['highway'] in main and t['highway']!='trunk' else 0
if __name__=='__main__':
    ck=lambda t:t.get('name:en')=='Charoen Krung Road'
    for nm,x,z in(('A',163,82),('B',100,-120)):
        s=near(x,z,ck)[1]
        for tn,tx,tz in(('silom-ck',400,1270),('silom500',800,1115),('siphraya',870,282),('surawong',624,847),('samyan',1650,140),('hualam',400,-500),('yaowarat',-500,-800),('phahurat',-1300,-1478)):
            g=near(tx,tz,big)[1];o=dij(s,g,big);b=dij(g,s,big)
            def names(r):
                L=[]
                for w in r[2]:
                    n=W[w][0].get('name:en','?')
                    if not L or L[-1]!=n:L.append(n)
                return round(r[0]),L
            print(nm,tn,'OUT',names(o) if o else None,'BACK',names(b) if b else None)
