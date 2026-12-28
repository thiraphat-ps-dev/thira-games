/* ---- flight, bounce and roll ---- */
const CL=[{n:'Driver',k:'wood',c:212,a:11.5,l:.19},{n:'3 wood',k:'wood',c:190,a:13.5,l:.19},{n:'4 iron',k:'iron',c:173,a:15.5,l:.20},{n:'6 iron',k:'iron',c:153,a:18,l:.20},{n:'7 iron',k:'iron',c:134,a:21,l:.21},{n:'9 iron',k:'iron',c:112,a:28,l:.21},{n:'Wedge',k:'iron',c:86,a:36,l:.20},{n:'Sand wedge',k:'iron',c:56,a:47,l:.19},{n:'Putter',k:'putt',c:0,a:0,l:0}];
const PT=8,LIE={tee:1,fairway:1,green:1,rough:.86,heather:.62,sand:.66,rock:.7};
const wv=new V3();
const acc=(v,o,s,w)=>{const x=v.x-w.x,y=v.y,z=v.z-w.z,sp=Math.hypot(x,y,z)+1e-6,kd=.0044*sp,kl=.0182*s.l*(1-.12*s.dec)*sp;/* lift leans sideways with side spin */const hx=x/sp,hy=y/sp,hz=z/sp,rx=-hz,rz=hx,rl=Math.hypot(rx,rz)||1,sx=rx/rl,sz=rz/rl;const ux=sz*hy*-1,uy=(sx*hz-sz*hx)*-1,uz=sx*hy;/* up = right x heading */
 o.x=-kd*x+kl*sp*(Math.cos(s.sd)*(-ux)+Math.sin(s.sd)*sx);o.y=-9.81-kd*y+kl*sp*Math.cos(s.sd)*Math.abs(uy);o.z=-kd*z+kl*sp*(Math.cos(s.sd)*(-uz)+Math.sin(s.sd)*sz);return o};
