/* ---- sky: a storm that has just gone through, marched once into a map ---- */
const qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),qm=new T.Mesh(new T.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
const VQ='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const QM=(fs,un={},o={})=>new T.ShaderMaterial({vertexShader:VQ,fragmentShader:'precision highp float;varying vec2 u;'+fs,uniforms:un,depthTest:false,depthWrite:false,...o});
const RT=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o});
const blit=(m,rt,clear)=>{qm.material=m;RR.setRenderTarget(rt);if(clear)RR.clear();RR.render(qs,qc)};
const SW=LOW?3072:4096,SH=SW/4,skyRTs=[0,1].map(()=>RT(SW,SH,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping}));let skyI=0;
const skyM=QM(`uniform vec3 L,pz,pma,pms,pha,phs,pcs,pcl,pch;uniform vec2 so;uniform float day;uniform sampler2D nz;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.03+3.1)*.26+vn(p*4.1+7.7)*.14+vn(p*8.3+1.3)*.10;}
/* distances in km */
float den(vec3 p,bool fine){float cv=textureLod(nz,(p.xz+(fine?vec2(vn(p*.9+9.),vn(p*.9+31.))-.5+(vec2(vn(p*2.3+5.),vn(p*2.3+17.))-.5)*.5:vec2(0))*4.6)/62.+so,0.).r;vec2 a=normalize(p.xz);float st=smoothstep(.15,.95,dot(a,-normalize(L.xz)));float far=length(p.xz);
 float top=mix(1.9,5.6,smoothstep(.38,.8,cv)*st)+.5;float base=.95+.25*st;float hh=(p.y-base)/(top-base);if(hh<0.||hh>1.)return 0.;
 float cov=smoothstep(mix(.60,.36,st),mix(.80,.60,st),cv+.10*st-hh*.07)*smoothstep(5.,12.,far);if(cov<=0.)return 0.;
 float pr=smoothstep(0.,.07,hh)*(1.-smoothstep(.35,1.,hh)*.92);float n=fine?fb(p*1.05)*.94+vn(p*17.)*.07:vn(p*1.05)*.5+vn(p*2.13+3.1)*.26+.12;
 return sat1((cov*pr*1.18-(1.-n)*.92+.10)*1.9);}
vec3 base(vec3 d){float y=max(d.y,0.),s=dot(normalize(d.xz),normalize(L.xz))*.5+.5;vec3 z=pz,m=mix(pma,pms,s),h=mix(pha,phs,smoothstep(.35,1.,s));vec3 c=mix(m,z,smoothstep(.12,.75,y));c=mix(h,c,smoothstep(0.,.26,y));
 float g=max(dot(d,L),0.);c+=phs*(vec3(1.28,1.2,1.)*pow(g,14.)*.6+vec3(2.4,2.6,2.8)*pow(g,220.))+pcs*22.*smoothstep(.99985,.99993,dot(d,L));return c;}
void main(){float az=(u.x-.5)*6.2831853,el=pow(u.y,1.5)*1.5707963;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));vec3 dd=normalize(vec3(d.x,max(d.y,.012),d.z));vec3 bg=base(dd);
 vec3 col=vec3(0);float tr=1.;float t0=1./max(dd.y,.012);t0=max(3.,min(t0,16.));float t1=min(6.4/max(dd.y,.03),46.);
 if(t1>t0){float N=${LOW?130:250}.,s=(t1-t0)/N;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float mu=dot(dd,L);
 for(float i=0.;i<N;i++){float tt=t0+(i+j)*s;vec3 p=dd*tt;float q=den(p,true);if(q>.004){float o=0.;float ls=.22;vec3 lp=p;for(int k=0;k<6;k++){lp+=L*ls;o+=den(lp,false)*ls;ls*=1.55;}
  float be=exp(-o*2.6)*.86+exp(-o*.45)*.17;float pow2=1.-exp(-q*7.);float hh=sat1((p.y-.9)/4.);
  vec3 c=pcs*be*.74*mix(.6,1.,pow2)*(1.+1.6*pow(max(mu,0.),6.));c+=mix(pcl,pch,hh);
  float ex=exp(-q*s*4.2);vec3 hz=mix(c,bg,1.-exp(-tt*.021));col+=tr*(1.-ex)*hz;tr*=ex;if(tr<.012)break;}}}
 vec3 o=col+bg*tr;
 /* rain still falling under the bank */
 float r1=textureLod(nz,vec2(az*.55+.1,.3),0.).r,r2=textureLod(nz,vec2(az*3.6+el*1.3,.7+el*.2),0.).g;float ba=smoothstep(.1,.8,dot(normalize(dd.xz),-normalize(L.xz)));float rain=ba*smoothstep(.40,.62,r1)*smoothstep(.17,.05,dd.y)*(.55+.45*r2);
 o=mix(o,pcl*1.62,rain*.80*day);
 o=mix(o,o*.55+pcl*.9,smoothstep(0.,-.25,d.y));gl_FragColor=vec4(o,1.);}`.replace('float h1','float sat1(float x){return clamp(x,0.,1.);}\nfloat h1'),{L:{value:new V3()},nz:{value:tNz},so:{value:new V2()},day:{value:1},pz:{value:new V3()},pma:{value:new V3()},pms:{value:new V3()},pha:{value:new V3()},phs:{value:new V3()},pcs:{value:new V3()},pcl:{value:new V3()},pch:{value:new V3()}});
