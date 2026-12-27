# streets that OpenStreetMap has no houses on yet: put plausible rows of houses there
import re
s=open('pack.py',encoding='utf8').read()
s=s.replace("print(c,'tall'","""
from PIL import Image,ImageDraw
S=4;NN=8000//S*2;occ=Image.new('L',(4000,4000),0);D=ImageDraw.Draw(occ);pt=lambda p:[((x+4000)/2,(z+4000)/2) for x,z in p]
for a in BL:D.polygon(pt(a),fill=255)
for e in L('water'):
    if e['tags'].get('natural')=='water':
        for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])]):
            if len(g)>2:D.polygon(pt(g),fill=255)
    elif e.get('geometry'):D.line(pt(P(e['geometry'])),fill=255,width=5)
for e in L('parks'):
    for g in (outers(e) if e['type']=='relation' else [P(e['geometry'])]):
        if len(g)>2:D.polygon(pt(g),fill=255)
RD=[]
for n in('streets','roads'):
    for e in L(n):
        g=P(e['geometry']);w=W[e['tags']['highway']][1]
        if near(g,4000):D.line(pt(g),fill=255,width=max(1,round((w+2)/2)));RD.append((w,g,e['tags']['highway']))
px=occ.load()
def free(q):
    x0=min(p[0] for p in q);x1=max(p[0] for p in q);z0=min(p[1] for p in q);z1=max(p[1] for p in q)
    i=0
    for a in range(6):
        for b in range(5):
            u,v=.04+.92*a/5,.06+.88*b/4;X=(q[0][0]*(1-u)+q[1][0]*u)*(1-v)+(q[3][0]*(1-u)+q[2][0]*u)*v;Z=(q[0][1]*(1-u)+q[1][1]*u)*(1-v)+(q[3][1]*(1-u)+q[2][1]*u)*v
            X=int((X+4000)/2);Z=int((Z+4000)/2)
            if not(0<=X<4000 and 0<=Z<4000) or px[X,Z]:return 0
    return 1
for row in range(3):
    for w,g,hw in RD:
        if hw.startswith('motor'):continue
        for i in range(len(g)-1):
            ax,az=g[i];dx,dz=g[i+1][0]-ax,g[i+1][1]-az;l=math.hypot(dx,dz)
            if l<8:continue
            dx/=l;dz/=l
            for sd in(1,-1):
                nx,nz=-dz*sd,dx*sd;t=rnd.uniform(1,6);run=0
                while t<l-5:
                    if run<=0:run=rnd.randint(3,9);t+=rnd.choice((0,2,5));W1=rnd.choice((4.4,8,9.5,11)) if row or w<8 else 4.4;dp_=rnd.uniform(10,15);H=rnd.choice((4,7,7,7.4,10.4)) if W1>5 else rnd.choice((7.2,10.6,10.6,14));K=1 if W1>5 else 0
                    run-=1;o=w/2+3+row*(dp_+5)+(2 if K else 0);gap=1.6 if K else 0
                    q=[(ax+dx*t+nx*o,az+dz*t+nz*o),(ax+dx*(t+W1)+nx*o,az+dz*(t+W1)+nz*o)];q+=[(q[1][0]+nx*dp_,q[1][1]+nz*dp_),(q[0][0]+nx*dp_,q[0][1]+nz*dp_)]
                    t+=W1+gap
                    if t<l+2 and free(q):
                        D.polygon(pt(q),fill=255)
                        if area(q)<0:q=q[::-1]
                        put(16+K,round(H/1.3),q);c['made']+=1
print(c,'tall'""")
s=s.replace("rnd=random.Random(5);tall=0","rnd=random.Random(5);tall=0;BL=[]").replace("c['bld']+=1;put(","BL.append(g);c['bld']+=1;put(")
open('pack2.py','w',encoding='utf8').write(s)
