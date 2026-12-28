/* ---- the hole being played, as grids ---- */
let hA,nA,mA,nH,FL=null;const J0={};
const tH=dtex(new Float32Array(GX*GZ),GX,GZ,{f:T.RedFormat,t:T.FloatType,n:1}),tN=dtex(new Uint16Array(GX*GZ*4),GX,GZ),tM=dtex(new Uint16Array(GX*GZ*4),GX,GZ);U.tH.value=tH;U.tN.value=tN;U.tM.value=tM;
const hfl=T.DataUtils.toHalfFloat;
/* long soft shadows of the land itself, a few rows at a time */
function* shadeRows(hA,nH,D){const lh=Math.hypot(D.x,D.z),dx=D.x/lh,dz=D.z/lh,sl=D.y/lh;const st=[];for(let q=1.2;q<170;q*=1.14)st.push([dx*q/CS,dz*q/CS,sl*q+.05,1/(q*.055+.12)]);
 for(let j=0;j<GZ;j++){for(let i=0;i<GX;i++){const k=j*GX+i,h=hA[k];let s=1;if(h>-1)for(let t=0;t<st.length;t++){const S0=st[t],a=(i+S0[0]+.5)|0,b=(j+S0[1]+.5)|0;if(a<0||b<0||a>=GX||b>=GZ)break;const v=(h+S0[2]-hA[b*GX+a])*S0[3];if(v<s){s=v;if(s<-1)break}}nH[k*4+2]=hfl(sm(-1,1,s))}if(!(j&3))yield}}
function* bakeHole(o,D){const F=field(o),R={o,F,hA:new Float32Array(GX*GZ),nA:new Float32Array(GX*GZ*4),mA:new Float32Array(GX*GZ*4),nH:new Uint16Array(GX*GZ*4),mH:new Uint16Array(GX*GZ*4)},{hA,nA,mA,nH,mH}=R;
 for(let j=0;j<GZ;j++){for(let i=0;i<GX;i++){const x=X0+i*CS,z=Z0+j*CS,k=j*GX+i,G=F.sdG(x,z),f=Math.min(F.sdF(x,z),G+1.2),B=F.sdB(x,z),C=o.coast(x,z),T0=sdT(x,z);hA[k]=F.raw(x,z,f,G,B,C);const a=k*4;mA[a]=Math.min(f,T0);mA[a+1]=Math.min(G,T0);mA[a+2]=B;mA[a+3]=C;for(let c=0;c<4;c++)mH[a+c]=hfl(mA[a+c])}if(!(j&1))yield}
 const g=(i,j)=>hA[(j<0?0:j>=GZ?GZ-1:j)*GX+(i<0?0:i>=GX?GX-1:i)],w=8,tmp=new Float32Array(GX*GZ),bl=new Float32Array(GX);
 for(let j=0;j<GZ;j++){let s=0;for(let i=-w;i<=w;i++)s+=g(i,j);for(let i=0;i<GX;i++){tmp[j*GX+i]=s/(2*w+1);s+=g(i+w+1,j)-g(i-w,j)}if(!(j&15))yield}
 const gt=(i,j)=>tmp[(j<0?0:j>=GZ?GZ-1:j)*GX+i];for(let i=0;i<GX;i++)for(let q=-w;q<=w;q++)bl[i]+=gt(i,q);
 for(let j=0;j<GZ;j++){for(let i=0;i<GX;i++){const k=j*GX+i,a=k*4,nx=g(i-1,j)-g(i+1,j),nq=g(i,j-1)-g(i,j+1),l=Math.hypot(nx,2*CS,nq);nA[a]=nx/l;nA[a+1]=nq/l;nH[a]=hfl(nA[a]);nH[a+1]=hfl(nA[a+1]);nH[a+3]=hfl(cl(1+(hA[k]-bl[i]/(2*w+1))*.34,.35,1.12));bl[i]+=gt(i,j+w+1)-gt(i,j-w)}if(!(j&3))yield}
 yield* shadeRows(hA,nH,D);yield* farLand(R);return R}