const SKN=60;
/* the next sky is drawn into the spare map, a strip at a time */
function* skyJob(o,e){const u=skyM.uniforms;for(const[k,p]of[['pz','z'],['pma','ma'],['pms','ms'],['pha','ha'],['phs','hs'],['pcs','cs'],['pcl','cl'],['pch','ch']])u[k].value.set(...pal(p,e));sunDir(o,e,u.L.value);u.so.value.set(...o.seed);u.day.value=sm(2,9,e);const rt=skyRTs[1-skyI];
 for(let r=0;r<SKN;r++){const y0=Math.floor(r*SH/SKN),y1=Math.floor((r+1)*SH/SKN);rt.texture.generateMipmaps=r===SKN-1;rt.scissorTest=true;rt.scissor.set(0,y0,SW,y1-y0);blit(skyM,rt);yield 1}rt.scissorTest=false}
{const g=new T.SphereGeometry(8000,32,16);const m=new T.Mesh(g,MAT({vs:`varying vec3 d;void main(){d=position;vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=q.xyww;}`,fs:`varying vec3 d;void main(){vec3 v=normalize(d);vec2 e2=eq(v),tx=vec2(.85/float(SKW),.85/float(SKH));vec3 c=(textureLod(sky,e2+tx,0.).rgb+textureLod(sky,e2-tx,0.).rgb+textureLod(sky,e2+vec2(tx.x,-tx.y),0.).rgb+textureLod(sky,e2+vec2(-tx.x,tx.y),0.).rgb)*.25;if(starK>.01&&v.y>0.){vec3 q=v*170.;vec3 id=floor(q+.5);float r=fract(sin(dot(id,vec3(12.99,78.23,37.72)))*43758.5);float s=smoothstep(.22,.0,length(q-id))*step(.986,r);c+=vec3(.9,.95,1.)*s*starK*(.35+.65*fract(r*91.))*1.1*smoothstep(.32,.06,dot(c,vec3(.4)))*smoothstep(.02,.25,v.y)*(.75+.25*sin(t*3.+r*900.));}gl_FragColor=vec4(c+bow(v)*bowK,1.);}`,side:T.BackSide,def:{SKW:SW,SKH:SH},dw:false}));m.frustumCulled=false;m.renderOrder=5;scene.add(m)}
/* ---- grass: three patches of blades that travel with the camera ---- */
const NOISEV=`float sdTee(vec2 p){return 1.-step(11.,length(p));}

/* height, stiffness and colour of what grows here */
void grow(vec2 p,out float h,out float ty,out vec3 a,out vec3 b,out float he){vec4 m=gm(p);vec4 a1=nzl(p/170.),b1=nzl(p/37.+.37);he=heath(p,m);float ro=smoothstep(.0,1.4,m.x-3.),fes=smoothstep(.45,.70,b1.g*.5+a1.r*.5+.02)*smoothstep(4.,15.,m.x);
 h=mix(.045,.17,ro);h=mix(h,.52,fes);h=mix(h,.30,he);ty=ro;
 vec3 st=roughC(a1,b1,inG(p)?gn(p).w:1.);
 a=mix(vec3(.050,.066,.018),st*.78,ro);b=mix(vec3(.125,.150,.036),mix(st*1.25,vec3(.40,.285,.125),fes),ro);a=mix(a,vec3(.034,.032,.015),he);b=mix(b,vec3(.245,.080,.165),he);
 float kill=step(m.w,beach*15.)*beach+(inG(p)?0.:1.)+step(m.z,.12)+step(m.x,.12)+step(m.y,.35)+step(m.w,.6);if(kill>0.)h=0.;}
float windy(vec2 p,float ph){vec2 w=wind;float g=nzl(p/46.-w*t*.075).r;return gust*(.10+.95*smoothstep(.36,.76,g))+gust*.10*sin(t*3.1+ph*6.28+dot(p,vec2(.7,.4)));}
`;
function patch(n,W,seg,o){const g=new T.InstancedBufferGeometry(),pos=[],ix=[];for(let i=0;i<=seg;i++){const y=i/seg;if(i===seg)pos.push(0,1,0);else pos.push(-1,y,0,1,y,0)}for(let i=0;i<seg;i++){const a=i*2;if(i===seg-1)ix.push(a,a+1,a+2);else ix.push(a,a+1,a+2,a+1,a+3,a+2)}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);const d=new Float32Array(n*4);for(let i=0;i<n;i++){d[i*4]=rn();d[i*4+1]=rn();d[i*4+2]=rn();d[i*4+3]=rn()}g.setAttribute('q',new T.InstancedBufferAttribute(d,4));g.instanceCount=n;
 const m=new T.Mesh(g,MAT({side:T.DoubleSide,u:{cen:{value:new V2()}},def:{W:W.toFixed(1),IN:o.inn.toFixed(1),BW:o.bw.toFixed(4),...(o.turf?{TURF:1}:{})},vs:`attribute vec4 q;uniform vec2 cen;varying vec3 wp,col,nn;varying vec2 hs;`+NOISEV+`
void main(){vec2 p=q.xy*W;
 #ifndef TURF
 vec2 tc=floor(p/.30)*.30+vec2(fract(sin(dot(floor(p/.30),vec2(12.9,78.2)))*43758.5),fract(sin(dot(floor(p/.30),vec2(39.3,11.1)))*24634.6))*.30;p=mix(p,tc,.62);
 #endif
 p=cen+mod(p-cen+W*.5,W)-W*.5;float r=distance(p,cen);
 float h,ty,he;vec3 a,b;
 #ifdef TURF
 vec4 m=gm(p);h=0.;ty=0.;he=0.;a=b=vec3(0);if(m.w>1.&&m.z>.1){float gr=step(m.y,0.);if(m.x<0.||gr>.5){h=mix(.030,sdTee(p)>0.?.016:.007,gr)*(.6+.8*q.z);float s1=step(.5,abs(fract(dot(p,vec2(.857,.515))/11.)-.5)*2.),s2=step(.5,abs(fract(dot(p,vec2(-.515,.857))/11.)-.5)*2.);b=mix(vec3(.060,.122,.026),vec3(.125,.192,.040),mix(s1,s2,.5));a=b*.34;if(gr>.5){b=vec3(.105,.185,.042);a=b*.5;}}}
 #else
 grow(p,h,ty,a,b,he);h*=.55+.75*q.z;
 #endif
 h*=1.-smoothstep(W*.36,W*.5,r);h*=smoothstep(IN*.75,IN,r+.001);
 vec4 nm=gn(p);float gy=gh(p);float y=position.y;float D=distance(eye,vec3(p.x,gy,p.y));
 float an=q.w*6.2831;vec2 fd=vec2(cos(an),sin(an));vec2 vd=normalize(p-eye.xz);vec2 sd=normalize(mix(vec2(-fd.y,fd.x),vec2(-vd.y,vd.x),.65));
 float bw=max(BW*(1.+he*1.4),D*.00085)*(1.-y*.72);if(h<=.001)bw=0.;
 float wv=windy(p,q.w);vec2 be=(fd*(.30+.35*q.z)+wind*wv*1.05)*h*y*y;
 /* the ball, the feet and the club press it down */
 float pr=1.-.75*smoothstep(.32,.10,distance(p,ball.xz))*step(distance(eye.xz,ball.xz),30.);
 wp=vec3(p.x,gy-.01,p.y)+vec3(be.x,h*y*(1.-.28*dot(be,be)/(h*h+1e-4))*pr,be.y);wp.xz+=sd*position.x*bw;
 nn=normalize(vec3(nm.x,.9,nm.y)+vec3(fd.x,0.,fd.y)*.45);col=mix(a,b,y*(.55+.6*q.z))*(.78+.44*q.w);if(he>.5)col=mix(col,vec3(.27,.115,.20)*(.6+q.z*.6),step(.6,q.w)*y);
 hs=vec2(y,nm.z*cloudSh(p));gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fs:`varying vec3 wp,col,nn;varying vec2 hs;
void main(){vec3 n=normalize(nn);vec3 v=normalize(eye-wp);float sh=hs.y;if(sh>.01)sh*=shade(vec3(wp.x,mix(gh(wp.xz)+.01,wp.y,.35),wp.z),vec3(0,1,0));
 float dif=sat(dot(n,L)*.55+.42)*mix(.62,1.,hs.x);float tl=pow(sat(dot(-v,L)*.5+.5),3.)*.5*hs.x;gl_FragColor=vec4(fog(lit(col,vec3(0,1,0),dif+tl,sh,mix(.62,1.05,hs.x)),wp),1.);}`}));m.frustumCulled=false;scene.add(m);return m}
const q0=LOW?.38:1;
const grass=[patch(150000*q0|0,12,1,{inn:0,bw:.0026,turf:1}),patch(90000*q0|0,34,3,{inn:0,bw:.0042}),patch(70000*q0|0,110,2,{inn:15,bw:.010})];
const hg=new T.Group();scene.add(hg);
/* whole tufts on one card each: they fill the ground between the blades and carry on to the far hills */
function tufts(n,W,inn,k){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const d=new Float32Array(n*4);for(let i=0;i<n*4;i++)d[i]=rn();g.setAttribute('q',new T.InstancedBufferAttribute(d,4));g.instanceCount=n;
 const m=new T.Mesh(g,MAT({side:T.DoubleSide,a2c:1,u:{cen:{value:new V2()}},def:{W:W.toFixed(1),IN:inn.toFixed(1),K:k.toFixed(2)},vs:`attribute vec4 q;uniform vec2 cen;varying vec3 wp,ca,cb;varying vec4 hs;`+NOISEV+`
void main(){vec2 p=q.xy*W;p=cen+mod(p-cen+W*.5,W)-W*.5;float r=distance(p,cen);float h,ty,he;vec3 a,b;grow(p,h,ty,a,b,he);
 vec4 nm=gn(p);h*=smoothstep(.62,.40,length(nm.xy))*smoothstep(.07,.15,h)*(1.-smoothstep(W*.38,W*.5,r))*smoothstep(IN*.75,IN+.5,r)*(.75+.7*q.z)*mix(1.25,1.,step(.4,h));if(h<.03){gl_Position=vec4(2.,2.,2.,1.);return;}
 float gy=gh(p);vec2 vd=normalize(p-eye.xz);float an=(q.w-.5)*1.3;vec2 sd=vec2(-vd.y,vd.x);sd=sd*cos(an)+vd*sin(an);float w=max(h*.95,.16)*(.8+.5*q.w)*K;
 float vr=h>.42?1.:q.z>.94&&he<.4&&W<200.?3.:q.w>.5?2.:0.;vec2 be=wind*windy(p,q.w)*h*position.y*.8;wp=vec3(p.x,gy-.03,p.y)+vec3(sd.x*position.x*w+be.x,h*position.y*1.08,sd.y*position.x*w+be.y);
 float fl=step(.5,fract(q.z*17.))*2.-1.;hs=vec4((vr+.5+position.x*fl*.488)/4.,position.y,nm.z*cloudSh(p)*shT(s1,m1,vec3(p.x,gy+.45,p.y),.0006,.0016),he);float br=.80+.42*fract(q.w*7.3);ca=a*br;cb=b*br*1.12;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fs:`varying vec3 wp,ca,cb;varying vec4 hs;
void main(){vec4 x=texture2D(tTft,hs.xy);vec2 sz=fwidth(hs.xy)*vec2(1024.,256.);float al=x.a*(1.+max(0.,log2(max(sz.x,sz.y)))*.38);al=smoothstep(.22,.62,al);if(al<.05)discard;x.rgb/=max(x.a,.2);vec3 v=normalize(eye-wp);vec3 c=mix(ca,cb,hs.y*.62+x.b*.2)*(.36+.62*x.b);c=mix(c,vec3(.27,.105,.185)*(.4+.8*x.b),hs.w*smoothstep(.45,.9,hs.y));c=mix(c,vec3(.46,.40,.24),sat((x.r-x.b)*1.6)*(1.-hs.w));
 float dif=(sat(L.y*.55+.42)+pow(sat(dot(-v,L)*.5+.5),3.)*.55*hs.y)*mix(.50,1.,hs.y);gl_FragColor=vec4(fog(lit(c,vec3(0.,1.,0.),dif,hs.z,mix(.45,1.05,hs.y)),wp),al);}`}));m.frustumCulled=false;scene.add(m);return m}