const ac=new V3(),NOW=new V3();
/* where a clean strike lands: the same flight the ball will take, without the wind */
function carry(from,yaw,v,a,l,flat){const p=from.clone(),q=new V3(Math.sin(yaw)*Math.cos(a*D2),Math.sin(a*D2),-Math.cos(yaw)*Math.cos(a*D2)).multiplyScalar(v),s={l,sd:0,dec:0},dt=1/40;let tt=0;while(tt<12){acc(q,ac,s,NOW);q.addScaledVector(ac,dt);p.addScaledVector(q,dt);tt+=dt;if(p.y<(flat!==undefined?flat:Math.max(0,H(p.x,p.z)))&&q.y<0)break}return p}
for(const c of CL){if(!c.c)continue;let lo=8,hi=95;for(let i=0;i<22;i++){const m=(lo+hi)/2,p=carry(new V3(0,0,0),0,m,c.a,c.l,0);-p.z<c.c?lo=m:hi=m}c.v=lo}
const S={st:'load',b:new V3(0,BR,0),v:new V3(),w:new V3(),yaw:0,club:0,back:0,t:0,strokes:0,pow:0,lie:'tee',msg:0,trail:[],prev:new V3(),air:false,spin:{l:0,sd:0,dec:0},cut:0,track:[]};
const pin=U.pin.value,dP=()=>Math.hypot(S.b.x-pin.x,S.b.z-pin.z);
const vOf=(c,p,l)=>c.v*Math.pow(p,.66)*Math.pow(LIE[S.lie]>=.99||(S.lie==='sand'&&c===CL[7])?1:LIE[S.lie],.66);
const puttMax=()=>Math.max(3,Math.min(34,dP()*1.75));
const puttV=p=>Math.sqrt(2*.60*p*puttMax());
function mark(p){const c=CL[S.club];if(S.club===PT){const d=p*puttMax();return new V3(S.b.x+Math.sin(S.yaw)*d,0,S.b.z-Math.cos(S.yaw)*d)}return carry(S.b,S.yaw,vOf(c,p),c.a,c.l)}
const reach=c=>Math.hypot(...(q=>[q.x-S.b.x,q.z-S.b.z])(carry(S.b,S.yaw,vOf(c,1),c.a,c.l)));
/* where a sensible player aims: the pin if it can be reached, otherwise the next turn of the hole */
function target(){const b=S.b,ok=S.lie==='tee'||S.lie==='fairway'||S.lie==='rough',mx=reach(CL[S.lie==='tee'?0:S.lie==='fairway'?1:ok?2:5])*(S.lie==='tee'?1.06:1.02);if(dP()<=mx+6)return[pin.x,pin.z];const R=FL.rt.map(q=>[q[0],-q[1]]);let best=null;for(const q of R){const d=Math.hypot(q[0]-b.x,q[1]-b.z);if(Math.hypot(q[0]-pin.x,q[1]-pin.z)<dP()-35&&d>45){if(d<=mx+14||!best)best=q}}if(!best){return[pin.x,pin.z]}return best}
function pick(){const s=S.lie;if(s==='green'||(s==='fairway'&&M(S.b.x,S.b.z,1)<4&&dP()<22)){S.club=PT;return}const d=S.tg?Math.hypot(S.tg[0]-S.b.x,S.tg[1]-S.b.z):dP();if(s==='sand'&&d<60){S.club=7;return}let k=0;for(let i=(s==='tee'?0:1);i<PT;i++){if(reach(CL[i])>=d*.99)k=i}if(k===0&&s!=='tee')k=s==='fairway'?1:s==='rough'?2:4;S.club=k}
/* first shot looks down the safe line; the direct one crosses the water */
function aimAt(){S.tg=S.lie==='green'?[pin.x,pin.z]:target();const[tx,tz]=S.tg;S.yaw=Math.atan2(tx-S.b.x,-(tz-S.b.z))}
function setup(first){if(!first)dusk();S.lie=first?'tee':surf(S.b.x,S.b.z);S.v.set(0,0,0);S.back=0;S.pow=0;S.trail.length=0;S.b.y=H(S.b.x,S.b.z)+BR;say('');aimAt();pick();S.st='aim';S.t=0;S.man=S.b.clone();S.mk=null;ballM.rotation.set(rn()*6,rn()*6,rn()*6);hud();if(S.club===PT)tip(S.tp?'':'Pull back a little. The beads run downhill',4),S.tp=1;else if(!first)tip('')}
function fire(p,side){if(S.st!=='aim')return;S.st='swing';S.t=0;S.pow=p;S.side=side;S.back=p;S.b0=cl(p,0,1);snd.whoosh(p,S.club===PT);hud()}
function strike(){const c=CL[S.club],p=S.pow;S.strokes++;nightfall();S.prev.copy(S.b);S.track=[S.b.clone()];S.st='fly';S.t=0;S.air=S.club!==PT;S.land=null;S.bn=0;S.lip=0;
 const lie=S.lie,loose=(lie==='rough'?1.3:lie==='heather'?3:lie==='sand'&&S.club!==7?3:lie==='rock'?4:.25)+Math.max(0,p-1)*46;const er=(Math.random()+Math.random()-1)*loose*D2;
 if(S.club===PT){const v=puttV(p),y=S.yaw+S.side*.05;S.v.set(Math.sin(y)*v,0,-Math.cos(y)*v);snd.putt(p)}else{const y=S.yaw+er+S.side*.035,v=vOf(c,p)*(1+(Math.random()-.5)*.012),a=(c.a+(lie==='heather'?4:0))*D2;S.v.set(Math.sin(y)*Math.cos(a)*v,Math.sin(a)*v,-Math.cos(y)*Math.cos(a)*v);S.spin={l:c.l,sd:cl(S.side*.25+er*2.2,-.6,.6),dec:0};S.b.y+=.02;S.back2=S.club>=5&&lie!=='rough'&&lie!=='heather'?(S.club-4)*1.25*p:0;snd.hit(c.k,p,lie);puff(S.b,lie,lie==='sand'?60:lie==='tee'?8:26,S.yaw)}
 S.eta=S.air?carry(S.b,S.yaw,vOf(c,p),c.a,c.l):null;hud()}
