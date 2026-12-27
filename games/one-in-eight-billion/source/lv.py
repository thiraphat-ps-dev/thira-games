# imagery levels, colour matched: world -> region -> gulf -> greater Bangkok (with OSM water, parks, roads)
import numpy as np,json,sys
from PIL import Image,ImageDraw,ImageFilter
Image.MAX_IMAGE_PIXELS=None
which=sys.argv[1]
SEA=np.array([.030,.135,.235]);SH=np.array([.10,.33,.37])
def lift(a): # blue marble is dark: open it up, keep it clean
    a=np.clip(a,0,1)**.74;m=a.mean(-1,keepdims=True);return np.clip(m+(a-m)*1.12,0,1)
def bmsea(a):
    r,g,b=a[...,0],a[...,1],a[...,2];return np.clip((b-np.maximum(r*1.15,g*1.02)-.012)/.04,0,1)*np.clip((.5-r)/.1,0,1)
def paint(a,w,sh): # one sea colour in every level
    c=SEA*(1-sh[...,None])+SH*sh[...,None];return a*(1-w[...,None])+c*w[...,None]
def blur(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
def save(a,n,q=84):
    Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'src/{n}.webp',quality=q,method=4)
def region():
    a=np.asarray(Image.open('sat/r1.jpg').convert('RGB')).astype(np.float32)/255;return a
if which=='world':
    d=np.asarray(Image.open('../space-src/dl/nasa2/world.topo.bathy.200412.3x21600x10800.jpg').convert('RGB').resize((4096,2048),Image.BOX)).astype(np.float32)/255
    w=bmsea(d);w*=(np.linspace(90,-90,2048)[:,None]>-78);sh=np.clip((d[...,1]-.17)/.35,0,1)
    save(paint(lift(d),w,sh),'day',84)
    n=np.asarray(Image.open('../space-src/dl/nasa2/dnb_land_ocean_ice.2012.13500x6750.jpg').convert('RGB').resize((4096,2048),Image.BOX)).astype(np.float32)/255
    v=np.clip((n[...,0]-.12)/.75,0,1)**1.1;v[int(2048*.86):]=0;v[:140]=0;Image.fromarray((v*255).astype(np.uint8)).save('src/nit.webp',quality=68)
    Image.open('../space-src/src/cld.webp').convert('L').save('src/cld.webp',quality=56)
if which=='region':
    a=region();w=bmsea(a);sh=np.clip((blur(1-w,26)-.02)*1.5,0,1)*.8
    o=paint(lift(a),w,sh);save(np.asarray(Image.fromarray((o*255).astype(np.uint8)).resize((2048,1862),Image.LANCZOS)).astype(np.float32)/255,'reg',84)
    n=Image.open('../space-src/dl/nasa2/dnb_land_ocean_ice.2012.13500x6750.jpg').convert('RGB');W,H=n.size
    c=n.crop((int((90+180)/360*W),int((90-24)/180*H),int((112+180)/360*W),int((90-4)/180*H))).resize((1024,931),Image.BICUBIC)
    v=np.clip((np.asarray(c).astype(np.float32)[...,0]/255-.12)/.75,0,1)**1.1;Image.fromarray((v*255).astype(np.uint8)).save('src/rnit.webp',quality=75)
def match(a,land,bbox):
    # move Landsat's land colours to the lifted Blue Marble of the same place
    R=lift(region());H,W=R.shape[:2];x0,y0,x1,y1=bbox
    c=R[int((24-y1)/20*H):int((24-y0)/20*H),int((x0-90)/22*W):int((x1-90)/22*W)]
    cw=bmsea(region()[int((24-y1)/20*H):int((24-y0)/20*H),int((x0-90)/22*W):int((x1-90)/22*W)])<.1
    m0=a[land].mean(0);s0=a[land].std(0);m1=c[cw].mean(0);s1=c[cw].std(0)
    print(which,m0,m1,s0,s1);k=np.clip(s1/s0,.8,1.25);return np.clip((a-m0)*k+m1*.55+m0*.45,0,1)