const bil=(A,st,c,x,z)=>{const u=cl((x-X0)/CS,0,GX-1.001),v=cl((z-Z0)/CS,0,GZ-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*GX+i;return mix(mix(A[k*st+c],A[(k+1)*st+c],a),mix(A[(k+GX)*st+c],A[(k+GX+1)*st+c],a),b)};
const H=(x,z)=>bil(hA,1,0,x,z),NX=(x,z)=>bil(nA,4,0,x,z),NZz=(x,z)=>bil(nA,4,1,x,z),M=(x,z,c)=>bil(mA,4,c,x,z);
const heathJ=(x,z)=>{const k=U.hth.value;return sm(.52+k,.62+k,nz(x/190,z/190,0)*.62+nz(x/61+.3,z/61+.3,1)*.38)*sm(5,11,M(x,z,0))*sm(5,9,M(x,z,1))*sm(2,6,M(x,z,3))};
/* green, fairway, sand, rough, heather, rock, water, tee */
const surf=(x,z)=>{const h=H(x,z);if(h<.12)return'water';if(M(x,z,2)<0)return'sand';if(sdT(x,z)<0)return'tee';if(M(x,z,1)<0)return'green';if(M(x,z,0)<0)return'fairway';if(FL.beach&&M(x,z,3)<15)return'sand';if(M(x,z,3)<1.5||NX(x,z)**2+NZz(x,z)**2>.4)return'rock';return heathJ(x,z)>.5?'heather':'rough'};
/* ---- ground shader ---- */
const GF=`varying vec3 wp;
#ifdef FAR
varying vec3 vn;
#endif
float strp(float x,float w){float q=abs(fract(x/w)-.5)*2.;float a=fwidth(x/w)*2.;return smoothstep(.5-a,.5+a,q);}
void main(){vec2 p=wp.xz;float dist=distance(eye,wp);
#ifdef FAR
 vec3 n=normalize(vn);vec4 m=vec4(40.,99.,60.,40.);float ts=1.,ao=1.;m.w=wp.y<5.?-1.:40.;
#else
 vec4 nn=texture2D(tN,guv(p)/vec2(${GX}.,${GZ}.));vec3 n=normalize(vec3(nn.x,sqrt(max(.01,1.-dot(nn.xy,nn.xy))),nn.y));vec4 m=texture2D(tM,guv(p)/vec2(${GX}.,${GZ}.));float ts=nn.z,ao=nn.w;
#endif
 vec4 a=texture2D(tNz,p/170.),b=texture2D(tNz,p/37.+.37),c=texture2D(tNz,p/7.3),e=texture2D(tNz,p/1.7);
 float tf=texture2D(tTurf,p*.62).r,tf2=texture2D(tTurf,p.yx*.17+.2).r;float tf3=texture2D(tTurf,p*2.1+.4).r;float ne=1.-smoothstep(5.,16.,dist);float det=mix(tf*tf2*4.2,1.,smoothstep(14.,60.,dist)*.6)*mix(1.,tf3*2.5,ne*.75);
 /* rough: straw over olive */
 vec3 rg=roughC(a,b,ao);float t1=texture2D(tRgh,p/5.5).r,t2=texture2D(tRgh,vec2(p.y*.8-p.x*.6,p.x*.8+p.y*.6)/17.).r,t3=texture2D(tRgh,p/61.).r;float tus=mix(t1*2.6,1.,smoothstep(25.,90.,dist)*.8)*mix(t2*2.5,1.,.35+.4*smoothstep(90.,320.,dist))*mix(1.,t3*2.5,.55);rg*=(.66+.5*c.r)*mix(.34,1.08,tus);
 float he=heath(p,m);vec3 hc=mix(vec3(.062,.040,.036),vec3(.178,.070,.128),smoothstep(.3,.8,c.g*.5+e.r*.5))*mix(.45,1.1,tus);rg=mix(rg,hc*(.7+.6*c.r),he*.9);
 float wob=(e.g-.5)*.22+(c.g-.5)*.3+(t1-.38)*.75;
 float cut=smoothstep(.45,-.35,m.x-2.8+wob*1.6+(c.b-.5)*1.2),fw=smoothstep(.10,-.10,m.x+wob*.45),gr=smoothstep(.05,-.05,m.y+wob*.4),sn=smoothstep(.05,-.05,m.z+wob*.5);
 vec3 cc=mix(vec3(.078,.104,.028),rg,.22)*(.72+.45*c.r)*mix(.62,1.25,det*.5);
 vec2 d1=vec2(.857,.515),d2=vec2(-.515,.857);float s1=strp(dot(p,d1),11.),s2=strp(dot(p,d2),11.);float ck=mix(.5,mix(s1,s2,.5),.88);
 vec3 fc=mix(vec3(.046,.092,.024),vec3(.096,.146,.034),ck)*(.74+.30*b.r+.18*c.r)*mix(.45,1.35,det*.5);fc=mix(fc,vec3(.15,.145,.042)*mix(.6,1.2,det*.5),smoothstep(.60,.86,a.g*.5+c.r*.42)*.36);
 float gs=strp(dot(p,vec2(.3,.954)),2.4);vec3 gc=mix(vec3(.066,.134,.036),vec3(.090,.164,.042),gs)*(.88+.2*b.r)*mix(mix(.62,1.5,tf),1.,smoothstep(10.,40.,dist));
 vec3 al=mix(rg,cc,cut);al=mix(al,fc,fw);al=mix(al,gc,gr);
 float grass=1.;
 /* sand, raked, with a wall of stacked turf round it */
 float sl=1.-n.y;
 float rk=sin(m.z*21.+e.r*1.6)*.5+.5;rk=mix(rk,.5,smoothstep(8.,45.,dist));vec3 sc=vec3(.50,.385,.255)*(.80+.13*rk+.16*c.r)*(1.-.12*e.g);
 float wall=sn*smoothstep(.16,.26,sl)*smoothstep(-1.5,-.8,m.z);float ly=fract(wp.y*9.5+c.r*.6);vec3 wc=mix(vec3(.060,.040,.022),vec3(.150,.135,.045),smoothstep(.15,.5,ly)*(.5+.7*e.r));
 float bs=beach*smoothstep(15.4,14.6,m.w+wob*5.)*(1.-sn)*(1.-fw)*(1.-gr);float wet=smoothstep(1.5,.35,wp.y+(c.g-.5)*.5);vec3 bc=sc*mix(1.05,.42,wet)*(.94+.09*sin(dot(p,vec2(5.2,3.1))+c.r*5.+b.g*9.)*(1.-wet)*(1.-smoothstep(8.,40.,dist)));al=mix(al,bc,bs);grass*=1.-bs;
 al=mix(al,mix(sc,wc,wall),sn);grass*=1.-sn*(1.-wall*.4);
 /* cliff */
 float rok=(1.-beach)*max(smoothstep(.26,.42,sl+(c.r-.5)*.16),smoothstep(1.2,-.4,m.w+(c.r-.5)*2.5))*(1.-sn)*step(m.w,30.);
 vec3 q=wp*vec3(.12,.5,.12);float st=texture2D(tNz,vec2(wp.y*.052+b.r*.10,(wp.x+wp.z)*.006)).g,cr=texture2D(tNz,vec2((wp.x-wp.z)*.09,wp.y*.045)).g,cr2=texture2D(tNz,vec2((wp.x-wp.z)*.31,wp.y*.17)).r;
 float str=texture2D(tNz,vec2(wp.y*.21+b.r*.5,(wp.x-wp.z)*.004)).g;st=mix(st,str,.6);vec3 rc=mix(vec3(.105,.078,.066),vec3(.40,.29,.205),smoothstep(.25,.75,st*.55+cr*.45))*(.55+.8*cr2);rc=mix(rc,vec3(.42,.24,.05),smoothstep(.66,.8,c.g)*smoothstep(3.,7.,wp.y)*.5);rc*=mix(.35,1.,smoothstep(.2,2.1,wp.y+cr));
 al=mix(al,rc,rok);grass*=1.-rok;n=normalize(n+vec3(cr2-.5,(st-.5)*.8,cr-.5)*rok*1.25);
 n=normalize(n+vec3(e.r-.5,0.,e.g-.5)*.22*grass*(1.-gr)*(1.-smoothstep(10.,70.,dist)));
 float nl=dot(n,L);/* standing blades catch a low sun that flat ground would miss */
 float dif=mix(sat(nl),sat(nl*1.25+lowA),grass);dif=mix(dif,sat(nl*1.05+.03+lowA*.4),sn*(1.-wall));
 float sh=ts*cloudSh(p);if(sh>.01)sh*=shade(wp,n);
#ifdef FAR
 if(wp.z<-900.&&wp.x>250.){sh=.75;al=vec3(.085,.075,.045);}
#endif
 #ifndef FAR
 /* cup */
 float cd=distance(p,pin.xz);al=mix(al,vec3(.005),smoothstep(.088,.082,cd));al=mix(al,vec3(.55),smoothstep(.0045,.001,abs(cd-.091))*.8);
 #endif
 vec3 col=lit(al,n,dif,sh,ao);{/* still wet: a sheen toward the light */vec3 v=normalize(eye-wp);float fr=pow(1.-sat(v.y),5.);col+=grass*sh*SUN*(pow(sat(dot(-v,L)),4.)*.010+pow(sat(dot(normalize(v+L),normalize(n+vec3(e.b-.5,0.,c.b-.5)*.9))),14.)*.013)*(.3+fr)*(.4+1.2*tf);}
 #ifndef FAR
 /* slope beads run downhill while you read a putt */
 if(slo>.01&&gr>.5){vec2 g=p/.8;vec2 id=floor(g),f=fract(g)-.5;vec2 gd=n.xz;float sp=length(gd);vec2 dr=gd/max(sp,1e-4);float ph=fract(t*(.25+sp*7.)+fract(sin(dot(id,vec2(12.9,78.2)))*43758.5));vec2 o=f-dr*(ph-.5)*.62*sat(sp*34.);float k=smoothstep(.052,.03,length(o))*sin(ph*3.14159);vec3 hc2=mix(vec3(.5,1.4,1.6),vec3(2.6,.7,.25),smoothstep(.015,.055,sp));col+=hc2*k*slo*(1.-smoothstep(12.,20.,distance(p,pin.xz)));}
 #endif
 gl_FragColor=vec4(fog(col,wp),1.);}`;
const gMat=MAT({vs:`uniform vec3 off;varying vec3 wp;void main(){vec2 p=position.xz+off.xy;wp=vec3(p.x,gh(p)-position.y*.9,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fs:GF,u:{off:{value:new V3()}}});
const chunks=[];{const CH=25,geo=[50,25,10].map(n=>{const pos=[],ix=[],N=n+3;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const e=i===0||j===0||i===N-1||j===N-1;pos.push(cl(i-1,0,n)/n*CH,e?1:0,cl(j-1,0,n)/n*CH);if(i<N-1&&j<N-1){const a=j*N+i;ix.push(a,a+N,a+1,a+1,a+N,a+N+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);return g});
for(let j=0;j<25;j++)for(let i=0;i<16;i++){const x=X0+i*CH,z=Z0+j*CH;
const m=new T.Mesh(geo[0],gMat);m.frustumCulled=false;m.onBeforeRender=()=>{gMat.uniforms.off.value.set(x,z,0);gMat.uniformsNeedUpdate=true};scene.add(m);chunks.push({m,geo,i,j,on:false,bx:new T.Box3(new V3(x,0,z),new V3(x+CH,1,z+CH))})}}
function boxes(){for(const c of chunks){let lo=1e9,hi=-1e9;for(let b=0;b<=50;b+=2)for(let a=0;a<=50;a+=2){const h=hA[(c.j*50+b)*GX+c.i*50+a];lo=Math.min(lo,h);hi=Math.max(hi,h)}c.on=hi>-1.5;c.bx.min.y=lo-1;c.bx.max.y=hi+1}}
const fr=new T.Frustum(),pm=new T.Matrix4();
function lod(){pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm);for(const c of chunks){c.m.visible=c.on&&fr.intersectsBox(c.bx);if(c.m.visible){const d=c.bx.distanceToPoint(cam.position);c.m.geometry=c.geo[d<45?0:d<130?1:2]}}}
/* land past the edge of the hole, and the headlands across the water */
const farM=new T.Mesh(new T.BufferGeometry(),MAT({vs:`varying vec3 wp,vn;void main(){wp=position;vn=normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fs:GF,def:{FAR:1}}));farM.frustumCulled=false;scene.add(farM);
function* farLand(R){const{F,o}=R,pos=[],nor=[],ix=[],ZE=Z0+(GZ-1)*CS;const add=function*(f,x0,x1,z0,z1,s,skip){const nx=Math.round((x1-x0)/s)+1,nz0=Math.round((z1-z0)/s)+1,w=nx+2,A=new Float32Array(w*(nz0+2)),id=new Int32Array(nx*nz0).fill(-1);for(let j=0;j<nz0+2;j++){for(let i=0;i<w;i++)A[j*w+i]=f(x0+(i-1)*s,z0+(j-1)*s);if(!(j&3))yield}
 const v=(i,j)=>{let q=id[j*nx+i];if(q>=0)return q;q=pos.length/3;id[j*nx+i]=q;const k=(j+1)*w+i+1,n=new V3(A[k-1]-A[k+1],2*s,A[k-w]-A[k+w]).normalize();pos.push(x0+i*s,A[k],z0+j*s);nor.push(n.x,n.y,n.z);return q};
 for(let i=0;i<nx-1;i++)for(let j=0;j<nz0-1;j++){if(skip(x0+i*s,z0+j*s,s))continue;const a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1);ix.push(a,c,b,b,c,d)}};
 const inl=o.coast(0,-900)>30,near=(x,z)=>{const e=x<=X0+1||z>=ZE-1||x>=X0+399||z<=Z0+1,C=o.coast(x,z),out=Math.max(X0-x-80,x-260,inl?-z-640:0,z-140);return F.raw(x,z,45,99,60,C)+(out>0?(nz(x/900,z/900,2)-.35)*(inl?95:70)*sm(0,340,out):0)-(e?.35:0)};
 yield* add(near,-1220,inl?1220:660,-1405,600,10,(x,z,s)=>x>=X0&&x+s<=X0+400&&z>=Z0&&z+s<=ZE);
 if(!inl)yield* add((x,z)=>{const r=nz(x/3600+.13,z/3600+.4,2),e=nz(x/2100,z/2100,2),k=sm(1230,420,Math.hypot((x-1780)*.96,z+2300));return -14+k*(34+r*105)*(.7+.4*e)},420,3100,-3700,-1000,30,()=>false);
 R.far={pos,nor,ix}}