const BO={green:[.28,.60],fairway:[.34,.70],tee:[.34,.70],rough:[.22,.50],heather:[.12,.28],sand:[.06,.22],rock:[.62,.72]},RO={green:.60,fairway:1.55,tee:1.5,rough:6,heather:16,sand:14,rock:3};
const n3=new V3();const norm=(x,z)=>{const a=NX(x,z),b=NZz(x,z);return n3.set(a,Math.sqrt(Math.max(.05,1-a*a-b*b)),b)};
function step(dt){const b=S.b,v=S.v;if(S.st!=='fly')return;S.t+=dt;
 if(S.air){acc(v,ac,S.spin,S.w.clone().multiplyScalar(.75*sm(0,14,b.y-H(b.x,b.z))+.2));S.spin.dec=Math.min(1,S.spin.dec+dt*.09);v.addScaledVector(ac,dt);const x0=b.x,z0=b.z,y0=b.y;b.addScaledVector(v,dt);
  const h=H(b.x,b.z);bump(dt);
  /* the stick */const dx=b.x-pin.x,dz=b.z-pin.z;if(Math.hypot(dx,dz)<.05&&b.y<pin.y+2.1&&b.y>pin.y&&!S.stick){S.stick=1;v.x*=-.08;v.z*=-.08;v.y*=.4;snd.stick()}
  if(b.y<0.02&&h<.02)return wet();
  if(b.y-BR<h){const s=surf(b.x,b.z),n=norm(b.x,b.z),vn=v.dot(n);b.y=h+BR;if(vn<0){const[e,f]=BO[s]||BO.rock,im=-vn;S.bn++;if(!S.land){S.land=b.clone();snd.land(s,im)}else snd.land(s,im*.8);if(im>2)puff(b,s,s==='sand'?46:14,Math.atan2(v.x,-v.z));
    v.addScaledVector(n,-vn);v.multiplyScalar(f);if(S.back2&&s==='green'&&S.bn<=2){const q=Math.hypot(v.x,v.z)||1;v.x-=v.x/q*S.back2*.8;v.z-=v.z/q*S.back2*.8;S.back2*=.45}
    const ee=e*(im>9?.8:1);if(s==='rock')v.x+=(Math.random()-.5)*im*.5,v.z+=(Math.random()-.5)*im*.5;v.addScaledVector(n,im*ee);if(im*ee<.55){S.air=false}}}}
 else{const s=surf(b.x,b.z);if(s==='water')return wet();if(b.y-H(b.x,b.z)<.4)bump(dt);const n=norm(b.x,b.z),sp=Math.hypot(v.x,v.z),fr=RO[s]??3;const gx=n.x*n.y*9.81*.714,gz=n.z*n.y*9.81*.714,gs=Math.hypot(gx,gz);
  if(sp<.05&&gs<fr*1.02)return rest();v.x+=gx*dt;v.z+=gz*dt;const q=Math.hypot(v.x,v.z),k=Math.max(0,q-fr*dt)/(q||1);v.x*=k;v.z*=k;const px=b.x,pz=b.z;b.x+=v.x*dt;b.z+=v.z*dt;
  /* the cup */const d=Math.hypot(b.x-pin.x,b.z-pin.z);if(d<.092){if(q<1.75||(q<2.6&&d<.045))return holed();if(!S.lip){S.lip=1;const a=(b.x-pin.x)*v.z-(b.z-pin.z)*v.x,r=(a>0?-1:1)*.5*(d/.09);const c=Math.cos(r),z=Math.sin(r),X=v.x,Z=v.z;v.x=(X*c-Z*z)*.72;v.z=(X*z+Z*c)*.72;snd.lip()}}
  const h=H(b.x,b.z)+BR;if(h<b.y-.12-q*dt*.6){S.air=true;v.y=0}else b.y=h;
  if(s==='sand'&&!S.sandy){S.sandy=1;puff(b,s,20,0)}}
 const sp=v.length();if(sp>.01){const ax=new V3(v.z,0,-v.x).normalize();ballM.rotateOnWorldAxis(ax,(S.air?-14:sp/BR)*dt)}
 if(S.t>26)rest()}
/* trees, walls and houses. crowns only slow a ball down */
function bump(dt){const b=S.b,v=S.v;for(const q of solids){const dx=b.x-q.x,dz=b.z-q.z,r=q.r+BR;if(dx>r||dx<-r||dz>r||dz<-r||b.y>q.t)continue;const d=Math.hypot(dx,dz);if(d>=r)continue;const nx=dx/(d||1),nz2=dz/(d||1),vn=v.x*nx+v.z*nz2;b.x=q.x+nx*r;b.z=q.z+nz2*r;if(vn<0){v.x-=nx*vn*(1+q.e);v.z-=nz2*vn*(1+q.e);v.multiplyScalar(.82);if(vn<-1.5)snd.land('rock',-vn);S.back2=0}}
 if(!S.air)return;let inn=0;for(const c of crowns){const dx=(b.x-c[0])/c[3],dy=(b.y-c[1])/c[4],dz=(b.z-c[2])/c[3];if(dx*dx+dy*dy+dz*dz<1){inn=1;break}}if(inn){const k=Math.exp(-4.2*dt);v.multiplyScalar(k);v.x+=(Math.random()-.5)*26*dt;v.z+=(Math.random()-.5)*26*dt;S.spin.l*=k;if(!S.leaf)snd.leaf();S.leaf=1}else S.leaf=0}