if(!0)grass.push(tufts(9000*q0|0,34,1.2,.95),tufts(26000*q0|0,110,13,1.25),tufts(56000*q0|0,330,46,2.1));
/* ---- gorse and wind-bent pines: sprays of leaves on rounded crowns ---- */
function leafy(list,o){/* list: [x,y,z,r,sx,sy] crowns */
 const n=list.length*o.per,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const P=new Float32Array(n*4),N=new Float32Array(n*4);let k=0;
 for(const c of list)for(let i=0;i<o.per;i++){const u=rn()*2-1,a=rn()*6.283,s=Math.sqrt(1-u*u);let d=new V3(s*Math.cos(a),u,s*Math.sin(a));if(d.y<o.lo)d.y=o.lo*rn();const r=c[3]*(.62+.42*Math.cbrt(rn()));const bump=1+.28*(nz(d.x*.21+c[0]*.13,d.z*.21+d.y*.17+c[2]*.07,1)-.5)*2;
  P.set([c[0]+d.x*r*c[4]*bump,c[1]+d.y*r*c[5]*bump,c[2]+d.z*r*c[4]*bump,rr(.7,1.25)*o.sz*(o.fix?1:c[3])],k*4);N.set([d.x,d.y,d.z,(r/c[3]-.62)/.42*.6+rn()*.4],k*4);k++}
 g.setAttribute('p',new T.InstancedBufferAttribute(P,4));g.setAttribute('nr',new T.InstancedBufferAttribute(N,4));g.instanceCount=n;
 const m=new T.Mesh(g,o.m);m.frustumCulled=false;m.userData.dep=o.dep;m.userData.far=1;hg.add(m);return m}
