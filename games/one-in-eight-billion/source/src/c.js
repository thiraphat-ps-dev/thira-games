/* the city: real streets, water, parks and buildings from OpenStreetMap */
const KX=111320*cos(LAT0),KZ=110640,CITY={roads:[],water:[],canal:[],green:[],bld:[],rail:[]};
async function unpack(b64){const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const s=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'));const a=new Uint8Array(await new Response(s).arrayBuffer());let i=0;
 const vi=()=>{let r=0,s=0,b;do{b=a[i++];r+=(b&127)*2**s;s+=7}while(b&128);return r},zz=()=>{const v=vi();return v&1?-(v+1)/2:v/2};
 while(i<a.length){const k=a[i++],p=a[i++],n=zz(),q=new Float32Array(n*2);let x=0,z=0;for(let j=0;j<n;j++){x+=zz();z+=zz();q[j*2]=x/4;q[j*2+1]=z/4}
  if(k>=16)CITY.bld.push({k:k-16,h:p*1.3,q});else if(k===1)CITY.water.push(q);else if(k===2)CITY.canal.push(q);else if(k===3)CITY.green.push({k:p,q});else if(k===4||k===12)CITY.roads.push({c:p>>5,w:p&31,q,up:k===12});else CITY.rail.push({up:k===5,q})}}
/* the house's own frame: x along the front, z out to the street */
const HX=Z.HX,HZ=Z.HZ,HA=Z.HA,HW=6.14,HD=16.6;
const toH=(x,z)=>{const a=x-HX,b=z-HZ,c=cos(HA),s=sin(HA);return[a*c-b*s,a*s+b*c]},fromH=(x,z)=>{const c=cos(HA),s=sin(HA);return[HX+x*c+z*s,HZ-x*s+z*c]};
function path(g,q,s,o,close){g.beginPath();for(let i=0;i<q.length;i+=2){const x=(q[i]+o)*s,y=(q[i+1]+o)*s;i?g.lineTo(x,y):g.moveTo(x,y)}if(close)g.closePath()}
function paintMap(size,N,midImg,detail){
 const mk=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d',{willReadFrequently:true})},g=mk(N),m=mk(N/2),s=N/size,o=size/2,ms=s/2;
 g.lineJoin=g.lineCap=m.lineJoin=m.lineCap='round';g.fillStyle=Z.cai?detail?'#bfae90':'#b5a486':detail?'#b9b0a1':'#aaa294';g.fillRect(0,0,N,N);
 const W=midImg.width,B=Z.BBn,lo=Z.LO,la=Z.LA,px=(x)=>(lo+x/KX-B[0])/(B[2]-B[0])*W,py=z=>(B[3]-(la-z/KZ))/(B[3]-B[1])*W;g.globalAlpha=detail?.16:.5;g.drawImage(midImg,px(-o),py(-o),px(o)-px(-o),py(o)-py(-o),0,0,N,N);g.globalAlpha=1;
 m.fillStyle='#000';m.fillRect(0,0,N/2,N/2);
 const hit=q=>{for(let i=0;i<q.length;i+=2)if(abs(q[i])<o+30&&abs(q[i+1])<o+30)return 1;return q.length>120};
 const green=()=>{for(const a of CITY.green)if(a.k<7&&(!detail||hit(a.q))){path(g,a.q,s,o,1);g.fillStyle=(Z.cai?['#66803f','#85935a','#8a9f58','','#b3a07c']:['#5f7d43','#7e9455','#8aa35e'])[a.k];g.fill()}};if(!Z.cai)green();
 for(const q of CITY.water){path(g,q,s,o,1);g.fillStyle=Z.cai?'#4d6660':'#5f6b52';g.fill();if(detail){g.strokeStyle='#8d8678';g.lineWidth=1.6*s;g.stroke()}path(m,q,ms,o,1);m.fillStyle='#f00';m.fill()}
 if(Z.cai){for(const a of CITY.green)if(a.k===7){path(g,a.q,s,o,1);g.fillStyle='#a99a7c';g.fill();path(m,a.q,ms,o,1);m.fillStyle='#000';m.fill()}green()}
 for(const q of CITY.canal){path(g,q,s,o);g.strokeStyle='#8d8678';g.lineWidth=9*s;g.stroke();g.strokeStyle='#59664e';g.lineWidth=7*s;g.stroke();path(m,q,ms,o);m.strokeStyle='#f00';m.lineWidth=7*ms;m.stroke()}
 const R=CITY.roads.filter(r=>!r.up&&(!detail||hit(r.q))).sort((a,b)=>b.c-a.c||a.w-b.w);
 m.globalCompositeOperation='source-over';
 for(const r of R){path(g,r.q,s,o);g.strokeStyle=r.c>=4?'#c3b8a5':'#b5ada0';g.lineWidth=(r.w+(r.c<3?6:3.2))*s;g.stroke();if(detail){g.strokeStyle='#8f877b';g.lineWidth=(r.w+.5)*s;g.stroke()}}
 for(const r of R){path(g,r.q,s,o);g.strokeStyle=r.c>=4?'#b7ab97':r.c<2?'#6d6c6c':r.c==2?'#737170':'#7f7b76';g.lineWidth=r.w*s;g.stroke();path(m,r.q,ms,o);m.strokeStyle=r.c<2?'rgb(0,255,190)':r.c==2?'rgb(0,170,110)':'rgb(0,88,60)';m.lineWidth=(r.w+1)*ms;m.stroke()}
 if(detail)for(const r of R)if(r.c<3){path(g,r.q,s,o);g.strokeStyle='rgba(245,240,225,.8)';g.lineWidth=.15*s;g.setLineDash([3*s,4*s]);for(let l=3.3;l<r.w/2-.4;l+=3.3);g.stroke();g.setLineDash([]);g.lineWidth=(r.w-.7)*s;g.globalAlpha=.0;g.stroke();g.globalAlpha=1}
 if(detail){for(const r of R)if(r.c<3||r.w>5){/* zebra crossings */const q=r.q;for(let i=2;i<q.length-2;i+=6){const dx=q[i]-q[i-2],dz=q[i+1]-q[i-1],l=hypot(dx,dz);if(l<26)continue;g.save();g.translate((q[i-2]+dx*.5+o)*s,(q[i-1]+dz*.5+o)*s);g.rotate(atan2(dz,dx));g.fillStyle='rgba(240,236,224,.75)';for(let k=-r.w/2+.5;k<r.w/2-.4;k+=.9)g.fillRect(-1.5*s,k*s,3*s,.5*s);g.restore()}}}
 for(const b of CITY.bld)if(!detail||hit(b.q)){/* soft dark edge where a wall meets the ground */path(g,b.q,s,o,1);if(detail){g.strokeStyle='rgba(40,32,26,.16)';g.lineWidth=2.2*s;g.stroke();g.lineWidth=1*s;g.stroke()}g.fillStyle=detail?'#a79d8d':'#8a8278';g.fill()}
 const tx=(c,srgb)=>{const t=new T.CanvasTexture(c.canvas);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=PHONE?4:12;return t};return[tx(g,1),tx(m,0)]}
