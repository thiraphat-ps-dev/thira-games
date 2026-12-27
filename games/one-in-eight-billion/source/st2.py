import json,collections
for n,k in(('water','natural'),('roads','highway'),('streets','highway'),('parks','leisure'),('rail','railway'),('coast','natural')):
    d=json.load(open(f'osm/{n}.json',encoding='utf8'))['elements'];print(n,len(d),collections.Counter(e['tags'].get(k) or e['tags'].get('waterway') or e['tags'].get('landuse') for e in d).most_common(8),'pts',sum(len(e.get('geometry',[])) for e in d))
