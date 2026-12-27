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
const U={sun:{value:V(0,1,0)},cam:{value:V()},alt:{value:1},t:{value:0},night:{value:0},sunC:{value:new T.Color()},skyC:{value:new T.Color()},dist:{value:1},expo:{value:1},lamp:{value:0},rain:{value:0},rb:{value:new T.Vector4()},rs:{value:new T.Vector4()}};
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