if which=='gulf':
    B=(99.2,12.35,102.0,15.15);a=np.asarray(Image.open('sat/wC.jpg').convert('RGB')).astype(np.float32)/255
    R=region();H,W=R.shape[:2];c=Image.fromarray((bmsea(R)*255).astype(np.uint8)).crop((int((B[0]-90)/22*W),int((24-B[3])/20*H),int((B[2]-90)/22*W),int((24-B[1])/20*H))).resize((2048,2048),Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    w=np.clip((np.asarray(c).astype(np.float32)/255-.35)/.3,0,1);w[:1000]*=0
    a=match(a,w<.05,B);save(paint(a,w,np.clip((blur(1-w,40)-.02)*1.6,0,1)*.9),'gulf',80)
if which=='mid':
    B=(100.15,13.35,101.0,14.2);N=4096
    im=Image.open('sat/wB.jpg').convert('RGB').resize((N,N),Image.LANCZOS);a=np.asarray(im).astype(np.float32)/255
    P=lambda g:[((p['lon']-B[0])/(B[2]-B[0])*N,(B[3]-p['lat'])/(B[3]-B[1])*N) for p in g]
    L=lambda n:json.load(open(f'osm/{n}.json',encoding='utf8'))['elements']
    # land: join coast ways, close through the south edge
    ways=[P(e['geometry']) for e in L('coast') if len(e['geometry'])>1];ways=[w for w in ways if w[0]!=w[-1]];ch=ways.pop(0);go=1
    while go:
        go=0
        for w in ways:
            if np.hypot(w[0][0]-ch[-1][0],w[0][1]-ch[-1][1])<1: ch=ch+w;ways.remove(w);go=1;break
            if np.hypot(w[-1][0]-ch[0][0],w[-1][1]-ch[0][1])<1: ch=w+ch;ways.remove(w);go=1;break
    print('coast from',ch[0],'to',ch[-1],'left',len(ways))
    sea=Image.new('L',(N,N),0);D=ImageDraw.Draw(sea);l,r=(ch[0],ch[-1]);D.polygon(ch+[(r[0],N+900),(l[0],N+900)],fill=255)
    wt=Image.new('L',(N,N),0);D=ImageDraw.Draw(wt)
    for e in L('water'):
        t=e['tags']
        if e['type']=='relation':
            seg=[P(m['geometry']) for m in e['members'] if m.get('role')=='outer' and m.get('geometry')]
            while seg:
                c=seg.pop(0);go=1
                while go and c[0]!=c[-1]:
                    go=0
                    for s in seg:
                        if s[0]==c[-1]: c=c+s[1:]
                        elif s[-1]==c[-1]: c=c+s[::-1][1:]
                        elif s[-1]==c[0]: c=s+c[1:]
                        elif s[0]==c[0]: c=s[::-1]+c[1:]
                        else: continue
                        seg.remove(s);go=1;break
                if len(c)>2: D.polygon(c,fill=255)
        elif t.get('natural')=='water':
            if t.get('water') in('river','canal') or len(e['geometry'])>3: D.polygon(P(e['geometry']),fill=255 if t.get('water') in('river','canal','lake','reservoir') else 150)
        elif t.get('waterway')=='canal': D.line(P(e['geometry']),fill=170,width=1)
    pk=Image.new('L',(N,N),0);D=ImageDraw.Draw(pk)
    for e in L('parks'):
        if e.get('geometry') and len(e['geometry'])>2 and e['tags'].get('leisure') in('park','golf_course') or e['tags'].get('landuse')=='forest': D.polygon(P(e['geometry']),fill=200)
    rd=Image.new('L',(N,N),0);D=ImageDraw.Draw(rd)
    for k,wd,f in(('secondary',1,90),('primary',1,150),('trunk',2,190),('motorway',2,235)):
        for e in L('roads'):
            if e['tags']['highway']==k: D.line(P(e['geometry']),fill=f,width=wd)
    f=lambda i,r=0:np.asarray(i.filter(ImageFilter.GaussianBlur(r)) if r else i).astype(np.float32)/255
    s=f(sea,.8);a=match(a,s<.01,B)
    w=f(wt,.7);p=f(pk,1)[...,None]*.6;a=a*(1-p)+(a*.45+np.array([.12,.25,.10])*.7)*p
    a=a*(1-w[...,None]*.92)+np.array([.36,.38,.30])*w[...,None]*.92
    q=f(rd,.5)[...,None]*.75;a=a*(1-q)+np.array([.80,.77,.70])*q
    sh=np.clip((blur(1-s,70)-.02)*1.6,0,1)*.9;save(paint(a,s,sh),'mid',80)
    m=np.stack([np.maximum(w,s),f(rd,1.2),f(rd,7)*2.2],-1);Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).resize((2048,2048),Image.BOX).save('src/midm.webp',quality=72)
