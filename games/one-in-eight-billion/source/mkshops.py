# where shops really stand near the house, and what kind they are (OpenStreetMap). No names are taken.
import json,math
LA,LO=13.73369,100.51307;KX=111320*math.cos(math.radians(LA));KZ=110640
K={'restaurant':'eat','fast_food':'eat','cafe':'cafe','ice_cream':'cafe','bakery':'cafe','coffee':'cafe','chocolate':'cafe','convenience':'mart','supermarket':'mart','general':'mart','greengrocer':'mart','kiosk':'mart','pharmacy':'pharm','herbalist':'pharm','hairdresser':'salon','massage':'spa',
'hardware':'iron','car_parts':'iron','motorcycle_repair':'iron','car_repair':'iron','oxygen':'iron','gas':'iron','appliance':'iron','bathroom_furnishing':'iron','paint':'iron','agrarian':'iron','houseware':'iron',
'jewelry':'gold','clothes':'cloth','shoe_repair':'cloth','florist':'flower','books':'book','art':'book','gift':'book','antiques':'book','toys':'book','photo':'book','optician':'book','clinic':'clinic','dentist':'clinic','bank':'bank','bar':'bar','pub':'bar'}
out=[];n={}
for e in json.load(open('osm/bld.json',encoding='utf8'))['elements']:
    t=e.get('tags',{});g=e.get('geometry')
    if not g:continue
    if g[0]==g[-1]:g=g[:-1]
    x=(sum(p['lon'] for p in g)/len(g)-LO)*KX;z=-(sum(p['lat'] for p in g)/len(g)-LA)*KZ
    if max(abs(x),abs(z))>300:continue
    k=K.get(t.get('shop')) or K.get(t.get('amenity'))
    if k:out.append((round(x,1),round(z,1),k));n[k]=n.get(k,0)+1
out.sort(key=lambda s:math.hypot(s[0]+6,s[1]-6))
open('src/bkk/shops.js','w',encoding='utf8',newline='\n').write('/* made by mkshops.py from OpenStreetMap: where shops stand near the house, and their kind */\nconst SHOPS='+json.dumps(out,separators=(',',':'))+';\n');print(len(out),n)
