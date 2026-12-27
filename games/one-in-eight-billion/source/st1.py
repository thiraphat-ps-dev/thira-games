import json,collections
d=json.load(open('osm/bld.json',encoding='utf8'))['elements'];print('bld',len(d),collections.Counter(e['type'] for e in d))
print('levels',sum('building:levels' in e['tags'] for e in d),'height',sum('height' in e['tags'] for e in d),collections.Counter(e['tags']['building'] for e in d).most_common(16))
print('pts',sum(len(e.get('geometry',[])) for e in d))
def h(t):
    try: return float(t.get('height','0').split()[0]) or float(t.get('building:levels',0))*3.4
    except: return 0
for e in sorted(d,key=lambda e:-h(e['tags']))[:14]: print(round(h(e['tags'])),e['tags'].get('name:en') or e['tags'].get('name'),e['bounds']['minlat'],e['bounds']['minlon'])
