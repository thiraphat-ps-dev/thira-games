# the streets of the bus loop, from the map already on disk: links with lanes and direction, junctions, walking ways, the office
import json,math,collections
from rt import *
KX,KZ=kx,kz
KX2=111320*math.cos(math.radians(LA));KZ2=110640
def P(n):x,z=N[n];return(x,z*KZ2/kz)
name=lambda t:t.get('name:en') or t.get('name') or '?'
cls={'trunk':1,'primary':1,'secondary':2,'tertiary':3,'primary_link':3,'secondary_link':3}
# close the hole in the map at the top of the loop
def nn(w,i):return W[w][1][i]
def bridge(a,b,nm='Charoen Krung Road'):
    k=-len(W)-1;W[k]=({'highway':'secondary','name:en':nm,'oneway':'yes','lanes':'3'},[a,b]);l=math.dist(N[a],N[b]);A.setdefault(a,[]).append((b,l,k,1));A.setdefault(b,[]).append((a,l,k,0))
bridge(nn(494624940,-1),nn(24715228,0),'Khao Lam Road');bridge(nn(494624940,-1),nn(25745335,0),'Song Wat Road');bridge(nn(175257878,-1),nn(24715228,0),'Khao Lam Road')
ok=lambda t:1 if t['highway'] in cls and t['highway']!='trunk' else 0
S1=near(322,-60,lambda t:name(t)=='Maha Phruettharam Road')[1]
S2=near(615,700,lambda t:name(t)=='Maha Set Road')[1]
S3=near(163,82,lambda t:name(t)=='Charoen Krung Road')[1]
loop=[];tot=0
for a,b in((S1,S2),(S2,S3),(S3,S1)):
    o=dij(a,b,ok);assert o,(P(a),P(b));tot+=o[0];loop+=o[1][:-1]
    L=[]
    for w in o[2]:
        if not L or L[-1]!=name(W[w][0]):L.append(name(W[w][0]))
    print(round(o[0]),L)
print('loop',round(tot),len(loop));LS=set(loop)
# walking
wk=lambda t:1
H=(0,0)
if __name__=='__main__':
    front=near(-5.6+0,6.4,lambda t:t['highway'] in('residential','service','living_street','pedestrian','unclassified'))
    print('front',front[0],P(front[1]))
    for nm,s in(('to S1',S1),('to S3',S3)):
        o=dij(front[1],s,wk,0);print(nm,round(o[0]),[(round(P(n)[0]),round(P(n)[1])) for n in o[1]],[name(W[w][0]) for w in dict.fromkeys(o[2])])
    # everything main that touches the loop
    T=collections.Counter()
    for w,(t,nd) in W.items():
        if ok(t) and LS&set(nd):T[(name(t),t['highway'],t.get('oneway'),t.get('lanes'))]+=1
    for k in T:print(k)
