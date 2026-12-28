/* ---- nine holes. x is right, d is metres down the hole ---- */
const smin=(a,b,k)=>{const h=cl(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h)};
const blob=(x,z,cx,cz,rx,rz,ro,s)=>{const dx=x-cx,dz=z-cz,c=Math.cos(ro),q=Math.sin(ro),a=(dx*c+dz*q)/rx,b=(-dx*q+dz*c)/rz,r=Math.hypot(a,b),t=Math.atan2(b,a);return (r-(1+.11*Math.sin(2*t+s)+.07*Math.sin(3*t+s*2.3)))*Math.min(rx,rz)};
const sdT=(x,z)=>Math.hypot(Math.max(0,Math.abs(x)-3),Math.max(0,Math.abs(z-1)-5))-1.6;
const wb=(x,z,a=7,b=2.2)=>(nz(x/60,z/60,1)-.5)*a+(nz(x/17,z/17,1)-.5)*b,G2=(v,m,w)=>Math.exp(-(((v-m)/w)**2));
const segD=(L0,x,d)=>{let m=1e9;for(let i=0;i<L0.length-1;i++){const a=L0[i],b=L0[i+1],dx=b[0]-a[0],dz=b[1]-a[1],h=cl(((x-a[0])*dx+(d-a[1])*dz)/(dx*dx+dz*dz)),q=Math.hypot(x-a[0]-dx*h,d-a[1]-dz*h);if(q<m)m=q}return m};
const curve=(P,n)=>{const c=new T.CatmullRomCurve3(P.map(p=>new V3(p[0],0,p[1]))),o=[];for(let i=0;i<=n;i++){const p=c.getPoint(i/n);o.push([p.x,p.z])}return o};
const BURN=curve([[-230,176],[-120,150],[-50,128],[10,119],[52,142],[62,195],[50,250],[22,284],[-30,296],[-110,318],[-230,352]],64);
const HOLES=[
{n:'The Cove',par:4,pin:[65,338],g:[62,335,14.5,12,.5,1.2],gl:11.7,gs:[.006,.0125],te:17.25,gn:260,az:[-.55,.80],bow:1,seed:[.21,.63],
 fw:[[[-5,86,9],[-9,120,15],[-9,160,18],[-3,200,18],[12,238,16],[31,272,13],[47,298,11],[56,316,9]]],rt:[[2,212]],
 bk:[[-27,196,4.2,3.4,.3,1],[-33,207,3.2,2.8,.1,3],[21,247,3.4,3.1,.9,2],[44,318,4.2,3,.7,4],[82,327,3.3,4.4,.2,5],[50,352,4,2.9,-.5,6],[8,150,3.1,2.9,0,7]],
 coast:(x,z)=>{const d=-z,cx=92-54*G2(d,222,40)+9*Math.sin(d*.031)+5*Math.sin(d*.083+1)+26*sm(60,-40,d),cz=394+Math.max(0,-x-10)*.9+7*Math.sin(x*.06);return smin((cx-x)*.86,(cz-d)*.8,14)+wb(x,z)},
 shape:(x,d,h,F,n)=>h+sm(-40,-185,x)*(15+n(800,2,.6)*18)+sm(300,335,d)*2.6*sm(-30,30,x)-1.7*G2(d,78,24)*sm(-60,-10,x)},
{n:'The Thimble',par:3,pin:[6,133],g:[4,131,10.5,9,.2,2.6],gl:8.2,gs:[-.008,.012],te:23,az:[-.93,.36],bow:1,seed:[.71,.18],heath:-.03,
 fw:[[[1,100,6],[2,110,7],[3,118,7]]],rt:[],bk:[[-9,122,3.2,3.6,.2,1],[17,124,3,3.4,.4,2],[-8,139,3.2,2.8,.6,3],[18,138,2.7,3,.1,5],[5,115.5,2.9,2.4,0,6]],
 coast:(x,z)=>{const d=-z;return smin((268-d+.35*x)*.8,(150-x)*.9,20)+wb(x,z)},
 shape:(x,d,h,F,n)=>{const q=Math.hypot(x-4,d-131)+.01;h=mix(h,4.6,.8*sm(62,20,Math.hypot((x-2)*.8,d-72)));return h+(7.5+n(60,2)*9)*G2(q,34,11)*sm(-.9,.1,(d-131)/q)+sm(-45,-190,x)*18}},
{n:'The Burn',par:4,pin:[-7,331],g:[-5,328,14,12.5,.1,.4],gl:5.4,gs:[.007,.011],te:9.2,az:[.52,.85],bow:.8,seed:[.05,.37],heath:.05,low:1,lv:3.7,tint:[.86,1.02,.92],
 fw:[[[0,66,11],[-2,90,14],[-3,106,14]],[[0,134,15],[2,170,19],[-2,215,19],[-7,250,17],[-8,274,13]]],rt:[[1,206]],
 bk:[[-25,214,3.6,3,.2,1],[23,232,3.4,3.2,.5,2],[-23,322,3.4,3.8,.2,3],[13,335,3,3.6,.3,4],[27,190,3,3,.1,6]],
 coast:()=>60,shape:(x,d,h,F,n)=>h+(sm(-60,-200,x)+sm(75,200,x))*17+sm(380,520,d)*16,
 post:(x,d,h)=>{const s=segD(BURN,x,d)+(nz(x/13,d/13,1)-.5)*1.1;if(s>34)return h;const v=.75+Math.max(0,s-3)*.13;h=mix(h,Math.min(h,v),sm(34,9,s)*(s<5?1:1));if(s<9)h=mix(h,v,sm(9,4,s));return mix(h,-.7,sm(3.5,1.7,s))}},
{n:'Long Acre',par:5,pin:[-10,477],g:[-8,474,15,12,.4,3.1],gl:12.4,gs:[-.006,.012],te:15.5,az:[-.22,.97],bow:.5,seed:[.42,.77],heath:.13,tint:[.70,1.06,.80],
 fw:[[[-2,78,12],[8,140,19],[20,200,20],[14,260,17],[-14,312,16],[-34,362,16],[-32,412,13],[-20,446,9]]],rt:[[16,206],[-33,376]],
 bk:[[41,208,3.8,3.2,.2,1],[-6,232,3.6,3,.6,2],[-12,352,3.6,3.2,.2,3],[-54,372,3.4,3.4,.1,4],[-26,470,3.4,4,.2,5],[8,464,3.6,3,.5,6]],
 coast:()=>60,shape:(x,d,h,F,n)=>h+(sm(-70,-210,x)+sm(80,190,x))*(18+n(300,2)*20)+sm(490,570,d)*9},
{n:'The Stack',par:3,gn:800,pin:[4,171],g:[2,168,13.5,11.5,.3,4],gl:18.4,gs:[.008,.012],te:24.5,az:[.80,-.60],bow:0,seed:[.63,.52],
 fw:[[[-12,156,7],[-14,168,8],[-9,179,7]]],rt:[],bk:[[14,157,3,2.7,.2,1],[-9,160.5,2.7,2.5,.1,3],[17,175,2.6,3.2,.2,5]],rk:1,
 coast:(x,z)=>{const d=-z,w=wb(x,z,9,3);let c=Math.max((42+10*Math.sin(x*.05)-d)*.8+Math.max(0,-x-60)*.4,(-88-x+9*Math.sin(d*.05))*.8)+w;c=Math.max(c,31-Math.hypot(x-1,(d-168)*1.08)+w*.6);for(const[a,b,r]of[[46,112,8],[62,146,5.5],[-46,196,7],[40,214,9],[-30,96,4.5]])c=Math.max(c,r-Math.hypot(x-a,d-b)+w*.35);return c},
 shape:(x,d,h,F,n)=>{const q=Math.hypot(x-1,d-168);h=mix(h,18.2+n(60,2)*4,sm(44,30,q));if(d>58&&q>40&&x>-70)h=mix(h,13+n(90,0)*16,1);return h+sm(-90,-200,x)*12+sm(60,0,d)*7}},
{n:'Pinewood',par:4,pin:[-86,329],g:[-84,327,13.5,12,.7,5.2],gl:11,gs:[.011,.006],te:13.5,az:[-.96,-.27],bow:0,seed:[.33,.11],heath:-.02,tint:[.62,.80,.72],
 fw:[[[2,78,11],[4,140,15],[2,198,17],[-16,246,15],[-44,284,13],[-66,308,10]]],rt:[[0,216]],bk:[[21,216,3.6,3.2,.2,1],[14,232,3.2,3,.6,2],[-62,322,3.2,3.6,.3,3],[-92,312,3.6,2.9,.2,4],[-101,332,3,3.4,.1,6]],
 coast:()=>60,shape:(x,d,h,F,n)=>h+sm(60,190,x)*14+sm(-120,-215,x)*10+sm(380,540,d)*14},
{n:'Low Tide',par:4,pin:[18,264],g:[16,262,11.5,13.5,.2,.9],gl:6.4,gs:[.010,.012],te:14,az:[.72,-.69],bow:0,seed:[.86,.30],heath:.04,beach:1,lv:6.2,
 fw:[[[-12,72,11],[-19,120,15],[-17,170,15],[-6,212,12],[5,240,9]]],rt:[[-15,192]],bk:[[-3,190,3.2,3,.2,1],[-32,182,3.4,3.2,.3,2],[1,262,3,3.8,.1,3],[20,243,3.2,2.7,.4,5]],
 coast:(x,z)=>{const d=-z,cx=50+13*Math.sin(d*.0155+.6)+30*sm(50,-20,d);return (cx-x)*.9+wb(x,z,6,1.2)},shape:(x,d,h,F,n)=>h+sm(-36,-170,x)*(20+n(260,2)*20)},
{n:'The Saddle',par:5,pin:[22,470],g:[20,467,14,12.5,.2,2.2],gl:10.5,gs:[-.007,.011],te:19,az:[-.16,-.985],bow:0,seed:[.12,.88],heath:.10,tint:[1.06,1.0,.92],
 fw:[[[0,86,11],[-14,140,15],[-22,196,16],[-6,250,11],[16,306,15],[26,362,16],[22,408,13],[20,438,9]]],rt:[[-20,202],[25,370]],
 bk:[[-42,200,3.6,3.4,.2,1],[2,205,3.4,3.2,.4,2],[45,352,3.6,3.2,.1,3],[5,372,3.4,3.6,.6,4],[36,462,3.2,3.8,.2,5],[8,452,3.4,2.8,.2,6]],
 coast:(x,z)=>(640+z)*.8+wb(x,z),shape:(x,d,h,F,n)=>h+sm(12,62,F)*sm(30,95,d)*(11+n(520,2,.3)*36+n(230,2,.1)*9)+6.5*G2(d,252,34)*sm(60,20,F)},
{n:'Lamplight',par:4,pin:[-8,366],g:[-6,363,15,12,.2,1.7],gl:10.6,gs:[.006,.012],te:16,az:[.50,-.866],bow:0,seed:[.55,.94],tint:[.9,1,.9],heath:.03,
 fw:[[[0,80,12],[6,140,17],[10,200,18],[4,260,17],[-4,310,14],[-5,338,10]]],rt:[[9,210]],bk:[[31,204,3.6,3.2,.1,1],[-14,216,3.4,3,.5,2],[-22,300,3.2,3.4,.2,3],[14,356,3.2,3.8,.2,4],[-25,358,3,3.6,.1,5]],
 coast:(x,z)=>{const d=-z,cx=96+9*Math.sin(d*.03)+5*Math.sin(d*.09)-20*G2(d,210,50);return smin((cx-x)*.86,(468-d)*.8,16)+wb(x,z)},shape:(x,d,h,F,n)=>h+sm(-50,-190,x)*16}];
