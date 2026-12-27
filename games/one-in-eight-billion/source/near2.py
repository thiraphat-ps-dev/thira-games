import json,math,collections
LA,LO=13.73369,100.51307;KX=111320*math.cos(math.radians(LA));KZ=110640
E=json.load(open('osm/bld.json',encoding='utf8'))['elements'];S=[]
for e in E:
    t=e.get('tags',{});g=e.get('geometry')
    if not g:continue
    x=(sum(p['lon'] for p in g)/len(g)-LO)*KX;z=-(sum(p['lat'] for p in g)/len(g)-LA)*KZ;d=math.hypot(x,z)
    if d>520:continue
    k=t.get('shop') and 's:'+t['shop'] or t.get('amenity') and 'a:'+t['amenity'] or t.get('tourism') and 't:'+t['tourism']
    if k:S.append((int(d),int(x),int(z),k,t.get('name','')[:26],t.get('building:levels')))
S.sort();print(len(S),collections.Counter(s[3] for s in S).most_common())
for s in S[:110]:print(*s)
C=collections.Counter()
for q in json.load(open('osm/streets.json',encoding='utf8'))['elements']+json.load(open('osm/roads.json',encoding='utf8'))['elements']:
    g=q.get('geometry')
    if g and min(math.hypot((p['lon']-LO)*KX,(p['lat']-LA)*KZ) for p in g)<520:C[(q['tags'].get('highway'),q['tags'].get('name'))]+=1
print(C.most_common(70))