const YD=x=>Math.round(x);
function rest(){S.st='rest';S.t=0;S.stick=0;S.sandy=0;S.v.set(0,0,0);const s=surf(S.b.x,S.b.z),d=dP();say(s==='green'?`On the green, ${d.toFixed(1)} m left`:s==='sand'?'In the sand':s==='heather'?'Deep in the heather':s==='rough'?`In the rough, ${YD(d)} m left`:`${YD(d)} m left`)}
function wet(){S.st='wet';S.t=0;S.stick=0;S.sandy=0;S.strokes++;snd.splash();splash(S.b);say('In the sea. One stroke added');let q=S.prev.clone();for(const p of S.track)if(M(p.x,p.z,3)>6&&M(p.x,p.z,2)>2&&surf(p.x,p.z)!=='water')q=p;S.drop=q}
function holed(){S.st='in';S.t=0;S.v.set(0,0,0);S.stick=0;snd.cup();const n=S.strokes-FL.par;S.res=S.strokes===1?'Hole in one':n<=-2?'Eagle':n===-1?'Birdie':n===0?'Par':n===1?'Bogey':n===2?'Double bogey':`${n} over par`;setTimeout(()=>{snd.chord(n<=0);card()},1100)}
/* ---- bits of turf, sand and spray ---- */
const PN=220,pp=new Float32Array(PN*3),pd=new Float32Array(PN*4),pv=[...Array(PN)].map(()=>({v:new V3(),l:0}));let pi=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('q',new T.BufferAttribute(pd,4));
const pM=new T.Points(pg,MAT({tr:1,dw:false,vs:`attribute vec4 q;varying vec4 c;varying vec3 wp;uniform float vh;void main(){wp=position;c=vec4(q.xyz,1.);vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=q.w*vh/max(.2,-m.z);}`,u:{vh:{value:900}},fs:`varying vec4 c;varying vec3 wp;void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.28,length(p));if(a<.02)discard;gl_FragColor=vec4(fog(lit(c.rgb,vec3(0,1,0),.6,cloudSh(wp.xz),1.),wp),a);}`}));pM.frustumCulled=false;pM.renderOrder=8;scene.add(pM);
const PC={sand:[.80,.62,.41],green:[.14,.24,.05],fairway:[.15,.21,.045],tee:[.15,.21,.045],rough:[.38,.28,.10],heather:[.30,.10,.2],rock:[.35,.27,.2],water:[.8,.85,.9]};
function puff(p,s,n,yaw){const c=PC[s]||PC.rough;for(let i=0;i<n;i++){const k=pi++%PN,a=rn()*6.28,u=rn();pp.set([p.x+Math.cos(a)*.05,p.y,p.z+Math.sin(a)*.05],k*3);pv[k].v.set(Math.cos(a)*u*1.1+Math.sin(yaw)*rn()*2.2,1+rn()*2.9,Math.sin(a)*u*1.1-Math.cos(yaw)*rn()*2.2);pv[k].l=.7+rn()*.5;pv[k].s=s==='sand'?rr(.02,.06):rr(.008,.022);const b=rr(.7,1.3);pd.set([c[0]*b,c[1]*b,c[2]*b,pv[k].s],k*4)}}
function splash(p){for(let i=0;i<150;i++){const k=pi++%PN,a=rn()*6.28,u=rn();pp.set([p.x,.1,p.z],k*3);pv[k].v.set(Math.cos(a)*u*3,2+rn()*8*(1.1-u),Math.sin(a)*u*3);pv[k].l=1.5;pv[k].s=rr(.05,.2);pd.set([.8,.85,.9,pv[k].s],k*4)}}
function bits(dt){for(let i=0;i<PN;i++){const q=pv[i];if(q.l<=0){pd[i*4+3]=0;continue}q.l-=dt;q.v.y-=9.8*dt;q.v.multiplyScalar(1-1.2*dt);for(let c=0;c<3;c++)pp[i*3+c]+=q.v.getComponent(c)*dt;const h=Math.max(0,H(pp[i*3],pp[i*3+2]));if(pp[i*3+1]<h){pp[i*3+1]=h;q.v.multiplyScalar(.2)}pd[i*4+3]=q.s*cl(q.l*3)}pg.attributes.position.needsUpdate=pg.attributes.q.needsUpdate=true}
/* the line the ball leaves in the air */
const TN=150,tg=new T.BufferGeometry(),tp=new Float32Array(TN*6),tq=new Float32Array(TN*4),td=new Float32Array(TN*6);{const ix=[];for(let i=0;i<TN-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}for(let i=0;i<TN;i++){tq.set([i/(TN-1),-1,i/(TN-1),1],i*4)}tg.setAttribute('position',new T.BufferAttribute(tp,3));tg.setAttribute('q',new T.BufferAttribute(tq,2));tg.setAttribute('d',new T.BufferAttribute(td,3));tg.setIndex(ix)}
const trM=new T.Mesh(tg,MAT({side:T.DoubleSide,tr:1,dw:false,u:{k:{value:1}},vs:`attribute vec2 q;attribute vec3 d;varying vec2 u2;varying vec3 wp;void main(){vec3 v=normalize(position-eye);vec3 s=normalize(cross(v,d+vec3(1e-4)));float D=distance(position,eye);wp=position+s*q.y*max(.010,D*.0011)*mix(.25,1.,q.x);u2=q;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fs:`varying vec2 u2;varying vec3 wp;uniform float k;void main(){float a=smoothstep(0.,.9,u2.x)*(1.-u2.y*u2.y)*k*.8;gl_FragColor=vec4(vec3(2.6,2.1,1.5),a);}`}));trM.frustumCulled=false;trM.renderOrder=9;scene.add(trM);
function trail(){const T0=S.trail,n=T0.length;trM.visible=n>2;if(n<3)return;for(let i=0;i<TN;i++){const f=i/(TN-1)*(n-1),a=f|0,b=Math.min(n-1,a+1),u=f-a,A=T0[a],B=T0[b],P0=T0[Math.max(0,a-1)];const x=mix(A.x,B.x,u),y=mix(A.y,B.y,u),z=mix(A.z,B.z,u),dx=B.x-P0.x,dy=B.y-P0.y,dz=B.z-P0.z;for(let s=0;s<2;s++){tp.set([x,y,z],(i*2+s)*3);td.set([dx,dy,dz],(i*2+s)*3)}}tg.attributes.position.needsUpdate=tg.attributes.d.needsUpdate=true}
/* landing ring, laid over the ground */
const RN=56,rg=new T.BufferGeometry(),rp=new Float32Array(RN*2*3+6);{const ix=[];for(let i=0;i<RN;i++){const a=i*2,b=(i+1)%RN*2;ix.push(a,a+1,b,a+1,b+1,b)}rg.setAttribute('position',new T.BufferAttribute(rp,3));rg.setIndex(ix)}
const ringM=new T.Mesh(rg,MAT({side:T.DoubleSide,tr:1,dw:false,u:{c:{value:new V3(2.4,2.2,1.8)},k:{value:1}},vs:`varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_Position.z-=.0008*gl_Position.w*step(12.,distance(eye,position));}`,fs:`uniform vec3 c;uniform float k;void main(){gl_FragColor=vec4(c,k);}`}));ringM.frustumCulled=false;ringM.renderOrder=7;scene.add(ringM);
function ring(m,r,w){for(let i=0;i<RN;i++){const a=i/RN*6.283;for(let s=0;s<2;s++){const q=r+(s?w:-w),x=m.x+Math.cos(a)*q,z=m.z+Math.sin(a)*q;rp.set([x,Math.max(.1,H(x,z))+.012+r*.03,z],(i*2+s)*3)}}rg.attributes.position.needsUpdate=true}
/* ---- camera ---- */
const cp=new V3(),ct=new V3(),gp=new V3(),gt=new V3();let fov=38,snapC=true;
const portrait=()=>cam.aspect<.85;
function camGoal(){const b=S.man||S.b,f=new V3(Math.sin(S.yaw),0,-Math.cos(S.yaw)),r=new V3(-f.z,0,f.x),pt=S.club===PT,po=portrait();
 if(S.st==='intro'){flyBy();return}
 if(S.st==='title'){const a=Math.sin(S.tt*.09)*.12-.10,d=po?8.2:6.6;const ff=new V3(Math.sin(S.yaw+a),0,-Math.cos(S.yaw+a)),rr1=new V3(-ff.z,0,ff.x);gp.copy(b).addScaledVector(ff,-d).addScaledVector(rr1,po?-.9:-1.45);gp.y=b.y+1.35;gt.copy(b).addScaledVector(ff,16).addScaledVector(rr1,po?-1.1:.4);gt.y=b.y+(po?-2.9:1.15);fov=po?46:36;return}
 if(S.st==='aim'||S.st==='swing'||(S.st==='fly'&&(pt||S.t<.62))){const d=pt?(po?3.9:3.3):(po?6.4:4.9),h=pt?1.28:1.62;gp.copy(b).addScaledVector(f,-d).addScaledVector(r,pt?.32:(po?-.05:.30));gp.y=b.y+h;const pd=dP();gt.copy(b).addScaledVector(f,pt?cl(pd*.5,2,9):22).addScaledVector(r,pt?0:-.4);gt.y=pt?mix(b.y,H(gt.x,gt.z),.7)+.12:b.y-1.35+(po?.9:0);if(!pt){/* uphill shots look up */const e=H(b.x+f.x*60,b.z+f.z*60)-b.y;gt.y+=cl(e*.16,-1.2,2.2)}
  if(S.st==='fly'){if(pt){const bb=S.b;gt.lerp(bb,.35);const k=sm(.5,2.4,S.t);gp.lerp(new V3(pin.x-f.x*2.4+r.x*.9,pin.y+1.15,pin.z-f.z*2.4+r.z*.9),k*(pd>2.2||1?.85:0));gt.lerp(pin,k*.7)}else{gt.lerp(S.b,.55*sm(0,.5,S.t))}}fov=po?52:pt?40:38;return}
 if(S.st==='fly'||S.st==='rest'||S.st==='wet'){const v=S.v,q=Math.hypot(v.x,v.z);if(q>1.2)S.hd=Math.atan2(v.x,-v.z);const h=S.hd??S.yaw,hf2=new V3(Math.sin(h),0,-Math.cos(h));const low=cl(1-(S.b.y-H(S.b.x,S.b.z))/22);const sp=cl(q/30);gp.copy(S.b).addScaledVector(hf2,-mix(5.2,11,sp));gp.y=S.b.y+mix(1.5,2.4,sp);gp.addScaledVector(new V3(-hf2.z,0,hf2.x),.8);gt.copy(S.b).addScaledVector(hf2,mix(3,9,sp));gt.y=S.b.y+mix(.1,-2.2,sp*low);fov=po?56:44;if(S.st==='wet'){gp.y=Math.max(gp.y,4);gt.copy(S.b)}return}
 if(S.st==='in'){const a=.02+S.t*.05,po=portrait(),ox=po?0:-.55;gp.set(pin.x-Math.sin(a)*2.0,pin.y+.62+S.t*.10,pin.z+Math.cos(a)*2.0);gt.set(pin.x+ox*Math.cos(a),pin.y+(po?-.25:.12)+Math.min(.55,S.t*.12),pin.z+ox*Math.sin(a));fov=40}}
function camStep(dt){camGoal();gp.y=Math.max(gp.y,Math.max(0,H(gp.x,gp.z))+(S.st==='in'?.3:.75));if(snapC||S.st==='intro'){cp.copy(gp);ct.copy(gt);cam.fov=fov;snapC=false}else{const k=S.st==='aim'||S.st==='swing'?7:S.st==='fly'&&S.club!==PT?mix(1.2,5.5,sm(.62,2.1,S.t)):S.st==='title'?3:3.4;const a=1-Math.exp(-k*dt),b=1-Math.exp(-k*1.7*dt);cp.lerp(gp,a);ct.lerp(gt,b);cam.fov=mix(cam.fov,fov,a)}
 const mn=Math.max(0,H(cp.x,cp.z))+.35;if(cp.y<mn)cp.y=mn;cam.position.copy(cp);cam.lookAt(ct);cam.updateProjectionMatrix();cam.updateMatrixWorld();U.eye.value.copy(cp)}
/* ---- one step of everything ---- */
let ps=null;
function tick(dt){S.tt=(S.tt||0)+dt;U.t.value+=dt;const pt=S.club===PT,k=CL[S.club].k;
 if(S.st==='intro'){S.t+=dt;if(S.t>INTRO)endIntro()}
 else if(S.st==='aim'){S.t+=dt;if(IN.key){IN.kt+=dt;const u=IN.kt/1.5;S.back=u<=1?u*1.08:Math.max(.02,1.08-(u-1)*1.08);if(u>=2)IN.kt=0}const a=(IN.r?1:0)-(IN.l?1:0);if(a){IN.at=(IN.at||0)+dt;S.yaw+=a*dt*(.10+Math.min(.9,IN.at*.5))*(pt?.7:.6)}else IN.at=0}
 else if(S.st==='swing'){S.t+=dt;if(S.t>=IMP*(pt?1.5:1)){const over=S.t;strike();S.sw=IMP;}}
 if(S.st==='fly'||S.st==='rest'||S.st==='wet'||S.st==='in'){S.sw=(S.sw??IMP)+dt/(pt?1.5:1)}
 if(S.st==='fly'){let n=Math.max(1,Math.ceil(dt/(1/240)));for(let i=0;i<n&&S.st==='fly';i++)step(dt/n);S.track.push(S.b.clone());if(S.air||S.trail.length&&S.club!==PT){S.trail.push(S.b.clone());if(S.trail.length>200)S.trail.shift()}}
 else if(S.st==='rest'){S.t+=dt;if(S.t>1.5)go(()=>setup())}else if(S.st==='wet'){S.t+=dt;if(S.t>1.9)go(()=>{S.b.copy(S.drop);setup()})}else if(S.st==='in'){S.t+=dt;const u=S.t;S.b.x=mix(S.b.x,pin.x,1-Math.exp(-14*dt));S.b.z=mix(S.b.z,pin.z,1-Math.exp(-14*dt));S.b.y=pin.y+BR-Math.min(.13,u*u*5)}
 /* golfer */
 const g0=S.man||S.b,yw=S.st==='aim'||S.st==='swing'||S.st==='title'||S.st==='intro'?S.yaw:S.my??S.yaw;S.my=yw;let q;
 if(S.st==='title'||S.st==='intro'){const c=S.tt%9;const b=.02+.98*sm(1.2,2.7,c);q=c<3.4?backP(k,b):c<7.6?thruP(k,1,c-3.4):ml(thruP(k,1,4.2),backP(k,.02),sm(7.6,8.8,c))}
 else if(S.st==='aim'){S.bs=mix(S.bs??0,cl(S.back,0,1),1-Math.exp(-18*dt));q=backP(k,S.bs)}
 else if(S.st==='swing')q=thruP(k,cl(S.bs??S.b0,.05,1),S.t/(pt?1.5:1));else{q=thruP(k,cl(S.bs??S.b0,.05,1),S.sw)}
 man.position.set(g0.x,H(g0.x,g0.z)+(S.lie==='tee'&&k==='wood'?.0:0),g0.z);const c=Math.cos(yw),s=Math.sin(yw),fy2=[-1,1].map(e=>{const lx=CLX[k],lz=.2*e;return cl(H(g0.x+lx*c-lz*s,g0.z+lx*s+lz*c)-H(g0.x,g0.z),-.3,.3)});
 setPose(k,q,yw,fy2,Math.sin(S.tt*1.9));if(S.st!=='aim'&&S.st!=='swing')S.bk=0;
 const farAway=(S.man?S.b.distanceTo(S.man):0)>70&&S.st!=='aim';man.visible=S.st!=='in'&&!(S.st==='rest'&&farAway);
 const onTee=S.lie==='tee'&&k==='wood';peg.visible=S.lie==='tee';if(S.man)peg.position.set(S.man.x,H(S.man.x,S.man.z)-.035+(onTee?.03:.004),S.man.z);
 const ty=(S.st==='title'||S.st==='intro'||S.st==='aim'||S.st==='swing')&&onTee?.036:0;ballM.position.set(S.b.x,S.b.y+ty,S.b.z);
 /* stay visible from far off */const dd=cam.position.distanceTo(S.b),mnR=dd*Math.tan(cam.fov*D2/2)*(S.st==='fly'&&S.air?.0052:.0032);ballM.scale.setScalar(Math.max(BR,Math.min(mnR,.9)));ballM.material.uniforms.glow.value=S.st==='fly'&&S.air?cl((dd-12)/40):0;ballM.position.y+=ballM.scale.x-BR;
 U.ball.value.copy(S.man||S.b);if(S.st==='rest'||S.st==='fly')U.ball.value.copy(S.b);
 /* sunlit ground follows whoever we are watching */U.foc.value.lerp(S.st==='fly'||S.st==='rest'||S.st==='in'?S.b:(S.man||S.b),snapC?1:1-Math.exp(-2.5*dt));
 const pdq=cam.position.distanceTo(pin);pinG.po.scale.set(Math.max(.011,pdq*.00062),1,Math.max(.011,pdq*.00062));pinS.value=1.15+Math.min(5.2,pdq/62);pinG.po.scale.y=1+Math.min(1.1,pdq/300);pinG.po.position.y=1.0*pinG.po.scale.y;pinG.children[1].position.y=2*(pinG.po.scale.y-1);
 U.slo.value=mix(U.slo.value,S.st==='aim'&&pt?1:0,1-Math.exp(-5*dt));
 /* lanterns come out when the sun has gone */const lk=S.e<3.2;lanA.visible=lk&&!!S.man&&man.visible;lanB.visible=lk;if(lk){const g=S.man||S.b,cy=Math.cos(yw),sy=Math.sin(yw),lx=-1.45,lz=-.55,X=g.x+lx*cy-lz*sy,Z=g.z+lx*sy+lz*cy;lanA.position.set(X,H(X,Z),Z);U.lp.value[0].set(X,H(X,Z)+.45,Z,lanA.visible?1.5:0);const bx=pin.x+.9,bz=pin.z-1.7;lanB.position.set(bx,H(bx,bz),bz);U.lp.value[1].set(bx,H(bx,bz)+.45,bz,1.6);beamM.rotation.y=U.t.value*.5}
 /* marker */
 const sh=S.st==='aim';ringM.visible=sh;if(sh){const p=S.back>.04?S.back:1;const ky=[p.toFixed(3),S.yaw.toFixed(4),S.club].join();if(ky!==S.mky){S.mky=ky;S.mk=mark(p);S.mk.y=H(S.mk.x,S.mk.z)}const d=cam.position.distanceTo(S.mk),r=pt?.11:Math.max(1.0,d*.021);ring(S.mk,r,pt?.013:Math.max(.05,d*.0021));ringM.material.uniforms.k.value=S.back>.04?.95:.5;const o=S.back>1;ringM.material.uniforms.c.value.set(...(o?[3.2,.5,.25]:[2.5,2.25,1.8]))}
 trM.material.uniforms.k.value=S.st==='fly'?1:Math.max(0,trM.material.uniforms.k.value-dt*.8);trail();bits(dt);camStep(dt);lod();for(const m of grass)m.material.uniforms.cen.value.set(...gc())}
const CLX={wood:-.80,iron:-.71,putt:-.55};
const gcv=new V3();function gc(){cam.getWorldDirection(gcv);gcv.y=0;gcv.normalize();return[cam.position.x+gcv.x*6,cam.position.z+gcv.z*6]}

/* ---- a look at the hole before it is played: from the tee, along the turns, to the flag ---- */
const INTRO=6.4;let fly=null;
function flyPath(){const f=[[0,-9],...FL.rt,[pin.x,-pin.z]].map(q=>new V3(q[0],0,-q[1])),a=f[f.length-2],b=f[f.length-1],u=b.clone().sub(a).normalize();f[f.length-1]=b.clone().addScaledVector(u,-15);f.splice(1,0,f[0].clone().lerp(f[1],.35));const c=new T.CatmullRomCurve3(f);c.arcLengthDivisions=200;const ys=[];for(let i=0;i<=40;i++){const p=c.getPointAt(i/40);ys.push(Math.max(0,H(p.x,p.z)))}const ya=ys.map((_,i)=>{let m=0,s=0;for(let q=-5;q<=5;q++){const y=ys[cl(i+q,0,40)];s+=y;m=Math.max(m,y)}return mix(s/11,m,.6)});fly={c,y:t=>{const x=cl(t)*40,i=Math.min(39,x|0);return mix(ya[i],ya[i+1],x-i)}}}
function flyBy(){const t=cl(S.t/INTRO),u=t*t*t*(t*(t*6-15)+10)*.985,p=fly.c.getPointAt(u),h=mix(mix(4,FL.rt.length?15:9,sm(0,.35,u)),4.2,sm(.62,1,u));gp.set(p.x,fly.y(u)+h,p.z);const q=fly.c.getPointAt(Math.min(1,u+.16));gt.set(q.x,fly.y(Math.min(1,u+.16))+1,q.z);gt.lerp(new V3(pin.x,pin.y+.9,pin.z),FL.rt.length?sm(.45,.95,u):1);fov=portrait()?58:46}
