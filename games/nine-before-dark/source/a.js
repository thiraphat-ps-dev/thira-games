import * as T from 'three';
const TM=[['a',performance.now()]],tm=n=>TM.push([n,performance.now()|0]);const V3=T.Vector3,V2=T.Vector2,PI=Math.PI,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
let sd=11;const rn=()=>{sd=sd*16807%2147483647;return sd/2147483647},rr=(a,b)=>a+(b-a)*rn();
const TOUCH=matchMedia('(pointer:coarse)').matches,LOW=TOUCH;
const RR=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});RR.extensions.get('KHR_parallel_shader_compile');RR.debug.checkShaderErrors=location.hash==='#dev';RR.autoClear=false;RR.toneMapping=T.NoToneMapping;RR.outputColorSpace=T.LinearSRGBColorSpace;RR.setPixelRatio(1);
const CV=RR.domElement;CV.id='c';document.body.prepend(CV);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.12,9000);
/* sun sits low, behind the player and to the left */
const L=new V3(-.55,.262,.80).normalize();
/* tiling noise, four channels */
const NZ=256,nzD=new Float32Array(NZ*NZ*4);
{const lat=(n)=>{const a=new Float32Array(n*n);for(let i=0;i<n*n;i++)a[i]=rn();return a};
for(let c=0;c<4;c++){const oc=[[8,.5],[16,.25],[32,.13],[64,.07],[128,.05]].slice(c===1?1:0,c===2?2:5).map(([n,a])=>[n,a,lat(n)]),tot=oc.reduce((s,o)=>s+o[1],0);
for(let y=0;y<NZ;y++)for(let x=0;x<NZ;x++){let v=0;for(const[n,a,l]of oc){const fx=x/NZ*n,fy=y/NZ*n,ix=fx|0,iy=fy|0,u=fx-ix,w=fy-iy,uu=u*u*(3-2*u),ww=w*w*(3-2*w),X=(ix+1)%n,Y=(iy+1)%n;v+=a*mix(mix(l[iy*n+ix],l[iy*n+X],uu),mix(l[Y*n+ix],l[Y*n+X],uu),ww)}nzD[(y*NZ+x)*4+c]=cl((v/tot-.5)*1.55+.5)}}}
const hf=(a)=>{const o=new Uint16Array(a.length);for(let i=0;i<a.length;i++)o[i]=T.DataUtils.toHalfFloat(a[i]);return o};
const dtex=(d,w,h,o={})=>{const t=new T.DataTexture(d,w,h,o.f||T.RGBAFormat,o.t||T.HalfFloatType);t.minFilter=o.mip?T.LinearMipmapLinearFilter:o.n?T.NearestFilter:T.LinearFilter;t.magFilter=o.n?T.NearestFilter:T.LinearFilter;t.wrapS=t.wrapT=o.r?T.RepeatWrapping:T.ClampToEdgeWrapping;t.generateMipmaps=!!o.mip;t.anisotropy=o.an||1;t.needsUpdate=true;return t};
const tNz=dtex(hf(nzD),NZ,NZ,{r:1,mip:1});
/* same lookup on both sides, so the ball lies in the heather you can see */
const nz=(u,v,c)=>{u=u*NZ-.5;v=v*NZ-.5;const ix=Math.floor(u),iy=Math.floor(v),a=u-ix,b=v-iy,x0=ix&255,x1=(ix+1)&255,y0=(iy&255)<<8,y1=((iy+1)&255)<<8,p=nzD[(y0+x0)*4+c],q=nzD[(y0+x1)*4+c],r=nzD[(y1+x0)*4+c],s=nzD[(y1+x1)*4+c],m=p+(q-p)*a;return m+(r+(s-r)*a-m)*b};
/* drawn turf: thousands of small strokes, seen from above */
const cvT=(n,f,o={})=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d',{willReadFrequently:true}),n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.flipY=false;return t};
const tTurf=cvT(512,(g,n)=>{g.fillStyle='#585858';g.fillRect(0,0,n,n);g.lineCap='round';for(let i=0;i<15000;i++){const x=rn()*n,y=rn()*n,a=rn()*6.28,l=rr(5,17),b=(60+rn()*rn()*195)|0;g.strokeStyle=`rgba(${b},${b},${b},.55)`;g.lineWidth=rr(.8,2);for(const[ox,oy]of[[0,0],[x<20?n:x>n-20?-n:0,0],[0,y<20?n:y>n-20?-n:0]]){if((ox||oy)===0&&ox+oy===0&&(ox!==0||oy!==0))continue;g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+Math.cos(a)*l*.5,y+oy+Math.sin(a)*l*.5,x+ox+Math.cos(a+.5)*l,y+oy+Math.sin(a+.5)*l);g.stroke()}}});
/* leaf spray for bushes and trees */
const tLeaf=cvT(128,(g,n)=>{g.clearRect(0,0,n,n);for(let i=0;i<46;i++){const a=rn()*6.28,r=Math.sqrt(rn())*n*.36,x=n/2+Math.cos(a)*r,y=n/2+Math.sin(a)*r,b=(120+rn()*135)|0;g.save();g.translate(x,y);g.rotate(a+rr(-.7,.7));g.fillStyle=`rgb(${b},${b},${b})`;g.beginPath();g.ellipse(0,0,rr(8,14),rr(3,5),0,0,7);g.fill();g.restore()}});
/* long grass from above: tussocks, each blade running out from the crown */
const tRgh=cvT(1024,(g,n)=>{g.fillStyle='#2e2e2e';g.fillRect(0,0,n,n);g.lineCap='round';const N=LOW?900:1500;for(let i=0;i<N;i++){const x=rn()*n,y=rn()*n,R=rr(16,38),s=[];for(let k=0;k<26;k++){const a=rn()*6.283,l=R*rr(.45,1.1),b=(50+rn()*70)|0,e=(105+rn()*rn()*150)|0,c=rr(-.6,.6);s.push([a,l,b,e,c,rr(1,2.3)])}for(const ox of[0,x<44?n:x>n-44?-n:null])for(const oy of[0,y<44?n:y>n-44?-n:null]){if(ox===null||oy===null)continue;const X=x+ox,Y=y+oy;let q=g.createRadialGradient(X,Y,0,X,Y,R);q.addColorStop(0,'rgba(12,12,12,.75)');q.addColorStop(1,'rgba(12,12,12,0)');g.fillStyle=q;g.fillRect(X-R,Y-R,2*R,2*R);for(const[a,l,b,e,c,w]of s){const mx=X+Math.cos(a)*l*.5,my=Y+Math.sin(a)*l*.5,ex=X+Math.cos(a+c)*l,ey=Y+Math.sin(a+c)*l;g.lineWidth=w;g.strokeStyle=`rgb(${b},${b},${b})`;g.beginPath();g.moveTo(X+Math.cos(a)*l*.15,Y+Math.sin(a)*l*.15);g.lineTo(mx,my);g.stroke();g.strokeStyle=`rgb(${e},${e},${e})`;g.lineWidth=w*.8;g.beginPath();g.moveTo(mx,my);g.lineTo(ex,ey);g.stroke()}}}});
/* tufts from the side: plain, tall with seed heads, short and dense, with flowers. red minus blue marks a petal */
const tTft=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.lineCap='round';for(let v=0;v<4;v++){g.save();g.beginPath();g.rect(v*256+2,0,252,256);g.clip();const n=[74,58,96,62][v];for(let i=0;i<n;i++){const x0=v*256+128+rr(-1,1)*rr(10,74),sp=(x0-v*256-128)/74,l=[rr(110,225),rr(120,238),rr(80,170),rr(80,190)][v],x1=x0+sp*46+rr(-34,34),b=(70+185*Math.pow(i/n,.8)*rr(.7,1))|0,w=rr(2.2,4.6);const G=g.createLinearGradient(0,256,0,256-l);const d=(b*.38)|0;G.addColorStop(0,`rgb(${d},${d},${d})`);G.addColorStop(1,`rgb(${b},${b},${b})`);g.fillStyle=G;const mx=x0+(x1-x0)*.25,my=256-l*.55;g.beginPath();g.moveTo(x0-w,258);g.quadraticCurveTo(mx-w*.7,my,x1,256-l);g.quadraticCurveTo(mx+w*.7,my,x0+w,258);g.fill();if(v===1&&i%2){g.fillStyle=G;g.beginPath();g.ellipse(x1,256-l+9,2.2,12,(x1-x0)*.006,0,7);g.fill()}if(v===3&&i%6===0){g.fillStyle='rgb(255,235,60)';for(let k=0;k<5;k++){g.beginPath();g.ellipse(x1+Math.cos(k*1.256)*5,256-l+Math.sin(k*1.256)*4,5,4,k*1.256,0,7);g.fill()}}}g.restore()}const t=new T.CanvasTexture(c);t.flipY=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;return t})();
const U={tRgh:{value:tRgh},tTft:{value:tTft},t:{value:0},L:{value:L},tH:{value:null},tN:{value:null},tM:{value:null},tNz:{value:tNz},tTurf:{value:tTurf},tLeaf:{value:tLeaf},sky:{value:null},s0:{value:null},s1:{value:null},m0:{value:new T.Matrix4()},m1:{value:new T.Matrix4()},foc:{value:new V3()},wind:{value:new V2(1,0)},gust:{value:1},eye:{value:new V3()},pin:{value:new V3()},ball:{value:new V3()},slo:{value:0},sunC:{value:new V3(6.6,4,1.75)},ambC:{value:new V3(.42,.46,.84)},gndC:{value:new V3(.3,.27,.2)},tint:{value:new V3(1,1,1)},lp:{value:[0,1,2,3,4,5].map(()=>new T.Vector4())},lampK:{value:0},bowK:{value:.2},hth:{value:0},lowA:{value:.1},beach:{value:0},starK:{value:0}};
const X0=-220,Z0=-565,CS=.5,GX=801,GZ=1251;
const COM=`
uniform sampler2D tRgh,tTft,tNz,tTurf,tLeaf,sky,tN,tM;uniform highp sampler2D tH;uniform highp sampler2DShadow s0,s1;uniform mat4 m0,m1;uniform vec3 L,foc,eye,pin,ball;uniform float t,gust,slo;uniform vec2 wind;
uniform vec3 sunC,ambC,gndC,tint;uniform vec4 lp[6];uniform float lampK,bowK,hth,lowA,beach,starK;
#define SUN sunC
#define AMB ambC
#define GND gndC
#define sat(x) clamp(x,0.,1.)
vec2 guv(vec2 p){return (p-vec2(${X0}.,${Z0}.))/${CS}+.5;}
bool inG(vec2 p){return p.x>${X0}.&&p.x<${X0+400}.&&p.y>${Z0}.&&p.y<${Z0+625}.;}
float gh(vec2 p){vec2 q=clamp((p-vec2(${X0}.,${Z0}.))/${CS},vec2(0),vec2(${GX-1.001},${GZ-1.001}));ivec2 i=ivec2(q);vec2 f=q-vec2(i);float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r,c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
vec4 gn(vec2 p){return textureLod(tN,guv(p)/vec2(${GX}.,${GZ}.),0.);}
vec4 gm(vec2 p){return inG(p)?textureLod(tM,guv(p)/vec2(${GX}.,${GZ}.),0.):vec4(40.,99.,60.,40.);}
vec4 nzl(vec2 p){return textureLod(tNz,p,0.);}
float heath(vec2 p,vec4 m){float n=nzl(p/190.).r*.62+nzl(p/61.+.3).g*.38;return smoothstep(.52+hth,.62+hth,n)*smoothstep(5.,11.,m.x)*smoothstep(5.,9.,m.y)*smoothstep(2.,6.,m.w);}
vec2 eq(vec3 d){return vec2(atan(d.x,-d.z)/6.2831853+.5,pow(asin(clamp(d.y,0.,1.))/1.5707963,.6666667));}
vec3 skyL(vec3 d,float l){return textureLod(sky,eq(d),l).rgb;}
vec3 roughC(vec4 a,vec4 b,float ao){vec3 c=mix(vec3(.082,.100,.033),vec3(.262,.182,.074),smoothstep(.30,.70,a.r*.5+b.r*.5+(ao-1.)*.9));c=mix(c,vec3(.165,.080,.034),smoothstep(.56,.74,a.b*.6+b.b*.4)*.6);return mix(c,vec3(.066,.090,.028),smoothstep(.55,.8,b.g)*.5)*tint;}
/* light and shade drifting over the land; the player and the green stay in the sun */
float cloudSh(vec2 p){float n=nzl(p/620.+vec2(t*.0021,t*.0012)).r;float k=smoothstep(.40,.60,n);float near=max(1.-smoothstep(18.,75.,distance(p,foc.xz)),1.-smoothstep(16.,60.,distance(p,pin.xz)));return mix(mix(.16,1.,k),1.,near);}
const vec2 PS[8]=vec2[8](vec2(-.33,.73),vec2(.72,.41),vec2(-.81,-.12),vec2(.18,-.24),vec2(.55,-.78),vec2(-.42,-.71),vec2(.05,.22),vec2(.93,-.21));
float shT(sampler2DShadow s,mat4 m,vec3 p,float r,float b){vec4 q=m*vec4(p,1.);vec3 c=q.xyz*.5+.5;if(c.x<=.004||c.y<=.004||c.x>=.996||c.y>=.996||c.z>=1.)return 1.;float a=0.;for(int i=0;i<8;i++)a+=texture(s,vec3(c.xy+PS[i]*r,c.z-b));return a/8.;}
float shade(vec3 p,vec3 n){return shT(s0,m0,p+n*.012,.00062,.0006)*shT(s1,m1,p+n*.25,.0006,.0016);}
vec3 bow(vec3 d){float a=degrees(acos(clamp(dot(d,-L),-1.,1.)));float x=(a-40.3)/2.1;vec3 c=vec3(exp(-pow((x-.92)*2.7,2.)),exp(-pow((x-.52)*2.9,2.)),exp(-pow((x-.12)*2.9,2.)));float x2=(a-51.)/3.2;vec3 c2=vec3(exp(-pow((x2-.1)*2.6,2.)),exp(-pow((x2-.5)*2.6,2.)),exp(-pow((x2-.95)*2.6,2.)));return (c+c2*.22+vec3(.10)*smoothstep(1.,-1.,x)*step(a,42.))*smoothstep(-.03,.05,d.y+.04);}
vec3 fog(vec3 c,vec3 p){vec3 v=p-eye;float d=length(v);v/=d;float f=1.-exp(-pow(d*.00078,1.15));vec3 h=normalize(vec3(v.x,.035,v.z));vec3 s=skyL(h,5.);return mix(c,s*.95+bow(v)*bowK*.5,f);}
vec3 lamps(vec3 alb,vec3 n,vec3 p){vec3 c=vec3(0);if(lampK<.01)return c;for(int i=0;i<6;i++){if(lp[i].w<=0.)continue;vec3 d=lp[i].xyz-p;float r=dot(d,d);c+=vec3(1.,.50,.17)*lp[i].w*(dot(n,d/sqrt(r))*.6+.4)*step(-.66,dot(n,d/sqrt(r)))/(r+.25);}return alb*c*lampK;}
vec3 lit0(vec3 alb,vec3 n,float dif,float sh,float ao,vec3 p){vec3 a=mix(GND,AMB,n.y*.5+.5)+sunC*vec3(.076,.065,.058)*sat(dot(n,normalize(vec3(L.x,.05,L.z))))*.5;return alb*(SUN*dif*sh+a*ao)+lamps(alb,n,p);}
#define lit(a,n,d,s,o) lit0(a,n,d,s,o,wp)
`;
const mats=[];
function MAT(o){const m=new T.ShaderMaterial({uniforms:{...U,...(o.u||{})},vertexShader:'precision highp float;precision highp sampler2DShadow;\n'+COM+o.vs,fragmentShader:'precision highp float;precision highp sampler2DShadow;\n'+COM+o.fs,side:o.side??T.FrontSide,transparent:!!o.tr,depthWrite:o.dw??true,defines:o.def||{}});if(o.a2c)m.alphaToCoverage=true;mats.push(m);return m}
const DEPF='void main(){gl_FragColor=vec4(1.);}';
