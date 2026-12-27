import json,math,collections
LA,LO=13.73369,100.51307;KX=111320*math.cos(math.radians(LA));KZ=110640
d=json.load(open('osm/bld.json',encoding='utf8'));E=d['elements'];print(len(E),collections.Counter(e['type'] for e in E))
keys=collections.Counter();N=[]
for e in E:
    t=e.get('tags',{});g=e.get('geometry') or (e.get('members',[{}])[0].get('geometry') if e.get('members') else None)
    if not g:continue
    x=sum(p['lon'] for p in g)/len(g);z=sum(p['lat'] for p in g)/len(g);x=(x-LO)*KX;z=-(z-LA)*KZ
    if math.hypot(x,z)<450:
        N.append((round(math.hypot(x,z)),round(x),round(z),t))
        for k in t:keys[k]+=1
print(len(N),keys.most_common(30))
for n in sorted(N,key=lambda n:n[0]):
    t=n[3]
    if any(k in t for k in('name','shop','amenity','tourism','office')):print(n[0],n[1],n[2],{k:v for k,v in t.items() if k in('name','name:en','shop','amenity','tourism','office','building','religion')})
for f in('streets','roads','parks'):
    e=json.load(open(f'osm/{f}.json',encoding='utf8'))['elements'];print(f,len(e),e[0].get('tags'))
    S=collections.Counter()
    for q in e:
        g=q.get('geometry')
        if not g:continue
        m=min(math.hypot((p['lon']-LO)*KX,(p['lat']-LA)*KZ) for p in g)
        if m<350:S[(q['tags'].get('highway') or q['tags'].get('leisure'),q['tags'].get('name'),q['tags'].get('name:en'))]+=1
    print(S.most_common(50))