/* length to print on the card, along the line of play */
for(const o of HOLES){let l=0,p=[0,0];for(const q of[...o.rt,o.pin]){l+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q}o.len=Math.round(l)}
/* the ground of one hole, as functions */
function field(o){
 const sp=o.fw.map(P=>{const n=P.length*7,c=new T.CatmullRomCurve3(P.map(p=>new V3(p[0],p[2],p[1]))),L0=[];let a=1e9,b=-1e9,e=1e9,f=-1e9;for(let i=0;i<=n;i++){const p=c.getPoint(i/n);L0.push([p.x,p.z,p.y]);a=Math.min(a,p.x);b=Math.max(b,p.x);e=Math.min(e,p.z);f=Math.max(f,p.z)}return{L0,n,b:[a-64,b+64,e-64,f+64]}});
 const bk=o.bk.map(b=>[b[0],-b[1],...b.slice(2)]),gx=o.g[0],gz=-o.g[1],[,,rx,rz,ro,sg]=o.g;
 const sdF=(x,z)=>{const d=-z;let m=45;for(const s of sp){if(x<s.b[0]||x>s.b[1]||d<s.b[2]||d>s.b[3])continue;const L0=s.L0;for(let i=0;i<s.n;i++){const a=L0[i],b=L0[i+1],dx=b[0]-a[0],dz=b[1]-a[1],h=cl(((x-a[0])*dx+(d-a[1])*dz)/(dx*dx+dz*dz)),ex=x-a[0]-dx*h,ez=d-a[1]-dz*h,q=Math.sqrt(ex*ex+ez*ez)-a[2]-(b[2]-a[2])*h;if(q<m)m=q}}return m+(nz(x/70,z/70,0)-.5)*5};
 const sdG=(x,z)=>Math.abs(x-gx)+Math.abs(z-gz)>130?90:blob(x,z,gx,gz,rx,rz,ro,sg),sdB=(x,z)=>{let m=60;for(const b of bk){if(Math.abs(x-b[0])+Math.abs(z-b[1])>16)continue;m=Math.min(m,blob(x,z,...b))}return m<3?Math.max(m,1.1-sdG(x,z)):m};
 const F={o,sdF,sdG,sdB,coast:o.coast,BL:null};
 F.raw=(x,z,f,G,B,C)=>{const d=-z,n=(s,c,q=0)=>nz(x/s+q,z/s+q,c)-.5,away=sm(0,34,Math.min(f,G+6));
  let h=(o.lv||7.6)+n(900,2)*(o.low?2:7)+n(420,2,.2)*(o.low?2+7*away:3+13*away)+n(190,2,.4)*(.9+5.5*away)+n(60,2,.7)*(.25+1.1*away)+n(21,2,.1)*.32*away;
  h=o.shape(x,d,h,f,n);const te=Math.hypot(x*.9,(z-1)*.8);h=mix(h,o.te-.05,sm(34,7,te));h=mix(h,o.te,sm(3,0,sdT(x,z)));
  const gh=o.gl+o.gs[1]*(d-o.g[1])+o.gs[0]*(x-gx)+(nz(x/(o.gn||440),z/(o.gn||440),2)-.5)*1.1;h=mix(h,gh,sm(9,-1,G));
  const fl=o.low?2.6:4.2;h=mix(h,h+Math.log(1+Math.exp((fl-h)*1.1))/1.1,o.beach?sm(12,30,C):sm(5,16,C));if(o.post)h=o.post(x,d,h);
  if(F.BL&&B<5){let a=0,w=0;bk.forEach((b,i)=>{const e=Math.exp(-Math.hypot(x-b[0],z-b[1])*1.2);a+=F.BL[i]*e;w+=e});h+=.38*Math.exp(-((B-1)**2)/1.3)*(1-sm(1,-1,G));h=mix(h,Math.min(h-.35,a/w-1.05)+.30*sm(-1.6,-.2,B),sm(.45,-.55,B))}
  if(o.beach){if(C<34){const e=sm(-26,30,C),kp=sm(9,1,Math.min(G,f+3,B+2));h=mix(mix(-3.6+n(120,2)*1.2,Math.min(h,3.4+C*.12+n(60,2)*2),e*(2-e)*.98+.02*e),h,kp)}}
  else if(C<16){const rk=C+n(23,1)*3,e=sm(-3.4,3.2,rk),st=.5+.5*Math.sin(e*13+n(40,0)*8);h=mix(-5+n(30,1)*4,h,cl(e*e*(3-2*e)*.86+st*.14*sm(0,.2,e)*sm(1,.8,e)+(e>=1?.14:0)))}
  return h};
 F.at=(x,z)=>{const G=sdG(x,z);return F.raw(x,z,Math.min(sdF(x,z),G+1.2),G,sdB(x,z),o.coast(x,z))};
 F.BL=bk.map(([x,z])=>{const G=sdG(x,z);return F.raw(x,z,Math.min(sdF(x,z),G+1.2),G,60,o.coast(x,z))});return F}