function setFar(q){farM.geometry.dispose();const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.nor,3));g.setIndex(q.ix);farM.geometry=g}
/* ---- sea ---- */
{const g=new T.PlaneGeometry(14000,14000);g.rotateX(-PI/2);const m=new T.Mesh(g,MAT({vs:`varying vec3 wp;void main(){wp=vec3(position.x,0.,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fs:`varying vec3 wp;
void main(){vec2 p=wp.xz;vec3 v=normalize(wp-eye);float d=distance(wp,eye);vec2 w=wind*t;vec2 g=vec2(0);float am=1./(1.+d*.004);
 g+=(texture2D(tNz,p/43.+w*.012).rg-.5)*.9;g+=(texture2D(tNz,p.yx/17.-w*.021).gr-.5)*.7*am;g+=(texture2D(tNz,p/5.1+w*.05).rg-.5)*.55*am*am;
 vec3 n=normalize(vec3(g.x*.34,1.,g.y*.34)*vec3(1./(1.+d*.0022),1.,1./(1.+d*.0022)));float dep=inG(p)?-gh(p):9.;float dc=inG(p)?texture2D(tM,guv(p)/vec2(${GX}.,${GZ}.)).w:-60.;
 vec3 r=reflect(v,n);r.y=abs(r.y)+.015;float F=.03+.97*pow(1.-sat(dot(-v,n)),5.);F*=.82;
 float sh=cloudSh(p)*(inG(p)?texture2D(tN,guv(p)/vec2(${GX}.,${GZ}.)).z:1.);if(sh>.01)sh*=shT(s1,m1,wp,.001,.002);
 vec3 deep=vec3(.012,.060,.092),shal=vec3(.045,.260,.250);vec3 body=mix(shal,deep,smoothstep(0.,1.,sat((-dc)/26.)));float crest=texture2D(tNz,p/43.+w*.012).r;
 vec3 col=body*(SUN*.34*sh+AMB*.75)*(.75+.7*crest);col=mix(col,skyL(r,2.5),F);
 float fn=texture2D(tNz,p/9.+w*.02).g*.6+texture2D(tNz,p/2.3-w*.03).r*.4;float sw=sin(-dc*.85-t*.8+texture2D(tNz,p/60.).r*9.)*.5+.5;
 if(dc>2.){dc=-dep*7.-2.5;col=mix(col,col*vec3(.75,.52,.36),.8);}float foam=smoothstep(7.5,.2,-dc)*smoothstep(.46,.60,fn+sw*.20+smoothstep(4.,0.,-dc)*.16);foam+=smoothstep(.76,.84,texture2D(tNz,p/31.+w*.012).g*.6+fn*.42)*.5;
 col=mix(col,vec3(.72,.76,.78)*(SUN*.30*sh+AMB*.75),sat(foam)*.9);
 gl_FragColor=vec4(fog(col,wp),1.);}`}));m.frustumCulled=false;scene.add(m)}
tm('w');
