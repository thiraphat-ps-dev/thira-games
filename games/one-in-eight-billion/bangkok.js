/* built from parts: engine, city, house, people, life. This file: bangkok */
/* Bangkok */
const CUR='฿',Z={id:'bangkok',LA:13.73369,LO:100.51307,BG:'90.,4.,112.,24.',BU:'99.2,12.35,102.,15.15',BB:'100.15,13.35,101.,14.2',BBn:[100.15,13.35,101,14.2],near:640,tz:7,HX:-5.65,HZ:6.45,HA:-1.2902,
 start:450,money:120,need:{hunger:52,energy:88,bladder:38,hygiene:50,fun:55,social:48},wake:[420,525],mom0:560,mom1:550,momEnd:1150,close:1050,late:1410,sleep:1170,eatBy:1150,noon:8,save:'one-in-eight-billion',
 city:'Bangkok',me:'Kaew',meSub:'31, runs the coffee counter downstairs',kin:'Ama',kinSub:()=>G.amaKnows&&G.day===1?'80 today':'Your grandmother',goal:"Ama's birthday",find:'Find Kaew',go:'Go down to Bangkok',draw:'Drawing the streets of Bangkok',
 sinceFirst:()=>`Day ${G.day}. ${G.served} cups of coffee since the first morning.`,sum:()=>`${G.today} cups. ${G.inc.toLocaleString('en-US')} ฿ came in.`,ateY:'You ate with Ama.',ateN:'Ama ate alone.',quiet:()=>G.hadDinner?'She left a bowl of rice soup for you on the stairs.':'You hear Ama downstairs, eating alone again.',
 askT:'What does Kaew want?',askX:'Nobody has asked her for a while. Choose one thing to live toward.',priceT:'Your price for a cup',canT:'What Kaew can do',rainSay:()=>evOn('rain')?'Rain. The edge of the storm has reached the lane.':'Rain on the awning. The street empties.'};
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {PI,sin,cos,min,max,abs,floor,sqrt,hypot,exp,pow,round,ceil,log,atan2,asin,sign}=Math,$=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},rad=d=>d*PI/180;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PHONE=matchMedia('(pointer:coarse)').matches,Q=new URLSearchParams(location.search);
const RR=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});RR.toneMapping=T.ACESFilmicToneMapping;RR.shadowMap.enabled=true;RR.shadowMap.type=T.PCFSoftShadowMap;document.body.prepend(RR.domElement);
const SC=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,5e7);
const zoneOff=z=>{try{const d=new Date(),f=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:t,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(d).map(x=>[x.type,+x.value]));return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)};return round((f(z)-f('UTC'))/9e5)/4}catch{return 0}};if(Z.zone)Z.tz=zoneOff(Z.zone);
const RE=6371000,LAT0=rad(Z.LA),LON0=rad(Z.LO);
/* home frame: x east, y up, z south; the centre of the earth is straight below the house */
const E0=V(-sin(LON0),0,cos(LON0)),U0=V(cos(LAT0)*cos(LON0),sin(LAT0),cos(LAT0)*sin(LON0)),N0=V(-sin(LAT0)*cos(LON0),cos(LAT0),-sin(LAT0)*sin(LON0));
const toW=v=>V(v.dot(E0),v.dot(U0),-v.dot(N0)),ecef=(la,lo)=>V(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));
const EARTH=V(0,-RE,0);
/* the sun where it really is */
function sunDir(ms){const d=ms/864e5+2440587.5-2451545,g=rad(357.529+.98560028*d),q=280.459+.98564736*d,L=rad(q+1.915*sin(g)+.02*sin(2*g)),e=rad(23.439);const ra=atan2(cos(e)*sin(L),cos(L)),de=asin(sin(e)*sin(L)),gm=rad((280.46061837+360.98564736629*d)%360);return toW(ecef(de,ra-gm))}
const U={sun:{value:V(0,1,0)},cam:{value:V()},alt:{value:1},t:{value:0},night:{value:0},sunC:{value:new T.Color()},skyC:{value:new T.Color()},dist:{value:1},expo:{value:1},lamp:{value:0},rain:{value:0}};
const ATM=`
uniform vec3 sun,cam;uniform float alt,t,night,lamp,dist,rain;
const float RP=6371.,TP=6451.;const vec3 BR=vec3(.0052,.0121,.0296);const float BM=.0032;
float air(float mu){float a=degrees(acos(clamp(mu,-1.,1.)));return 1./(max(mu,0.)+.15*pow(max(93.885-a,3.885),-1.253));}
vec3 sunT(float h,float mu){float dip=-sqrt(max(h,0.)*2./RP);float s=smoothstep(dip-.05,dip+.03,mu);float m=min(air(mu-dip),38.);return exp(-(BR*8.*exp(-h/8.)+BM*1.1*1.2*exp(-h/1.2)+vec3(.0021,.0056,.0002)*7.*exp(-h/22.))*m)*s;}
/* light scattered into a ray through the air, km; T = what is left of the thing behind it */
vec3 scat(vec3 ro,vec3 rd,float tm,int N,out vec3 T){
 float b=dot(ro,rd),c=dot(ro,ro)-TP*TP,D=b*b-c;T=vec3(1.);if(D<0.)return vec3(0.);D=sqrt(D);float t0=max(-b-D,0.),t1=min(-b+D,tm);if(t1<=t0)return vec3(0.);
 float mu=dot(rd,sun),pr=.0597*(1.+mu*mu),g=.76,pm=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));vec3 L=vec3(0.);float lp=t0;float span=t1-t0;
 for(int i=0;i<22;i++){if(i>=N)break;float u=(float(i)+1.)/float(N);
#ifdef JIT
if(i<N-1)u+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/float(N);
#endif
float q=t0+span*(t0>0.?(tm<9e5?1.-(1.-u)*(1.-u)*(1.-u):u):u*u);float s=(lp+q)*.5,w=q-lp;lp=q;vec3 p=ro+rd*s;float r=length(p),h=max(r-RP,0.);float dr=exp(-h/8.),dm=exp(-h/1.2);
  vec3 e=(BR*dr+BM*1.1*dm)*w;vec3 st=sunT(h,dot(p,sun)/r);float day=smoothstep(-.12,.25,dot(p,sun)/r);
  L+=T*exp(-e*.5)*(st*(BR*dr*pr+BM*dm*pm)*w+(BR*dr*.055+BM*dm*.05)*w*day*vec3(.75,.88,1.));T*=exp(-e);}
 return L*6.4;}
`;
const NOISE=`float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
/* sky */
const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{...U,iv:{value:new T.Matrix4()}},depthTest:false,depthWrite:false,vertexShader:`varying vec3 d;uniform mat4 iv;void main(){vec4 a=iv*vec4(position.xy,-1.,1.);d=a.xyz/a.w;gl_Position=vec4(position.xy,1.,1.);}`,
fragmentShader:ATM+NOISE+`varying vec3 d;float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){vec3 r=normalize(d),T;vec3 ro=cam/1000.+vec3(0.,RP,0.);vec3 L=scat(ro,r,1e6,14,T);
 vec3 q=r*190.,c=floor(q);float s=h3(c);vec3 f=fract(q)-.5-(vec3(h3(c+7.),h3(c+13.),h3(c+29.))-.5)*.6;float st=step(.965,s)*smoothstep(.17,.02,length(f))*(pow(h3(c+3.),9.)*3.+.10);
 float lum=dot(L,vec3(.33));vec3 sc=mix(vec3(1.,.82,.66),vec3(.72,.84,1.),h3(c+5.));L+=st*sc*T*exp(-lum*26.);
 float m=dot(r,sun);L+=T*smoothstep(.99994,.99999,m)*60.*vec3(1.,.93,.82)+T*pow(max(m,0.),900.)*.9*vec3(1.,.9,.75);
 L+=vec3(.010,.013,.026)*night*T.z*smoothstep(30000.,2000.,alt)+vec3(.013,.011,.017)*lamp*exp(-max(r.y,0.)*7.)*smoothstep(9000.,200.,alt);
 gl_FragColor=vec4(L,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));sky.frustumCulled=false;sky.renderOrder=-10;SC.add(sky);
