import json,sys
from PIL import Image
o=[]
for n in sys.argv[1:]:
    for s in json.load(open('o/'+n+'plan.json')):
        L=s.split();im=Image.new('RGB',(180,125));px=im.load()
        for j,r in enumerate(L):
            for i,c in enumerate(r):px[i,j]={'.':(110,200,130),'#':(40,40,50),'~':(220,80,60)}[c]
        o.append(im.resize((360,500),0))
W=Image.new('RGB',(370*len(o),500),'white')
for i,m in enumerate(o):W.paste(m,(i*370,0))
W.save('o/plan.png')