/* buildings */
const NEARB=[],BM={value:0};
const bldMat=()=>{const m=new T.ShaderMaterial({defines:Z.cai?{CAI:1}:{},uniforms:{...shadowU(),...U},lights:true,side:T.FrontSide,vertexShader:`#include <common>
#include <shadowmap_pars_vertex>
`+ATM+`attribute vec4 aN,aB;attribute vec2 aU;varying vec3 vW,vN,vS,vT;varying vec4 vB;varying vec2 vU;varying float vY;
void main(){vec4 worldPosition=modelMatrix*vec4(position,1.);vW=worldPosition.xyz;vY=position.y*.25;vN=normalize(mat3(modelMatrix)*(aN.xyz/vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz))));vB=aB;vU=aU*.25;
vec3 transformedNormal=normalize(mat3(viewMatrix)*vN);
#include <shadowmap_vertex>
vec3 r=vW-cam;float d=length(r);vS=scat(cam/1000.+vec3(0.,RP,0.),r/d,d/1000.,5,vT);
gl_Position=projectionMatrix*viewMatrix*worldPosition;}`,
fragmentShader:`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
`+ATM+NOISE+`varying vec3 vW,vN,vS,vT;varying vec4 vB;varying vec2 vU;varying float vY;uniform vec3 sunC,skyC;uniform vec4 rb,rs;
float bx(vec2 p,vec2 c,vec2 h,vec2 w){vec2 a=smoothstep(h+w,h-w,abs(p-c));return a.x*a.y;}
void main(){if(rs.x>0.&&vW.y<3.04){/* an open shop */vec2 q=vW.xz-rb.xy;float k=dot(q,rb.zw),u=q.x*rb.w-q.y*rb.z;if(k<.6&&k>-rs.y&&abs(u)<(k>-.25?rs.z:rs.x))discard;}vec3 n=normalize(vN);float sd=floor(vB.x+.5),kd=floor(vB.y+.5),H=vB.z*1.3,rf=vB.w;float r1=h1(vec2(sd,3.)),r2=h1(vec2(sd,9.)),r3=h1(vec2(sd,17.));vec3 a;float lit=0.,glass=0.;vec3 em=vec3(0.);
 float px=max(length(dFdx(vW)),length(dFdy(vW)));
 if(rf>.5){/* roofs */
  if(kd>1.5&&kd<2.5)a=mix(vec3(.72,.30,.10),vec3(.16,.34,.20),step(.62,r1));
  else if(kd>.5&&kd<1.5)a=r1<.3?vec3(.44,.20,.14):r1<.5?vec3(.52,.32,.22):r1<.62?vec3(.20,.32,.40):r1<.8?vec3(.46,.45,.43):vec3(.62,.60,.55);
  else if(kd>2.5&&kd<3.5)a=mix(vec3(.58,.60,.60),vec3(.30,.42,.50),step(.6,r1));
  else a=r1<.34?vec3(.52,.49,.45):r1<.62?vec3(.60,.57,.51):r1<.78?vec3(.42,.24,.18):r1<.88?vec3(.36,.47,.44):vec3(.68,.66,.62);
#ifdef CAI
  a=kd>1.5&&kd<2.5?vec3(.80,.72,.56):r1<.4?vec3(.70,.62,.49):r1<.7?vec3(.62,.54,.43):r1<.88?vec3(.76,.69,.56):vec3(.55,.42,.33);{vec2 g=floor(vW.xz/2.3);float q=h1(g+sd);float w=smoothstep(4.,1.,px);a=mix(a,mix(vec3(.42,.36,.30),vec3(.86,.83,.76),step(.5,h1(g+3.))),step(.92,q)*w*.55*step(kd,1.5));}
#endif
  float k=smoothstep(1.2,.1,px);
#ifdef CAI
  k=0.;
#endif
  a*=.86+.28*mix(.5,vn(vW.xz*.7+sd)*.6+vn(vW.xz*3.)*.4,smoothstep(3.,.5,px));if(kd<3.5&&r1>.62||kd>.5&&kd<3.5)a*=1.-.13*k*step(.5,fract(dot(vW.xz,vec2(.8,.6))*3.));
 }else{float fl=kd>.5&&kd<1.5?3.2:3.4;float nf=max(1.,floor(H/fl+.35)),fh=H/nf;float y=vY/fh,fi=floor(y),fy=fract(y)*fh;float L=vU.y;
  float bay=kd>3.5?mix(1.6,3.2,step(.5,r2)):kd>2.5?6.:mix(1.7,2.3,r3);float nb=max(1.,floor(L/bay+.5));float bw=L/nb,x=vU.x/bw,xi=floor(x),fx=fract(x)*bw;
  float pal=floor(r1*9.);a=pal<1.?vec3(.80,.74,.62):pal<2.?vec3(.86,.83,.77):pal<3.?vec3(.66,.66,.64):pal<4.?vec3(.78,.62,.46):pal<5.?vec3(.62,.74,.72):pal<6.?vec3(.84,.72,.52):pal<7.?vec3(.74,.55,.50):pal<8.?vec3(.90,.88,.84):vec3(.58,.60,.62);
  if(kd>1.5&&kd<2.5)a=vec3(.93,.90,.84);if(kd>2.5&&kd<3.5)a=mix(vec3(.66,.65,.62),vec3(.5,.58,.62),r2);
#ifdef CAI
  a=pal<1.?vec3(.80,.70,.52):pal<2.?vec3(.86,.78,.62):pal<3.?vec3(.72,.62,.47):pal<4.?vec3(.78,.62,.44):pal<5.?vec3(.66,.60,.50):pal<6.?vec3(.84,.72,.52):pal<7.?vec3(.70,.55,.42):pal<8.?vec3(.88,.82,.70):vec3(.62,.63,.58);a*=mix(vec3(.78,.74,.68),vec3(1.,.97,.92),r2);a=mix(a,vec3(.60,.50,.37),.30*vn(vec2(vU.x*.35+sd,vY*.22)));
  if(kd>.5&&kd<1.5){/* bare brick in a concrete frame */float fr=max(smoothstep(.34,.28,abs(fract(vU.x/3.6)-.5)*-3.6+1.8),smoothstep(.30,.24,fy));float br=step(.12,fract(vY*8.))*step(.06,fract(vU.x*3.2+floor(vY*8.)*.5));a=mix(vec3(.56,.34,.24)*(.86+.28*h1(floor(vec2(vU.x*3.2,vY*8.)))*smoothstep(.2,.03,px)),vec3(.60,.52,.44),(1.-br)*.5*smoothstep(.12,.03,px));a=mix(a,vec3(.56,.52,.46),fr*smoothstep(3.,.6,px));}
  if(kd>1.5&&kd<2.5){float s=step(.5,fract(vY/1.3));a=mix(vec3(.86,.77,.58),vec3(.68,.42,.30),s*.75*smoothstep(3.,.6,px)+.22*smoothstep(.6,3.,px));}
#endif
  float gt=0.;if(kd>3.5&&kd<4.5&&r2>.42)gt=1.;
  float w=clamp(px*.7,.01,2.),df=smoothstep(2.6,.5,px);vec2 p=vec2(fx,fy);float id=h1(vec2(xi+sd*3.1,fi*7.3+sd));
  a*=.93+.1*r3;a*=1.-.20*df*vn(vec2(vU.x*.8+sd,vY*.16))*vn(vec2(vU.x*4.,vY*.5+sd));/* rain streaks */
  float win,frame=0.;vec3 gc=vec3(.10,.14,.17);
  if(gt>.5){win=bx(p,vec2(bw*.5,fh*.5),vec2(bw*.5-.07,fh*.5-.22),vec2(w));win=mix(.86,win,df);gc=mix(vec3(.10,.17,.22),vec3(.16,.22,.22),r3);}
  else{vec2 hs=vec2(bw*.5-(kd>4.5?.3:.42),kd>2.5&&kd<3.5?.5:.72);win=bx(p,vec2(bw*.5,fh*.52),hs,vec2(w));frame=bx(p,vec2(bw*.5,fh*.52),hs+.09,vec2(w))-win;float sp=smoothstep(.035+w,.0,abs(fx-bw*.5))+smoothstep(.03+w,0.,abs(fy-fh*.66));win=mix(.40,win,df);win*=1.-.7*clamp(sp,0.,1.)*df;frame*=df;
#ifdef CAI
   {float cl_=step(.5,h1(vec2(id*31.,sd)));vec3 sh_=r2<.35?vec3(.30,.20,.12):r2<.6?vec3(.18,.34,.36):r2<.8?vec3(.25,.32,.22):vec3(.42,.34,.24);float sl_=.75+.35*step(.45,fract(vY*9.));a=mix(a,sh_*sl_,win*cl_*.95);win*=1.-cl_*.92;win*=kd>.5&&kd<1.5?.8:1.;}
#endif
   if(L<2.2||kd>1.5&&kd<2.5)win*=.25;}
  if(fi<.5&&kd<.5&&L<9.&&L>2.5&&px<1.5){/* shutters on the ground floor */float s=bx(vec2(vU.x,vY),vec2(L*.5,1.35),vec2(L*.5-.28,1.32),vec2(w));vec3 sc=r2<.3?vec3(.45,.50,.52):r2<.55?vec3(.24,.36,.42):r2<.75?vec3(.62,.58,.50):vec3(.40,.22,.18);sc*=.84+.22*smoothstep(.3,.7,abs(fract(vY*7.)-.5)*2.);a=mix(a,sc,s);win*=1.-s;float op=step(.74,r3);/* open: a lit room with shelves, brighter up by the lamp */vec2 gq=vec2(vU.x*3.6,vY*2.3);vec2 gi=floor(gq);float gh=fract(sin(dot(gi,vec2(12.98,78.23))+r3*50.)*43758.5);float gb=step(.12,fract(gq.y))*step(.1,fract(gq.x))*step(.35,gh)*step(.5,vY)*step(vY,2.1);vec3 gc=mix(vec3(1.,.72,.42),vec3(.42,.26,.15)+.22*vec3(gh,fract(gh*7.3),fract(gh*13.7)),gb*.85);em+=gc*s*op*lamp*(.10+.30*smoothstep(.1,2.5,vY));a=mix(a,a*.45,s*op);}
  float ledge=smoothstep(.16+w,.10,abs(fy-.02))*df;a=mix(a,a*.80,ledge*.8);
#ifdef CAI
  a=mix(a,a*.62,frame*.6);
#else
  a=mix(a,vec3(.88,.86,.82),frame*.7);
#endif
  
  a=mix(a,gc,win*.92);glass=win;
  float on=step(kd>3.5?.52:.62,id);float avg=kd>3.5?.40:.30;lit=win*mix(avg,on,df);vec3 wc=mix(vec3(1.,.70,.38),vec3(.86,.92,1.),step(.72,h1(vec2(id*91.,sd))));em+=wc*lit*lamp*mix(.6,1.15,h1(vec2(id,2.)));
  a*=mix(.62,1.,smoothstep(0.,2.6,vY));}
 float mu=sun.y;vec3 sl=sunT(0.,mu);float sh=getShadowMask();float ao=rf>.5?1.:mix(.72,1.,smoothstep(0.,12.,vY));
 vec3 am=(vec3(.34,.45,.62)*(.6+.4*n.y)+vec3(.30,.25,.19)*(.5-.5*n.y))*smoothstep(-.16,.35,mu)*.66*ao+vec3(.010,.015,.030)*night+vec3(.16,.085,.035)*lamp*smoothstep(16.,0.,vY)*(1.-rf*.6);
 a=pow(a,vec3(1.5));vec3 c=a*(sl*max(dot(n,sun),0.)*1.75*sh+am);
 if(glass>.01){vec3 v=normalize(vW-cam),r=reflect(v,n);float f=.05+.95*pow(1.-max(dot(-v,n),0.),5.);vec3 sk=mix(vec3(.66,.74,.80),vec3(.22,.42,.72),clamp(r.y*1.4,0.,1.))*.75*smoothstep(-.14,.3,mu);if(r.y<0.)sk*=.45;c+=glass*(sk*(f+.16)*(1.-lit*lamp)+sl*pow(max(dot(r,sun),0.),220.)*7.*sh);}
 c+=em*.8;c=c*vT+vS;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});return m};
function bldGeo(list){let nv=0,ni=0;for(const b of list){b.tri??=T.ShapeUtils.triangulateShape(Array.from({length:b.q.length/2},(_,i)=>new T.Vector2(b.q[i*2],b.q[i*2+1])),[]);const n=b.q.length/2;b.hip=!Z.cai&&(b.k===1||b.k===2)&&n<9;nv+=n*4+(b.hip?n*3:n);ni+=n*6+(b.hip?n*3:b.tri.length*3)}
 const P=new Int16Array(nv*3),N=new Int8Array(nv*4),B=new Uint8Array(nv*4),W=new Int16Array(nv*2),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,f=0,mx=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 const put=(x,y,z,n,b,rf,u,l)=>{P[v*3]=x*4;P[v*3+1]=y*4;P[v*3+2]=z*4;N[v*4]=n[0]*127;N[v*4+1]=n[1]*127;N[v*4+2]=n[2]*127;B[v*4]=b.s;B[v*4+1]=b.k;B[v*4+2]=min(255,b.h/1.3);B[v*4+3]=rf;W[v*2]=u*4;W[v*2+1]=l*4;return v++};
 for(const b of list){const q=b.q,n=q.length/2;let cx=0,cz=0;for(let i=0;i<n;i++){cx+=q[i*2]/n;cz+=q[i*2+1]/n;x0=min(x0,q[i*2]);x1=max(x1,q[i*2]);z0=min(z0,q[i*2+1]);z1=max(z1,q[i*2+1])}b.s??=floor(abs(sin(cx*12.9898+cz*78.233)*43758.5453)%1*255);mx=max(mx,b.h+6);
  for(let i=0;i<n;i++){const j=(i+1)%n,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],l=hypot(bx-ax,bz-az)||1,nn=[(bz-az)/l,0,-(bx-ax)/l];const a=put(ax,0,az,nn,b,0,0,l),c=put(bx,0,bz,nn,b,0,l,l),d=put(ax,b.h,az,nn,b,0,0,l),e=put(bx,b.h,bz,nn,b,0,l,l);I[f++]=a;I[f++]=d;I[f++]=c;I[f++]=c;I[f++]=d;I[f++]=e}
  if(b.hip){const t=b.k===2?5.5:min(2.6,sqrt(hypot(q[0]-cx,q[1]-cz))*.75);for(let i=0;i<n;i++){const j=(i+1)%n,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1];const A=V(bx-ax,0,bz-az),D=V(cx-ax,t,cz-az),nn=D.cross(A).normalize().toArray();if(nn[1]<0)for(let k=0;k<3;k++)nn[k]*=-1;const a=put(ax,b.h,az,nn,b,1,0,1),c=put(bx,b.h,bz,nn,b,1,0,1),d=put(cx,b.h+t,cz,nn,b,1,0,1);I[f++]=a;I[f++]=d;I[f++]=c}}
  else{const o=v;for(let i=0;i<n;i++)put(q[i*2],b.h,q[i*2+1],[0,1,0],b,1,0,1);for(const t of b.tri){I[f++]=o+t[0];I[f++]=o+t[2];I[f++]=o+t[1]}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('aN',new T.BufferAttribute(N,4));g.setAttribute('aB',new T.BufferAttribute(B,4));g.setAttribute('aU',new T.BufferAttribute(W,2));g.setIndex(new T.BufferAttribute(I,1));
 g.boundingSphere=new T.Sphere(V((x0+x1)*2,mx*2,(z0+z1)*2),hypot(x1-x0,mx,z1-z0)*2);return g}
const CITYG=new T.Group();SC.add(CITYG);
async function buildCity(step){const M=bldMat(),cell=new Map(),near=[];
 for(const b of CITY.bld){let cx=0,cz=0;const n=b.q.length/2;for(let i=0;i<n;i++){cx+=b.q[i*2]/n;cz+=b.q[i*2+1]/n}const[a,c]=toH(cx,cz);b.cx=cx;b.cz=cz;
  if(abs(a)<1.2&&abs(c+HD/2)<2)continue;/* our house is built by hand */if(Z.lift&&Z.lift(b))continue;
  if(PHONE&&hypot(cx,cz)>2600&&b.h<30)continue;if(hypot(cx-HX,cz-HZ)<46){near.push(b);continue}
  const k=floor(cx/600)+','+floor(cz/600);(cell.get(k)||cell.set(k,[]).get(k)).push(b)}
 let i=0;for(const l of cell.values()){const m=new T.Mesh(bldGeo(l),M);m.scale.setScalar(.25);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();CITYG.add(m);if(++i%24===0)await step(i/cell.size)}
 for(const b of near){const m=new T.Mesh(bldGeo([b]),M);m.scale.setScalar(.25);m.castShadow=m.receiveShadow=true;CITYG.add(m);NEARB.push({m,b,k:1,h:toH(b.cx,b.cz)})}}
/* neighbours lower themselves when they stand between you and the rooms */
function sinkNear(on,dt){const[cx,cz]=toH(CP.x,CP.z),L=hypot(cx,cz+7)||1;for(const o of NEARB){let t=1;if(on){const a=o.h[0],c=o.h[1]+7,al=(a*cx+c*(cz+7))/L,side=abs(a*(cz+7)-c*cx)/L;if(al>-3&&side<17)t=.002}o.k=mix(o.k,t,1-exp(-dt*5));if(abs(o.k-t)<.002)o.k=t;o.m.scale.y=.25*o.k;o.m.visible=o.k>.004}}
/* raised roads and the sky train */
function decks(){const con=new T.MeshLambertMaterial({color:0xb7b0a4}),top=new T.MeshLambertMaterial({color:0x77746f}),p=[],n=[],id=[],tp=[],tn=[],ti=[];const pil=[];
 const rib=(q,w,y)=>{let run=0;for(let i=0;i<q.length-2;i+=2){const ax=q[i],az=q[i+1],bx=q[i+2],bz=q[i+3],l=hypot(bx-ax,bz-az);if(l<.5||max(abs(ax),abs(az))>4200)continue;const nx=-(bz-az)/l*w/2,nz=(bx-ax)/l*w/2,ex=(bx-ax)/l*.6,ez=(bz-az)/l*.6;
   const A=[ax-ex,az-ez],B=[bx+ex,bz+ez];const quad=(a,b,c,d,N,P,NN,I)=>{const o=P.length/3;P.push(...a,...b,...c,...d);for(let k=0;k<4;k++)NN.push(...N);I.push(o,o+1,o+2,o+1,o+3,o+2)};
   quad([A[0]+nx,y,A[1]+nz],[B[0]+nx,y,B[1]+nz],[A[0]-nx,y,A[1]-nz],[B[0]-nx,y,B[1]-nz],[0,1,0],tp,tn,ti);
   for(const s of[1,-1]){const N=[nx*2/w*s,0,nz*2/w*s];const a=[A[0]+nx*s,y+.9,A[1]+nz*s],b=[B[0]+nx*s,y+.9,B[1]+nz*s],c=[A[0]+nx*s,y-1.4,A[1]+nz*s],d=[B[0]+nx*s,y-1.4,B[1]+nz*s];s>0?quad(c,d,a,b,N,p,n,id):quad(a,b,c,d,N,p,n,id);const k=[A[0]+nx*s*.94,y+.9,A[1]+nz*s*.94],m=[B[0]+nx*s*.94,y+.9,B[1]+nz*s*.94];s>0?quad(a,b,k,m,[0,1,0],p,n,id):quad(k,m,a,b,[0,1,0],p,n,id)}
   quad([A[0]-nx,y-1.4,A[1]-nz],[B[0]-nx,y-1.4,B[1]-nz],[A[0]+nx,y-1.4,A[1]+nz],[B[0]+nx,y-1.4,B[1]+nz],[0,-1,0],p,n,id);
   for(let t=run;t<l;t+=30){pil.push([ax+(bx-ax)*t/l,az+(bz-az)*t/l,y])}run=(run-l)%30;if(run<0)run+=30}};
 for(const r of CITY.roads)if(r.up)rib(r.q,r.w,r.c===0?13:9);for(const r of CITY.rail)if(r.up)rib(r.q,5,14.5);
 const mk=(P,N,I,M)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);M.side=T.DoubleSide;const m=new T.Mesh(g,M);m.castShadow=m.receiveShadow=true;CITYG.add(m)};mk(p,n,id,con);mk(tp,tn,ti,top);
 const im=new T.InstancedMesh(new T.CylinderGeometry(1,1.1,1,8).translate(0,.5,0),con,pil.length),M=new T.Matrix4();pil.forEach((q,i)=>im.setMatrixAt(i,M.makeScale(1,q[2]-1.2,1).setPosition(q[0],0,q[1])));im.castShadow=im.receiveShadow=true;im.frustumCulled=false;CITYG.add(im)}
const inPoly=(q,x,z)=>{let c=0;for(let i=0,j=q.length-2;i<q.length;j=i,i+=2)if((q[i+1]>z)!==(q[j+1]>z)&&x<(q[j]-q[i])*(z-q[i+1])/(q[j+1]-q[i+1])+q[i])c=!c;return c};
/* trees */
function crown(r,sd,seg=1){const k=rng(sd),g=[];for(let i=0;i<5;i++){const s=(.55+k()*.3)*r,a=i/5*6.28+k(),d=i?.5*r:0;const b=new T.IcosahedronGeometry(s,seg);const p=b.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),n=1+.13*sin(x*7+i)*sin(y*8)*sin(z*6+i*2);p.setXYZ(j,x*n,y*n*.86,z*n)}b.computeVertexNormals();b.translate(cos(a)*d,r*.25*(i?k()-.3:1.2),sin(a)*d);g.push(b.index?b.toNonIndexed():b)}
 const G=mergeGeometries(g);const c=[],p=G.attributes.position;for(let i=0;i<p.count;i++){const h=cl((p.getY(i)+r*.7)/(r*1.8));c.push(mix(.50,1.12,h),mix(.55,1.1,h),mix(.55,.95,h))}G.setAttribute('color',new T.Float32BufferAttribute(c,3));return G}
/* a date palm: a ring of bent fronds, on a tall thin trunk */
function palm(){const p=[],c=[];for(let i=0;i<15;i++){const a=i*2.4,up=.55-.75*(i/15),L=2.9;let pr=null;for(let j=0;j<=4;j++){const u=j/4,r=u*L*cos(up*.6),y=2.2+u*L*up-u*u*1.35,w=.42*sin(u*2.6+.35),x=cos(a)*r,z=sin(a)*r,nx=-sin(a)*w,nz=cos(a)*w,q=[x+nx,y-.16*w,z+nz,x-nx,y-.16*w,z-nz,x,y+.05,z];if(pr)for(const[m,n]of[[0,6],[6,3]]){p.push(pr[m],pr[m+1],pr[m+2],q[m],q[m+1],q[m+2],pr[n],pr[n+1],pr[n+2],q[m],q[m+1],q[m+2],q[n],q[n+1],q[n+2],pr[n],pr[n+1],pr[n+2]);for(let k=0;k<6;k++)c.push(.72+u*.3,.80+u*.25,.55+u*.2)}pr=q}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g}
function trees(){const k=rng(31),pts=[];for(const a of CITY.green)if(a.k<2&&!(Z.cai&&a.k===1)){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<a.q.length;i+=2){x0=min(x0,a.q[i]);x1=max(x1,a.q[i]);z0=min(z0,a.q[i+1]);z1=max(z1,a.q[i+1])}const n=min(PHONE?160:420,(x1-x0)*(z1-z0)/(a.k?420:130));for(let i=0;i<n;i++){const x=mix(x0,x1,k()),z=mix(z0,z1,k());if(inPoly(a.q,x,z))pts.push([x,z,.7+k()*.8])}}
 for(const r of CITY.roads)if(!r.up&&r.c<3&&r.c>0&&!(Z.own&&Z.own(r)))for(let i=0;i<r.q.length-2;i+=2){const ax=r.q[i],az=r.q[i+1],dx=r.q[i+2]-ax,dz=r.q[i+3]-az,l=hypot(dx,dz);if(max(abs(ax),abs(az))>2400)continue;for(let t=k()*30;t<l;t+=(Z.cai?46:24)+k()*(Z.cai?90:40)){const s=k()<.5?1:-1,o=r.w/2+1.7;pts.push([ax+dx*t/l-dz/l*o*s,az+dz*t/l+dx/l*o*s,.42+k()*.3])}}
 const ok=pts.filter(p=>max(abs(p[0]),abs(p[1]))<4200);const gs=Z.cai?[crown(3.4,3,0),palm(),palm()]:[crown(3.6,3,0),crown(3.4,8,0),crown(3.8,21,0)],M=new T.Matrix4,q=new T.Quaternion,Y=V(0,1,0),col=new T.Color;const lm=new T.MeshLambertMaterial({color:0x6f8a4a,vertexColors:true,side:Z.cai?T.DoubleSide:T.FrontSide});
 const cells=new Map();ok.forEach(p=>{const c=floor(p[0]/1400)+','+floor(p[1]/1400);(cells.get(c)||cells.set(c,[]).get(c)).push(p)});
 for(const l of cells.values()){const im=new T.InstancedMesh(gs[l.length%3],lm,l.length),tr=new T.InstancedMesh(new T.CylinderGeometry(.22,.34,4,5).translate(0,2,0),new T.MeshLambertMaterial({color:0x6b5a48}),l.length);l.forEach((p,i)=>{q.setFromAxisAngle(Y,k()*6.3);im.setMatrixAt(i,M.compose(V(p[0],5.4*p[2],p[1]),q,V(p[2],p[2]*(.9+k()*.3),p[2])));im.setColorAt(i,col.setHSL(.21+k()*.07,.22+k()*.14,.60+k()*.18));tr.setMatrixAt(i,M.compose(V(p[0],0,p[1]),q,V(p[2],p[2],p[2])))});im.castShadow=im.receiveShadow=true;tr.castShadow=true;im.computeBoundingSphere();tr.computeBoundingSphere();CITYG.add(im,tr)}}
/* traffic and boats, all moving along the real streets and the real river */
const TRAF=[],WALKER={on:0,x:0,z:0};
function traffic(){const k=rng(77);const bx=(w,h,d,x,y,z,c)=>{const g=new T.BoxGeometry(w,h,d).toNonIndexed().translate(x,y,z),C=new T.Color(c),a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(C.r,C.g,C.b);g.setAttribute('color',new T.Float32BufferAttribute(a,3));g.deleteAttribute('uv');return g};
 const car=mergeGeometries([bx(1.75,.62,4.3,0,.62,0,0xffffff),bx(1.55,.5,2.3,0,1.16,-.15,0x1d2830),bx(1.5,.06,2,0,1.43,-.15,0xffffff),bx(1.8,.3,.7,0,.33,1.35,0x181818),bx(1.8,.3,.7,0,.33,-1.35,0x181818),bx(1.5,.14,.06,0,.68,2.16,0xfff6dd),bx(1.5,.12,.06,0,.72,-2.16,0xb02018)]);
 const tuk=mergeGeometries([bx(1.3,.7,2.5,0,.7,-.1,0xffffff),bx(1.35,.1,2.3,0,1.85,-.15,0xf0c040),bx(.06,1,.06,.6,1.35,.8,0xdddddd),bx(.06,1,.06,-.6,1.35,.8,0xdddddd),bx(.06,1,.06,.6,1.35,-1.1,0xdddddd),bx(.06,1,.06,-.6,1.35,-1.1,0xdddddd),bx(.2,.5,.5,0,.3,1.4,0x181818),bx(1.4,.5,.5,0,.3,-.9,0x181818)]);
 const bike=mergeGeometries([bx(.28,.42,1.5,0,.62,0,0xffffff),bx(.1,.56,.56,0,.3,.68,0x181818),bx(.12,.56,.56,0,.3,-.68,0x181818),bx(.4,.62,.3,0,1.2,-.1,0xf07028),bx(.26,.28,.28,0,1.66,-.08,0x303840),bx(.7,.05,.08,0,1.05,.5,0x222222)]);
 const boat=mergeGeometries([bx(3.2,1,17,0,.5,0,0xffffff),bx(2.8,.2,13,0,2.9,-.8,0xe8e2d4),bx(2.7,1.2,.3,0,2,5,0x40545c),bx(2.6,1.2,.2,0,2,-7,0x7a5a3c)]);
 const lanes=(f,min_)=>CITY.roads.filter(r=>f(r)&&!(Z.own&&Z.own(r))).map(r=>{const q=r.q,L=[0];for(let i=2;i<q.length;i+=2)L.push(L[L.length-1]+hypot(q[i]-q[i-2],q[i+1]-q[i-1]));return{q,L,w:r.w,y:r.up?(r.c===0?13:9):0,c:r.c}}).filter(r=>r.L[r.L.length-1]>min_&&hypot(r.q[0],r.q[1])<3800);
 const big=lanes(r=>r.c<3,50),sml=lanes(r=>r.c===3&&hypot(r.q[0],r.q[1])<1200,45);const lm=new T.MeshLambertMaterial({vertexColors:true});
 const pal=Z.cai?[0xf2f2ee,0xf2f2ee,0xe9e9e6,0x2c2f33,0x23262a,0xa9adb0,0x8a8f94,0x7a2a24,0x2f4a6a,0xc9bfa8]:[0xf2f2ee,0xe9e9e6,0x2c2f33,0xa9adb0,0xe05a88,0xf0b81e,0x3c8f5a,0x2f5d9c,0xb32a26,0x70767c];
 const add=(g,n,src,v,cols,o={})=>{const im=new T.InstancedMesh(g,lm,n);im.frustumCulled=false;im.castShadow=!!o.sh;const c=[],col=new T.Color;let tot=0;const cum=src.map(r=>tot+=r.L[r.L.length-1]*(r.w>9?1.6:1));for(let i=0;i<n;i++){const u=k()*tot;const r=src[max(0,cum.findIndex(x=>x>u))];c.push({r,s:k()*r.L[r.L.length-1],v:v*(.6+k()*.7),d:k()<.5?1:-1,l:k()});im.setColorAt(i,col.set(cols[floor(k()*cols.length)]))}CITYG.add(im);TRAF.push({im,c,o})};
 const n=PHONE?.45:1;add(car,round(1500*n),big,11,pal,{sh:1});add(car,round(60*n),sml,4,pal,{sh:1});add(tuk,round(130*n),big.concat(sml),8,[0x2f6db0,0x2a8a5a,0xc23a2e],{sh:1});add(bike,round(520*n),big.concat(sml),12,[0xb32a26,0x2c2f33,0x2f5d9c,0xe8e8e8],{sh:1,edge:1});
 const riv=[];/* down the middle of the river near the old town */const mid=[[-1500,-2100],[-1390,-1500],[-1290,-900],[-900,-380],[-560,-60],[-330,240],[-200,520],[-170,900],[-260,1400],[-420,1900],[-460,2500]];void mid;TRAF.boat=boat;TRAF.lm=lm}
function boatsOn(q){const L=[0];for(let i=2;i<q.length;i+=2)L.push(L[L.length-1]+hypot(q[i]-q[i-2],q[i+1]-q[i-1]));const r={q,L,w:110,y:-.3,c:9};const im=new T.InstancedMesh(TRAF.boat,TRAF.lm,26),k=rng(5),c=[],col=new T.Color;for(let i=0;i<26;i++){c.push({r,s:k()*L[L.length-1],v:3+k()*5,d:k()<.5?1:-1,l:k()});im.setColorAt(i,col.set([0xf4f0e6,0xd8652a,0x8a5a34,0xf0c040,0x2f6db0][i%5]))}im.frustumCulled=false;im.castShadow=true;CITYG.add(im);TRAF.push({im,c,o:{}})}
const _m=new T.Matrix4,_q=new T.Quaternion,_p=V(),_s=V(1,1,1),_Y=V(0,1,0);
function moveTraffic(dt,far){if(far>9000)return;const k=far>1500?1+far/6000:1;for(const t of TRAF){t.c.forEach((c,i)=>{const r=c.r,N=r.L.length,E=r.L[N-1];c.s+=c.v*c.d*dt;if(c.s>E){c.s-=E}if(c.s<0)c.s+=E;let j=c.j||1;if(j>=N||r.L[j]<c.s||r.L[j-1]>c.s){j=1;while(j<N-1&&r.L[j]<c.s)j++}c.j=j;const a=(j-1)*2,ax=r.q[a],az=r.q[a+1],dx=r.q[a+2]-ax,dz=r.q[a+3]-az,l=hypot(dx,dz)||1,u=(c.s-r.L[j-1])/l,o=c.d*(t.o.edge?r.w*.40:r.w*(.14+.24*c.l));_p.set(ax+dx*u-dz/l*o,r.y,az+dz*u+dx/l*o);_q.setFromAxisAngle(_Y,atan2(dx*c.d,dz*c.d));const f=sm(0,14,min(c.s,E-c.s));if(WALKER.on&&far<200&&hypot(WALKER.x-_p.x,WALKER.z-_p.z)<7&&(WALKER.x-_p.x)*dx*c.d+(WALKER.z-_p.z)*dz*c.d>0)c.s-=c.v*c.d*dt;_s.setScalar(k*max(f,.01));t.im.setMatrixAt(i,_m.compose(_p,_q,_s))});t.im.instanceMatrix.needsUpdate=true}}