/* ---- light: one step lower with every stroke ---- */
const sunE=s=>Math.max(-9,15-.40*s),SUNSET=Math.ceil(15/.40);
const PK=[15,8,3,0,-5,-10],PA={sun:[[6.6,4,1.75],[6.9,3.35,1.10],[5.6,1.95,.50],[2.0,.50,.16],[0,0,0],[0,0,0]],amb:[[.42,.46,.84],[.43,.43,.82],[.44,.38,.74],[.36,.33,.68],[.18,.22,.49],[.085,.115,.29]],gnd:[[.30,.27,.20],[.28,.22,.17],[.24,.17,.15],[.15,.12,.14],[.06,.065,.11],[.028,.033,.065]],
z:[[.045,.085,.235],[.045,.08,.23],[.04,.07,.22],[.03,.055,.19],[.014,.03,.115],[.005,.012,.05]],ma:[[.125,.135,.32],[.15,.13,.32],[.17,.12,.31],[.13,.11,.28],[.045,.06,.18],[.015,.025,.08]],ms:[[.42,.42,.50],[.50,.38,.42],[.55,.30,.32],[.42,.20,.25],[.12,.09,.18],[.025,.03,.085]],ha:[[.50,.31,.385],[.55,.28,.36],[.50,.23,.34],[.33,.18,.32],[.09,.09,.20],[.03,.04,.10]],hs:[[2.5,1.42,.62],[2.9,1.35,.42],[3,1,.24],[2.3,.66,.17],[.80,.24,.14],[.12,.075,.10]],
cs:[[2.75,1.42,.70],[3,1.25,.48],[2.9,.82,.28],[2.0,.42,.20],[.26,.075,.085],[0,0,0]],cl:[[.060,.056,.135],[.056,.05,.128],[.05,.042,.115],[.045,.038,.105],[.017,.019,.052],[.006,.008,.022]],ch:[[.125,.14,.31],[.135,.13,.30],[.14,.11,.28],[.11,.09,.25],[.036,.042,.125],[.012,.016,.05]],ex:[[1],[1.02],[1.12],[1.42],[2.1],[2.9]],bw:[[.20],[.10],[0],[0],[0],[0]],lk:[[0],[0],[.35],[1],[1],[1]],st:[[0],[0],[0],[0],[.45],[1]]};
const pal=(k,e)=>{let i=0;while(i<4&&e<PK[i+1])i++;const t=cl((PK[i]-e)/(PK[i]-PK[i+1]));return PA[k][i].map((a,j)=>mix(a,PA[k][i+1][j],t))};
const sunDir=(o,e,out=new V3())=>{const l=Math.hypot(...o.az),c=Math.cos(e*Math.PI/180);return out.set(o.az[0]/l*c,Math.sin(e*Math.PI/180),o.az[1]/l*c)};
const LOWE=2.4;