const leafMat=o=>{const vs=`attribute vec4 p,nr;varying vec3 wp,nn;varying vec2 uv2;varying float k;void main(){vec3 n=normalize(nr.xyz);vec3 q=p.xyz;float w=sin(t*1.7+q.x*.4+q.z*.3)*.5+nzl(q.xz/46.-wind*t*.075).r;q.xz+=wind*w*gust*float(SW)*(.5+n.y*.5);
 #ifdef DEP
 vec3 f=L;
 #else
 vec3 f=normalize(mix(n,normalize(eye-q),.55));
 #endif
 vec3 r=normalize(cross(vec3(.02,1.,.01),f)),up=cross(f,r);float a=fract(k*7.3+p.x*3.7+p.z*5.1)*6.283;vec2 c=vec2(position.x*cos(a)-position.y*sin(a),position.x*sin(a)+position.y*cos(a));wp=q+(r*c.x+up*c.y)*p.w;nn=n;uv2=position.xy*.5+.5;k=nr.w;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
 const def={SW:o.sw.toFixed(3)};const m=MAT({side:T.DoubleSide,a2c:1,def,vs,fs:`varying vec3 wp,nn;varying vec2 uv2;varying float k;void main(){vec4 lf=texture2D(tLeaf,uv2);float al=smoothstep(.25,.6,lf.a);if(al<.06)discard;vec3 n=normalize(nn);vec3 c=mix(${o.c0},${o.c1},k*lf.r);${o.fl?`float fl=step(.60,fract(k*37.7))*smoothstep(.45,.9,k);c=mix(c,vec3(.95,.60,.035)*(.5+.7*lf.r),fl);`:''}
 float sh=cloudSh(wp.xz);sh*=shT(s1,m1,wp+n*${o.bi.toFixed(2)}+L*.6,.0012,.002);float dif=sat(dot(n,L)*.8+.22)*mix(.45,1.1,k);gl_FragColor=vec4(fog(lit(c,n,dif,sh,mix(.30,1.,k)*(.7+.3*n.y)),wp),al);}`});
 const dep=MAT({side:T.DoubleSide,def:{...def,DEP:1},vs,fs:`varying vec3 wp,nn;varying vec2 uv2;varying float k;void main(){if(texture2D(tLeaf,uv2).a<.4)discard;gl_FragColor=vec4(1.);}`});return{...o,m,dep}};
const LG=leafMat({per:LOW?130:210,sz:.20,lo:-.25,sw:.05,c0:'vec3(.018,.034,.010)',c1:'vec3(.095,.128,.036)',fl:1,bi:.35}),LP=leafMat({per:LOW?110:230,sz:.23,lo:-.35,sw:.07,c0:'vec3(.014,.030,.018)',c1:'vec3(.085,.130,.050)',bi:.6});
/* ---- plain lit things: stone, wood, leather ---- */
const LITV=`attribute vec3 color;varying vec3 wp,n,c,op;
#ifdef USE_INSTANCING
attribute vec3 ic;
#endif
void main(){mat4 M=modelMatrix;c=color;
#ifdef USE_INSTANCING
M=M*instanceMatrix;c*=ic;
#endif
op=position;wp=(M*vec4(position,1.)).xyz;n=normalize(mat3(M)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
const LITF=(body='',spec='0.')=>`varying vec3 wp,n,c,op;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 al=c;float ao=1.;float sp=${spec};${body}
float nl=dot(N,L);float sh=cloudSh(wp.xz)*step(0.,nl);if(sh>.01)sh*=shade(wp,N);vec3 v=normalize(eye-wp);vec3 h=normalize(v+L);ao*=.55+.45*smoothstep(0.,.5,wp.y-gh(wp.xz));
vec3 col=lit(al,N,sat(nl),sh,ao);float F=.04+.96*pow(1.-sat(dot(N,v)),5.);col+=sp*(SUN*pow(sat(dot(N,h)),70.)*sh*3.+skyL(reflect(-v,N),4.)*F);gl_FragColor=vec4(fog(col,wp),1.);}`;
const DEPM=MAT({vs:'void main(){mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\nM=M*instanceMatrix;\n#endif\ngl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.);}',fs:DEPF,side:T.DoubleSide});
const stoneF=`float a1=texture2D(tNz,(wp.xy+wp.zz)*.9).r,b1=texture2D(tNz,(wp.zy+wp.xx*.7)*2.7).g;al*=.55+.6*a1+.35*b1;al=mix(al,vec3(.40,.30,.07),smoothstep(.62,.74,texture2D(tNz,(wp.xz+wp.yy)*.23).g)*.55);N=normalize(N+vec3(a1-.5,b1-.5,a1-b1)*.7);`;
const mStone=MAT({vs:LITV,fs:LITF(stoneF),side:T.DoubleSide}),mWood=MAT({vs:LITV,fs:LITF(`al*=.72+.5*texture2D(tNz,vec2(op.y*.3,(op.x+op.z)*3.)).g;`)}),mLea=MAT({vs:LITV,fs:LITF(`al*=.8+.35*texture2D(tNz,op.xy*4.+op.zz).g;`,'.55'),side:T.DoubleSide});
const paint=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const inst=(g,mat,arr,far)=>{const m=new T.InstancedMesh(g,mat,arr.length),c=new Float32Array(arr.length*3);arr.forEach((a,i)=>{m.setMatrixAt(i,a.m);const s=a.s??1;c.set(a.c||[s,s,s],i*3)});g.setAttribute('ic',new T.InstancedBufferAttribute(c,3));m.frustumCulled=false;m.userData.dep=DEPM;if(far)m.userData.far=1;hg.add(m);return m};
const M4=(x,y,z,rx,ry,rz,sx,sy,sz)=>new T.Matrix4().compose(new V3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V3(sx,sy??sx,sz??sx));
/* rounded, knocked-about stones */
const rock=(k,r=.16)=>{const g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new V3().fromBufferAttribute(p,i),s=v.clone().normalize().multiplyScalar(.62);v.lerp(s,.42);const h=1+(nz(v.x*.4+k*.37,v.y*.4+v.z*.31,1)-.5)*r*4;p.setXYZ(i,v.x*h,v.y*h,v.z*h)}g.computeVertexNormals();return paint(g,[.20,.17,.15])};
tm('v');