/* lights for everything with a normal material */
const SUN=new T.DirectionalLight(0xffffff,3),HEM=new T.HemisphereLight(0xbfd8ff,0x9a8f7c,1);SC.add(SUN,SUN.target,HEM);SUN.castShadow=true;SUN.shadow.mapSize.set(PHONE?1536:2560,PHONE?1536:2560);SUN.shadow.bias=-.0006;
const WARM=[.0052,.0121,.0296];
function sunLight(mu){const a=Math.acos(cl(mu,-1,1))*180/PI,m=min(1/(max(mu,0)+.15*pow(max(93.885-a,3.885),-1.253)),38),s=sm(-.05,.03,mu),o=[.0021,.0056,.0002];return WARM.map((b,i)=>exp(-(b*8+.0032*1.32+o[i]*7)*m)*s)}
const tex=(src,srgb,o={})=>new Promise(r=>{const i=new Image;i.onload=()=>{const t=new T.Texture(i);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;t.wrapS=o.wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;t.needsUpdate=true;r(t)};i.src=src});
const shadowU=()=>T.UniformsUtils.merge([T.UniformsLib.lights,{receiveShadow:{value:true}}]);
/* one ground from under the house to the far side of the world: rings that grow */
let GR;
function buildGround(X){
 const NR=PHONE?150:200,NS=PHONE?120:180,p=[],id=[];p.push(0,0,0);for(let i=0;i<NR;i++){const a=30/RE*pow(PI*RE/30,i/(NR-1));for(let j=0;j<NS;j++){const b=j/NS*2*PI,s=sin(a)*RE;p.push(s*cos(b),-2*RE*pow(sin(a/2),2),s*sin(b))}}
 for(let j=0;j<NS;j++)id.push(0,1+(j+1)%NS,1+j);for(let i=0;i<NR-1;i++)for(let j=0;j<NS;j++){const a=1+i*NS+j,b=1+i*NS+(j+1)%NS,c=a+NS,d=b+NS;id.push(a,b,c,b,d,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);
 const u={...shadowU(),...U};for(const k in X)u[k]={value:X[k]};u.E0={value:E0};u.U0={value:U0};u.N0={value:N0};u.shOn={value:0};
 const m=new T.ShaderMaterial({defines:{JIT:1},uniforms:u,lights:true,vertexShader:`#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vP;void main(){vP=position;vec3 transformedNormal=normalize(normalMatrix*vec3(0.,1.,0.));vec4 worldPosition=modelMatrix*vec4(position,1.);
#include <shadowmap_vertex>
gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
`+ATM+NOISE+`varying vec3 vP;uniform vec3 E0,U0,N0;uniform sampler2D day,nit,cld,reg,rnit,gulf,mid,midm,core,corem,near,nearm;uniform float shOn;
vec4 at(sampler2D s,vec2 ll,vec4 b,vec2 gx,vec2 gy){vec2 k=1./(b.zw-b.xy);vec2 q=(ll-b.xy)*k;return textureGrad(s,q,gx*k,gy*k);}
float inb(vec2 ll,vec4 b,float m){vec2 q=(ll-b.xy)/(b.zw-b.xy);vec2 e=min(q,1.-q);return smoothstep(0.,m,min(e.x,e.y));}
const vec4 BG=vec4(${Z.BG}),BU=vec4(${Z.BU}),BB=vec4(${Z.BB});const float NW=${Z.near.toFixed(1)};
void main(){vec3 c=vP+vec3(0.,6371000.,0.),n=normalize(c);vec3 e=n.x*E0+n.y*U0-n.z*N0;vec2 ll=degrees(vec2(atan(e.z,e.x),asin(clamp(e.y,-1.,1.))));
 vec2 gx=dFdx(ll),gy=dFdy(ll);if(abs(gx.x)>180.)gx.x-=sign(gx.x)*360.;if(abs(gy.x)>180.)gy.x-=sign(gy.x)*360.;
 float px=max(length(dFdx(vP)),length(dFdy(vP)));
 vec4 W=vec4(-180.,-90.,180.,90.);vec3 a=at(day,ll,W,gx,gy).rgb;float nl=at(nit,ll,W,gx,gy).r;
 float k=inb(ll,BG,.12);if(k>0.){a=mix(a,at(reg,ll,BG,gx,gy).rgb,k);nl=mix(nl,at(rnit,ll,BG,gx,gy).r,k);}
 k=inb(ll,BU,.12)*smoothstep(1400.,500.,px);if(k>0.)a=mix(a,at(gulf,ll,BU,gx,gy).rgb,k);
 vec3 mm=vec3(0.);k=inb(ll,BB,.1)*smoothstep(400.,150.,px);if(k>0.){a=mix(a,at(mid,ll,BB,gx,gy).rgb,k);mm=at(midm,ll,BB,gx,gy).rgb*k;}
 float wat=mm.r*step(.3,mm.r),sea=smoothstep(1.5,2.2,a.b/max(a.r,.004))*smoothstep(.0,.1,a.b-a.r);wat=max(wat,sea);
 float road=0.;vec2 q=vP.xz;vec2 gu=dFdx(q),gv=dFdy(q);
 float kc=smoothstep(4290.,3700.,max(abs(q.x),abs(q.y)))*smoothstep(15.,8.,px);if(kc>0.){vec3 z=textureGrad(core,q/8600.+.5,gu/8600.,gv/8600.).rgb,y=textureGrad(corem,q/8600.+.5,gu/8600.,gv/8600.).rgb;float kn=smoothstep(NW*.497,NW*.42,max(abs(q.x),abs(q.y)))*smoothstep(3.,1.2,px);
  if(kn>0.){z=mix(z,textureGrad(near,q/NW+.5,gu/NW,gv/NW).rgb,kn);y=mix(y,textureGrad(nearm,q/NW+.5,gu/NW,gv/NW).rgb,kn);}
  a=mix(a,z,kc);wat=mix(wat,y.r,kc);road=y.g*kc;mm.gb=mix(mm.gb,vec2(y.g,y.b),kc);}
 if(k>0.&&kc<1.)a*=1.+(vn(q*.045)*.5+vn(q*.13)*.5-.5)*.55*smoothstep(30.,9.,px)*(1.-kc)*(1.-wat);float dt=smoothstep(1.2,.12,px);if(dt>0.)a*=1.+(vn(q*2.3)*.5+vn(q*9.)*.3+vn(q*34.)*.2-.5)*.24*dt*(1.-wat);
 a=pow(a,vec3(1.06))*1.06;
 vec3 N=n;vec3 vd=normalize(vP-cam);
 if(wat>.02){float w1=smoothstep(12.,.5,px);vec2 p=q*.16+t*vec2(.12,.25);vec2 g=vec2(vn(p)-vn(p+vec2(.3,0.)),vn(p)-vn(p+vec2(0.,.3)))+.5*vec2(vn(p*3.7+t*.3)-vn(p*3.7+vec2(.3,0.)+t*.3),vn(p*3.7-t*.2)-vn(p*3.7+vec2(0.,.3)-t*.2));N=normalize(n+vec3(g.x,0.,g.y)*.22*w1*wat);}
 float mu=dot(n,sun);vec3 sl=sunT(0.,mu);float sh=1.;if(shOn>.5)sh=getShadowMask();
 float cd=0.;float far=smoothstep(25000.,160000.,alt);if(far>0.){cd=at(cld,ll+vec2(t*.0011,0.),W,gx,gy).r;float cs=at(cld,ll+vec2(t*.0011,0.)+vec2(.25,.12),W,gx,gy).r;sl*=1.-cs*.5*far;}
 float wr=rain*smoothstep(3.e4,2.e3,alt);sl*=1.-.85*wr;a*=1.-.28*wr;
 vec3 am=vec3(.34,.45,.62)*smoothstep(-.16,.35,mu)*.62+vec3(.024,.031,.056)*night*smoothstep(3.e4,1.e3,alt)+vec3(.008,.011,.024)*night;
 vec3 L=a*(sl*max(dot(N,sun),0.)*1.75*sh+am);
 if(wat>.02){vec3 r=reflect(vd,N);r.y=abs(r.y);float fr=.02+.98*pow(1.-max(dot(-vd,N),0.),5.);vec3 sk=mix(vec3(.62,.72,.80),vec3(.16,.34,.66),pow(max(r.y,0.),.45))*smoothstep(-.14,.3,mu)*.62+vec3(.03,.021,.014)*lamp;
  vec3 h=normalize(sun-vd);float sp=pow(max(dot(N,h),0.),mix(90.,260.,smoothstep(2.e6,1.e4,alt)))*step(0.,mu);L=mix(L,L*(1.-fr)+sk*fr+sl*sp*mix(.55,3.,smoothstep(3.e5,1.e3,alt))*sh,wat);}
 float dk=smoothstep(.06,-.12,mu);vec3 lc=mix(vec3(1.,.62,.28),vec3(1.,.80,.55),smoothstep(.3,1.,nl));
 float tight=smoothstep(120.,30.,px);float lowa=smoothstep(4.e4,2.2e6,alt);float spk=smoothstep(.80,.97,h1(floor(q/26.)))*smoothstep(90.,14.,px);L+=dk*lc*(pow(nl,1.6)*mix((.02+spk*.5)*(1.-kc),1.9,lowa)+tight*(mm.g*.55+pow(mm.b,1.5)*mix(.30,.62,1.-kc))*(1.-wat)*vec3(1.,.72,.42)*mix(1.,.55,kc));
 if(far>0.){vec3 cc=vec3(.95)*(sunT(6.,mu)*max(mu*.85+.15,0.)*1.15+am*.7);L=mix(L,cc,cd*far*.93);}
 vec3 T;vec3 ro=cam/1000.+vec3(0.,RP,0.);float dd=length(vP-cam)/1000.;vec3 S=scat(ro,vd,dd,alt>1.e5?22:8,T);L=L*T+S;
 gl_FragColor=vec4(L,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});GR=new T.Mesh(g,m);GR.frustumCulled=false;GR.receiveShadow=true;SC.add(GR);return GR}
/* camera: a point on the ground, how far, which way */
const C={la:LAT0,lo:LON0,d:2.4e7,yaw:0,pit:PI/2,h:0,x:0,z:0},CT={la:LAT0,lo:LON0,d:2.4e7,yaw:0,pit:PI/2,h:0};
const basePit=d=>mix(rad(42),PI/2-.02,sm(log(900),log(9e5),log(d)));
const llOf=(x,z)=>[LAT0-z/RE,LON0+x/(RE*cos(LAT0))];
const TG=V(),CP=V();
function placeCam(){
 const u=toW(ecef(C.la,C.lo)),e=toW(V(-sin(C.lo),0,cos(C.lo))),n=V().crossVectors(u,e);/* north */
 TG.copy(u);const dl=hypot(C.la-LAT0,(C.lo-LON0)*cos(LAT0));if(dl<1e-3){TG.set((C.lo-LON0)*cos(LAT0)*RE,0,-(C.la-LAT0)*RE);TG.y=-(TG.x*TG.x+TG.z*TG.z)/(2*RE)}else{TG.multiplyScalar(RE);TG.y-=RE}TG.addScaledVector(u,C.h);
 const f=V().addScaledVector(n,cos(C.yaw)).addScaledVector(e,sin(C.yaw));CP.copy(TG).addScaledVector(u,sin(C.pit)*C.d).addScaledVector(f,-cos(C.pit)*C.d);
 const al=CP.clone().sub(EARTH).length()-RE;if(al<1.2)CP.addScaledVector(u,1.2-al);
 cam.position.copy(CP);const up=V().addScaledVector(f,sin(C.pit)).addScaledVector(u,cos(C.pit));cam.up.copy(up);cam.lookAt(TG);cam.near=C.d*.03;cam.far=max(C.d*3+2e5,1e5);if(C.d>3e6)cam.far=C.d+RE*2;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 U.cam.value.copy(CP);U.alt.value=max(al,1);U.dist.value=C.d;
 /* direction only: matrix without the position */
 const r=new T.Matrix4().extractRotation(cam.matrixWorld);sky.material.uniforms.iv.value.copy(r).multiply(cam.projectionMatrixInverse)}
let sunMu=1,INDOOR=false;
function light(ms){const s=sunDir(ms);U.sun.value.copy(s);const mu=sunMu=s.y,l=sunLight(mu),day=sm(-.14,.3,mu),nt=1-sm(-.16,.06,mu);U.night.value=nt;if(Z.cai)RR.toneMappingExposure=1+1.15*sm(-.2,-.01,mu)*(1-sm(.03,.36,mu))*(1-sm(9e3,9e4,C.d));/* eyes open wider at dawn */U.lamp.value=1-sm(-.06,.09,mu);
 const mx=max(...l,.001),moon=V(-.4,.8,.45).normalize(),useMoon=mu<-.03;SUN.color.setRGB(l[0]/mx,l[1]/mx,l[2]/mx);SUN.intensity=mx*3.;if(useMoon){SUN.color.setRGB(.55,.68,1);SUN.intensity=.28*sm(-.03,-.12,mu)}
 HEM.color.setRGB(mix(.10,.62,day),mix(.13,.76,day),mix(.26,1,day));HEM.groundColor.setRGB(mix(.10,.62,day),mix(.08,.55,day),mix(.08,.46,day));HEM.intensity=mix(.9,1.05,day)*(INDOOR?mix(1.25,3.1,day):1);
 const r=cl(C.d*1.25,13,2600),on=C.d<5200;/* the light set never changes shape far out, so no shader is built in the middle of the fall */RR.shadowMap.autoUpdate=on;if(GR)GR.material.uniforms.shOn.value=on?1:0;
 const dir=useMoon?moon:s.clone();dir.y=max(dir.y,.16);dir.normalize();const ct=TG.clone();ct.y=0;const st=r*2/SUN.shadow.mapSize.x;/* steady shadow edges */
 const rt=V().crossVectors(V(0,1,0),dir).normalize(),up=V().crossVectors(dir,rt);const a=ct.dot(rt),b=ct.dot(up);ct.addScaledVector(rt,round(a/st)*st-a).addScaledVector(up,round(b/st)*st-b);
 SUN.target.position.copy(ct);SUN.position.copy(ct).addScaledVector(dir,r*2.2+350);const o=SUN.shadow.camera;if(abs(o.right-r)>r*.02||o.right<r){o.left=o.bottom=-r;o.right=o.top=r;o.near=1;o.far=r*4.4+700;o.updateProjectionMatrix()}SUN.shadow.normalBias=st*1.2;SUN.target.updateMatrixWorld()}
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
`+ATM+NOISE+`varying vec3 vW,vN,vS,vT;varying vec4 vB;varying vec2 vU;varying float vY;uniform vec3 sunC,skyC;
float bx(vec2 p,vec2 c,vec2 h,vec2 w){vec2 a=smoothstep(h+w,h-w,abs(p-c));return a.x*a.y;}
void main(){vec3 n=normalize(vN);float sd=floor(vB.x+.5),kd=floor(vB.y+.5),H=vB.z*1.3,rf=vB.w;float r1=h1(vec2(sd,3.)),r2=h1(vec2(sd,9.)),r3=h1(vec2(sd,17.));vec3 a;float lit=0.,glass=0.;vec3 em=vec3(0.);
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
  if(fi<.5&&kd<.5&&L<9.&&L>2.5&&px<1.5){/* shutters on the ground floor */float s=bx(vec2(vU.x,vY),vec2(L*.5,1.35),vec2(L*.5-.28,1.32),vec2(w));vec3 sc=r2<.3?vec3(.45,.50,.52):r2<.55?vec3(.24,.36,.42):r2<.75?vec3(.62,.58,.50):vec3(.40,.22,.18);sc*=.84+.22*smoothstep(.3,.7,abs(fract(vY*7.)-.5)*2.);a=mix(a,sc,s);win*=1.-s;float op=step(.55,r3);em+=vec3(1.,.66,.34)*s*op*lamp*.55;a=mix(a,a*.45,s*op);}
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
 for(const r of CITY.roads)if(!r.up&&r.c<3&&r.c>0)for(let i=0;i<r.q.length-2;i+=2){const ax=r.q[i],az=r.q[i+1],dx=r.q[i+2]-ax,dz=r.q[i+3]-az,l=hypot(dx,dz);if(max(abs(ax),abs(az))>2400)continue;for(let t=k()*30;t<l;t+=(Z.cai?46:24)+k()*(Z.cai?90:40)){const s=k()<.5?1:-1,o=r.w/2+1.7;pts.push([ax+dx*t/l-dz/l*o*s,az+dz*t/l+dx/l*o*s,.42+k()*.3])}}
 const ok=pts.filter(p=>max(abs(p[0]),abs(p[1]))<4200);const gs=Z.cai?[crown(3.4,3,0),palm(),palm()]:[crown(3.6,3,0),crown(3.4,8,0),crown(3.8,21,0)],M=new T.Matrix4,q=new T.Quaternion,Y=V(0,1,0),col=new T.Color;const lm=new T.MeshLambertMaterial({color:0x6f8a4a,vertexColors:true,side:Z.cai?T.DoubleSide:T.FrontSide});
 const cells=new Map();ok.forEach(p=>{const c=floor(p[0]/1400)+','+floor(p[1]/1400);(cells.get(c)||cells.set(c,[]).get(c)).push(p)});
 for(const l of cells.values()){const im=new T.InstancedMesh(gs[l.length%3],lm,l.length),tr=new T.InstancedMesh(new T.CylinderGeometry(.22,.34,4,5).translate(0,2,0),new T.MeshLambertMaterial({color:0x6b5a48}),l.length);l.forEach((p,i)=>{q.setFromAxisAngle(Y,k()*6.3);im.setMatrixAt(i,M.compose(V(p[0],5.4*p[2],p[1]),q,V(p[2],p[2]*(.9+k()*.3),p[2])));im.setColorAt(i,col.setHSL(.21+k()*.07,.22+k()*.14,.60+k()*.18));tr.setMatrixAt(i,M.compose(V(p[0],0,p[1]),q,V(p[2],p[2],p[2])))});im.castShadow=im.receiveShadow=true;tr.castShadow=true;im.computeBoundingSphere();tr.computeBoundingSphere();CITYG.add(im,tr)}}
/* traffic and boats, all moving along the real streets and the real river */
const TRAF=[];
function traffic(){const k=rng(77);const bx=(w,h,d,x,y,z,c)=>{const g=new T.BoxGeometry(w,h,d).toNonIndexed().translate(x,y,z),C=new T.Color(c),a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(C.r,C.g,C.b);g.setAttribute('color',new T.Float32BufferAttribute(a,3));g.deleteAttribute('uv');return g};
 const car=mergeGeometries([bx(1.75,.62,4.3,0,.62,0,0xffffff),bx(1.55,.5,2.3,0,1.16,-.15,0x1d2830),bx(1.5,.06,2,0,1.43,-.15,0xffffff),bx(1.8,.3,.7,0,.33,1.35,0x181818),bx(1.8,.3,.7,0,.33,-1.35,0x181818),bx(1.5,.14,.06,0,.68,2.16,0xfff6dd),bx(1.5,.12,.06,0,.72,-2.16,0xb02018)]);
 const tuk=mergeGeometries([bx(1.3,.7,2.5,0,.7,-.1,0xffffff),bx(1.35,.1,2.3,0,1.85,-.15,0xf0c040),bx(.06,1,.06,.6,1.35,.8,0xdddddd),bx(.06,1,.06,-.6,1.35,.8,0xdddddd),bx(.06,1,.06,.6,1.35,-1.1,0xdddddd),bx(.06,1,.06,-.6,1.35,-1.1,0xdddddd),bx(.2,.5,.5,0,.3,1.4,0x181818),bx(1.4,.5,.5,0,.3,-.9,0x181818)]);
 const bike=mergeGeometries([bx(.28,.42,1.5,0,.62,0,0xffffff),bx(.1,.56,.56,0,.3,.68,0x181818),bx(.12,.56,.56,0,.3,-.68,0x181818),bx(.4,.62,.3,0,1.2,-.1,0xf07028),bx(.26,.28,.28,0,1.66,-.08,0x303840),bx(.7,.05,.08,0,1.05,.5,0x222222)]);
 const boat=mergeGeometries([bx(3.2,1,17,0,.5,0,0xffffff),bx(2.8,.2,13,0,2.9,-.8,0xe8e2d4),bx(2.7,1.2,.3,0,2,5,0x40545c),bx(2.6,1.2,.2,0,2,-7,0x7a5a3c)]);
 const lanes=(f,min_)=>CITY.roads.filter(f).map(r=>{const q=r.q,L=[0];for(let i=2;i<q.length;i+=2)L.push(L[L.length-1]+hypot(q[i]-q[i-2],q[i+1]-q[i-1]));return{q,L,w:r.w,y:r.up?(r.c===0?13:9):0,c:r.c}}).filter(r=>r.L[r.L.length-1]>min_&&hypot(r.q[0],r.q[1])<3800);
 const big=lanes(r=>r.c<3,50),sml=lanes(r=>r.c===3&&hypot(r.q[0],r.q[1])<1200,45);const lm=new T.MeshLambertMaterial({vertexColors:true});
 const pal=Z.cai?[0xf2f2ee,0xf2f2ee,0xe9e9e6,0x2c2f33,0x23262a,0xa9adb0,0x8a8f94,0x7a2a24,0x2f4a6a,0xc9bfa8]:[0xf2f2ee,0xe9e9e6,0x2c2f33,0xa9adb0,0xe05a88,0xf0b81e,0x3c8f5a,0x2f5d9c,0xb32a26,0x70767c];
 const add=(g,n,src,v,cols,o={})=>{const im=new T.InstancedMesh(g,lm,n);im.frustumCulled=false;im.castShadow=!!o.sh;const c=[],col=new T.Color;let tot=0;const cum=src.map(r=>tot+=r.L[r.L.length-1]*(r.w>9?1.6:1));for(let i=0;i<n;i++){const u=k()*tot;const r=src[max(0,cum.findIndex(x=>x>u))];c.push({r,s:k()*r.L[r.L.length-1],v:v*(.6+k()*.7),d:k()<.5?1:-1,l:k()});im.setColorAt(i,col.set(cols[floor(k()*cols.length)]))}CITYG.add(im);TRAF.push({im,c,o})};
 const n=PHONE?.45:1;add(car,round(1500*n),big,11,pal,{sh:1});add(car,round(60*n),sml,4,pal,{sh:1});add(tuk,round(130*n),big.concat(sml),8,[0x2f6db0,0x2a8a5a,0xc23a2e],{sh:1});add(bike,round(520*n),big.concat(sml),12,[0xb32a26,0x2c2f33,0x2f5d9c,0xe8e8e8],{sh:1,edge:1});
 const riv=[];/* down the middle of the river near the old town */const mid=[[-1500,-2100],[-1390,-1500],[-1290,-900],[-900,-380],[-560,-60],[-330,240],[-200,520],[-170,900],[-260,1400],[-420,1900],[-460,2500]];void mid;TRAF.boat=boat;TRAF.lm=lm}
function boatsOn(q){const L=[0];for(let i=2;i<q.length;i+=2)L.push(L[L.length-1]+hypot(q[i]-q[i-2],q[i+1]-q[i-1]));const r={q,L,w:110,y:-.3,c:9};const im=new T.InstancedMesh(TRAF.boat,TRAF.lm,26),k=rng(5),c=[],col=new T.Color;for(let i=0;i<26;i++){c.push({r,s:k()*L[L.length-1],v:3+k()*5,d:k()<.5?1:-1,l:k()});im.setColorAt(i,col.set([0xf4f0e6,0xd8652a,0x8a5a34,0xf0c040,0x2f6db0][i%5]))}im.frustumCulled=false;im.castShadow=true;CITYG.add(im);TRAF.push({im,c,o:{}})}
const _m=new T.Matrix4,_q=new T.Quaternion,_p=V(),_s=V(1,1,1),_Y=V(0,1,0);
function moveTraffic(dt,far){if(far>9000)return;const k=far>1500?1+far/6000:1;for(const t of TRAF){t.c.forEach((c,i)=>{const r=c.r,N=r.L.length,E=r.L[N-1];c.s+=c.v*c.d*dt;if(c.s>E){c.s-=E}if(c.s<0)c.s+=E;let j=c.j||1;if(j>=N||r.L[j]<c.s||r.L[j-1]>c.s){j=1;while(j<N-1&&r.L[j]<c.s)j++}c.j=j;const a=(j-1)*2,ax=r.q[a],az=r.q[a+1],dx=r.q[a+2]-ax,dz=r.q[a+3]-az,l=hypot(dx,dz)||1,u=(c.s-r.L[j-1])/l,o=c.d*(t.o.edge?r.w*.40:r.w*(.14+.24*c.l));_p.set(ax+dx*u-dz/l*o,r.y,az+dz*u+dx/l*o);_q.setFromAxisAngle(_Y,atan2(dx*c.d,dz*c.d));const f=sm(0,14,min(c.s,E-c.s));_s.setScalar(k*max(f,.01));t.im.setMatrixAt(i,_m.compose(_p,_q,_s))});t.im.instanceMatrix.needsUpdate=true}}
/* the house: built by hand on a real plot in the old town. Local frame: x along the front, z out to the street */
const HOME=new T.Group();HOME.position.set(HX,0,HZ);HOME.rotation.y=HA;SC.add(HOME);
const FY=[.16,3.46,6.76],WH=3.1,FLO=FY.map((y,i)=>{const g=new T.Group();g.position.y=y;HOME.add(g);return g}),WALLS=[];
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
const speck=(g,w,h,n,a,s)=>{const k=rng(s||3);for(let i=0;i<n;i++){g.fillStyle=`rgba(${k()<.5?'255,250,235':'50,35,20'},${a*k()})`;g.fillRect(k()*w,k()*h,1+k()*2,1+k()*2)}};
/* old cement tiles, like the ones these shophouses really have */
const tTile=cv(256,256,(g,w)=>{g.fillStyle='#e2d5bb';g.fillRect(0,0,w,w);for(let a=0;a<2;a++)for(let b=0;b<2;b++){g.save();g.translate(a*128+64,b*128+64);g.fillStyle='#7f9c93';for(let i=0;i<4;i++){g.rotate(PI/2);g.beginPath();g.moveTo(64,64);g.arc(64,64,34,PI,PI*1.5);g.fill();g.fillStyle='#b4583c';g.beginPath();g.ellipse(0,-26,10,20,0,0,7);g.fill();g.fillStyle='#7f9c93'}g.fillStyle='#2f4a4c';g.rotate(PI/4);g.fillRect(-9,-9,18,18);g.fillStyle='#e2d5bb';g.fillRect(-4,-4,8,8);g.rotate(-PI/4);g.strokeStyle='rgba(70,60,45,.5)';g.lineWidth=2;g.strokeRect(-64,-64,128,128);g.restore()}speck(g,w,w,900,.10)});
const tWood=cv(512,512,(g,w)=>{const k=rng(8);for(let i=0;i<8;i++){const y=i*64;g.fillStyle=`hsl(${24+k()*7},${36+k()*10}%,${37+k()*9}%)`;g.fillRect(0,y,w,64);g.globalAlpha=.12;for(let j=0;j<26;j++){g.strokeStyle=k()<.5?'#2a1608':'#e0b080';g.beginPath();const a=y+k()*64;g.moveTo(0,a);g.bezierCurveTo(170,a+k()*8-4,340,a+k()*8-4,w,a);g.stroke()}g.globalAlpha=1;g.fillStyle='rgba(20,10,4,.55)';g.fillRect(0,y,w,2);g.fillRect(k()*w,y,2,64)}});
const tWhite=cv(256,256,(g,w)=>{g.fillStyle='#dfe3dc';g.fillRect(0,0,w,w);g.strokeStyle='#a9b1ab';g.lineWidth=2;for(let i=0;i<=w;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,w);g.moveTo(0,i);g.lineTo(w,i);g.stroke()}speck(g,w,w,300,.08)});
const tCon=cv(256,256,(g,w)=>{g.fillStyle='#b3aa9b';g.fillRect(0,0,w,w);speck(g,w,w,5000,.12);});
const std=(o)=>new T.MeshStandardMaterial({roughness:.82,...o}),MV=std({vertexColors:true}),MG=std({vertexColors:true,roughness:.28,metalness:.15}),GLS=new T.MeshStandardMaterial({color:0x9fc4cc,roughness:.05,metalness:.2,transparent:true,opacity:.28,depthWrite:false});
const EMI=[];/* lamps: glow at night */
class Kit{constructor(p){this.p=p;this.a={m:[],g:[]}}
 add(g,c,k='m'){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const C=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=C.r;a[i*3+1]=C.g;a[i*3+2]=C.b}g.setAttribute('color',new T.BufferAttribute(a,3));this.a[k].push(g);return this}
 b(w,h,d,x,y,z,c,o={}){const r=o.r??min(.03,w/3,h/3,d/3);const g=r>.004?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d);if(o.rx)g.rotateX(o.rx);if(o.ry)g.rotateY(o.ry);if(o.rz)g.rotateZ(o.rz);g.translate(x,y,z);return this.add(g,c,o.k)}
 c(r0,r1,h,x,y,z,c,o={}){const g=new T.CylinderGeometry(r0,r1,h,o.s||14,1,!!o.open);if(o.rx)g.rotateX(o.rx);if(o.rz)g.rotateZ(o.rz);g.translate(x,y,z);return this.add(g,c,o.k)}
 s(r,x,y,z,c,o={}){const g=new T.SphereGeometry(r,o.s||14,10);g.scale(o.x||1,o.y||1,o.z||1);g.translate(x,y,z);return this.add(g,c,o.k)}
 l(p,x,y,z,c,o={}){const g=new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),o.s||18);g.translate(x,y,z);return this.add(g,c,o.k)}
 end(sh=true){for(const k in this.a)if(this.a[k].length){const m=new T.Mesh(mergeGeometries(this.a[k]),k==='g'?MG:MV);m.castShadow=sh;m.receiveShadow=true;this.p.add(m);this.m=m}return this}}
const flr=(p,t,x0,x1,z0,z1,rep,y=.004)=>{const g=new T.PlaneGeometry(x1-x0,z0-z1);g.rotateX(-PI/2);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*(x1-x0)/rep,u.getY(i)*(z0-z1)/rep);const m=new T.Mesh(g,std({map:t,roughness:.6}));m.position.set((x0+x1)/2,y,(z0+z1)/2);m.receiveShadow=true;p.add(m)};
/* soft dark patch where furniture meets the floor */
const tSh=cv(128,128,(g,w)=>{const d=g.createImageData(w,w);for(let i=0;i<w*w;i++){const x=abs((i%w+.5)/w-.5)*2,y=abs((floor(i/w)+.5)/w-.5)*2;const a=sm(1,.55,x)*sm(1,.55,y);d.data[i*4+3]=a*150}g.putImageData(d,0,0)}),MSH=new T.MeshBasicMaterial({map:tSh,transparent:true,depthWrite:false,color:0x1a0f08,polygonOffset:true,polygonOffsetFactor:-2});
const foot=(p,x,z,w,d,y=.012)=>{const m=new T.Mesh(new T.PlaneGeometry(w*1.45,d*1.45).rotateX(-PI/2),MSH);m.position.set(x,y,z);m.renderOrder=1;p.add(m)};
function wall(f,side,build,out){const g=new T.Group();const k=new Kit(g);build(k,g);k.end();FLO[f].add(g);WALLS.push({g,f,n:out,k:1});return g}
const OBJ=[];/* things you can use */
function obj(id,f,box,name,at,face,acts){const m=new T.Mesh(new T.BoxGeometry(box[3],box[4],box[5]),new T.MeshBasicMaterial({visible:false}));m.position.set(box[0],box[1],box[2]);FLO[f].add(m);const o={id,f,m,name,at,face,acts,top:box[1]+box[4]/2};m.userData.o=o;OBJ.push(o);return o}
const PL='#e9dcc0',PL2='#cfe0d6',PL3='#f0d9c4',WD='#7a4a2a',WD2='#a06a3c',DG='#2f5a55',CR='#f4ecd8';
function plant(k,x,y,z,s,kind=0){const r=rng(floor(x*97+z*31+s*11));k.l([[0,0],[.13,0],[.17,.26],[.19,.27],[.15,.27],[.14,.23],[0,.23]].map(q=>[q[0]*s*1.3,q[1]*s*1.3]),x,y,z,['#b5623c','#3f6f73','#ddd2bb'][floor(r()*3)]);
 for(let i=0;i<(kind?9:14);i++){const a=i*2.4+r(),l=(kind?.75:.42)*s*(.7+r()*.6),t=.35+r()*.75;const g=new T.SphereGeometry(1,7,5);g.scale(kind?.06*s:.10*s,l*.5,.018);g.translate(0,l*.5,0);const p=g.attributes.position;for(let j=0;j<p.count;j++){const yy=p.getY(j)/l;p.setZ(j,p.getZ(j)+yy*yy*l*.35)}g.computeVertexNormals();g.rotateX(t);g.rotateY(a);g.translate(x,y+.27*s,z);k.add(g,['#3f7a3a','#5d9448','#2f6a3e','#7aa552'][floor(r()*4)])}}
const LIT=[];
function lampGlow(p,x,y,z,r,c=0xffd9a0){const m=new T.Mesh(new T.SphereGeometry(r,14,10),new T.MeshStandardMaterial({color:0xfff2dc,emissive:c,emissiveIntensity:0,roughness:.6}));m.position.set(x,y,z);p.add(m);EMI.push(m.material)}
/* cut away what is in front of the camera, and the floors above */
let cutK=0;const VIEW={floor:0,on:false};
function cutHome(dt){const[cx,cz]=toH(CP.x,CP.z),a=atan2(cx,cz+8);INDOOR=VIEW.on;const e=1-exp(-dt*9);
 for(const w of WALLS){const face=w.n[0]*sin(a)+w.n[1]*cos(a);const t=VIEW.on&&w.f===VIEW.floor&&face>.18?.07:1;w.k=mix(w.k,t,e);w.g.scale.y=w.k}
 for(let i=0;i<3;i++)FLO[i].visible=!VIEW.on||i<=VIEW.floor;HOME.userData.roof.visible=!VIEW.on;HOME.userData.front.visible=!VIEW.on;HOME.userData.cords.visible=!VIEW.on||VIEW.floor>0;
 const l=U.lamp.value;for(const m of EMI)m.emissiveIntensity=l*2.4*(m.userData.k||1);LIT.forEach((p,i)=>{p.visible=C.d<150;p.intensity=VIEW.on&&floor(i/2)===VIEW.floor?mix(1.2,7.5,l):0})}
/* people: one skinned body each, lofted from rings, with a painted face that can blink and smile */
const BN=['root','hips','spine','chest','neck','head','ual','fal','hal','uar','far','har','thl','shl','fol','thr','shr','for'],BI=Object.fromEntries(BN.map((n,i)=>[n,i]));
const BP={root:[null,0,0,0],hips:['root',0,.9,0],spine:['hips',0,1.02,0],chest:['spine',0,1.18,0],neck:['chest',0,1.375,-.005],head:['neck',0,1.44,0],ual:['chest',.158,1.325,-.005],fal:['ual',.186,1.075,-.01],hal:['fal',.196,.835,.005],uar:['chest',-.158,1.325,-.005],far:['uar',-.186,1.075,-.01],har:['far',-.196,.835,.005],thl:['hips',.082,.89,0],shl:['thl',.088,.485,.005],fol:['shl',.09,.085,-.01],thr:['hips',-.082,.89,0],shr:['thr',-.088,.485,.005],for:['shr',-.09,.085,-.01]};
class Body{constructor(){this.p=[];this.n=0;this.c=[];this.si=[];this.sw=[];this.ix=[]}
 v(x,y,z,c,w){this.p.push(x,y,z);this.c.push(c.r,c.g,c.b);const a=w.slice(0,3);while(a.length<4)a.push([0,0]);for(const q of a){this.si.push(q[0]);this.sw.push(q[1])}return this.n++}
 /* rings: [x,y,z,rx,rz,colour?,weights] ; pow squares the outline a little */
 tube(R,col,W,o={}){const S=o.s||14,q=o.q||2.2;let pr=null;const C0=new T.Color(col);R.forEach((r,i)=>{const c=r[5]?new T.Color(r[5]):C0,w=W(r[1],r[0]);const row=[];for(let j=0;j<S;j++){const a=j/S*2*PI,ca=cos(a),sa=sin(a),x=sign(ca)*pow(abs(ca),2/q)*r[3],z=sign(sa)*pow(abs(sa),2/q)*r[4]*(sa>0&&o.belly?1+o.belly*exp(-pow((r[1]-1)/.1,2)):1);row.push(this.v(r[0]+x,r[1],r[2]+z,c,w))}
   if(pr)for(let j=0;j<S;j++){const k=(j+1)%S;this.ix.push(pr[j],pr[k],row[j],pr[k],row[k],row[j])}else if(!o.open){const t=this.v(r[0],r[1]+(o.cap||.004),r[2],c,w);for(let j=0;j<S;j++)this.ix.push(t,row[(j+1)%S],row[j])}pr=row;if(i===R.length-1&&!o.open){const t=this.v(r[0],r[1]-(o.cap||.004),r[2],c,w);for(let j=0;j<S;j++)this.ix.push(t,row[j],row[(j+1)%S])}})}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.sw,4));g.setIndex(this.ix);g.computeVertexNormals();return g}}
const ramp=(y,a,b,A,B)=>{const t=sm(a,b,y);return t<=0?[[A,1]]:t>=1?[[B,1]]:[[A,1-t],[B,t]]};
function bodyGeo(L){const B=new Body,f=L.f?1:0,e=L.old?1:0,w=L.w||1,sk=L.skin;const hips=(f?.152:.142)*w,wa=(f?.112:.132)*w*(e?1.14:1),ch=(f?.142:.163)*w;
 const tw=y=>y<1.02?ramp(y,.93,1.05,BI.hips,BI.spine):y<1.2?ramp(y,1.08,1.22,BI.spine,BI.chest):ramp(y,1.36,1.42,BI.chest,BI.neck);
 const low=L.skirt?.62:.83;
 B.tube([[0,1.388,-.006,.058,.055],[0,1.372,-.008,.082,.062],[0,1.350,-.010,.132*w,.072],[0,1.318,-.009,ch*1.03,.086],[0,1.23,0,ch,.100+f*.010],[0,1.17,.003,ch*.96,.102+f*.012],[0,1.08,.002,wa,.090+e*.012],[0,1.0,.002,wa*1.05,.093+e*.014],[0,.93,-.002,hips*1.03,.116],[0,.875,-.003,hips*1.11,.127],[0,.83,-.003,hips*1.13,.131]],L.top,tw,{s:22,q:2.45,belly:L.belly||0});
 B.tube([[0,1.47,.004,.043,.045],[0,1.42,.0,.043,.045],[0,1.375,-.004,.047,.046],[0,1.34,-.004,.044,.042]],sk,y=>ramp(y,1.38,1.45,BI.neck,BI.head).map(a=>a),{s:14});
 for(const s of[1,-1]){const U=s>0?BI.ual:BI.uar,F=s>0?BI.fal:BI.far,H=s>0?BI.hal:BI.har;const aw=(y,x)=>y>1.2?(y>1.3?[[U,.62],[BI.chest,.38]]:[[U,1]]):y>.9?ramp(-y,-1.13,-1.02,U,F):ramp(-y,-.86,-.81,F,H);const X=y=>s*mix(.158,.196,cl((1.325-y)/.49));const le=L.sleeve??1.16;
  B.tube([[s*.128,1.338,-.007,.022,.034],[s*.143,1.326,-.007,.036,.046],[s*.156,1.302,-.007,.043,.050],[X(1.26),1.26,-.007,.045,.050],[X(1.2),1.2,-.008,.047,.049],...(le<1.1?[[X(1.08),1.08,-.01,.041,.043],[X(.97),.97,-.005,.038,.039]]:[]),[X(le),le,-.008,le<1.1?.034:.049,le<1.1?.035:.050]],L.top,aw,{s:12});
  if(L.trim)B.tube([[X(le+.012),le+.012,-.008,.051,.052],[X(le),le-.004,-.008,.051,.052]],L.trim,aw,{s:12});
  B.tube([[X(1.24),1.24,-.008,.037,.038],[X(1.13),1.13,-.01,.034,.036],[X(1.07),1.07,-.01,.031,.033],[X(1.0),1.0,-.006,.032,.033],[X(.9),.9,.0,.026,.026],[X(.835),.835,.004,.020,.022],[X(.81),.808,.007,.020,.028],[X(.79),.775,.010,.017,.038],[X(.78),.745,.013,.016,.038],[X(.76),.71,.017,.014,.034],[X(.74),.675,.022,.010,.024]],sk,aw,{s:12,cap:.008});
  B.tube([[s*.190,.80,.030,.009,.010],[s*.186,.775,.046,.010,.011],[s*.183,.745,.052,.008,.009]],sk,()=>[[H,1]],{s:8,cap:.007});
  const Th=s>0?BI.thl:BI.thr,Sh=s>0?BI.shl:BI.shr,Fo=s>0?BI.fol:BI.for;const lw=y=>y>.7?(y>.86?[[BI.hips,.5],[Th,.5]]:[[Th,1]]):y>.3?ramp(-y,-.55,-.43,Th,Sh):ramp(-y,-.13,-.08,Sh,Fo);const lx=y=>s*mix(.080,.090,cl((.89-y)/.8)),end=L.hem??.12,k=L.loose||1;
  const pr=[[.90,.078*w,.098],[.83,.081*w,.098],[.74,.076*w,.090],[.62,.066*k,.077*k],[.485,.055*k,.060*k],[.36,.053*k,.058*k],[.22,.047*k,.051*k],[.12,.046*k,.050*k]].filter(q=>q[0]>end+.03).map(q=>[lx(q[0]),q[0],-.002,q[1],q[2]]);pr.push([lx(end),end,-.002,(end>.4?.068:.047)*k,(end>.4?.076:.051)*k]);B.tube(pr,L.bottom,lw,{s:14});
  if(end>.2)B.tube([[lx(.56),.56,0,.052,.058],[lx(.485),.485,.004,.044,.047],[lx(.36),.36,-.008,.043,.048],[lx(.22),.22,-.006,.032,.035],[lx(.09),.09,-.006,.027,.031]],sk,lw,{s:12});else B.tube([[lx(.16),.16,-.004,.032,.035],[lx(.07),.07,-.006,.028,.031]],sk,lw,{s:10});
  /* shoe */B.tube([[lx(.1),.092,-.012,.033,.040],[lx(.1),.070,.004,.040,.066],[lx(.1),.045,.030,.044,.105],[lx(.1),.022,.034,.047,.114],[lx(.1),.004,.034,.046,.113]],L.shoe,()=>[[Fo,1]],{s:14});B.tube([[lx(.1),.016,.034,.049,.117],[lx(.1),.0,.034,.049,.117]],L.sole||'#f2ede2',()=>[[Fo,1]],{s:14})}
 if(L.skirt)B.tube([[0,.95,-.002,hips*1.0,.112],[0,.86,-.004,hips*1.10,.124],[0,.72,-.002,hips*1.18,.138],[0,.58,0,hips*1.22,.150],[0,L.skirt,0,hips*1.22,.154]],L.bottom,(y,x)=>y>.84?[[BI.hips,1]]:[[BI.hips,.2],[BI.thl,.4],[BI.thr,.4]],{s:22});
 if(L.apron){const c=new T.Color(L.apron),R=[[1.27,.085,.120],[1.17,.10,.127],[1.05,.138,.114],[.95,.168,.130],[.84,.182,.146],[.74,.180,.148],[.64,.172,.148]];let pr=null;for(const r of R){const row=[];for(let j=0;j<=10;j++){const a=(j/10-.5)*(r[0]>1.1?1.25:2.5);const w=r[0]>.88?tw(r[0]):[[BI.hips,.3],[BI.thl,.35+.3*cl(sin(a)*2,-.5,.5)],[BI.thr,.35-.3*cl(sin(a)*2,-.5,.5)]];row.push(B.v(sin(a)*r[1]/sin(r[0]>1.1?.625:1.25)*.98,r[0],cos(a)*r[2]*.98+.004,c,w))}if(pr)for(let j=0;j<10;j++)B.ix.push(pr[j],row[j],pr[j+1],pr[j+1],row[j],row[j+1]);pr=row}}
 return B.geo()}
const HR=.104;
function headGeo(L){const g=new T.SphereGeometry(1,44,34),p=g.attributes.position,uv=g.attributes.uv,o=L.old?1:0;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=max(0,z),d=cl(-y);let X=x*.98*(1-.30*pow(d,1.7)),Y=y*1.17,Z=z*1.03*(1-.10*d);
  if(z<0)Z*=1.06;Z-=.05*f*sm(.1,.5,y)*0;const ck=exp(-pow((abs(x)-.45)/.2,2)-pow((y+.22)/.2,2))*f;X+=sign(x)*.045*ck;Z+=.05*ck;/* cheeks */const n=exp(-pow(x/.105,2)-pow((y+.16)/.11,2))*f;Z+=.135*n;const br=exp(-pow(x/.07,2)-pow((y-.02)/.16,2))*f;Z+=.045*br;
  for(const s of[-1,1]){const e=exp(-pow((x-s*.36)/.17,2)-pow((y-.06)/.11,2))*f;Z-=.045*e}const m=exp(-pow(x/.2,2)-pow((y+.46)/.07,2))*f;Z+=.03*m;const cn=exp(-pow(x/.2,2)-pow((y+.80)/.14,2))*f;Z+=.05*cn;
  uv.setXY(i,z>-.02?.5+X*.42:.02,z>-.02?.5+Y*.40:.02);p.setXYZ(i,X*HR,Y*HR,Z*HR)}g.computeVertexNormals();
 const S=[g];return g}
function scarfGeo(L){const g=new T.SphereGeometry(1,40,34),p=g.attributes.position,c=[],C=new T.Color(L.hc),D=C.clone().multiplyScalar(.66),q=new T.Color;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=atan2(x,z),face=z>0?sm(1.0,.86,hypot(x/.80,(y+.02)/.93)):0;let X=x*1.12,Y=y*1.27,Z=z*1.14;if(z<0)Z*=1.05;if(face>0){const r=mix(1,.80,face);X*=r;Z*=mix(1,.74,face)}if(y<-.45){const d=(-.45-y)/.55;Y-=d*.34;const w=1+d*.55;X*=w;Z=Z*w+(z>0?.12:-.06)*d}const f=.012*sin(a*9+y*12)*(1-face);p.setXYZ(i,(X+x*f)*HR,Y*HR,(Z+z*f)*HR);q.copy(D).lerp(C,cl(.62+y*.35+f*18-face*.5));c.push(q.r,q.g,q.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.deleteAttribute('uv');g.computeVertexNormals();return g.toNonIndexed()}
function hairGeo(L){if(L.hair==='scarf')return scarfGeo(L);const st=L.hair,g=new T.SphereGeometry(1,40,34),p=g.attributes.position,k=rng(4);const c=[],C=new T.Color(L.hc),D=C.clone().multiplyScalar(.62),q=new T.Color;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const a=atan2(x,z);/* hairline: high in front, low at the sides and back */let hl=st==='short'?mix(.52,-.42,sm(.55,1.35,abs(a))):st==='bun'||st==='grey'?mix(.58,-.35,sm(.60,1.4,abs(a))):mix(.44+.10*sin(a*3+.6),-.2,sm(.75,1.25,abs(a)));if(abs(a)>1.5)hl=st==='short'?-.55:-.50;
  const inn=sm(hl-.05,hl+.09,y),str=.012*sin(a*34+y*5)+.010*sin(a*19-y*9);let R=mix(.86,1.085+(st==='bob'||st==='long'?.05:0)+str,inn);let X=x*.98*R*(1-.18*pow(cl(-y),1.7)),Y=y*1.17*R,Z=z*1.05*R;if(z<0)Z*=1.07;
  if((st==='bob'||st==='long')&&abs(a)>.85&&y<.05){const h=sm(.85,1.15,abs(a)),l=st==='long'?2.05:1.28;Y=mix(Y,.05-(.05-y)*l,h);const rr=mix(1,(st==='long'?1.02:1.10)/max(.25,hypot(x,z))*mix(1,.92,cl(-y)),h*sm(.05,-.3,y));X*=rr*mix(1,1.08,h);Z*=rr;if(Z>.1)Z=mix(Z,.1+(Z-.1)*.7,h)}
  if(st==='bob'||st==='bun')Y+=.05*sm(.5,1,y);p.setXYZ(i,X*HR,Y*HR,Z*HR);q.copy(D).lerp(C,cl(.45+y*.5+str*22));c.push(q.r,q.g,q.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.deleteAttribute('uv');g.computeVertexNormals();const P=[g.toNonIndexed()];
 const ball=(r,x,y,z,sx=1,sy=1,sz=1,cc=C)=>{const b=new T.SphereGeometry(r,18,14).toNonIndexed();b.deleteAttribute('uv');b.scale(sx,sy,sz);b.translate(x,y,z);const n=b.attributes.position.count,a=[];for(let i=0;i<n;i++){const s=.8+.2*sin(b.attributes.position.getY(i)*190+b.attributes.position.getX(i)*120);a.push(cc.r*s,cc.g*s,cc.b*s)}b.setAttribute('color',new T.Float32BufferAttribute(a,3));P.push(b)};
 if(st==='bun')ball(.047,0,.098,-.085,1.1,.95,1.05);if(st==='grey')ball(.042,0,.018,-.125,1.15,.95,.8);if(st==='tail'){ball(.026,0,.05,-.125);for(let i=0;i<6;i++)ball(.034-.003*i,0,.03-i*.034,-.142-.010*sin(i*.6),1,1.2,.8)}
 if(L.cap){const cc=new T.Color(L.cap);const b=new T.SphereGeometry(HR*1.16,24,12,0,2*PI,0,PI*.47).toNonIndexed();b.deleteAttribute('uv');b.scale(1,1.12,1.08);b.translate(0,.012,0);const v=new T.CylinderGeometry(HR*.92,HR*.98,.010,20,1,false,-PI/2.3,PI/1.15).toNonIndexed();v.deleteAttribute('uv');v.scale(1,1,1.05);v.translate(0,.036,.068);for(const h of[b,v]){const n=h.attributes.position.count,a=[];for(let i=0;i<n;i++)a.push(cc.r,cc.g,cc.b);h.setAttribute('color',new T.Float32BufferAttribute(a,3));P.push(h)}}
 return mergeGeometries(P)}
function paintFace(pr,m={}){const{L,g}=pr,W=512,sk=new T.Color(L.skin),css=(c,a=1)=>`rgba(${c.r*255|0},${c.g*255|0},${c.b*255|0},${a})`;const S=c=>{const k=new T.Color(c);k.convertLinearToSRGB();return k},base=S(sk);g.fillStyle=css(base);g.fillRect(0,0,W,W);
 const U=x=>W*(.5+x*.98*.42),Y=y=>W*(.5-y*1.17*.40);const dk=base.clone().multiplyScalar(.62),rd=base.clone().lerp(new T.Color('#d8584a'),.42);
 for(const s of[-1,1]){let r=g.createRadialGradient(U(s*.5),Y(-.27),2,U(s*.5),Y(-.27),40);r.addColorStop(0,css(rd,L.old?.32:.38));r.addColorStop(1,css(rd,0));g.fillStyle=r;g.fillRect(0,0,W,W);r=g.createRadialGradient(U(s*.35),Y(.09),4,U(s*.35),Y(.09),44);r.addColorStop(0,css(dk,.24));r.addColorStop(1,css(dk,0));g.fillStyle=r;g.fillRect(0,0,W,W)}
 const open=m.blink?0:1,sm_=m.smile??.4,ex=.355,ey=.045,ew=32,eh=(L.old?13:18)*(1-max(0,sm_-.6)*.5);
 for(const s of[-1,1]){const x=U(s*ex),y=Y(ey);g.save();g.translate(x,y);g.scale(s,1);if(open){g.beginPath();g.moveTo(-ew*.86,4);g.quadraticCurveTo(-ew*.3,-eh*1.5,ew*.35,-eh);g.quadraticCurveTo(ew*.8,-eh*.55,ew*.95,1);g.quadraticCurveTo(ew*.3,eh*.95,-ew*.35,eh*.72);g.closePath();g.save();g.clip();g.fillStyle='#fbf6ef';g.fillRect(-60,-60,120,120);const lx=(m.lx||0)*s*7;g.fillStyle=L.eye||'#3a2115';g.beginPath();g.arc(lx,-1,14.5,0,7);g.fill();g.fillStyle='#120a07';g.beginPath();g.arc(lx,-1,8,0,7);g.fill();g.fillStyle='rgba(120,70,40,.55)';g.beginPath();g.arc(lx,5,8,0,PI);g.fill();g.fillStyle='rgba(40,20,14,.22)';g.fillRect(-60,-eh*1.4,120,9);g.restore();g.fillStyle='#fff';g.beginPath();g.arc(lx*1+s*-4,-6.5,3.9,0,7);g.fill();g.strokeStyle='#22130d';g.lineWidth=L.f?6:4.4;g.lineCap='round';g.beginPath();g.moveTo(-ew*.86,4);g.quadraticCurveTo(-ew*.3,-eh*1.5,ew*.35,-eh);g.quadraticCurveTo(ew*.8,-eh*.55,ew*(L.f?1.10:.97),L.f?-3:1);g.stroke();g.strokeStyle=css(dk,.55);g.lineWidth=2.4;g.beginPath();g.moveTo(-ew*.6,-eh*1.15);g.quadraticCurveTo(0,-eh*1.85,ew*.8,-eh*1.05);g.stroke()}else{g.strokeStyle='#2a1810';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(-ew*.8,3);g.quadraticCurveTo(0,eh*(sm_>.6?-.4:1),ew*.9,2);g.stroke()}
  g.strokeStyle=css(S(L.old?'#8d857c':L.hc),L.old?.75:.86);g.lineWidth=L.f?7:9.5;g.beginPath();const by=-eh-17-(m.brow||0)*7;g.moveTo(-ew*.75,by+3+(m.sad?-7:0));g.quadraticCurveTo(ew*.15,by-8,ew*1.02,by+3+(m.sad?4:0));g.stroke();if(L.old){g.strokeStyle=css(dk,.4);g.lineWidth=2;for(const a of[-4,2,8]){g.beginPath();g.moveTo(ew*1.12,a);g.lineTo(ew*1.4,a*2-3);g.stroke()}g.beginPath();g.moveTo(-ew*.6,eh+9);g.quadraticCurveTo(0,eh+17,ew*.8,eh+7);g.stroke()}g.restore()}
 g.fillStyle=css(dk,.42);for(const s of[-1,1]){g.beginPath();g.ellipse(U(s*.062),Y(-.225),4.5,3,s*.4,0,7);g.fill()}
 const my=Y(-.455),mw=L.f?25:27,cu=(sm_-.25)*17;const lip=base.clone().lerp(new T.Color(L.f&&!L.old?'#b8323a':'#a04a40'),.55);g.fillStyle=css(lip,.92);g.beginPath();g.moveTo(U(0)-mw,my-cu*.55);g.quadraticCurveTo(U(0)-9,my-7,U(0),my-3.5);g.quadraticCurveTo(U(0)+9,my-7,U(0)+mw,my-cu*.55);g.quadraticCurveTo(U(0),my+11+cu*.75,U(0)-mw,my-cu*.55);g.fill();
 if(sm_>.78){g.fillStyle='#fffaf2';g.beginPath();g.moveTo(U(0)-mw*.74,my-cu*.25);g.quadraticCurveTo(U(0),my+1,U(0)+mw*.74,my-cu*.25);g.quadraticCurveTo(U(0),my+9+cu*.3,U(0)-mw*.74,my-cu*.25);g.fill()}g.strokeStyle='rgba(70,20,16,.65)';g.lineWidth=2.6;g.beginPath();g.moveTo(U(0)-mw-2,my-cu*.62);g.quadraticCurveTo(U(0),my+cu*.55,U(0)+mw+2,my-cu*.62);g.stroke();
 if(L.old){g.strokeStyle=css(dk,.34);g.lineWidth=2.6;for(const s of[-1,1]){g.beginPath();g.moveTo(U(s*.17),Y(-.26));g.quadraticCurveTo(U(s*.34),Y(-.36),U(s*.31),Y(-.52));g.stroke()}}
 if(L.beard){g.fillStyle=css(S(L.old?'#a8a29a':'#1c1411'),L.old?.55:.5);g.beginPath();g.moveTo(U(-.66),Y(-.12));g.quadraticCurveTo(U(-.5),Y(-.46),U(-.3),Y(-.36));g.quadraticCurveTo(U(0),Y(-.27),U(.3),Y(-.36));g.quadraticCurveTo(U(.5),Y(-.46),U(.66),Y(-.12));g.quadraticCurveTo(U(.62),Y(-.95),U(0),Y(-1.02));g.quadraticCurveTo(U(-.62),Y(-.95),U(-.66),Y(-.12));g.fill();g.fillStyle=css(lip,.92);g.beginPath();g.ellipse(U(0),my+1,mw*.92,5.5,0,0,7);g.fill();g.strokeStyle='rgba(60,18,14,.7)';g.lineWidth=2.6;g.beginPath();g.moveTo(U(0)-mw,my-cu*.5);g.quadraticCurveTo(U(0),my+cu*.55,U(0)+mw,my-cu*.5);g.stroke()}
 if(L.glass){g.strokeStyle='#4a3424';g.lineWidth=5;for(const s of[-1,1]){g.beginPath();g.ellipse(U(s*ex),Y(ey)+2,42,33,0,0,7);g.stroke()}g.beginPath();g.moveTo(U(-.13),Y(ey));g.quadraticCurveTo(U(0),Y(.09),U(.13),Y(ey));g.stroke()}
 pr.t.needsUpdate=true}
const SKM=std({vertexColors:true,roughness:.78}),HRM=std({vertexColors:true,roughness:.55}),PEOPLE=[];
class Person{constructor(L){this.L=L;const g=this.o=new T.Group();this.s=L.h/1.655;g.scale.setScalar(this.s);const bs=this.b={},arr=BN.map(n=>{const b=new T.Bone();b.name=n;bs[n]=b;return b});BN.forEach((n)=>{const q=BP[n];if(q[0]){const a=BP[q[0]];bs[n].position.set(q[1]-a[1],q[2]-a[2],q[3]-a[3]);bs[q[0]].add(bs[n])}});
  const m=this.m=new T.SkinnedMesh(bodyGeo(L),SKM);m.add(bs.root);m.updateMatrixWorld(true);m.bind(new T.Skeleton(arr));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;g.add(m);
  const c=document.createElement('canvas');c.width=c.height=512;this.f={L,g:c.getContext('2d'),t:new T.CanvasTexture(c)};this.f.t.colorSpace=T.SRGBColorSpace;this.f.t.anisotropy=8;const hd=new T.Group();hd.position.set(0,.094,.012);hd.scale.setScalar(1.18*(L.kid?1.18:1));const H=new T.Mesh(headGeo(L),std({map:this.f.t,roughness:.72}));H.castShadow=true;hd.add(H);const hr=new T.Mesh(hairGeo(L),HRM);hr.castShadow=true;hd.add(hr);
  for(const s of[-1,1]){const e=new T.Mesh(new T.SphereGeometry(.021,10,8),std({color:L.skin,roughness:.75}));e.scale.set(.45,1.15,.8);e.position.set(s*.101,-.003,-.004);hd.add(e)}bs.head.add(hd);this.hd=hd;
  this.mood={smile:L.smile??.45};paintFace(this.f,this.mood);this.pose='idle';this.t=rng(floor(L.h*9999)+PEOPLE.length)()*9;this.k={};this.dir=0;this.nb=2+PEOPLE.length%3;this.bl=0;m.userData.p=this;PEOPLE.push(this)}
 face(o){Object.assign(this.mood,o);paintFace(this.f,this.mood)}
 /* every pose is a list of joint angles; the body eases from one to the next */
 update(dt,v=0){this.t+=dt;const t=this.t,b=this.b,P={hy:0,hx:0,sx:0,sz:0,cy:0,nx:0,ny:0,la:[.05,0,.07],ra:[.05,0,-.07],le:-.16,re:-.16,lt:0,rt:0,lk:.03,rk:.03,lf:0,rf:0,rx:0,rz:0,ry:0};const br=sin(t*1.7);P.sx=.012*br;P.nx=-.01*br;const old=this.L.old?1:0;if(old){P.sx+=.16;P.nx-=.12}
  if(this.pose==='walk'){this.ph=(this.ph||0)+dt*v*4.55/this.s/(old?.8:1);const p=this.ph,a=old?.34:.50,s=sin(p),c=cos(p);P.lt=-a*s;P.rt=a*s;P.lk=.10+.85*pow(max(0,c),2)*(old?.7:1);P.rk=.10+.85*pow(max(0,-c),2)*(old?.7:1);P.lf=-.12*s;P.rf=.12*s;P.la=[a*.72*s,0,.09];P.ra=[-a*.72*s,0,-.09];P.le=-.32-.16*s;P.re=-.32+.16*s;P.hy=-.020+.020*abs(c);P.cy=.10*s;P.ry=-.07*s;P.sx+=.05;P.sz=.02*c}
  else if(this.pose==='idle'){const w=sin(t*.45);P.sz=.03*w;P.ny=.25*sin(t*.31)+.1*sin(t*.83);P.lt=-.02;P.rt=.02}
  else if(this.pose==='sit'||this.pose==='eat'||this.pose==='tv'||this.pose==='phone'||this.pose==='type'||this.pose==='guitar'){P.hy=-.41;P.lt=P.rt=-1.5;P.lk=P.rk=1.46;P.la=[-.42,0,.10];P.ra=[-.42,0,-.10];P.le=P.re=-.95;P.ny=.15*sin(t*.4);
   if(this.pose==='eat'){const e=pow(max(0,sin(t*1.5)),2);P.ra=[-.72-.35*e,0,.10];P.re=-1.15-1.0*e;P.sx+=.10;P.nx+=.14-.1*e;P.la=[-.70,0,.0];P.le=-.95}
   if(this.pose==='tv'){P.sx-=.13;P.nx+=.06;P.la=[-.25,0,.22];P.ra=[-.25,0,-.22]}
   if(this.pose==='phone'||this.pose==='type'){const e=.05*sin(t*9);P.la=[-.78,0,-.10];P.ra=[-.78,0,.10];P.le=-1.02+e;P.re=-1.02-e;P.nx+=.22;P.sx+=.08}
   if(this.pose==='guitar'){P.la=[-.75,.2,.42];P.le=-1.25;P.ra=[-.32,0,-.18];P.re=-1.35+.14*sin(t*7);P.nx+=.18+.04*sin(t*3.5);P.ny=.25}}
  else if(this.pose==='ride'){const p=this.ph=(this.ph||0)+dt*(this.pv||0)*2.4;P.hy=-.02;P.sx=.20;P.nx=-.06;P.lt=-.95+.42*sin(p);P.rt=-.95-.42*sin(p);P.lk=1.15-.42*cos(p);P.rk=1.15+.42*cos(p);P.la=[-.95,0,-.02];P.le=-.55;if(this.tray){P.ra=[-2.75,0,-.42];P.re=-.75}else{P.ra=[-.95,0,.02];P.re=-.55}}
  else if(this.pose==='oven'){const a=sin(t*1.9);P.la=[-1.0-.22*a,0,.06];P.ra=[-.85-.30*a,0,.04];P.le=-.75+.35*a;P.re=-.85+.4*a;P.sx+=.16+.10*a;P.nx+=.05;P.cy=.12}
  else if(this.pose==='work'){const a=sin(t*3.1),c=sin(t*1.3);P.la=[-.62+.12*a,0,.04];P.ra=[-.70-.14*a,0,-.02];P.le=-1.0-.15*a;P.re=-.95+.2*a;P.sx+=.11;P.nx+=.20;P.cy=.14*c;P.ny=.1*c}
  else if(this.pose==='stir'){const a=t*4.2;P.ra=[-.80+.1*sin(a),0,.08*cos(a)];P.re=-.92+.12*cos(a);P.la=[-.35,0,.24];P.le=-1.1;P.sx+=.08;P.nx+=.22}
  else if(this.pose==='water'){P.ra=[-.95+.05*sin(t*2),0,-.05];P.re=-.45;P.sx+=.12;P.nx+=.2;P.cy=.22*sin(t*.8)}
  else if(this.pose==='give'){P.ra=[-1.05,0,.06];P.re=-.45;P.la=[-1.05,0,-.06];P.le=-.45;P.sx+=.08}
  else if(this.pose==='talk'){const a=sin(t*2.3),c=sin(t*1.7+1);P.ra=[-.45-.25*a,0,-.12-.12*c];P.re=-1.1-.3*c;P.la=[-.15-.1*c,0,.12];P.le=-.55;P.nx+=.06*sin(t*3.2);P.sz=.03*a}
  else if(this.pose==='wash'){const a=sin(t*5);P.la=[-1.5,0,.25+.2*a];P.ra=[-1.5,0,-.25+.2*a];P.le=P.re=-1.8;P.nx+=.1}
  else if(this.pose==='lie'){P.rx=-PI/2;P.hy=0;P.la=[-.1,0,.16];P.ra=[-.55,0,.05];P.re=-1.2;P.lk=.18;P.lt=-.12;P.sx=.02+.02*sin(t*1.1);P.nx=.1;P.ny=.25}
  if(this.carry&&this.pose!=='lie'){P.la=[-.62,0,.02];P.ra=[-.62,0,-.02];P.le=P.re=-1.0}
  const e=1-exp(-dt*(this.pose==='walk'?14:7)),K=this.k,g=(n,x)=>K[n]=K[n]===undefined?x:mix(K[n],x,e);
  b.hips.position.y=.9+g('hy',P.hy);b.root.rotation.x=g('rx',P.rx);b.hips.rotation.set(g('hx',P.hx),g('ry',P.ry),0);b.spine.rotation.set(g('sx',P.sx)*.5,0,g('sz',P.sz));b.chest.rotation.set(K.sx*.5,g('cy',P.cy),-K.sz*.5);b.neck.rotation.set(g('nx',P.nx)*.5,g('ny',P.ny)*.4,0);b.head.rotation.set(K.nx*.5,K.ny*.6,0);
  b.ual.rotation.set(g('a0',P.la[0]),g('a1',P.la[1]),g('a2',P.la[2]));b.uar.rotation.set(g('b0',P.ra[0]),g('b1',P.ra[1]),g('b2',P.ra[2]));b.fal.rotation.x=g('le',P.le);b.far.rotation.x=g('re',P.re);b.thl.rotation.x=g('lt',P.lt);b.thr.rotation.x=g('rt',P.rt);b.shl.rotation.x=g('lk',P.lk);b.shr.rotation.x=g('rk',P.rk);b.fol.rotation.x=g('lf',P.lf);b.for.rotation.x=g('rf',P.rf);
  let d=this.dir-(this.o.rotation.y);d=atan2(sin(d),cos(d));this.o.rotation.y+=d*(1-exp(-dt*9));
  this.nb-=dt;if(this.pose==='lie'){if(!this.mood.blink)this.face({blink:1})}else if(this.nb<0){if(!this.mood.blink){this.face({blink:1});this.nb=.12}else{this.face({blink:0});this.nb=2+4*abs(sin(t*7))}}}}
function buildHome(){
 const X0=-HW/2,X1=HW/2,Z1=-HD,t=.14;
 /* plinth, slabs */
 let k=new Kit(HOME);k.b(HW,.16,HD,0,.07,Z1/2,'#a89f90',{r:.01});k.b(HW-.2,.12,1.1,0,.05,.55,'#9d9588',{r:.02});k.end();
 const slab=(f,hole)=>{const g=new Kit(FLO[f]);if(hole){g.b(4.55,.2,HD,X0+2.27,-.1,Z1/2,CR,{r:.005});g.b(HW-4.55,.2,9.5,X1-(HW-4.55)/2,-.1,-4.75,CR,{r:.005});g.b(HW-4.55,.2,HD-13.5,X1-(HW-4.55)/2,-.1,-13.5-(HD-13.5)/2,CR,{r:.005})}g.end()};slab(1,1);slab(2,1);
 flr(FLO[0],tTile,X0,X1,0,-9.2,.8);flr(FLO[0],tWhite,X0,X1,-9.2,Z1,1);
 for(const f of[1,2]){const T_=f===1?tWood:tWood;flr(FLO[f],T_,X0,X0+4.55,0,f===2?-8.3:Z1,2.2);flr(FLO[f],T_,X0+4.55,X1,0,f===2?-8.3:-9.5,2.2);if(f===1)flr(FLO[f],T_,X0+4.55,X1,-13.5,Z1,2.2)}flr(FLO[2],tCon,X0,X0+4.55,-8.3,Z1,1.6);flr(FLO[2],tCon,X0+4.55,X1,-8.3,-9.5,1.6);flr(FLO[2],tCon,X0+4.55,X1,-13.5,Z1,1.6);
 /* side walls (shared with the neighbours) */
 for(let f=0;f<3;f++){const c=[PL,PL2,PL3][f],len=f===2?8.3:HD,wy=[WD,DG,WD][f];
  for(const s of[-1,1])wall(f,s,(k)=>{const x=s*(HW/2-t/2);k.b(t,WH,len,x,WH/2,-len/2,c,{r:.004});k.b(t+.03,.95,len-.02,x-s*.02,.475,-len/2,f===0?'#6f9a90':f===1?'#e8dfc9':'#c98f6c',{r:.004});k.b(t+.06,.05,len,x-s*.02,.97,-len/2,wy,{r:.01});k.b(t+.05,.12,len,x-s*.02,.06,-len/2,wy,{r:.01});if(s<0&&f===0){k.b(.34,1.0,4.0,-2.82,2.15,-12.1,'#d8a25c',{r:.02});for(let i=0;i<5;i++)k.b(.02,.9,.76,-2.64,2.15,-10.5-i*.79,'#e6b571');}if(s<0&&f===2){k.b(.02,.6,.9,-2.98,1.85,-2.6,'#e2b04a');k.b(.02,.5,.4,-2.98,1.8,-1.6,'#6f9a90');}if(f===2){k.b(t,1,HD-8.3,x,.5,-8.3-(HD-8.3)/2,'#d8cbb2',{r:.01});k.b(t+.08,.06,HD-8.3,x,1.02,-8.3-(HD-8.3)/2,'#a89c86',{r:.01})}},[s,0]);
  /* back */
  wall(f,2,(k)=>{const z=f===2?-8.3:Z1+t/2;if(f===2){k.b(1.5,WH,t,X0+.75,WH/2,z,c,{r:.004});k.b(1,WH-2.1,t,-1.07,2.1+(WH-2.1)/2,z,c,{r:.004});k.b(HW-2.5,WH,t,X0+2.5+(HW-2.5)/2,WH/2,z,c,{r:.004});k.b(HW,1,t,0,.5,Z1+t/2,'#d8cbb2',{r:.01});k.b(HW,.06,t+.08,0,1.02,Z1+t/2,'#a89c86',{r:.01})}else{k.b(HW,1,t,0,.5,z,c,{r:.004});k.b(HW,WH-2.2,t,0,2.2+(WH-2.2)/2,z,c,{r:.004});for(const[a,b]of[[-3.07,-2.2],[-1,1],[2.2,3.07]])k.b(b-a,1.2,t,(a+b)/2,1.6,z,c,{r:.004});for(const x of[-1.6,1.6]){k.b(1.3,.07,.2,x,1,z,WD);k.b(.05,1.2,.1,x,1.6,z,WD);k.b(1.2,.05,.1,x,1.75,z,WD)}}},[0,-1])}
 /* front: folding doors below, wooden shutters above */
 wall(0,3,(k,g)=>{for(const s of[-1,1]){k.b(.42,WH,.2,s*(HW/2-.21),WH/2,-.1,'#d9ccb0',{r:.02});for(let i=0;i<3;i++)k.b(.06,2.45,.42,s*(2.55-i*.09),1.23,-.32-(i%2)*.03,'#3f7269',{ry:s*(.2-(i%2)*.5),r:.01})}k.b(HW-.8,.62,.2,0,WH-.31,-.1,'#d9ccb0',{r:.02});k.b(HW-.9,.12,.24,0,2.44,-.1,WD)},[0,1]);
 for(const f of[1,2])wall(f,3,(k,g)=>{const c=f===1?'#d9ccb0':'#d9ccb0';k.b(HW,.75,.18,0,.375,-.09,c,{r:.01});k.b(HW,WH-2.35,.18,0,2.35+(WH-2.35)/2,-.09,c,{r:.01});const w=[[-3.07,-2.62],[-1.02,-.72],[.72,1.02],[2.62,3.07]];for(const[a,b]of w)k.b(b-a,1.6,.18,(a+b)/2,1.55,-.09,c,{r:.01});
   for(const x of[-1.82,0,1.82]){const h=x?.8:.72;k.b(h*2+.08,.09,.3,x,.76,-.07,'#f1e8d4');for(const s of[-1,1]){const sh=x===0?0:1;k.b(.5,1.52,.05,x+s*(h+.02),1.55,.16,'#3f7269',{ry:s*-.45*sh-s*.5*(1-sh),r:.01});for(let i=0;i<9;i++)k.b(.38,.02,.075,x+s*(h+.02),.95+i*.15,.165,'#5d9086',{ry:s*-.45*sh-s*.5*(1-sh),r:0})}
    const gl=new T.Mesh(new T.PlaneGeometry(h*2,1.6),GLS);gl.position.set(x,1.55,-.09);g.add(gl);k.b(.05,1.6,.07,x,1.55,-.09,WD);k.b(h*2,.05,.07,x,1.9,-.09,WD)}
   k.b(HW+.02,.16,.42,0,WH+.05,.05,'#f1e8d4');for(let i=0;i<13;i++)k.b(.12,.12,.2,-2.9+i*.483,WH-.08,.08,'#e6dbc2')},[0,1]);
 /* roof over the bedroom + stair box */
 {const g=new T.Group();HOME.add(g);g.position.y=FY[2]+WH;const k=new Kit(g);k.b(HW+.1,.2,8.5,0,.1,-4.2,'#cbbfa6');k.b(HW+.1,.6,.18,0,.5,0,'#d9ccb0');k.b(HW+.16,.08,.26,0,.83,0,'#f1e8d4');k.l([[0,0],[.42,0],[.44,.1],[.4,1.1],[.3,1.3],[0,1.34]],1.7,.2,-6.5,'#8fa6ac',{k:'g'});k.c(.02,.02,1.4,-2.2,.9,-6,'#777');for(let i=0;i<4;i++)k.b(.7-i*.1,.02,.02,-2.2,1.1+i*.15,-6,'#777',{r:0});k.end();HOME.userData.roof=g}
 /* sign and awning on the street */
 {const g=new T.Group();HOME.add(g);HOME.userData.front=g;const k=new Kit(g);const aw=new T.BufferGeometry();const n=16,p=[],c=[],C1=new T.Color('#b8452f'),C2=new T.Color('#f2e6cc');for(let i=0;i<n;i++){const a=-2.95+i*5.9/n,b=a+5.9/n,q=i%2?C1:C2;const P=[[a,2.95,.02],[b,2.95,.02],[a,2.5,1.5],[b,2.5,1.5],[a,2.28,1.52],[b,2.28,1.52]];for(const j of[0,2,1,1,2,3,2,4,3,3,4,5]){p.push(...P[j]);c.push(q.r,q.g,q.b)}}aw.setAttribute('position',new T.Float32BufferAttribute(p,3));aw.setAttribute('color',new T.Float32BufferAttribute(c,3));aw.computeVertexNormals();const m=new T.Mesh(aw,std({vertexColors:true,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;m.position.y=.3;g.add(m);
  for(const s of[-1,1])k.b(.03,.03,1.5,s*2.9,2.9,.75,'#444',{rx:.29,r:0});k.end();
  const sg=new T.Mesh(new T.BoxGeometry(2.7,.62,.07),[0,1,2,3,4,5].map(i=>i===4?std({map:cv(1080,248,(g,w,h)=>{g.fillStyle='#24453f';g.fillRect(0,0,w,h);g.strokeStyle='#e2b866';g.lineWidth=8;g.strokeRect(16,16,w-32,h-32);g.fillStyle='#f3e2b8';g.textAlign='center';g.textBaseline='middle';g.font='600 126px "Sarabun","Leelawadee UI",Tahoma,sans-serif';g.fillText('แก้วกาแฟ',w/2,h/2+4)})}):std({color:0x24453f})));sg.position.set(0,3.42,.12);sg.castShadow=true;g.add(sg)}
 /* ---- ground floor: coffee counter in front, kitchen behind ---- */
 k=new Kit(FLO[0]);const G0=FLO[0];
 k.b(.62,.98,3.1,1.05,.49,-5.7,'#35615a',{r:.02});k.b(.78,.06,3.26,1.05,1.01,-5.7,WD2,{r:.02});for(let i=0;i<7;i++)k.b(.02,.82,.36,.735,.5,-4.4-i*.435,'#437a70',{r:.008});foot(G0,1.05,-5.7,.9,3.3);
 k.b(.46,.95,3.1,2.72,.475,-5.7,'#8a5a36');k.b(.5,.05,3.14,2.72,.97,-5.7,CR);foot(G0,2.72,-5.7,.6,3.2);
 /* espresso machine, grinder, jars */
 k.b(.42,.42,.7,1.1,1.27,-6.5,'#c9cdd0',{k:'g',r:.05});k.b(.5,.07,.78,1.1,1.51,-6.5,'#b03a2a',{r:.02});for(const z of[-6.7,-6.32]){k.c(.045,.045,.1,1.36,1.18,z,'#444',{k:'g'});k.b(.2,.03,.03,1.5,1.14,z,'#2a1c12')}k.c(.10,.07,.2,1.05,1.5,-5.85,'#d8dde0',{k:'g'});k.b(.17,.36,.2,1.05,1.22,-5.85,'#2e2e30');
 for(let i=0;i<5;i++){k.c(.045,.036,.09,1.2+(i%2)*.11,1.085,-5.2+i*.07,'#f4efe2')}for(let i=0;i<6;i++)k.c(.075,.075,.2,2.7,1.09,-4.5-i*.24,['#7a4a2a','#d9b26a','#8c3b24','#5d7d4a','#c9a27a','#3a2418'][i],{k:'g'});
 for(const y of[1.55,2.0]){k.b(.3,.04,2.9,2.8,y,-5.7,WD2);for(let i=0;i<9;i++)k.c(.055+.02*(i%3),.05,.13+.05*(i%2),2.8,y+.09+.025*(i%2),-4.5-i*.3,['#e8e0cc','#6f9a90','#c4583a','#e2b866','#f6f0e0'][(i*3+y*2|0)%5])}
 /* tables */
 for(const[x,z]of[[-1.75,-2.1],[-1.75,-5.1]]){k.c(.44,.44,.04,x,.76,z,'#efe6d2',{s:28,k:'g'});k.c(.03,.03,.74,x,.38,z,'#2c2c2c',{k:'g'});k.c(.24,.26,.03,x,.02,z,'#2c2c2c',{k:'g'});foot(G0,x,z,.95,.95);for(const s of[-1,1]){const zz=z+s*.86;k.c(.2,.2,.045,x,.47,zz,WD2,{s:20});for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]])k.c(.016,.02,.46,x+a*.14,.23,zz+b*.14,WD,{s:6});for(let i=-2;i<3;i++)k.c(.011,.011,.42,x+i*.07,.7,zz+s*.18,WD,{s:6});k.b(.4,.06,.03,x,.92,zz+s*.18,WD2);foot(G0,x,zz,.5,.5)}k.c(.035,.03,.1,x+.1,.83,z,'#6f9a90');k.s(.035,x+.1,.92,z,'#e0587a');k.s(.028,x+.13,.9,z+.03,'#f0a0b0')}
 plant(k,-2.6,0,-.75,1.6,1);plant(k,2.55,0,-.8,1.3);plant(k,2.62,0,-1.5,.9,1);
 /* kitchen */
 k.b(.62,.86,4.2,-2.66,.43,-12.1,'#d8a25c',{r:.02});k.b(.66,.05,4.26,-2.66,.885,-12.1,'#e9e6dd',{r:.01});foot(G0,-2.6,-12.1,.8,4.4);for(let i=0;i<6;i++){k.b(.02,.7,.62,-2.345,.43,-10.4-i*.69,'#e6b571');k.b(.03,.03,.2,-2.32,.7,-10.4-i*.69,'#8a5a36')}
 k.b(.5,.06,.8,-2.66,.93,-11.2,'#33363a',{k:'g'});for(const s of[-1,1]){k.c(.13,.13,.03,-2.66,.97,-11.2+s*.2,'#17181a');k.c(.05,.05,.035,-2.66,.975,-11.2+s*.2,'#c98a3a')}k.l([[0,0],[.1,.01],[.2,.08],[.23,.13],[.215,.13],[.09,.03],[0,.02]],-2.66,.98,-11.0,'#2b2d30',{k:'g'});k.c(.13,.12,.18,-2.66,1.07,-11.42,'#b9c2c6',{k:'g'});
 k.b(.42,.04,.6,-2.66,.915,-13,'#9aa4a8',{k:'g'});k.c(.015,.015,.3,-2.88,1.05,-13,'#cfd6da',{k:'g'});k.b(.16,.02,.03,-2.8,1.2,-13,'#cfd6da',{k:'g'});
 k.b(.68,1.75,.68,-2.6,.88,-9.6,'#9fc4bd',{r:.08});k.b(.02,.02,.6,-2.255,1.2,-9.6,'#6f938c');k.b(.04,.3,.03,-2.24,1.4,-9.36,'#e8ece8',{k:'g'});k.b(.04,.3,.03,-2.24,.95,-9.36,'#e8ece8',{k:'g'});foot(G0,-2.6,-9.6,.8,.8);
 k.c(.62,.62,.045,-.3,.75,-11.6,WD2,{s:32});k.c(.05,.07,.72,-.3,.37,-11.6,WD);k.c(.3,.34,.04,-.3,.02,-11.6,WD);foot(G0,-.3,-11.6,1.35,1.35);for(const a of[0,1,2]){const q=a*2.094+.52,x=-.3+cos(q)*.95,z=-11.6+sin(q)*.95;k.c(.19,.19,.05,x,.46,z,'#b8452f',{s:18});k.c(.15,.17,.44,x,.22,z,WD,{s:10,open:1});foot(G0,x,z,.5,.5)}
 /* bathroom */
 k.b(3.3,WH*.36,.08,X0+1.65,WH*.18,-14.4,'#cfe0d6',{r:.01});k.b(.08,WH*.36,1.2,.24,WH*.18,-15.9,'#cfe0d6',{r:.01});k.l([[0,0],[.16,0],[.14,.2],[.21,.36],[.23,.4],[.15,.4],[.1,.3],[0,.28]],-2.45,0,-15.4,'#f7f7f2',{k:'g'});k.b(.2,.36,.44,-2.86,.6,-15.4,'#f7f7f2',{k:'g',r:.05});k.l([[0,.02],[.4,.02],[.42,.1],[.4,.62],[.37,.64],[.36,.1],[0,.08]],-.5,0,-15.9,'#7fb0b8',{k:'g'});k.c(.3,.3,.02,-.5,.52,-15.9,'#9fd0d8',{k:'g'});k.c(.012,.012,1,-.1,1.6,-16.3,'#cfd6da',{k:'g'});k.c(.09,.05,.04,-.1,2.05,-16.18,'#cfd6da',{k:'g'});
 /* stairs, twice */
 for(const f of[0,1]){const q=new Kit(FLO[f]);for(let i=0;i<14;i++){q.b(1.28,.05,.31,2.33,(i+1)*3.3/14-.03,-9.64-i*.275,WD2,{r:.01});q.b(1.24,3.3/14,.03,2.33,(i+.5)*3.3/14,-9.52-i*.275,'#eadfc8',{r:.004})}for(let i=0;i<14;i+=2)q.c(.014,.014,.85,1.66,(i+1)*3.3/14+.4,-9.64-i*.275,WD,{s:6});q.b(.05,.05,5.0,1.66,2.65,-11.45,WD,{rx:.708,r:.015});q.end()}
 k.b(1.1,.02,.6,0,.012,-.35,'#8a4a36',{r:.005});k.end();
 lampGlow(G0,-1.75,2.25,-2.1,.13);lampGlow(G0,-1.75,2.25,-5.1,.13);lampGlow(G0,1.05,2.25,-5.7,.13);lampGlow(G0,-.3,2.2,-11.6,.17);{const q=new Kit(G0);for(const[x,z]of[[-1.75,-2.1],[-1.75,-5.1],[1.05,-5.7],[-.3,-11.6]])q.c(.008,.008,.75,x,2.72,z,'#222',{s:5});q.end(false);HOME.userData.cords=q.m}
 /* ---- first floor: living room, grandmother's room ---- */
 const G1=FLO[1];k=new Kit(G1);
 k.b(3.4,.02,2.6,-.4,.014,-4.2,'#a8432f',{r:.008});k.b(3.1,.021,2.3,-.4,.016,-4.2,'#e6cf9e',{r:.008});k.b(2.8,.022,2,-.4,.018,-4.2,'#8f3a2c',{r:.008});
 k.b(.95,.3,2.3,-2.4,.28,-4.2,'#4f7f7a',{r:.08});k.b(.28,.62,2.3,-2.75,.62,-4.2,'#5b8d87',{r:.1});for(const s of[-1,1]){k.b(.9,.36,.22,-2.4,.5,-4.2+s*1.12,'#5b8d87',{r:.08});k.b(.7,.16,1,-2.3,.5,-4.2+s*.5,'#649a92',{r:.07});k.b(.16,.4,.42,-2.5,.75,-4.2+s*.75,s>0?'#e2b04a':'#d8694a',{rz:.25,ry:s*.2,r:.08})}foot(G1,-2.4,-4.2,1.1,2.5);
 k.b(.55,.05,1.1,-1.15,.4,-4.2,WD2);for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]])k.c(.02,.02,.38,-1.15+a*.22,.19,-4.2+b*.48,WD,{s:6});foot(G1,-1.15,-4.2,.7,1.2);k.b(.2,.03,.28,-1.15,.44,-4,'#d8694a');k.c(.05,.04,.07,-1.1,.46,-4.5,'#f4efe2');
 k.b(.42,.5,1.7,2.78,.25,-4.2,WD);foot(G1,2.75,-4.2,.6,1.8);k.b(.06,.72,1.24,2.86,.92,-4.2,'#15171a',{k:'g'});for(let i=0;i<8;i++)k.b(.2,.24+.04*(i%3),.05,2.8,1.75,-6.2-i*.06,['#b8452f','#e2b04a','#3f6f73','#eee2c8'][i%4],{r:.004});k.b(.26,.04,1,2.86,1.6,-6.5,WD2);
 k.b(.5,.44,.5,1.75,.36,-1.35,'#c98f4a',{r:.08});k.b(.5,.75,.1,1.75,.86,-1.58,'#c98f4a',{r:.05,rx:-.15});for(const s of[-1,1])k.b(.07,.06,.5,1.75+s*.27,.66,-1.32,WD);foot(G1,1.75,-1.35,.7,.7);k.b(.4,.03,.4,2.5,.55,-1.2,WD2);k.c(.02,.02,.54,2.5,.27,-1.2,WD);k.b(.3,.16,.12,2.5,.65,-1.2,'#a5482f');k.c(.05,.05,.01,2.44,.65,-1.135,'#e8d8b0',{rx:PI/2});
 plant(k,-2.5,0,-.8,1.7,1);plant(k,-1.8,0,-.6,1);
 /* shelf with family photographs and an offering */
 k.b(.9,.05,.32,-1.3,1.95,-8.55,'#8f2f22');k.b(.9,.5,.03,-1.3,2.2,-8.7,'#a83a28');k.c(.05,.04,.08,-1.3,2.02,-8.5,'#d9a640',{k:'g'});for(const s of[-1,1]){k.c(.03,.03,.14,-1.3+s*.3,2.05,-8.5,'#d8432c');k.b(.2,.26,.02,-1.3+s*.18,2.17,-8.62,'#e9dcc0')}
 k.b(4.4,WH*.36,.09,X0+2.2,WH*.18,-8.8,PL2,{r:.01});
 k.b(1.25,.32,2.05,-2.3,.26,-14.6,WD);k.b(1.2,.2,2,-2.3,.5,-14.6,'#f3ead8',{r:.08});k.b(1.24,.12,1.25,-2.3,.58,-14.2,'#c96f8a',{r:.06});k.b(.8,.14,.4,-2.3,.66,-15.35,'#fbf6ea',{r:.07});k.b(1.3,.9,.08,-2.3,.45,-15.68,WD);foot(G1,-2.3,-14.6,1.4,2.2);
 k.b(.6,1.9,1.3,-2.72,.95,-10.6,'#8a4f2c',{r:.03});for(const s of[-1,1]){k.b(.02,1.7,.56,-2.41,.97,-10.6+s*.31,'#a2643a');k.s(.025,-2.39,1,-10.6+s*.06,'#d9a640',{k:'g'})}foot(G1,-2.7,-10.6,.75,1.45);
 k.b(1.1,.05,.42,.4,.74,-16.1,WD2);for(const s of[-1,1])k.b(.05,.74,.4,.4+s*.5,.37,-16.1,WD);k.b(.5,.6,.03,.4,1.4,-16.35,'#d9a640');k.b(.42,.52,.035,.4,1.4,-16.34,'#bcd6da',{k:'g'});plant(k,.8,.77,-16.05,.5);
 k.end();lampGlow(G1,-.4,2.5,-4.2,.19);lampGlow(G1,-.6,2.5,-13,.16);
 const tv=new T.Mesh(new T.PlaneGeometry(1.14,.62),new T.MeshBasicMaterial({color:0x111315}));tv.position.set(2.825,.92,-4.2);tv.rotation.y=-PI/2;G1.add(tv);HOME.userData.tv=tv.material;
 /* ---- top: bedroom and roof garden ---- */
 const G2=FLO[2];k=new Kit(G2);
 k.b(1.5,.3,2.1,-2.15,.24,-5.7,WD2);k.b(1.45,.22,2.05,-2.15,.49,-5.7,'#fbf3e4',{r:.09});k.b(1.5,.14,1.35,-2.15,.58,-5.35,'#e0a03c',{r:.06});k.b(1.5,.13,.3,-2.15,.64,-5.95,'#f6e2b4',{r:.06});for(const s of[-1,1])k.b(.6,.15,.38,-2.15+s*.34,.66,-6.45,'#fff8ec',{r:.07});k.b(1.55,1,.08,-2.15,.5,-6.8,WD);foot(G2,-2.15,-5.7,1.7,2.3);
 k.b(1.9,.018,1.5,.1,.013,-4.2,'#3f6f73',{r:.007});k.b(1.7,.019,1.3,.1,.015,-4.2,'#e9dcc0',{r:.007});
 k.b(.65,.05,1.5,2.65,.75,-2.4,WD2);for(const s of[-1,1])k.b(.6,.74,.05,2.65,.37,-2.4+s*.7,WD);foot(G2,2.6,-2.4,.75,1.6);k.b(.3,.02,.42,2.6,.785,-2.4,'#c9cdd0',{k:'g'});k.b(.02,.28,.42,2.78,.92,-2.4,'#33383c',{rz:-.2,k:'g'});for(let i=0;i<5;i++)k.b(.2,.03,.28,2.7,.79+i*.032,-1.95,['#b8452f','#e2b04a','#3f6f73','#eee2c8','#7a4a2a'][i],{ry:i*.1,r:.004});k.c(.2,.2,.05,1.95,.46,-2.4,'#d8694a');k.c(.03,.03,.44,1.95,.22,-2.4,'#333');k.c(.2,.22,.03,1.95,.02,-2.4,'#333');foot(G2,1.95,-2.4,.5,.5);
 k.b(.6,2,1.7,2.72,1,-6.6,'#e6d3ac',{r:.03});for(const s of[-1,1]){k.b(.02,1.85,.76,2.41,1.01,-6.6+s*.41,'#f0e2c2');k.s(.025,2.38,1,-6.6+s*.07,'#b8452f')}foot(G2,2.7,-6.6,.75,1.85);
 plant(k,-2.6,0,-.8,1.5,1);k.b(.36,.95,.09,-2.75,.55,-3.4,'#c4803a',{rz:.12,r:.04});k.b(.05,.75,.05,-2.86,1.35,-3.4,'#3a2418',{rz:.12});
 for(let i=0;i<5;i++)plant(k,-2.6+.05*(i%2),0,-9.6-i*1.35,1+.5*(i%2),i%2);for(let i=0;i<4;i++)plant(k,-1.3+i*1.0,0,-16.05,.9+.4*(i%3)/2,(i+1)%2);
 for(const s of[-1,1])k.c(.025,.03,2.1,s<0?-1.6:1.2,1.05,-14.2,'#8a8f92',{s:8});k.b(2.8,.012,.012,-.2,2.05,-14.2,'#ddd',{r:0});for(let i=0;i<5;i++)k.b(.44,.62+.14*(i%2),.02,-1.25+i*.52,1.72-.07*(i%2),-14.2,['#f4efe2','#6f9a90','#d8694a','#f0d9a0','#7f94b8'][i],{r:.008});
 k.b(1.3,.06,.42,-.4,.44,-11,WD2);for(const s of[-1,1])k.b(.06,.42,.38,-.4+s*.55,.21,-11,WD);foot(G2,-.4,-11,1.4,.5);
 k.end();lampGlow(G2,.1,2.5,-4,.19);{const q=new Kit(G2);for(let i=0;i<13;i++)q.b(.005,.005,.005,0,0,0,'#222',{r:0});q.end(false);const sg=new T.SphereGeometry(.035,8,6),m=new T.MeshStandardMaterial({color:0xfff2dc,emissive:0xffb85c,emissiveIntensity:0});EMI.push(m);for(let i=0;i<16;i++){const u=i/15,b=new T.Mesh(sg,m);b.position.set(-2.8+5.6*u,2.15-sin(u*PI*3)**2*.22,-8.6-u*5.4);G2.add(b)}}
 for(let i=0;i<3;i++){const p=new T.PointLight(0xffc98a,0,11,1.6);p.position.set(...[[0,2.3,-4.5],[-.4,2.3,-5],[0,2.3,-4]][i]);FLO[i].add(p);LIT.push(p);const q=new T.PointLight(0xffc98a,0,9,1.6);q.position.set(...[[-.4,2.2,-12],[-.6,2.3,-13],[-.5,2.1,-12]][i]);FLO[i].add(q);LIT.push(q)}HOME.updateMatrixWorld(true);LIT.forEach(p=>SC.attach(p))
}
let BOWLS;function bowls(){BOWLS=new T.Group();FLO[0].add(BOWLS);const k=new Kit(BOWLS);const B=(x,z,r)=>{k.l([[0,0],[r*.45,0],[r*.5,.015],[r*.95,.06],[r,.085],[r*.94,.085],[r*.85,.06],[0,.055]],x,.775,z,'#f6f1e4',{k:'g',s:24});k.c(r*.88,r*.88,.006,x,.838,z,'#c98a3c');const q=rng(9);for(let i=0;i<16;i++){const g=new T.TorusGeometry(r*(.25+q()*.45),.0055,5,18,2+q()*3);g.rotateX(PI/2);g.rotateY(q()*6);g.translate(x+(q()-.5)*r*.3,.842+q()*.012,z+(q()-.5)*r*.3);k.add(g,'#f0d483')}for(let i=0;i<4;i++){const a=i*1.6;const g=new T.TorusGeometry(.024,.011,7,12,4.2);g.rotateX(PI/2);g.rotateY(a);g.translate(x+cos(a)*r*.5,.862,z+sin(a)*r*.5);k.add(g,'#ee7a4a')}for(let i=0;i<5;i++)k.b(.03,.006,.05,x+(q()-.5)*r,.862,z+(q()-.5)*r,'#4f8a3a',{ry:q()*3,r:0});k.b(.008,.008,.24,x+r*.7,.868,z,'#7a3a22',{ry:.5,r:0});k.b(.008,.008,.24,x+r*.78,.868,z+.02,'#7a3a22',{ry:.45,r:0})};B(-.64,-11.38,.125);B(.08,-11.38,.125);B(-.3,-11.75,.17);k.end();BOWLS.visible=false}
const SKINS=['#e8b48c','#dca077','#c98a5e','#f0c6a2','#b87850'],TOPS=['#e9e4d6','#3f6f73','#c4583a','#e2b04a','#7f94b8','#8a4f5c','#5d7d4a','#2f3f55','#d98f9a'],BOTS=['#34404f','#5a5148','#23262b','#7a6a52','#4a5f7a','#8d8578'];
const ME={f:1,h:1.62,skin:'#e6b088',top:'#f3ead6',trim:'#c4583a',bottom:'#3b5570',shoe:'#c4583a',apron:'#2f5a55',hair:'bun',hc:'#2a1a14',smile:.5,hem:.16},KIN={f:1,old:1,h:1.50,w:1.08,skin:'#dba67e',top:'#b86a86',bottom:'#4a3a52',skirt:.30,hem:.3,shoe:'#5a3a2a',hair:'grey',hc:'#c9c6c0',glass:1,smile:.4,sleeve:1.0,belly:.12};
const ND={s:[0,0,3.3],s2:[0,3.6,3.6],s3:[0,-3.8,3.6],d:[0,0,.2],a:[0,-.15,-3.4],b:[0,-.1,-7.9],c:[0,1.92,-7.95],k:[0,1.15,-9.6],k2:[0,-1.75,-10.2],k3:[0,-1.75,-13.6],k4:[0,1.15,-13.6],k5:[0,1.15,-14.85],wc:[0,-1.1,-14.95],u0:[0,2.33,-9.2],u1:[1,2.33,-13.8],l1:[1,1.05,-13.7],l2:[1,1.05,-9.35],gr:[1,-.7,-12.4],l3:[1,2.0,-9.05],l4:[1,1.7,-7.6],lv:[1,.5,-5.9],lw:[1,.6,-2.5],v0:[1,2.33,-9.2],v1:[2,2.33,-13.8],t1:[2,.75,-13.6],t2:[2,.75,-9.6],t3:[2,-1.07,-9.2],r1:[2,-1.07,-7.6],r2:[2,.4,-4.6]};
const EDS='s-d d-a a-b b-c b-k k-k2 k2-k3 k3-k4 k-k4 k4-k5 k5-wc b-u0 k-u0 c-u0 u0-u1 u1-l1 l1-l2 l1-gr l2-gr l2-l3 l3-l4 l4-lv lv-lw l3-v0 v0-v1 v1-t1 t1-t2 t2-t3 t3-r1 r1-r2 s-s2 s-s3';
function things(){const O=(id,f,box,name,via,at,face,acts)=>{const o=obj(id,f,box,name,at,face,acts);o.via=via;return o};const R=PI/2;
 O('counter',0,[1.05,.65,-5.7,.8,1.7,3.3],'Coffee counter','c',[1.86,-5.9],-R,[{id:'work',t:'Run the coffee counter',d:9999,pose:'work',g:{},ok:()=>G.min>=1050?'Closed for the day':G.min<G.shut?'Closed for now':G.beans>0||'No coffee left. Buy a bag or order one.'},{id:'coffee',t:'Make yourself an iced coffee',d:12,pose:'work',g:{energy:16,fun:5,bladder:-10},ok:()=>G.beans>0||'No coffee left. Buy a bag or order one.',end:()=>{G.beans--}},{id:'bag',t:'Buy a bag at the corner, 20 cups',d:22,pose:'give',g:{},cost:()=>round(bagP()*1.5/10)*10,end:()=>{G.beans+=20;ui()}},{id:'mach',t:'Buy the brass machine',d:30,pose:'work',g:{fun:20},cost:7500,show:()=>G.aim===0&&!G.mach,ok:()=>G.rep>=80||'Be known on the lane first',end:()=>{G.mach=1;MACH.visible=true;snd('good');say('It hisses like a boat. Ama touched it once and nodded.')}}]);
 O('t1',0,[-1.75,.5,-2.1,1,1,2.3],'Front table','a',[-1.75,-1.28],PI,[{id:'watch',t:'Watch the street go by',d:25,pose:'sit',g:{fun:16,energy:4}},{id:'song',t:'Play the song to the street',d:25,pose:'guitar',g:{fun:40,social:30},show:()=>G.aim===1&&!G.sung,ok:()=>G.verse<3?'The song is not finished':G.min>=960||'Wait until 16:00, when people are walking home',end:()=>{G.sung=1}}]);
 O('fridge',0,[-2.6,.9,-9.6,.8,1.8,.8],'Fridge','k2',[-1.95,-9.75],-R,[{id:'snack',t:'Boiled egg and rice',d:18,pose:'give',g:{hunger:34},ok:()=>G.meals>0||'The fridge is empty',end:()=>{G.meals--}},{id:'cup',t:'Instant noodles from the corner',d:20,pose:'eat',g:{hunger:28},cost:()=>G.money<45?0:45}]);
 O('stove',0,[-2.66,1,-11.2,.8,1.1,1.3],'Stove','k2',[-2.02,-11.2],-R,[{id:'lunch',t:'Fry basil rice for two',d:32,pose:'stir',g:{hunger:62,social:8},ok:()=>G.meals>1||'You need two plates of food at home',end:()=>{G.meals-=2;G.sk.cook=min(100,G.sk.cook+4);G.bond=min(100,G.bond+2)}},{id:'cook',t:"Cook Ama's birthday noodles",d:70,pose:'stir',g:{fun:14},show:()=>G.day===1,ok:()=>G.cooked?'Already cooked':G.got?true:'You need ingredients from the market cart'},{id:'cook2',t:'Cook dinner for two',d:45,pose:'stir',g:{fun:8},show:()=>G.day>1,ok:()=>G.cooked?'Already cooked':G.meals>1||'You need two plates of food at home',end:()=>{G.meals-=2;G.cooked=1;G.sk.cook=min(100,G.sk.cook+7);say('Dinner is ready. She will want to be called.');snd('good')}}]);
 O('sink',0,[-2.66,1,-13,.8,.6,.9],'Sink','k3',[-2.02,-13],-R,[{id:'dish',t:'Wash the dishes',d:15,pose:'work',g:{hygiene:4,fun:-3}}]);
 O('table',0,[-.3,.5,-11.6,1.5,1,1.5],'Kitchen table','k',[.5,-11.12],-2.1,[{id:'dinner',t:'Call Ama to dinner',d:55,pose:'eat',g:{hunger:80,social:45,fun:30},ok:()=>G.ate?'You have eaten together':G.cooked?(G.min>=960||'Too early for dinner. Wait until 16:00'):'Nothing is cooked yet'},{id:'sit',t:'Sit for a while',d:15,pose:'phone',g:{fun:10}}]);
 O('wc',0,[-2.5,.5,-15.4,.8,1.1,.8],'Toilet','wc',[-2.12,-15.4],R,[{id:'pee',t:'Use the toilet',d:5,pose:'sit',g:{bladder:100,hygiene:-4}}]);
 O('bath',0,[-.5,.9,-15.9,1,1.9,1],'Water jar and shower','wc',[-.75,-15.35],PI,[{id:'wash',t:'Take a cold shower',d:16,pose:'wash',g:{hygiene:100,energy:6}}]);
 O('sofa',1,[-2.4,.5,-4.2,1.1,1,2.4],'Sofa','lv',[-2.18,-4.75],R,[{id:'tv',t:'Watch a drama',d:45,pose:'tv',g:{fun:38,energy:6}},{id:'nap',t:'Close your eyes for a bit',d:50,pose:'tv',g:{energy:24}}]);
 O('photos',1,[-1.3,2.1,-8.55,1,.8,.4],'Family shelf','lv',[-1.3,-7.9],PI,[{id:'photo',t:'Look at the old photographs',d:10,pose:'idle',g:{social:8,fun:4},end:()=>{if(G.day===1&&!G.amaKnows){G.amaKnows=1;say('On the back of one it says 80 years ago, today.')}}}]);
 O('desk',2,[2.6,.8,-2.4,.8,1.2,1.6],'Desk','r2',[1.97,-2.4],R,[{id:'order',t:'Order coffee for 20 cups, comes tomorrow',d:6,pose:'type',g:{},cost:()=>bagP(),end:()=>{G.orders+=20;ui()}},{id:'draw',t:'Translate a page for money',d:60,pose:'type',g:{fun:-8,energy:-6},ok:()=>!evOn('net')||'The internet is down',end:()=>{earn(pageP());G.sk.words=min(100,G.sk.words+5)}},{id:'net',t:'Talk to friends online',d:30,pose:'type',g:{social:22,fun:10},ok:()=>!evOn('net')||'The internet is down'}]);
 O('bed',2,[-2.15,.5,-5.7,1.6,1,2.2],'Bed','r2',[-2.15,-5.72],0,[{id:'sleep',t:'Sleep until tomorrow',d:30,pose:'lie',g:{energy:60},ok:()=>G.min>1170||'It is not night yet'},{id:'nap2',t:'Take a nap',d:60,pose:'lie',g:{energy:34}}]);
 O('guitar',2,[-2.8,.9,-3.4,.5,1.7,.5],'Guitar','r2',[-1.6,-4.35],R,[{id:'play',t:'Play something slow',d:30,pose:'guitar',g:{fun:36},end:()=>{G.sk.guitar=min(100,G.sk.guitar+9)}}]);
 O('garden',2,[-2.55,.6,-12.3,.9,1.5,6.5],'Roof garden','t2',[-1.75,-11.4],-R,[{id:'watering',t:'Water the plants',d:16,pose:'water',g:{fun:16,hygiene:-3}}]);
 O('bench',2,[-.4,.4,-11,1.4,.8,.6],'Bench under the sky','t2',[-.4,-10.98],0,[{id:'sky',t:'Look at the sky',d:20,pose:'sit',g:{fun:16,energy:6}},{id:'verse',t:'Write a verse',d:50,pose:'phone',g:{fun:12},show:()=>G.aim===1&&G.verse<3,ok:()=>G.sk.guitar<60?'Practise more first':G.verseDay===G.day?'One verse a day is enough':G.need.fun>45||'Nothing comes. Do something she enjoys first.',end:()=>{G.verse++;G.verseDay=G.day;say(['A verse about the ferry that is always late.','A verse about rain, and who gives you an umbrella.','A verse about a woman of eighty on the stairs.'][G.verse-1]);snd('good')}}]);
 const c=obj('cart',0,[0,0,0,.1,.1,.1],'Market cart',[-1.7,2.35],0,[{id:'buy',t:'Buy prawns, greens and noodles',d:8,pose:'give',g:{social:8},cost:()=>G.price,show:()=>G.day===1,ok:()=>G.got?'You already have everything':true},{id:'food',t:'Buy food for the house, 4 plates',d:8,pose:'give',g:{social:8},cost:()=>foodP(),end:()=>{G.meals+=4;ui()}},{id:'chat',t:'Ask about the prices',d:8,pose:'talk',g:{social:14},end:()=>say(EV[(G.ev[G.ev.length-1]||{i:1}).i].s,'Pa Lek')}]);FLO[0].remove(c.m);c.m.geometry=new T.BoxGeometry(2.2,2.2,1.4);c.m.position.set(-1.7,1,3.4);HOME.add(c.m);c.via='s'}
const AMAACT=[{id:'chat',t:'Chat',d:14,g:{social:26,fun:6}},{id:'old',t:'Ask about when she was young',d:24,g:{social:36,fun:14},ok:()=>G.storyDay===G.day&&G.story<3?'She has told enough for today':true,end:()=>{G.amaKnows=1;say(STORY[min(2,G.story)],'Ama');if(G.story<3){G.story++;G.storyDay=G.day}}},{id:'rub',t:'Rub her shoulders',d:12,g:{social:22},end:()=>say('Ah. There. You have your grandfather’s hands.','Ama')},{id:'boat',t:'Take the boat with her today',d:20,g:{social:30},cost:6000,show:()=>G.aim===2&&!G.boat,ok:()=>G.story<3?'Hear her stories first':G.bond<75?'She is not ready to go with you':G.min<720||'Too late in the day for the boat',end:()=>{G.boat=1}},{id:'wish',t:'Wish her a happy birthday',d:6,g:{social:20,fun:10},show:()=>G.day===1,ok:()=>G.wish?'You have already said it':true,end:()=>{G.wish=1;G.amaKnows=1;ama.face({smile:.95});say('You remembered. Then I will be hungry by seven.','Ama')}}];
const AMADIN=['Good rice. Sit, sit. You are always standing.','Less salt than yesterday. I noticed.','Your grandfather burned everything he cooked. I ate it for forty years.'];
const AMASAY=['The boy across the lane has a new motorbike. Too loud.','Have you eaten? You look like you have not eaten.','They are painting the shrine again. Red, always red.','My knee says rain. My knee is never wrong.'];
const AMADAY=[[0,'lw',[1.75,-1.36],0,'sit'],[510,'lv',[-2.18,-3.7],PI/2,'tv'],[600,'k',[-.36,-10.66],PI,'sit'],[690,'a',[-1.75,-2.92],0,'sit'],[800,'gr',[-2.3,-14.62],0,'lie'],[930,'lw',[1.75,-1.36],0,'sit'],[1040,'lv',[-2.18,-3.7],PI/2,'tv'],[1250,'gr',[-2.3,-14.62],0,'lie']];
const SEATS=[[-1.75,-1.28,PI],[-1.75,-2.92,0],[-1.75,-4.28,PI],[-1.75,-5.92,0]];
const FN={th:['Nok','Somchai','Ploy','Anan','Dao','Krit','Malee','Boon','Fon','Chai','Wan','Tee','Orn','Pong','Mint','Beam'],x:[]},JOB=['nurse on the night shift','motorcycle taxi driver','bank clerk','gold shop owner','student','ferry deckhand','welder','piano teacher','market porter','tour guide','tailor','engine parts dealer','photographer','cook','civil servant','retired teacher'],THINK=['Rent is due on Friday.','A daughter starts school tomorrow.','Two years since the last call to a brother.','Tonight there is a football match.','Thinking about a different job.','Dreamed about the sea again.','A tooth hurts. It can wait.','There is a letter at home, not opened yet.','Owes a friend 300 ฿.','Won 2,000 ฿ last week and told nobody.','Early, for once.','First week in the city.'];
let nextC=0;
function custTick(dt,gm){const open=G.cur&&G.cur.a.id==='work'&&G.cur.on;if(open&&G.min>nextC&&CUST.filter(c=>c.st<3).length<4&&G.min<1050){const dm=(.5+G.rep/100)*G.px.tour*G.px.ice*[1.3,1,.68][G.tag]*(1-.35*rainK)*(G.mach?1.25:1);nextC=G.min+(13+Math.random()*13)/dm;const fc=POOL.filter(p=>!p.act),c=fc[floor(Math.random()*fc.length)];if(c){c.act=1;c.st=0;c.wait=0;c.node=Math.random()<.5?'s2':'s3';const n=ND[c.node];c.fl=0;c.x=n[1];c.z=n[2];c.off=0;c.o.visible=true;c.pay=round([55,65,75,90][floor(Math.random()*4)]*[.78,1,1.3][G.tag]/5)*5+(G.fr[c.reg]>=100?10:0);CUST.push(c)}}
 const q=CUST.filter(c=>c.st<=1);q.forEach((c,i)=>{const p=[.38,-5.4+i*.85];if(c.st===0&&!c.path.length&&!c.sent){c.sent=1;c.go('a',p);c.slot=i;c.then=()=>{c.st=1;c.dir=i?PI:PI/2}}else if(c.st===1&&c.slot!==i&&!c.path.length){c.slot=i;c.path=[{x:p[0],z:p[1],f:0,off:1}];c.then=()=>{c.dir=i?PI:PI/2}}if(c.st===1)c.wait+=gm});
 if(open&&q[0]&&q[0].st===1&&!q[0].path.length){G.serve=(G.serve||0)+gm;if(G.serve>6-G.sk.coffee*.025-(G.mach?1:0)){G.serve=0;const c=q[0];G.served++;G.today++;G.beans--;G.rep=min(100,G.rep+(G.tag===2?.25:.6));G.sk.coffee=min(100,G.sk.coffee+.4);if(G.beans<=0){toast('That was the last of the coffee');setTimeout(()=>G.cur&&G.cur.a.id==='work'&&finish(true),0)}G.need.social=min(100,G.need.social+3);earn(c.pay);c.face({smile:.9});const s=SEATS.findIndex((_,i)=>!CUST.some(o=>o.seat===i)&&!(ama.fl===0&&ama.slot===3&&i===1));if(s>=0&&Math.random()<.65){c.seat=s;c.st=3;c.go('a',SEATS[s]);c.then=()=>{c.dir=SEATS[s][2];c.pose=Math.random()<.5?'phone':'eat';c.leave=G.min+18+Math.random()*22}}else{c.st=3;c.leave=G.min;c.pose='idle'}}}
 for(const c of[...CUST]){if(c.st===1&&c.wait>32){c.st=3;c.leave=G.min;c.face({smile:0,sad:1});G.rep=max(0,G.rep-1.5);if(!G.warn){G.warn=1;toast('A customer gave up waiting')}}if(c.st===3&&c.leave<=G.min&&!c.path.length&&!c.hold){c.st=4;c.seat=undefined;c.go(Math.random()<.5?'s2':'s3');c.then=()=>{c.o.visible=false;c.act=0;c.sent=0;c.slot=undefined;c.face({sad:0,smile:.4});CUST.splice(CUST.indexOf(c),1)}}}}
const TASKS=[['Get money together',()=>`${G.money.toLocaleString('en-US')} ฿ of ${G.price} ฿`,()=>G.got||G.money>=G.price,'counter'],['Buy ingredients from the cart',()=>'Outside, 08:30 to 15:30',()=>G.got,'cart'],["Cook Ama's birthday noodles",()=>'At the stove, 70 minutes',()=>G.cooked,'stove'],['Eat with her by seven',()=>'Kitchen table',()=>G.ate,'table']];
function mkSeller(){seller=new Person({f:1,h:1.56,w:1.1,skin:'#c98a5e',top:'#e2b04a',bottom:'#5a5148',shoe:'#8a4f2c',hair:'tail',hc:'#1c1411',cap:'#d8b878',apron:'#b8452f',smile:.7,sleeve:.98});seller.id={n:'Pa Lek',a:57,j:'market seller',t:'She has stopped here every morning for 31 years.'};HOME.add(seller.o);seller.o.position.set(-1.7,0,4.35);seller.dir=PI;seller.o.visible=false}
function onDone(a,q){if(a.id==='buy'){G.got=1;me.carry=0;say('Prawns, greens, long noodles. Long noodles for a long life.');snd('coin')}if(a.id==='cook'){G.cooked=1;say('The whole house smells of it. Now call her down.');snd('good')}if(a.id==='dinner'){G.ate=1;G.ateAt=G.min;ama.face({smile:1});me.face({smile:.95});ama.hold=0;G.bond=min(100,G.bond+(G.min<=1150?8:4));say(G.min>1150?'Late, but still warm. Sit with me a little longer.':G.day===1?'Eighty years, and this is the bowl I will remember.':AMADIN[G.day%AMADIN.length],'Ama');snd('good')}if(q.who===ama){G.talks++;if(G.bday<12){G.bday+=4;G.bond=min(100,G.bond+4)}const A=AMASAY[G.talks%AMASAY.length];if(!a.end)say(A,'Ama')}}
function onStop(a){}
function callIn(q){ama.hold=1;ama.queue='dinner';ama.y=0;ama.go('k3',[-1.1,-11.12]);ama.then=()=>{ama.dir=2.1;ama.pose='eat';q.both=1}}
const AUTO=()=>({hunger:['fridge',G.meals<1?'cup':'snack'],energy:['sofa','nap'],bladder:['wc','pee'],hygiene:['bath','wash'],fun:['guitar','play'],social:null});
function hello(){say('Ama turns eighty today. She thinks I forgot.','Kaew');setTimeout(()=>G.mode==='live'&&G.day===1&&!G.hold&&say('Open the counter, earn enough for good prawns, and have noodles on the table by seven.'),6500)}
const dayLines=u=>[u===1?'Ama went to bed full, and told the photograph about it.':u===2?'The noodles were late. She waited, and said nothing about it.':'Ama ate rice alone tonight. Tomorrow you will say you are sorry.',`${G.served} cups of coffee. ${G.earned} ฿. ${G.talks} talks with Ama.`,'One day, in one house, on one lane.'];
function hours(){const cart=G.min>510&&G.min<930;if(cart!==CART.visible){CART.visible=seller.o.visible=cart;if(cart)say('The market cart has stopped outside.');else if(!G.got)say('The market cart has gone. It will not be back today.')}
 if(!cart&&!G.got&&G.min>930&&!G.alt){G.alt=1;G.got=1;G.money=max(0,G.money-180);say('The corner shop still has instant noodles and two eggs. It will have to do.')}}
const EV=[
{la:9.6,lo:101.3,t:'A storm in the Gulf keeps the boats in. Prawns are dear today.',s:'No boats went out last night. That is why the prawns cost this much.',n:'Storm in the Gulf',fx:{prawn:1.5},rain:1,d:2,p0:520},
{la:18.8,lo:99,t:'Rain at last in the north. Greens are cheap today.',s:'It rained up north, so the greens are cheap this week.',n:'Rain in the north',fx:{greens:.6},d:3,p0:420},
{la:30.3,lo:32.4,t:'Ships wait at a far canal. Cooking oil goes up again.',s:'The oil sits on a ship somewhere I have never been, and you pay for it here.',n:'Ships wait at the canal',fx:{oil:1.6,fuel:1.12},d:4,p0:500},
{la:-21.3,lo:-45.6,t:'Frost on the coffee hills of Brazil. Beans will cost more here.',s:'Frost, in Brazil. I have never seen frost. My sister’s coffee already costs more.',n:'Frost on the coffee hills',fx:{beans:1.7},d:5},
{la:12.7,lo:108.1,t:'A good harvest in the highlands of Vietnam. Beans are cheaper.',s:'They picked so much coffee over there that they cannot store it. Buy now.',n:'A good coffee harvest',fx:{beans:.65},d:4},
{la:64,lo:-19.6,t:'Ash over Iceland. Planes stay down, and the tourists with them.',s:'A mountain smokes at the other end of the world and my mango customers cannot fly.',n:'Ash in the sky',fx:{tour:.65},d:3},
{la:31.2,lo:121.5,t:'Long holiday in China. The old town fills with visitors.',s:'Holiday crowds. Sell to them, they walk a lot and they are thirsty.',n:'A long holiday begins',fx:{tour:1.5},d:3},
{la:-38,lo:175.5,t:'A dry summer in New Zealand. Milk powder goes up.',s:'Cows with no grass, far south. So your milk tin costs more. Funny world.',n:'Dry fields, less milk',fx:{milk:1.7},d:4},
{la:48.9,lo:2.4,t:'A publisher in Paris is in a hurry. Translation pays well this week.',s:'You read French letters for money? Then sit down and read, today they pay.',n:'A publisher in a hurry',fx:{words:1.8},d:3},
{la:14.6,lo:42.4,t:'A cable broke under the Red Sea. The internet is down on the lane.',s:'My phone shows nothing since morning. I had to talk to people.',n:'A broken cable',fx:{words:.01},net:1,d:1},
{la:26.3,lo:51.6,t:'Fuel goes up in the Persian Gulf. Every delivery costs more.',s:'The truck driver asked for more again. So I ask for more again.',n:'Fuel goes up',fx:{fuel:1.4,oil:1.15,greens:1.1},d:4},
{la:22.4,lo:95.5,t:'Hot wind from the west. Everyone wants something with ice.',s:'Too hot to stand here. Good day to sell ice, bad day to push a cart.',n:'Hot wind from the west',fx:{ice:1.45},hot:1,d:2}];
const PXK=['prawn','greens','oil','beans','milk','fuel','tour','words','ice'];
const bagP=()=>round((170*G.px.beans+80*G.px.milk)*G.px.fuel/10)*10,foodP=()=>round(150*(.3*G.px.prawn+.4*G.px.greens+.3*G.px.oil)*G.px.fuel/5)*5,pageP=()=>round((140+G.sk.words*1.2)*G.px.words/5)*5;
const RENT=2900;
const REG=[
{n:'Somchai',a:44,j:'ferry deckhand',f:0,q:['When a storm comes the ferry stops. That is my whole holiday.','My son crosses the river to school with me. He says I drive too slowly.','I named the spare engine after my wife. She laughed for a week.']},
{n:'Orn',a:28,j:'photographer',f:1,q:['I photograph doors. People close them when they see me.','A magazine in Paris said no, very politely. I framed the letter.','They said yes to the next one. It is a picture of your door.']},
{n:'Krit',a:35,j:'nurse on the night shift',f:0,q:['Eleven hours, and everyone went home. That is a good night.','I sleep while my daughter is at school. We leave notes on the fridge.','Today her note said: you look tired, go and drink coffee. So here I am.']},
{n:'Malee',a:71,j:'retired teacher',f:1,o:1,q:['I taught half this lane to read. The other half pretends.','Your Ama and I have not spoken since 1988. It was about a chicken.','I took her oranges yesterday. She says the chicken was hers. It was.']},
{n:'Boon',a:52,j:'engine parts dealer',f:0,q:['Half the boats on this river run on a bolt from my floor.','My brother has the shop next door. Two years without a word.','He came in for a bolt. I did not charge him. He stayed for tea.']},
{n:'Fon',a:23,j:'student',f:1,q:['Exam on Friday. I know everything except the answers.','My mother thinks I study law. I study stars.','I told her. She asked me which one is ours.']},
{n:'Tee',a:31,j:'motorcycle taxi driver',f:0,q:['I know every shortcut. Then they ask for the long way, for the view.','Someone left a ring on my seat. I drove around all night looking for him.','I found him. She said yes. I am invited.']}];
const AIMS=[
{n:'A shop worth crossing the river for',x:'Regulars, a better machine, and one day when the queue does not stop.',st:[['Be known on the lane',()=>`${floor(G.rep)} of 80`,()=>G.rep>=80||G.mach,'counter'],['Buy the brass machine',()=>`At the counter, 7,500 ฿`,()=>G.mach,'counter'],['Serve 30 cups in one day',()=>`${G.today} of 30`,()=>G.today>=30&&G.mach,'counter']],end:['Someone took two ferries to drink a coffee at her counter.','They asked who taught her. She pointed upstairs.']},
{n:'One song of her own',x:'Practise until the fingers know the way, write it, then play it to the street.',st:[['Practise the guitar',()=>`${floor(G.sk.guitar)} of 60`,()=>G.sk.guitar>=60,'guitar'],['Write three verses on the roof',()=>`${G.verse} of 3`,()=>G.verse>=3,'bench'],['Play it at the front table',()=>'After 16:00',()=>G.sung,'t1']],end:['The motorbikes stopped for four minutes.','It was a song about a lane. Everyone in it knew the words by the end.']},
{n:'Take Ama to the river mouth',x:'She came up this river as a child. She has never been back down it.',st:[['Hear her three stories',()=>`${G.story} of 3`,()=>G.story>=3,'photos'],['Be close to Ama',()=>`${floor(G.bond)} of 75`,()=>G.bond>=75,'table'],['Hire a boat',()=>'Ask Ama, 6,000 ฿, before noon',()=>G.boat,'photos']],end:['Where the river ends she stood up in the boat, and nobody told her to sit down.','She said the sea was smaller than she remembered. Then she laughed.'],to:[13.535,100.59]}];
const STORY=['I came down this river on a boat. I was smaller than the rice sacks. Eighty years, can you believe it.','My mother sold that boat to pay for this floor. She never looked at the river again.','If I saw the river mouth once more, I would not even need to get off the boat.'];
const MOM=[
{t:'The power is out on the lane',x:'No fan, no grinder. Forty minutes, they say. They always say forty minutes.',c:[['Grind by hand and stay open',()=>{G.rep+=4;FEEL('energy',-18)},'People stayed to watch you turn the handle.'],['Close, and sit outside with Ama',()=>{G.bond+=6;G.shut=G.min+90;FEEL('social',16)},'She told you which of the neighbours cheats at cards.']]},
{t:'Somchai needs 300 ฿ until Friday',x:'He does not look at you when he asks.',c:[['Lend it',()=>{spend(300);G.fr[0]=min(100,G.fr[0]+34);G.lent=G.day+3},'He said Friday. He said it twice.',()=>G.money>=300],['Say you cannot',()=>{FEEL('social',-8)},'He said of course, of course, and paid for his coffee.']]},
{t:'Ama’s knee is bad today',x:'She says it is nothing. She is holding the rail with both hands.',c:[['Take her to the clinic, 450 ฿',()=>{spend(450);G.min+=70;G.bond+=9},'Nothing broken. The doctor calls her Ama too.',()=>G.money>=450],['Warm oil and an hour of rest',()=>{G.min+=30;G.bond+=4;FEEL('energy',-6)},'She fell asleep before you finished the second knee.']]},
{t:'A film crew wants the shop',x:'Two hours, 1,200 ฿, and your regulars will find the door shut.',c:[['Take the money',()=>{earn(1200);G.shut=G.min+120;G.rep-=5},'In the film your counter is in another country.'],['Send them next door',()=>{G.rep+=5;G.fr[4]=min(100,G.fr[4]+10)},'Boon now tells everyone he is an actor.']]},
{t:'A wallet under the front table',x:'900 ฿, a ferry ticket, a photograph of a dog.',c:[['Find the owner',()=>{G.min+=35;G.rep+=8;FEEL('fun',8)},'The dog is called Captain. You have met him now.'],['Keep the money',()=>{earn(900);G.bond-=8},'Ama asked whose photograph that was. You said nobody’s.']]},
{at:960,t:'An old school friend is on the phone',x:'She is leaving for Osaka tonight, for good. There is a queue at the counter.',c:[['Talk until she has to go',()=>{G.min+=40;FEEL('social',40);G.rep-=2},'You promised to visit. You both meant it.'],['Tell her you will call back',()=>{FEEL('social',-14);G.rep+=1},'You called back at ten. The phone was already off.']]},
{t:'Fon wants to learn the counter',x:'She has steady hands and no money for rent.',c:[['Teach her for an hour',()=>{G.min+=60;G.sk.coffee=min(100,G.sk.coffee+8);G.fr[5]=min(100,G.fr[5]+34)},'You found out how much you know by saying it aloud.'],['Not this week',()=>{},'She nodded and wrote down the price of milk anyway.']]},
{at:1020,t:'The shrine fair is tonight',x:'Lanterns, an opera on a truck, everyone you have ever met.',c:[['Carry a flask and sell coffee, 700 ฿',()=>{earn(700);FEEL('energy',-22);G.beans=max(0,G.beans-10)},'You sold out before the second act.',()=>G.beans>=10],['Just go, with Ama',()=>{G.min+=80;FEEL('fun',45);G.bond+=7},'She sang along. You did not know she knew the words.']]}];
const LIFE0=()=>({day:1,rep:50,beans:40,orders:0,meals:5,tag:1,px:Object.fromEntries(PXK.map(k=>[k,1])),ev:[],sk:{coffee:10,cook:15,guitar:12,words:20},fr:REG.map(()=>0),met:REG.map(()=>0),bond:35,bday:0,aim:-1,won:[],mach:0,verse:0,sung:0,story:0,boat:0,today:0,inc:0,best:0,mom:0,momAt:0,seen:[],lent:0,shut:0,rain:null,debt:0,cupsAll:0});
function tasks(){if(G.day===1)return TASKS;const L=[];if(G.aim>=0)L.push(...AIMS[G.aim].st);
 if(G.beans<14)L.push(['Order coffee',()=>`${G.beans} cups left`+(G.orders?', more tomorrow':''),()=>G.orders>0,'desk']);if(G.meals<2)L.push(['Buy food from the cart',()=>'Outside, 08:30 to 15:30',()=>0,'cart']);
 if(!G.ate)L.push(['Dinner with Ama',()=>G.cooked?'Kitchen table':'Cook at the stove, eat after 16:00',()=>0,G.cooked?'table':'stove']);return L}
/* ==== the brass machine, and lights over the tables ==== */
let MACH;function buildMach(){MACH=new T.Group();FLO[0].add(MACH);const k=new Kit(MACH);k.b(.52,.5,.98,1.08,1.31,-6.5,'#c98f34',{k:'g',r:.06});k.b(.56,.06,1.04,1.08,1.59,-6.5,'#f0dfae',{k:'g',r:.02});k.l([[0,0],[.17,0],[.19,.05],[.17,.22],[.08,.33],[.02,.36],[0,.42]],1.08,1.62,-6.5,'#d8a23e',{k:'g'});for(const z of[-6.82,-6.5,-6.18]){k.c(.05,.05,.12,1.38,1.2,z,'#3a2418',{k:'g'});k.b(.24,.035,.035,1.52,1.15,z,'#5a3018')}k.end();const m=new T.MeshStandardMaterial({color:0xfff2dc,emissive:0xffb85c,emissiveIntensity:0});EMI.push(m);const g=new T.SphereGeometry(.03,8,6);const wp=[];for(let i=0;i<14;i++){const u=i/13,b=new T.Mesh(g,m);b.position.set(-2.7+5.2*(i%2?.12:.0)+sin(u*9)*.5+.5,2.5-sin(u*PI*4)**2*.16,-.9-u*7);wp.push(b.position.clone());MACH.add(b)}MACH.add(new T.Line(new T.BufferGeometry().setFromPoints(wp),new T.LineBasicMaterial({color:0x2a2622})));MACH.visible=false}
function mornLines(L){
 if(G.lent&&G.day>=G.lent){G.lent=0;earn(300);L.push('Somchai pushed 300 ฿ under the door. It is not even Friday.')}
 if(rentIn()===0){const b=RENT+G.debt;if(G.money>=b){spend(b);G.debt=0;L.push('Rent and power paid. A week of floor and light.')}else{G.debt=round(b*1.1/10)*10-RENT;G.rep=max(0,G.rep-4);L.push('Not enough for the rent. The landlady will wait a week, and it will cost more.')}}
 if(G.came)L.push(`The delivery came: coffee for ${G.came} cups.`);}
const STOCK=row=>[row('Coffee left',`${G.beans} cups`,undefined,G.orders?`${G.orders} more tomorrow`:''),row('Food at home',`${G.meals} plates`)];
const PXN=[['Coffee beans','beans'],['Milk','milk'],['Prawns','prawn'],['Greens','greens'],['Cooking oil','oil'],['Delivery','fuel'],['Visitors in town','tour'],['Translation pay','words']];
const SKN=[['Coffee','coffee'],['Cooking','cook'],['Guitar','guitar'],['Languages','words']];
function cityFrame(d,dt){BOWLS.visible=!!G.cooked&&(!G.ate||G.min<G.ateAt+25)}
function cityBuild(){}
function cityPeople(){}
function buildCart(){/* the market cart that stops outside in the morning */
 CART=new T.Group();HOME.add(CART);const c=new Kit(CART);c.b(1.9,.08,.95,0,.78,0,'#c9cdd0',{k:'g'});c.b(1.8,.5,.85,0,.5,0,'#3c8f5a');for(const s of[-1,1]){c.c(.3,.3,.06,s*.98,.3,0,'#222',{rz:PI/2,s:20});for(const z of[-.42,.42])c.c(.02,.02,1.35,s*.88,1.45,z,'#888',{s:6})}c.b(2.3,.05,1.5,0,2.14,0,'#e2b04a');for(let i=0;i<8;i++)c.b(.14,.16,1.52,-1.0+i*.287,2.1,0,i%2?'#e2b04a':'#f6efdd');
 const r2=rng(4);const V_=['#d8432c','#5d9448','#e8902c','#f0d050','#7a3f7a','#f2ead6'];for(let a=0;a<6;a++){const x=-.75+a*.3;c.b(.27,.06,.7,x,.85,0,'#8a5a36');for(let i=0;i<14;i++)c.s(.045+r2()*.02,x-.08+r2()*.16,.9+r2()*.05,-.28+r2()*.56,V_[a],{s:8})}c.end();CART.position.set(-1.7,-.16,3.4);CART.rotation.y=PI;CART.visible=false}

/* street life in front of the house, made on top of the real street */
const STREET=new T.Group();SC.add(STREET);let CART;
const nearRoads=[];
function buildStreet(){for(const r of CITY.roads)if(!r.up&&r.c>=2){for(let i=0;i<r.q.length-2;i+=2){const ax=r.q[i],az=r.q[i+1],bx=r.q[i+2],bz=r.q[i+3];const l=hypot(bx-ax,bz-az);if(l<3)continue;const m=hypot((ax+bx)/2-HX,(az+bz)/2-HZ);if(m<130+l/2)nearRoads.push({ax,az,bx,bz,l,w:r.w,m,c:r.c})}}
 nearRoads.sort((a,b)=>a.m-b.m);
 const k=new Kit(STREET),R=rng(12);const wires=[];
 for(const r of nearRoads){if(r.m>105||r.c>3)continue;const dx=(r.bx-r.ax)/r.l,dz=(r.bz-r.az)/r.l;for(let t=8+R()*8;t<r.l-3;t+=26){const o=r.w/2+1.1,x=r.ax+dx*t-dz*o,z=r.az+dz*t+dx*o;const[hx,hz]=toH(x,z);if(abs(hx)<4.5&&hz<7||blocked(x,z,.5))continue;k.c(.11,.16,8.4,x,4.2,z,'#a9a398',{s:8});for(const y of[7.9,7.3])k.b(1.5,.1,.1,x,y,z,'#7a6a55',{ry:atan2(-dx,-dz)+PI/2,r:0});if(R()<.4)k.c(.24,.24,.7,x+.35,6.6,z,'#8b9390');wires.push([x,z,-dz,dx])}
  /* parked motorbikes, pots, stools */
  for(let t=4+R()*6;t<r.l-2;t+=5+R()*13){const s=R()<.5?1:-1,o=r.w/2+.7,x=r.ax+dx*t-dz*o*s,z=r.az+dz*t+dx*o*s;const[hx,hz]=toH(x,z);if(abs(hx)<4&&hz<9&&hz>-1||blocked(x,z,.45))continue;const u=R();if(u<.5)moto(k,x,z,atan2(dx,dz)+1.2+R()*.5,['#b32a26','#2c2f33','#2f5d9c','#e8e8e8','#3c8f5a'][floor(R()*5)]);else if(u<.85)plant(k,x,0,z,.9+R()*.8,R()<.5?1:0);else{k.c(.17,.17,.04,x,.45,z,'#b8452f');k.c(.13,.16,.44,x,.22,z,'#a33c28',{open:1})}}}
 /* wires sag between poles */
 const p=[];for(let i=0;i<wires.length;i++)for(let j=i+1;j<wires.length;j++){const a=wires[i],b=wires[j],d=hypot(a[0]-b[0],a[1]-b[1]);if(d<30&&d>12)for(let c=0;c<5;c++){const o=(c-2)*.3,y=c%2?7.95:7.35,sg=.5+c*.12;let pr=null;for(let n=0;n<=8;n++){const u=n/8,q=[mix(a[0]+a[2]*o,b[0]+b[2]*o,u),y-sin(u*PI)*sg,mix(a[1]+a[3]*o,b[1]+b[3]*o,u)];if(pr)p.push(...pr,...q);pr=q}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));STREET.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x2a2622,transparent:true,opacity:.75})));k.end();
 buildCart()}
function blocked(x,z,r){for(const o of NEARB){const q=o.b.q;if(inPoly(q,x,z)||inPoly(q,x+r,z)||inPoly(q,x-r,z)||inPoly(q,x,z+r)||inPoly(q,x,z-r))return 1}const[a,b]=toH(x,z);return abs(a)<HW/2+r&&b<.6&&b>-HD-r}
function moto(k,x,z,a,c){const c_=cos(a),s_=sin(a),P=(lx,lz)=>[x+lx*c_+lz*s_,z-lx*s_+lz*c_],bx=(w,h,d,lx,y,lz,col,o={})=>{const[X,Z]=P(lx,lz);k.b(w,h,d,X,y,Z,col,{...o,ry:a})};for(const l of[.62,-.6]){const g=new T.TorusGeometry(.24,.055,8,18);g.rotateY(PI/2+a);const[X,Z]=P(0,l);g.translate(X,.29,Z);k.add(g,'#1c1c1e');const h=new T.CylinderGeometry(.1,.1,.07,10);h.rotateZ(PI/2);h.rotateY(a);h.translate(X,.29,Z);k.add(h,'#b9bfc2')}
 bx(.24,.2,.62,0,.62,-.42,c,{r:.08});bx(.26,.1,.66,0,.76,-.36,'#1e1e20',{r:.05});bx(.2,.12,.5,0,.36,.02,'#3a3c40',{r:.05});bx(.32,.55,.1,0,.62,.36,c,{r:.05,});bx(.12,.5,.1,0,.8,.45,c,{r:.04});bx(.58,.04,.05,0,1.05,.42,'#1e1e20',{r:.02});bx(.2,.16,.14,0,.97,.5,c,{r:.05});bx(.13,.1,.03,0,.97,.58,'#f6efd8',{r:.02})}
/* ---- where one can walk ---- */
const ED=EDS.split(' ').map(e=>e.split('-')),ADJ={};for(const[a,b]of ED){(ADJ[a]??=[]).push(b);(ADJ[b]??=[]).push(a)}
const nd=(a,b)=>hypot(ND[a][1]-ND[b][1],ND[a][2]-ND[b][2])+(ND[a][0]!==ND[b][0]?3:0);
function route(a,b){const D={[a]:0},P={},Q=[a];while(Q.length){Q.sort((x,y)=>D[x]-D[y]);const n=Q.shift();if(n===b)break;for(const m of ADJ[n]){const d=D[n]+nd(n,m);if(D[m]===undefined||d<D[m]){D[m]=d;P[m]=n;if(!Q.includes(m))Q.push(m)}}}const r=[b];while(r[0]!==a)r.unshift(P[r[0]]);return r}
/* ---- time and money ---- */
const G={mode:'globe',min:Z.start,speed:1,money:Z.money,need:{...Z.need},queue:[],cur:null,served:0,earned:0,got:0,cooked:0,ate:0,talks:0,news:0,price:480,idle:0,log:[],real:Date.now(),amaKnows:0,done:0};
let DAY0=(()=>{const d=new Date(Date.now()+Z.tz*36e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+(d.getUTCHours()*60+d.getUTCMinutes()> Z.start-40?1:0))-Z.tz*36e5})();
const clk=m=>{m=floor(m)%1440;return String(floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
let ms=Date.now(),timeTo=null;
/* ---- the people of the house ---- */
let me,ama,seller,kid=null;const WALK=[],CUST=[];let OUT=0;const near2=(a,b)=>hypot(a.x-b.x,a.z-b.z);
class Actor extends Person{constructor(L,node,name){super(L);this.name=name;this.node=node;const n=ND[node];this.fl=n[0];this.x=n[1];this.z=n[2];this.path=[];this.sp=L.old?.62:1.18;this.put()}
 put(){if(this.ride)return;const p=this.fl===0&&this.z>.4?HOME:FLO[this.fl];if(this.o.parent!==p)p.add(this.o);const y=this.y||0;this.o.position.set(this.x,p===HOME?(this.z<1?mix(.16,0,cl((this.z-.4)/.6)):0):y,this.z)}
 go(node,at){this.path=[];if(this.off){const n=ND[this.node];this.path.push({x:n[1],z:n[2],f:n[0]});this.off=0}const r=route(this.node,node);for(let i=1;i<r.length;i++){const n=ND[r[i]];this.path.push({x:n[1],z:n[2],f:n[0],n:r[i]})}if(at){this.path.push({x:at[0],z:at[1],f:ND[node][0],n:node,off:1})}this.busy=1;this.y=0;this.pose='walk'}
 step(dt){if(this.path.length){const t=this.path[0],up=t.f!==this.fl;const dx=t.x-this.x,dz=t.z-this.z,l=hypot(dx,dz),v=this.sp*(up?.72:1)*(this.hurry||1);if(l>.01)this.dir=atan2(dx,dz);const s=min(l,v*dt);if(l>0){this.x+=dx/l*s;this.z+=dz/l*s}
   if(up){const a=ND[this.node],T_=hypot(t.x-a[1],t.z-a[2]),q=1-hypot(t.x-this.x,t.z-this.z)/T_;if(t.f>this.fl)this.y=3.3*cl((q*T_-.35)/(T_-.7));else this.y=-3.3*cl((q*T_-.35)/(T_-.7))}
   if(l-s<.02){if(up){this.fl=t.f;this.y=0}if(t.n)this.node=t.n;this.off=t.off||0;this.path.shift()}this.pose='walk';this.update(dt,v);if(!this.path.length){this.pose='idle';this.busy=0;const f=this.then;this.then=null;f&&f()}}else this.update(dt,0);this.put()}
 at(o,f){this.go(o.via,o.at);this.then=()=>{this.dir=o.face;f&&f()}}}
/* ---- things to do. gives: need points per whole action ---- */
const NEEDS=[['hunger','Hunger'],['energy','Energy'],['bladder','Bladder'],['hygiene','Hygiene'],['fun','Fun'],['social','Social']];
/* ---- doing ---- */
function earn(n){G.money+=n;G.earned+=max(0,n);G.inc+=max(0,n);ui();pop('+'+n+' '+CUR,me);snd('coin')}
function order(a,o,who){if(G.mode!=='live'||G.queue.length>5)return;const ok=a.ok?a.ok():true;if(ok!==true){toast(ok);snd('no');return}const c=typeof a.cost==='function'?a.cost():a.cost||0;if(c>G.money){toast(`That costs ${c} ${CUR}. You have ${G.money} ${CUR}.`);snd('no');return}
 if(G.cur&&(G.cur.a.id==='work'||G.cur.auto))finish(true);G.queue.push({a,o,who});G.follow=1;snd('tick');ui()}
function begin(){const q=G.cur=G.queue.shift();if(!q)return;q.el=0;q.on=0;const a=q.a;me.pose='idle';
 if(q.who){const w=q.who;const c=a.cost||0;w.hold=1;const sd=w.seat!==undefined,fx=sd?1:sin(w.dir),fz=sd?0:cos(w.dir);me.go(w.node,[w.x+fx*.78,w.z+fz*.78]);me.then=()=>{if(c>G.money){toast('Not enough money');finish(true);return}if(c)spend(c);me.dir=sd?-PI/2:w.dir+PI;q.on=1;me.pose='talk'}}
 else me.at(q.o,()=>{const ok=a.ok?a.ok():true,c=typeof a.cost==='function'?a.cost():a.cost||0;if(ok!==true||c>G.money){toast(ok!==true?ok:'Not enough money');finish(true);return}if(c){G.money-=c;pop('−'+c+' '+CUR,me)}q.on=1;me.pose=a.pose;
  if(a.id==='tv'||a.id==='nap')TVON=a.id==='tv';if(a.id==='dinner')callIn(q);if(a.id==='sleep'){G.cur=null;nightfall(0)}});ui()}
let TVON=false;
function finish(cancel){const q=G.cur;if(!q)return;G.cur=null;me.then=null;if(me.path.length){me.path=me.path.slice(0,1);me.off=0}me.pose='idle';TVON=false;if(q.who)q.who.hold=0;const a=q.a;if(!cancel){a.end&&a.end();onDone(a,q)}else if(a.id==='dinner'){ama.hold=0;ama.queue=0;if(kid)kid.hold=0}else onStop(a);ui()}
/* she looks after herself when you do nothing */
function auto(){const n=G.need,low=Object.entries(n).sort((a,b)=>a[1]-b[1])[0];if(low[1]>34)return;const m=AUTO()[low[0]];if(!m){G.queue.push({a:AMAACT[0],who:ama,auto:1});return}const o=OBJ.find(o=>o.id===m[0]);G.queue.push({a:o.acts.find(a=>a.id===m[1]),o,auto:1})}
/* ---- Ama's own day ---- */
function dayOf(p,D){if(p.hold||p.path.length)return;let i=0;while(i<D.length-1&&D[i+1][0]<=G.min)i++;const k=i+(G.ate&&G.min<G.ateAt+40?100:0);if(p.slot===k)return;if(k>=100)return;p.slot=k;const a=D[i];if(a[1]===null){p.go(a[2]);p.then=()=>{p.o.visible=false;p.out=1};return}if(p.out){p.out=0;p.o.visible=true}p.pose='idle';p.go(a[1],a[2]);p.then=()=>{p.dir=a[3];p.pose=a[4]}}
function amaTick(){dayOf(ama,AMADAY);if(kid)dayOf(kid,KIDDAY)}
/* ---- customers ---- */
function look(r,F,O){const L=look0(r,F,O);return Z.dress?Z.dress(L,r):L}
function look0(r,F,O){let f=r()<.5?1:0,old=r()<.14?1:0;if(F!==undefined){f=F;old=O||0}const p=a=>a[floor(r()*a.length)];return{f,old,h:f?1.52+r()*.16:1.62+r()*.18,w:.96+r()*.16,skin:p(SKINS),top:p(TOPS),bottom:p(BOTS),shoe:p(['#eee7d8','#2a2a2c','#8a4f2c','#c4583a']),hair:old?(f?'grey':'short'):f?p(['bob','long','bun','tail']):'short',hc:old?'#b9b4ac':p(['#1a1210','#2a1a14','#3a2418']),smile:.2+r()*.4,...(f&&r()<.4?{skirt:.42,hem:.5}:{}),...(r()<.16?{cap:p(TOPS)}:{}),...(r()<.2?{glass:1}:{}),...(r()<.25?{sleeve:.98}:{}),belly:r()<.3?.25:0}}
function someone(i){const r=rng(i*7919+13);const L=look(r);return{L,id:{n:Z.nm?Z.nm(L,i):FN.th[i%FN.th.length],...(()=>{const a=L.old?62+floor(r()*16):19+floor(r()*36);let j=JOB[floor(r()*JOB.length)];if(j==='student'&&a>26)j='bank clerk';if(L.old)j=['retired teacher','gold shop owner','tailor','engine parts dealer'][floor(r()*4)];else if(j==='retired teacher')j='photographer';return{a,j}})(),t:THINK[(i*5+floor(r()*3))%THINK.length]}}}
const POOL=[];
/* ---- people passing by, on the real streets ---- */
function walkers(){const R=nearRoads.filter(r=>r.m<110&&r.l>14);for(let i=0;i<(PHONE?8:16);i++){const s=someone(i+20),p=new Person(s.L);p.id=s.id;SC.add(p.o);const r=R[i%min(R.length,10)];p.r=r;p.u=(i*.37)%1*r.l;p.sg=i%2?1:-1;p.v=.9+(i%5)*.12;p.lane=(i%3-1)*.35;p.pose='walk';WALK.push(p)}
 for(let i=0;i<7;i++){const R_=REG[i],c=new Actor(look(rng((i+60)*7919+13),R_.f,R_.o),'s2',R_.n);c.id=R_;c.reg=i;c.o.visible=false;POOL.push(c)}
 mkSeller();if(Z.after)Z.after()}
function walkTick(dt){const vis=C.d<420;for(const p of WALK){p.o.visible=vis;if(!vis)continue;p.u+=p.sg*p.v*dt;const r=p.r;if(p.u>r.l-.5||p.u<.5){p.sg*=-1;p.u=cl(p.u,.5,r.l-.5)}const dx=(r.bx-r.ax)/r.l,dz=(r.bz-r.az)/r.l,o=(r.w/2-.5)*p.sg+p.lane;p.o.position.set(r.ax+dx*p.u-dz*o,0,r.az+dz*p.u+dx*o);p.dir=atan2(dx*p.sg,dz*p.sg);if(C.d<130)p.update(min(dt,.1),p.v)}}
/* ---- sound: everything is made here ---- */
let AC,mst,wind,hum,wet,muted=false;
function audio(){if(AC)return;AC=new(window.AudioContext||webkitAudioContext)();mst=AC.createGain();mst.gain.value=.55;const cp=AC.createDynamicsCompressor();mst.connect(cp).connect(AC.destination);const nb=AC.createBuffer(1,AC.sampleRate*4,AC.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.985+(Math.random()*2-1)*.05;d[i]=b*2.2}const mk=(f,q,t)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const l=AC.createBiquadFilter();l.type=t;l.frequency.value=f;l.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(l).connect(g).connect(mst);s.start(0,Math.random()*3);return{g,l}};wind=mk(420,.6,'bandpass');hum=mk(210,.4,'lowpass');wet=mk(2600,.35,'bandpass')}
function tone(f,t0,d,v,type='sine',a=.01){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+t0;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(mst);o.start(t);o.stop(t+d+.05);return o}
const pluck=(f,t,v=.09)=>{tone(f,t,2.4,v,'triangle',.006);tone(f*2,t,1.1,v*.25,'sine',.004)};
function snd(k){if(!AC||muted)return;if(k==='tick')tone(660,0,.09,.05,'triangle');if(k==='no')tone(196,0,.18,.07,'triangle');if(k==='coin'){tone(1318,0,.25,.045);tone(1760,.07,.4,.045)}if(k==='good')[523,659,784,1047].forEach((f,i)=>pluck(f,i*.11,.07));if(k==='bird'){const f=2300+Math.random()*1500;for(let i=0;i<3;i++){const o=tone(f,i*.12,.09,.012);o&&o.frequency.exponentialRampToValueAtTime(f*(1.1+Math.random()*.3),AC.currentTime+i*.12+.08)}}if(k==='cricket')for(let i=0;i<5;i++)tone(4200,i*.055,.04,.006)}
/* a slow tune in five notes, for going down and for coming back up */
function tune(n=18){const S=[0,2,4,7,9,12,14,16],R=rng(n);let t=0,i=4;for(let k=0;k<n;k++){pluck(261.6*pow(2,S[i]/12),t,.075);if(k%4===0){pluck(130.8*pow(2,[0,-3,5,7][(k/4)%4|0]/12),t,.08)}t+=[.55,.55,1.1,.82][floor(R()*4)];i=cl(i+floor(R()*5)-2,0,7)}}
let sT=0;function sound(dt){if(!AC)return;const h=log(max(C.d,3)),lv=muted?0:1;wind.g.gain.setTargetAtTime(lv*.34*sm(6.5,9.5,h)*sm(15.5,12,h),AC.currentTime,.3);hum.g.gain.setTargetAtTime(lv*(.10*sm(9.2,5,h)+.10*sm(9.8,7,h)*sm(4,6.5,h)),AC.currentTime,.3);wet.g.gain.setTargetAtTime(lv*.22*rainK*sm(6.5,4,h),AC.currentTime,.4);sT-=dt;if(sT<0&&C.d<900){sT=2+Math.random()*5;snd(U.night.value>.5?'cricket':'bird')}}
/* ---- words on the screen ---- */
const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let saT=0,toT=0;function say(t,who){const e=$('say');e.innerHTML='';if(who)e.append(h('b','',who));e.append(h('span','',t));e.classList.add('on');saT=5.5+t.length*.035}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');toT=2.8}
function pop(t,p){const e=h('i','pop',t),q=scr(p,2.05);if(!q)return;e.style.left=q[0]+'px';e.style.top=q[1]+'px';document.body.append(e);setTimeout(()=>e.remove(),1500)}
const _w=V();function scr(p,y=1.9){(p.o||p).getWorldPosition(_w);_w.y+=y;_w.project(cam);return _w.z>1?null:[(_w.x*.5+.5)*innerWidth,(-_w.y*.5+.5)*innerHeight]}
function ui(){if(G.mode!=='live')return;const t=$('tasks');t.innerHTML='';let act=0;$('goal').firstChild.textContent=G.day===1?Z.goal:G.aim>=0?AIMS[G.aim].n:'Today';for(const[n,s,d,w]of tasks()){const o=d(),r=h('li',o?'done':act?'':'now');r.append(h('em'),h('span','',n));if(!o&&!act){r.append(h('small','',s()));act=1;r.onclick=()=>focusOn(w)}t.append(r)}if(G.ate&&(G.day===1||G.min>Z.sleep))t.append((()=>{const r=h('li','now');r.append(h('em'),h('span','','Go to bed when you are ready'));return r})());
 const q=$('queue');q.innerHTML='';const items=[G.cur,...G.queue].filter(Boolean);items.forEach((x,i)=>{const b=h('button',i===0&&G.cur?'cur':'');b.append(h('span','',x.a.t),h('b','','×'));b.setAttribute('aria-label','Cancel '+x.a.t);b.onclick=e=>{e.stopPropagation();if(x===G.cur)finish(true);else G.queue.splice(G.queue.indexOf(x),1);ui()};if(i===0&&G.cur)b.append(h('u'));q.append(b)});if(!items.length)q.append(h('p','','Click something in the house to do it'));$('money').textContent=G.money.toLocaleString('en-US')+' '+CUR}
function uiFast(){const n=$('needs').children;NEEDS.forEach(([k],i)=>{const v=G.need[k],e=n[i].lastChild.firstChild;e.style.transform=`scaleX(${v/100})`;e.style.background=v<22?'#d2452f':v<45?'#dd9a2c':'#3f9a72'});$('time').textContent=clk(G.min);const q=$('queue').querySelector('.cur u');if(q&&G.cur)q.style.transform=`scaleX(${G.cur.a.d>999?0:cl(G.cur.el/G.cur.a.d)})`}
function menu(title,sub,acts,x,y){const m=$('menu');m.innerHTML='';m.append(h('h3','',title));if(sub)m.append(h('p','',sub));for(const a of acts){if(a.show&&!a.show())continue;const ok=a.ok?a.ok():true,b=h('button');b.append(h('span','',a.t));const c=typeof a.cost==='function'?a.cost():a.cost;b.append(h('small','',ok!==true?ok:(a.d>999?'':a.d+' min')+(c?' · '+c+' '+CUR:'')));if(ok!==true)b.classList.add('off');b.onclick=e=>{e.stopPropagation();close_();a.run?a.run():order(a,a.o,a.who)};m.append(b)}m.classList.add('on');const w=m.offsetWidth,H=m.offsetHeight;m.style.left=cl(x+14,10,innerWidth-w-10)+'px';m.style.top=cl(y-30,10,innerHeight-H-10)+'px'}
const close_=()=>$('menu').classList.remove('on');
/* ---- pointing at the world ---- */
const RC=new T.Raycaster(),MP=new T.Vector2;const RING=new T.Mesh(new T.RingGeometry(.36,.43,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false}));RING.visible=false;RING.renderOrder=3;
function pick(x,y){MP.set(x/innerWidth*2-1,1-y/innerHeight*2);RC.setFromCamera(MP,cam);let best=null,bd=1e9;const P=[me,ama,kid,...CUST,...WALK,seller].filter(p=>p&&p.o.visible&&(p.fl===undefined||p.fl<=VIEW.floor||!VIEW.on));for(const p of P){p.o.getWorldPosition(_w);if(p.fl!==undefined&&VIEW.on&&!FLO[p.fl].visible)continue;const ly=p.pose==='lie'?.5:p.pose==='walk'||p.pose==='idle'||p.pose==='talk'||p.pose==='work'||p.pose==='stir'?.85:.6;_w.y+=ly;const d=RC.ray.distanceToPoint(_w);const D=cam.position.distanceTo(_w);if(d<max(p.path&&p.path.length||p.pose==='walk'?.75:.5,C.d*.022)&&D<bd){bd=D-4;best={p}}}
 if(VIEW.on){const h_=RC.intersectObjects(OBJ.filter(o=>o.f===VIEW.floor&&(o.id!=='cart'||CART.visible)).map(o=>o.m),false)[0];if(h_&&h_.distance<bd)best={o:h_.object.userData.o}}return best}
const doing=p=>{const m={walk:'On the way somewhere',sit:'Sitting down',tv:'Watching a drama',eat:'Eating',phone:'Looking at a phone',lie:'Asleep',idle:'Standing around',work:'Working',talk:'Talking',stir:'Cooking'};return m[p.pose]||'Busy'};
function click(x,y){if(G.mode==='globe'){return}const r=pick(x,y);close_();if(!r)return;snd('tick');if(r.o){menu(r.o.name,'',r.o.acts.map(a=>Object.assign(a,{o:r.o})),x,y)}else{const p=r.p;if(p===me)menu(Z.me,Z.meSub,[{t:'Go wherever you like',d:0,run:()=>finish(true),ok:()=>true}].map(a=>({...a,t:'Stop what you are doing',d:9999})),x,y);else if(p===ama)menu(Z.kin,Z.kinSub(),AMAACT.map(a=>({...a,who:ama,ok:a.ok||(()=>ama.pose==='lie'?'She is asleep':true)})),x,y);else if(p===kid)menu(Z.kid,Z.kidSub,KIDACT.map(a=>({...a,who:kid,ok:a.ok||(()=>kid.pose==='lie'?'She is asleep':true)})),x,y);else if(p.reg!==undefined)regMenu(p,x,y);else if(p.id)menu(p.id.n,`${p.id.a}, ${p.id.j}`,[{t:p.id.t,d:9999,run:()=>{}}],x,y)}}
/* ---- the world: other people, right now ---- */
const LIVE_={Bangkok:['bangkok',11.2],Cairo:['cairo',22.6]};
const CITIES=[['Lagos',6.5,3.4,'Adaeze',27,'sells phone cases','Africa/Lagos'],['Osaka',34.7,135.5,'Haruto',44,'drives the last train','Asia/Tokyo'],['São Paulo',-23.5,-46.6,'Bruna',33,'fixes lifts','America/Sao_Paulo'],['Cairo',30,31.2,'Youssef',19,'bakes bread before dawn','Africa/Cairo'],['Mumbai',19,72.8,'Meera',52,'teaches maths','Asia/Kolkata'],['Reykjavík',64.1,-21.9,'Jón',61,'mends nets','Atlantic/Reykjavik'],['Mexico City',19.4,-99.1,'Lupita',38,'paints signs','America/Mexico_City'],['Istanbul',41,28.9,'Emre',30,'waits for a ferry','Europe/Istanbul'],['Nairobi',-1.3,36.8,'Wanjiru',24,'studies for an exam','Africa/Nairobi'],['Vancouver',49.3,-123.1,'Mei',47,'walks four dogs','America/Vancouver'],['Jakarta',-6.2,106.8,'Budi',35,'is stuck in traffic','Asia/Jakarta'],['Paris',48.9,2.3,'Inès',22,'missed the bus','Europe/Paris'],['Sydney',-33.9,151.2,'Jack',58,'opens the pool','Australia/Sydney'],['New York',40.7,-74,'Dev',29,'cannot sleep','America/New_York'],['Bangkok',13.734,100.513,'Kaew',31,'has a birthday to remember today','Asia/Bangkok']];
CITIES.forEach(c=>c[6]=zoneOff(c[6]));
const PINS=[];function pins(){const b=$('pins');for(const c of CITIES){const e=h('button','pin'+(LIVE_[c[0]]?' bk':''));e.append(h('i'));const t=h('div');t.append(h('b','',`${c[3]}, ${c[4]}`),h('span','',c[5]),h('small','',c[0]));e.append(t);e.onclick=()=>{if(LIVE_[c[0]])goCity(LIVE_[c[0]][0]);else{CT.la=rad(c[1]);CT.lo=lonNear(rad(c[2]));toast('Only Bangkok and Cairo can be lived in so far');for(const p of PINS)p.e.classList.toggle('open',p.c===c)}};b.append(e);PINS.push({e,c,v:toW(ecef(rad(c[1]),rad(c[2]))).multiplyScalar(RE).add(EARTH),t:t.lastChild})}}
/* another city is another page: remember where the eye was, load, and go on falling from there */
function goCity(id){if(id===Z.id)return dive();if(G.leaving)return;G.leaving=1;try{sessionStorage.setItem('e8-go',JSON.stringify({id,la:C.la,lo:C.lo,d:C.d}))}catch{}const q=new URLSearchParams(location.search);q.set('city',id);location.search=q}
/* born by chance: the bigger the city, the more often it is you */
let SPIN=null;function born(){if(G.mode!=='globe'||SPIN)return;audio();const L=Object.entries(LIVE_),tot=L.reduce((a,l)=>a+l[1][1],0);let r=Math.random()*tot,w=L[0];for(const l of L){r-=l[1][1];if(r<=0){w=l;break}}const c=CITIES.find(c=>c[0]===w[0]);const o=CITIES.filter(x=>x!==c).sort(()=>Math.random()-.5).slice(0,4);SPIN={t:0,L:[...o,c],i:-1,id:w[1][0]};document.body.classList.add('spin')}
function spinTick(dt){const s=SPIN;s.t+=dt;const i=min(s.L.length-1,floor(s.t/.62));if(i!==s.i){s.i=i;const c=s.L[i],last=i===s.L.length-1;CT.la=rad(c[1]);CT.lo=lonNear(rad(c[2]));for(const p of PINS)p.e.classList.toggle('open',p.c===c);tone(330*pow(2,i/6),0,.5,.05,'triangle');if(last){snd('good');$('bornt').textContent=`${c[3]}, in ${c[0]}. That is who you are.`}}G.touch=performance.now();if(s.t>s.L.length*.62+1.6){SPIN=null;document.body.classList.remove('spin');goCity(s.id)}}
const lonNear=l=>{while(l-C.lo>PI)l-=2*PI;while(l-C.lo<-PI)l+=2*PI;return l};
let pinT=0;function pinTick(dt){const on=G.mode==='globe'&&C.d>4e6;$('pins').style.display=on?'':'none';if(!on)return;pinT-=dt;const w=pinT<0;if(w)pinT=1;for(const p of PINS){const n=_w.copy(p.v).sub(EARTH).normalize(),f=n.dot(V().copy(CP).sub(p.v).normalize());const q=p.v.clone().project(cam);p.e.style.transform=`translate(${(q.x*.5+.5)*innerWidth}px,${(-q.y*.5+.5)*innerHeight}px)`;p.e.classList.toggle('hid',f<.12);p.e.classList.toggle('fl',(q.x*.5+.5)*innerWidth>innerWidth-270);if(w)p.t.textContent=p.c[0]+' '+clk((ms/6e4+p.c[6]*60)%1440)}}
const POP0=8.336e9,POPT=Date.UTC(2026,11,27);let popN=0;const popTick=()=>{const n=floor(POP0+(Date.now()-POPT)/1000*2.2);if(n!==popN){popN=n;$('pop').textContent=n.toLocaleString('en-US')}};
/* ---- going down, and coming back up ---- */
let fly=null;
const homeAt=()=>{const p=me?fromH(me.x,cl(me.z,-13,-1)):fromH(0,-7);return llOf(p[0],p[1])};
function dive(){if(G.mode!=='globe')return;audio();G.mode='dive';document.body.className='dive';C.lo=C.lo;const lo=lonNear(LON0);fly={t:0,T:G.day>1||G.back?min(DIVE,13):DIVE,la:C.la,lo:C.lo,lo1:lo,d:C.d,m0:ms,m1:DS()+G.min*6e4,yaw:C.yaw};VIEW.floor=2;tune(26);me.pose='lie';ama.slot=undefined}
const YAW=PI-HA-2.0118,YAWP=YAW-.67,DIVE=+(Q.get('dive')||21);
function flyTick(dt){const f=fly;f.t+=dt;const u=cl(f.t/f.T),turn=sm(0,.30,u);const e=u<.12?0:(u-.12)/.88,k=e*e*(3-2*e)*.55+e*.45;const D0=log(f.d),D1=log(13.5);const[la,lo]=homeAt();C.la=mix(f.la,la,turn);C.lo=mix(f.lo,f.lo1+(lo-LON0),turn);C.d=exp(mix(D0,D1,k));C.pit=basePit(C.d);C.yaw=mix(f.yaw,innerWidth<innerHeight?YAWP:YAW,sm(.45,.97,u));C.h=mix(0,FY[2]+.7,sm(.8,1,u));ms=mix(f.m0,f.m1,sm(.0,.40,u));if(u>=1){fly=null;G.follow=1;Object.assign(CT,{la:C.la,lo:C.lo,d:C.d,yaw:C.yaw,h:C.h});start()}}
function start(){G.mode='live';document.body.className='live';resetPeople();if(G.back||G.day>1){const b=G.back&&(G.day===1||G.mdone);G.back=0;if(b){headline();ui();uiFast();say('Back in the same house. The clock waited for you.');if(G.day>1&&G.aim<0&&G.won.length<AIMS.length)setTimeout(()=>G.mode==='live'&&chooseAim(),2600)}else morning();return}firstDay();ui();uiFast();hello()}
function dayEnd(aim){G.mode='end';document.body.className='end';close_();shutLedger();$('say').classList.remove('on');const u=G.ate?(G.ateAt<=Z.eatBy?1:2):0;const e=$('endt');e.innerHTML='';const L=aim?[...aim.end,Z.sinceFirst()]:dayLines(u);L.forEach(x=>e.append(h('p','',x)));tune(34);setTimeout(()=>{up={t:0,la:C.la,lo:C.lo,d:C.d,yaw:C.yaw,h:C.h,m:ms,to:aim&&aim.to}},aim&&aim.to?900:2600);const m_=G.min;newDay(aim?0:G.late);save(G.min);G.endMin=m_}
let up=null;function upTick(dt){up.t+=dt;const u=cl(up.t/24),k=u*u*(3-2*u);C.d=exp(mix(log(up.d),log(2.3e7),k));C.pit=basePit(C.d);C.yaw=up.yaw*(1-sm(.1,.7,u));C.h=up.h*(1-sm(0,.2,u));ms=up.m+u*36e5*2;if(up.to){/* down the river first, then up */const j=sm(.12,.48,u);const j2=j;C.la=mix(up.la,rad(up.to[0]),j2);C.lo=mix(up.lo,rad(up.to[1]),j);C.d=exp(mix(mix(log(up.d),log(up.to[2]||24000),sm(0,.22,u)),log(2.3e7),sm(.60,1,u)));C.pit=basePit(C.d);C.yaw=up.yaw*(1-sm(0,.3,u));ms=mix(up.m,DAY0+(G.day-2)*864e5+(up.to[3]||9.5)*36e5,sm(0,.15,u))+u*36e5}if(u>(up.to?.93:.70))$('end').classList.add('on');if(u>=1){up=null}}
/* ---- hands ---- */
function zoomBy(k){if(G.mode!=='live'&&G.mode!=='globe')return;const min_=G.mode==='globe'?3.5e6:4.2;CT.d=cl(CT.d*k,min_,3.2e7);const off=hypot(CT.la-LAT0,(CT.lo-LON0)*cos(LAT0))*RE;const lim=off>45000?6e5:off>3900?3500:off>160?60:0;if(CT.d<lim)CT.d=lim}
function pan(dx,dy){const m=min(2*C.d*Math.tan(rad(cam.fov/2))/innerHeight,RE*1.6/innerHeight),c=cos(C.yaw),s=sin(C.yaw),e=(-dx*c+dy*s)*m,n=(dx*s+dy*c)*m;CT.la=cl(CT.la+n/RE,-1.35,1.35);CT.lo+=e/(RE*max(.2,cos(CT.la)));if(C.d<60&&G.mode==='live'){const dl=(CT.la-LAT0)*RE,dn=(CT.lo-LON0)*cos(LAT0)*RE,r=hypot(dl,dn),R=70;if(r>R){CT.la=LAT0+dl/r*R/RE;CT.lo=LON0+dn/r*R/(RE*cos(LAT0))}}G.follow=0}
function goHome(){const[la,lo]=homeAt();CT.la=la;CT.lo=lonNear(lo);CT.d=13.5;G.follow=1;if(yaw0!==null){CT.yaw=yaw0;yaw0=null}SEE=-1;setFloor(me.fl)}
function focusOn(id){const o=OBJ.find(o=>o.id===id),p=id==='cart'?fromH(Z.cai?5.1:-1.7,2):fromH(o.m.position.x,o.m.position.z);const[la,lo]=llOf(p[0],p[1]);CT.la=la;CT.lo=lonNear(lo);CT.d=min(CT.d,12);if(CT.d<11)CT.d=11;setFloor(o.f);G.follow=0}
function setFloor(f){VIEW.floor=cl(f,0,2);CT.h=FY[VIEW.floor]+.7;document.querySelectorAll('#floors button').forEach(b=>b.classList.toggle('on',+b.dataset.f===VIEW.floor))}
function input(){const c=RR.domElement,P=new Map();let mv=0,pd=0,pa=0;c.addEventListener('contextmenu',e=>e.preventDefault());
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});if(P.size===1)mv=0;if(P.size===2){const[a,b]=[...P.values()];pd=hypot(a.x-b.x,a.y-b.y);pa=atan2(a.y-b.y,a.x-b.x);mv=99}});
 c.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p){if(e.pointerType==='mouse')hover(e.clientX,e.clientY);return}const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;mv+=abs(dx)+abs(dy);if(P.size===2){const[a,b]=[...P.values()],d=hypot(a.x-b.x,a.y-b.y),an=atan2(a.y-b.y,a.x-b.x);zoomBy(pd/max(d,1));let r=an-pa;r=atan2(sin(r),cos(r));if(G.mode==='live')CT.yaw-=r;pd=d;pa=an;return}if(mv<6)return;close_();if(G.mode==='live'&&(p.b===2||e.shiftKey)){CT.yaw+=dx*.006;PT=cl(PT+dy*.004,-.35,.55)}else if(G.mode==='live'||G.mode==='globe')pan(dx,dy)});
 const end=e=>{const p=P.get(e.pointerId);P.delete(e.pointerId);if(p&&mv<6&&p.b!==2&&e.type==='pointerup')click(e.clientX,e.clientY)};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);c.addEventListener('wheel',e=>{e.preventDefault();zoomBy(exp(cl(e.deltaY,-240,240)*.0016))},{passive:false});
 addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input'))return;KEY[e.code]=1;if(G.mode==='live'){if(e.code==='Digit1')speed(1);if(e.code==='Digit2')speed(3);if(e.code==='Digit3')speed(10);if(e.code==='Space'){e.preventDefault();speed(G.speed?0:1)}if(e.code==='PageUp'||e.code==='KeyR')setFloor(VIEW.floor+1);if(e.code==='PageDown'||e.code==='KeyF')setFloor(VIEW.floor-1);if(e.code==='KeyH')goHome();if(e.code==='Escape'){close_();shutLedger()}if(e.code==='KeyL')ledger()}});addEventListener('keyup',e=>KEY[e.code]=0);addEventListener('blur',()=>{for(const k in KEY)KEY[k]=0})}
let PT=0;const KEY={};function keys(dt){const v=620*dt,x=(KEY.KeyD||KEY.ArrowRight?1:0)-(KEY.KeyA||KEY.ArrowLeft?1:0),y=(KEY.KeyS||KEY.ArrowDown?1:0)-(KEY.KeyW||KEY.ArrowUp?1:0);if((G.mode==='live'||G.mode==='globe')&&(x||y))pan(-x*v,-y*v);if(G.mode==='live'){if(KEY.KeyQ)CT.yaw+=1.6*dt;if(KEY.KeyE)CT.yaw-=1.6*dt}if(KEY.Equal)zoomBy(exp(-1.6*dt));if(KEY.Minus)zoomBy(exp(1.6*dt))}
let hvT=0;function hover(x,y){if(G.mode!=='live'||performance.now()-hvT<50)return;hvT=performance.now();const r=pick(x,y),e=$('tip');RR.domElement.style.cursor=r?'pointer':'';if(!r){e.classList.remove('on');return}e.textContent=r.o?r.o.name:r.p===me?Z.me:r.p===ama?Z.kin:r.p===kid?Z.kid:r.p.id.n;e.style.left=x+16+'px';e.style.top=y+18+'px';e.classList.add('on')}
function speed(s){G.speed=s;document.querySelectorAll('#speed button').forEach(b=>b.classList.toggle('on',+b.dataset.s===s));snd('tick')}
/* ---- one moment of life ---- */
const DEC={hunger:.085,energy:.062,bladder:.13,hygiene:.055,fun:.075,social:.06};
function live(dt){const gm=dt*G.speed;if(!gm||G.hold)return;G.min+=gm;ms=DS()+G.min*6e4;const n=G.need;for(const k in DEC)n[k]=max(0,n[k]-DEC[k]*gm);
 const q=G.cur;if(q){if(q.on){q.el+=gm;for(const k in q.a.g)n[k]=cl(n[k]+q.a.g[k]*gm/q.a.d,0,100);if(q.a.id==='work'){n.energy=max(0,n.energy-.03*gm);if(G.min>Z.close){toast('Closed for the day');finish(true)}}if(q.a.id!=='sleep'&&q.el>=q.a.d&&(q.a.id!=='dinner'||q.both))finish(false)}}
 else if(G.queue.length)begin();else{G.idle+=gm;if(G.idle>10){G.idle=0;auto();if(G.queue.length)ui()}}if(q)G.idle=0;
 if(n.bladder<=0&&!G.oops){G.oops=1;n.hygiene=5;n.bladder=100;toast('Too late. You need a shower now.')}if(n.energy<=0&&q&&q.a.id==='work'){finish(true);toast('Too tired to stand')}
 hours();amaTick();custTick(dt,gm);if(G.min>Z.late&&G.mode==='live'){toast('You cannot keep your eyes open');finish(true);G.queue.length=0;nightfall(1);return}if(G.day>1&&!G.mom&&G.min>G.momAt&&G.min<Z.momEnd&&C.d<60){G.mom=1;moment()}if(q&&q.a.id==='work'&&G.min<G.shut)finish(true);aimTick();if(G.min-(G.sv||0)>60||G.min<G.sv){G.sv=G.min;save()}}
/* ==== the world reaches the kitchen: far events move prices here ==== */
const DS=()=>DAY0+(G.day-1)*864e5;
const evOn=k=>(G.ev||[]).some(e=>EV[e.i][k]);
function pxGoal(){const o={};for(const k of PXK)o[k]=1;for(const e of G.ev)for(const k in EV[e.i].fx)o[k]*=EV[e.i].fx[k];return o}
/* ==== people who come back ==== */
const rentIn=()=>(7-G.day%7)%7;
const TALK={id:'reg',t:'Sit down and talk',d:12,g:{social:26,fun:8}};
function regMenu(p,x,y){const i=p.reg,f=G.fr[i],R_=REG[i];menu(R_.n,`${R_.a}, ${R_.j}`,[{...TALK,who:p,ok:()=>G.met[i]===G.day?'You have talked today':p.path.length?'On the way somewhere':true,end:()=>{G.met[i]=G.day;const k=min(2,floor(f/34));G.fr[i]=min(100,f+34);G.rep=min(100,G.rep+2);say(R_.q[k],R_.n);if(f<100&&G.fr[i]>=100){toast('You have a new friend');snd('good')}}}],x,y)}
/* ==== what she wants ==== */
/* ==== small things that need an answer ==== */
const FEEL=(k,v)=>G.need[k]=cl(G.need[k]+v,0,100);
/* ==== state, and keeping it ==== */
Object.assign(G,LIFE0());
const KEEP=['day','min','money','need','served','earned','got','cooked','ate','ateAt','talks','price','amaKnows','wish','alt','oops','news','d0','storyDay','verseDay','lastEv','came','hadDinner','mdone','late',...Object.keys(LIFE0())],SK=Z.save;
function save(min_){if(G.mode==='globe'||G.mode==='dive')return;try{const o={};for(const k of KEEP)o[k]=G[k];if(min_)o.min=min_;localStorage.setItem(SK,JSON.stringify(o))}catch{}}
function restore(){try{const o=JSON.parse(localStorage.getItem(SK));if(!o||!o.day||!o.px||!(o.day>1||o.min>Z.start+5))return 0;for(const k of KEEP)if(o[k]!==undefined)G[k]=o[k];if(G.d0)DAY0=G.d0;if(G.mach)MACH.visible=true;return 1}catch{return 0}}
function spend(n){G.money=max(0,G.money-n);ui();pop('−'+n+' '+CUR,me)}
/* ==== one day to the next ==== */
function rollRain(r){const w=evOn('rain')||r()<.3&&!evOn('hot');G.rain=w?[600+r()*420,70+r()*150]:null}
function firstDay(){G.d0=DAY0;G.news=floor(DAY0/864e5)%3;G.ev=[{i:G.news,left:2,n:1}];G.px=pxGoal();G.price=EV[G.news].p0;rollRain(rng(G.d0/6e4));headline()}
function headline(){const e=G.ev[G.ev.length-1];$('news').textContent=e?EV[e.i].t:'A quiet day in the world. Prices stay where they are.'}
function newDay(late){const r=rng(G.d0/6e4+G.day*977);if(!G.ate)G.bond=max(0,G.bond-6);G.day++;G.min=Z.wake[late?1:0];
 const n=G.need;n.energy=late?58:96;n.hunger=max(22,n.hunger-24);n.bladder=40;n.hygiene=max(10,n.hygiene-22);n.fun=max(15,n.fun-6);n.social=max(15,n.social-8);
 Object.assign(G,{got:1,cooked:0,ate:0,ateAt:0,alt:1,oops:0,warn:0,today:0,inc:0,shut:0,bday:0,idle:0,serve:0,cur:null,queue:[]});nextC=0;
 G.beans+=G.orders;G.came=G.orders;G.orders=0;G.ev=G.ev.map(e=>({i:e.i,left:e.left-1})).filter(e=>e.left>0);
 if(G.ev.length<3&&(r()<.62||!G.ev.length)){const c=EV.map((_,i)=>i).filter(i=>!G.ev.some(e=>e.i===i)&&i!==G.lastEv);const i=c[floor(r()*c.length)];G.lastEv=i;G.ev.push({i,left:EV[i].d,n:1})}
 const g=pxGoal();for(const k of PXK)G.px[k]=k==='tour'||k==='words'||k==='ice'?g[k]:mix(G.px[k],g[k],.65);rollRain(r);G.mom=0;G.momAt=Z.mom0+r()*Z.mom1;G.mdone=0}
function resetPeople(){for(const c of[...CUST]){c.o.visible=false;c.act=0;c.sent=0;c.st=0;c.hold=0;c.slot=c.seat=undefined;c.path=[];c.then=null}CUST.length=0;TVON=false;
 Object.assign(me,{fl:2,x:-1.1,z:-5.2,y:0,node:'r2',off:1,path:[],then:null,pose:'idle',dir:PI/2});me.put();Object.assign(ama,{fl:1,x:-2.3,z:-14.62,y:0,node:'gr',off:1,path:[],then:null,pose:'lie',dir:0,hold:0,queue:0,slot:undefined});ama.put();if(kid)kidReset()}
function morning(){G.mdone=1;headline();ui();uiFast();setFloor(2);G.follow=1;const L=[];
 mornLines(L);
 if(!L.length)L.push(Z.quiet());say(L.join(' '));save();
 if(G.aim<0&&G.won.length<AIMS.length)setTimeout(()=>G.mode==='live'&&chooseAim(),2600)}
function nightfall(late){G.hadDinner=G.ate;G.best=max(G.best,G.today);close_();shutLedger();if(G.day===1){G.late=late;return dayEnd()}
 G.mode='night';const e=$('night');e.innerHTML='';e.append(h('h2','',`Night ${G.day}`),h('p','',Z.sum()),h('p','',G.ate?Z.ateY:Z.ateN));e.classList.add('on');tune(12);
 setTimeout(()=>{newDay(late);resetPeople();save();G.mode='live';document.body.className='live';VIEW.floor=2;goHome();e.append(h('p','wk',EV[(G.ev[G.ev.length-1]||{i:0}).i].n));setTimeout(()=>{e.classList.remove('on');morning()},2600)},1700)}
/* ==== cards that stop the clock ==== */
function card(t,x,ch){G.hold=1;close_();const c=$('ask');c.innerHTML='';c.append(h('h2','',t),h('p','',x));for(const q of ch){const b=h('button');b.append(h('span','',q.t));if(q.s)b.append(h('small','',q.s));if(q.off)b.disabled=true;b.onclick=()=>{c.classList.remove('on');G.hold=0;snd('tick');q.f()};c.append(b)}c.classList.add('on');snd('coin')}
function chooseAim(){card(Z.askT,Z.askX,AIMS.map((a,i)=>({t:a.n,s:a.x,i})).filter(a=>!G.won.includes(a.i)).map(a=>({...a,f:()=>{G.aim=a.i;ui();save()}})))}
function moment(){const L=MOM.map((_,i)=>i).filter(i=>!G.seen.includes(i)&&G.min>=(MOM[i].at||0));if(!L.length){if(G.seen.length>=MOM.length-2)G.seen=[];return}const i=L[floor(Math.random()*L.length)],m=MOM[i];G.seen.push(i);card(m.t,m.x,m.c.map(([t,f,r,ok])=>({t,off:ok&&!ok(),s:ok&&!ok()?'Not enough for that today':'',f:()=>{f();G.rep=cl(G.rep,0,100);G.bond=cl(G.bond,0,100);say(r);ui();uiFast()}})))}
/* ==== reached it ==== */
function aimTick(){if(G.aim<0||G.hold||G.cur&&G.cur.on&&G.cur.a.id!=='work')return;const A=AIMS[G.aim];if(!A.st.every(s=>s[2]()))return;if(G.cur)finish(true);G.queue.length=0;const i=G.aim;G.won.push(i);G.aim=-1;G.best=max(G.best,G.today);G.ate=G.ate||i===2?1:0;G.hadDinner=G.ate;dayEnd(A)}
/* ==== what is on her mind today ==== */
/* ==== the notebook ==== */
function ledger(){const l=$('led');if(l.classList.contains('on'))return shutLedger();close_();l.innerHTML='';const row=(a,b,v,s)=>{const r=h('div','rw');r.append(h('span','',a),h('b','',b));if(v!==undefined){const i=h('i'),u=h('u');u.style.transform=`scaleX(${cl(v/100)})`;i.append(u);r.append(i)}if(s)r.append(h('small','',s));return r};
 const X=h('button','x','×');X.setAttribute('aria-label','Close');X.onclick=shutLedger;l.append(X,h('h2','',`Day ${G.day}`));
 if(G.aim>=0)l.append(h('p','',AIMS[G.aim].n));const r=rentIn();l.append(row('Rent and power',(RENT+G.debt).toLocaleString('en-US')+' '+CUR,undefined,r===0?'Paid this morning':r===1?'Due tomorrow':`Due in ${r} days`),...STOCK(row));
 const sg=h('div','seg');['Cheap','Fair','Dear'].forEach((t,i)=>{const b=h('button',G.tag===i?'on':'',t);b.onclick=()=>{G.tag=i;snd('tick');shutLedger();ledger()};sg.append(b)});l.append(h('h3','',Z.priceT),sg);
 l.append(h('h3','','What the world does to your prices'));const P=PXN;for(const[n,k]of P){const v=round((G.px[k]-1)*100);const w=row(n,v===0?'as usual':(v>0?'+':'−')+abs(v)+'%');if(v)w.classList.add((k==='tour'||k==='words'?v<0:v>0)?'bad':'ok');l.append(w)}
 for(const e of G.ev){const b=h('button','src');b.append(h('span','',EV[e.i].n),h('small','','See where'));b.onclick=()=>{shutLedger();seeEvent(e.i)};l.append(b)}
 l.append(h('h3','','People'),row(Z.kin,'',G.bond));REG.forEach((p,i)=>{if(G.fr[i])l.append(row(p.n,'',G.fr[i],G.fr[i]>=100?'Friend':p.j))});
 l.append(h('h3','',Z.canT));for(const[n,k]of SKN)l.append(row(n,'',G.sk[k]));l.append(row('Known on the lane','',G.rep));l.classList.add('on');l.scrollTop=0}
const shutLedger=()=>$('led').classList.remove('on');
/* ==== rise up and see where it comes from ==== */
let seeN=0,yaw0=null,SEE=-1;function seeEvent(i){const e=EV[i],a=toW(ecef(rad(e.la),rad(e.lo))),b=toW(ecef(LAT0,LON0)),an=a.angleTo(b),m=a.clone().add(b).normalize(),v=V().addScaledVector(E0,m.x).addScaledVector(U0,m.y).addScaledVector(N0,-m.z);CT.la=cl(asin(v.y),-1,1);CT.lo=lonNear(atan2(v.z,v.x));CT.d=cl(an*RE*2.4,3.2e6,2.0e7)*(innerWidth<innerHeight?1.7:1);if(yaw0===null)yaw0=CT.yaw;CT.yaw=round(C.yaw/(2*PI))*2*PI;SEE=i;G.follow=0;close_();snd('tick')}
const SVG=(t,a={})=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);return e};const ARC=[];
function arcTick(){const b=$('arcs'),on=G.mode==='live'&&C.d>1.6e6;b.style.display=on?'':'none';if(!on)return;const key=G.ev.map(e=>e.i).join();if(b.dataset.k!==key){b.dataset.k=key;b.querySelectorAll('div').forEach(x=>x.remove());const s=b.querySelector('svg');s.innerHTML='';ARC.length=0;for(const e of G.ev){const E=EV[e.i],p=SVG('path',{class:'arc'}),q=SVG('path',{class:'arc hd'}),d=h('div','evt');d.dataset.i=e.i;d.append(h('b','',E.n),h('span','',E.t));s.append(q,p);b.append(d);ARC.push({p,q,d,a:toW(ecef(rad(E.la),rad(E.lo))),z:toW(ecef(LAT0,LON0))})}}
 const cc=CP.clone().sub(EARTH),R2=RE*RE*.995;for(const A of ARC){const an=A.a.angleTo(A.z);let s='',pen=0;for(let i=0;i<=48;i++){const u=i/48,k=sin(an)||1;_w.copy(A.a).multiplyScalar(sin((1-u)*an)/k).addScaledVector(A.z,sin(u*an)/k).multiplyScalar(RE*(1+sin(u*PI)*an*.10));const dx=_w.clone().sub(cc),L=dx.length();dx.divideScalar(L);const t=-cc.dot(dx),m=cc.lengthSq()-t*t,hid=m<R2&&t>0&&t-sqrt(R2-m)<L-RE*.004;_w.add(EARTH).project(cam);const x=(_w.x*.5+.5)*innerWidth,y=(-_w.y*.5+.5)*innerHeight;if(i===0){A.d.style.transform=`translate(${cl(x,-4,innerWidth-A.d.offsetWidth-20)}px,${cl(y,60,innerHeight-190)}px)`;A.d.classList.toggle('hid',hid)}if(hid){pen=0;continue}s+=(pen?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);pen=1}A.p.setAttribute('d',s);A.q.setAttribute('d',s)}
 const B=[];for(const A of [...ARC].sort((a,b)=>(+b.d.dataset.i===SEE)-(+a.d.dataset.i===SEE))){A.d.classList.toggle('foc',+A.d.dataset.i===SEE);if(A.d.classList.contains('hid'))continue;A.d.style.marginTop='12px';let r=A.d.getBoundingClientRect(),dy=0;for(let n=0;n<4;n++){const o=B.find(q=>r.left<q.r&&r.right>q.l&&r.top+dy<q.b&&r.bottom+dy>q.t);if(!o)break;dy=o.b-r.top+6}if(dy)A.d.style.marginTop=12+dy+'px';B.push({l:r.left,r:r.right,t:r.top+dy,b:r.bottom+dy})}}
/* ==== rain ==== */
const _dust=new T.Color(.95,.66,.36);let RAIN,rainK=0;function buildRain(){const n=PHONE?1100:2600,p=new Float32Array(n*6),e=new Float32Array(n*2),r=rng(5);for(let i=0;i<n;i++){const x=r(),y=r(),z=r();p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,1));
 RAIN=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,k:{value:0},c:{value:V()},s:{value:20},hm:{value:new T.Matrix4()},on:{value:0}},vertexShader:`attribute float e;uniform float t,s,k,on;uniform vec3 c;uniform mat4 hm;varying float a;void main(){vec3 q=position;q.y=fract(q.y-t*(13.+q.x*4.)/(s*.8));vec3 w=vec3((fract(q.x-c.x/s)-.5)*s+c.x,q.y*s*.8,(fract(q.z-c.z/s)-.5)*s+c.z);${Z.cai?'w.y=q.y*s*.5;w.x=(fract(q.x+t*(.35+q.z*.5)-c.x/s)-.5)*s+c.x;w.x+=e*(.35+s*.012);w.y+=sin(t*2.+q.z*40.)*.2;':'w.y+=e*(.28+s*.006);w.x+=e*.03;'}vec3 l=(hm*vec4(w,1.)).xyz;float in_=step(abs(l.x),3.2)*step(l.z,.3)*step(-16.8,l.z);a=k*(1.-in_*on)*(1.-on*step(4.5,w.y))*(e*.6+.25);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`varying float a;void main(){gl_FragColor=vec4(${Z.cai?'.86,.70,.48,a*.42':'.80,.87,.93,a*.5'});}`}));RAIN.frustumCulled=false;RAIN.renderOrder=4;RAIN.visible=false;SC.add(RAIN);HOME.updateMatrixWorld();RAIN.material.uniforms.hm.value.copy(HOME.matrixWorld).invert()}
function rainTick(dt){const w=G.rain&&G.mode==='live'?sm(G.rain[0],G.rain[0]+12,G.min)*sm(G.rain[0]+G.rain[1],G.rain[0]+G.rain[1]-14,G.min):0;rainK=mix(rainK,w,1-exp(-dt*2));if(rainK<.002)rainK=0;U.rain.value=rainK*(Z.cai?.45:1);RAIN.visible=rainK>.02&&C.d<260;const u=RAIN.material.uniforms;u.k.value=rainK;u.c.value.copy(TG);u.s.value=max(22,C.d*1.5);u.on.value=VIEW.on?1:0;
 if(w>.5&&!G.wetSaid){G.wetSaid=1;if(G.mode==='live')say(Z.rainSay())}if(w<.01)G.wetSaid=0;if(Z.cai)HEM.color.lerp(_dust,rainK*.75);SUN.intensity*=1-(Z.cai?.62:.8)*rainK;HEM.intensity*=1-.22*rainK}
let shX=1;function shift(dt){const w=innerWidth,h=innerHeight,p=w<h,on=G.mode==='globe'||G.mode==='end'&&C.d>4e6?1:0;shX=mix(shX,on,1-exp(-dt*1.6));if(shX<.002)cam.clearViewOffset();else cam.setViewOffset(w,h,p?0:-w*.17*shX,p?h*.16*shX:0,w,h)}
/* ---- start and keep going ---- */
const size=()=>{RR.setPixelRatio(min(devicePixelRatio,PRX));RR.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=innerWidth<innerHeight?50:38};let PRX=PHONE?1.4:1.75;
const load_=(t,p)=>{$('ldt').textContent=t;$('ldb').style.transform=`scaleX(${p})`;return new Promise(r=>setTimeout(r,16))};
function lookAt(o){Object.assign(C,o);placeCam();light(ms);CITYG.visible=C.d<17000;STREET.visible=C.d<1400;HOME.visible=C.d<9000;cutHome(9);sinkNear(VIEW.on,9);RR.render(SC,cam)}
let last=0,slow=0,fr=0,ft=0;
function frame(n){requestAnimationFrame(frame);const raw=(n-last)/1000;last=n;const dt=min(.05,raw);if(document.hidden)return;U.t.value=n/1000;
 if(G.mode==='globe'){ms=Date.now();keys(dt);if(SPIN)spinTick(dt);if(performance.now()-G.touch>5000&&!G.quiet)CT.lo-=dt*.02;const e=1-exp(-dt*4);C.la=mix(C.la,CT.la,e);C.lo=mix(C.lo,CT.lo,e);C.d=exp(mix(log(C.d),log(CT.d),e));C.pit=basePit(C.d);C.yaw=mix(C.yaw,0,e);popTick()}
 else if(G.mode==='dive'){flyTick(dt)}
 else if(G.mode==='end'){if(up)upTick(dt)}
 if(G.mode==='live'){keys(dt);live(dt);
  if(G.follow&&!OUT&&C.d<60&&me.path.length){const[la,lo]=homeAt();CT.la=la;CT.lo=lo;if(VIEW.floor!==me.fl)setFloor(me.fl)}
  const e=1-exp(-dt*9);C.la=mix(C.la,CT.la,e);C.lo=mix(C.lo,CT.lo,e);C.d=exp(mix(log(C.d),log(CT.d),e));C.yaw=mix(C.yaw,CT.yaw,e);C.h=mix(C.h,CT.h*(C.d<60?1:0),e);C.pit=cl(basePit(C.d)+PT*sm(900,60,C.d),.12,PI/2-.02)}
 VIEW.on=C.d<60&&G.mode!=='globe'&&!OUT;document.body.classList.toggle('far',C.d>=60||!!OUT);
 const S=G.hold?0:G.mode==='live'?G.speed:G.mode==='night'?0:G.mode==='globe'?0:1;
 for(const a of kid?[me,ama,kid,...CUST]:[me,ama,...CUST]){if(a.path.length)a.step(dt*max(S,.0001));else a.update(dt),a.put()}if(CART.visible)seller.update(dt);if(G.mode==='dive'||G.mode==='globe')amaTick();
 HOME.visible=C.d<9000;STREET.visible=C.d<1400;walkTick(dt*max(1,min(S,3)));
 shift(dt);placeCam();light(ms);rainTick(dt);CITYG.visible=C.d<17000;CITYG.scale.y=mix(1,.02,sm(9000,16000,C.d));moveTraffic(dt*max(1,min(S,3)),C.d);sinkNear(VIEW.on,dt);cutHome(dt);HOME.userData.tv.color.setHex(0x111315);if(TVON||ama.pose==='tv')HOME.userData.tv.color.setHSL(.55+.1*sin(n*.0011),.35,.42+.16*sin(n*.0037)*sin(n*.0013));
 cityFrame(dt*S,dt);if(me.o.parent){RING.visible=G.mode==='live'&&C.d<60&&!OUT;if(RING.parent!==me.o.parent)me.o.parent.add(RING);RING.position.copy(me.o.position);RING.position.y+=.03}
 RR.render(SC,cam);pinTick(dt);arcTick();sound(dt);if((ft+=dt)>.2){if(G.mode==='live')uiFast();ft=0}
 if(saT>0&&(saT-=dt)<=0)$('say').classList.remove('on');if(toT>0&&(toT-=dt)<=0)$('toast').classList.remove('on');
 /* slow machine: draw fewer pixels */fr=fr*.97+raw*.03;if(fr>.030&&n-slow>4000&&PRX>.75){PRX*=.85;slow=n;size()}}
(async()=>{$('go').textContent=Z.go;$('goal').firstChild.textContent=Z.goal;$('body').firstChild.textContent=Z.me;$('home').textContent=Z.find;size();const X={},S=window.TX;await load_('Turning the world',.08);await Promise.all([['day',1,{wrap:1}],['nit',0,{wrap:1}],['cld',0,{wrap:1}],['reg',1],['rnit',0],['gulf',1],['mid',1],['midm',0]].map(async([k,s,o])=>X[k]=await tex(S[k],s,o)));
 await unpack(S.city);window.TX=null;await load_(Z.draw,.25);[X.core,X.corem]=paintMap(8600,PHONE?2048:4096,X.mid.image,0);await load_(Z.draw,.42);[X.near,X.nearm]=paintMap(Z.near,PHONE?2048:4096,X.mid.image,1);buildGround(X);await load_('Raising the buildings',.55);await buildCity(p=>load_('Raising the buildings',.55+p*.2));decks();trees();traffic();cityBuild();
 await load_('Furnishing one house',.8);buildHome();bowls();buildMach();buildRain();buildStreet();things();me=new Actor(ME,'r2',Z.me);me.x=-2.15;me.z=-5.72;me.off=1;me.pose='lie';me.dir=0;me.put();ama=new Actor(KIN,'gr',Z.kin);ama.x=-2.3;ama.z=-14.62;ama.off=1;ama.pose='lie';ama.put();cityPeople();await load_('Waking everyone',.84);walkers();walkTick(0);{const fc=[];VIEW.on=true;INDOOR=true;ms=DAY0+Z.noon*36e5;Object.assign(C,{d:15});placeCam();light(ms);const hid=[];SC.traverse(o=>{if(!o.visible&&o!==SC){hid.push(o);o.visible=true}if(o.isMesh&&o.frustumCulled){fc.push(o);o.frustumCulled=false}});LIT.forEach(l=>l.intensity=1);let n=0;const pr=RR.compileAsync(SC,cam);LIT.forEach(l=>l.visible=false);const p2=RR.compileAsync(SC,cam);await Promise.race([Promise.all([pr,p2]),new Promise(r=>setTimeout(r,15000))]);RR.render(SC,cam);LIT.forEach(l=>l.visible=true);await load_('Waking everyone',.9);RR.render(SC,cam);hid.forEach(o=>o.visible=false);fc.forEach(o=>o.frustumCulled=true)}
 const t0=performance.now();VIEW.on=true;VIEW.floor=0;INDOOR=true;for(const o of CUST.concat(POOL))o.o.visible=true;const[la,lo]=homeAt();lookAt({la,lo,d:15,yaw:YAW,pit:.73,h:.9});VIEW.floor=2;lookAt({d:16});for(const o of POOL)o.o.visible=false;VIEW.on=false;INDOOR=false;await load_('Waking everyone',.94);lookAt({d:400,h:0,pit:.8});lookAt({d:3000,pit:1});lookAt({d:12000,pit:1.2});VIEW.on=false;
 {const mu=sunDir(Date.now()).y;C.la=CT.la=rad(9);C.lo=CT.lo=LON0+(mu<.2?(new Date().getUTCHours()<18&&new Date().getUTCHours()>9?-.75:.75):.2)}CT.d=C.d=innerWidth<innerHeight?4.2e7:2.35e7;C.yaw=0;C.pit=basePit(C.d);G.touch=performance.now();
 for(const[k,n]of NEEDS){const e=h('div');e.append(h('span','',n),(()=>{const b=h('i');b.append(h('u'));return b})());$('needs').append(e)}pins();input();addEventListener('resize',size);
 $('go').onclick=dive;$('born').onclick=born;$('mute').onclick=()=>{audio();muted=!muted;$('mute').textContent=muted?'Sound off':'Sound on'};document.querySelectorAll('#speed button').forEach(b=>b.onclick=()=>speed(+b.dataset.s));document.querySelectorAll('#floors button').forEach(b=>b.onclick=()=>{setFloor(+b.dataset.f);G.follow=0});$('home').onclick=goHome;$('up').onclick=()=>{CT.d=min(CT.d*9,2.6e7);close_()};$('again').onclick=()=>{$('end').classList.remove('on');up=null;G.mode='globe';G.fromEnd=1;dive()};$('led_').onclick=ledger;$('top').onclick=()=>{if(G.mode==='live'&&G.ev.length)seeEvent(G.ev[(G.ev.length-1+seeN++)%G.ev.length].i)};{const bg=$('go').textContent;if(restore()){G.back=1;$('go').textContent=`Go back down, day ${G.day}`;const f=$('fresh');f.hidden=false;f.onclick=()=>{if(f.dataset.s){try{localStorage.removeItem(SK)}catch{}location.reload()}else{f.dataset.s=1;f.textContent=`Erase day ${G.day}? Press again`}}}}addEventListener('pagehide',()=>{if(G.mode==='live')save()});RR.domElement.addEventListener('pointerdown',()=>G.touch=performance.now());setFloor(2);
 await load_('',1);document.body.className='globe';{let g=null;try{g=JSON.parse(sessionStorage.getItem('e8-go'));sessionStorage.removeItem('e8-go')}catch{}if(g&&g.id===Z.id){C.la=CT.la=g.la;C.lo=CT.lo=g.lo;C.d=CT.d=g.d;addEventListener('pointerdown',()=>AC&&AC.resume(),{once:true});dive()}}last=performance.now();requestAnimationFrame(frame);if(location.hash==='#dev')window.D$={Z,get kid(){return kid},born,goCity,C,CT,G,U,RR,SC,cam,VIEW,OBJ,CUST,POOL,WALK,PEOPLE,me,ama,scr,order,finish,click,dive,start,setFloor,live,speed,begin,things,TASKS,tasks,EV,AIMS,AMAACT,REG,MOM,card,moment,chooseAim,ledger,seeEvent,nightfall,newDay,morning,save,headline,LIT,U_:U,get MACH(){return MACH},get rainK(){return rainK},focus:focusOn,get fly(){return fly},skip(){if(fly)fly.t=fly.T},fromH,llOf,ND,Actor,CART,get up(){return up}};window.__boot=1})();
