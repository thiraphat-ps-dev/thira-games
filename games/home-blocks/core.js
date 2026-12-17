const T=THREE,$=id=>document.getElementById(id),stage=$('stage'),fxL=$('fx'),cv=$('cv');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY='tg-homeblocks',PI=Math.PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=Math.random,pick=a=>a[rnd()*a.length|0];
const fmt=n=>Math.round(n).toLocaleString('en-US');
const shade=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
/* ---------- the lot: 20x17 tiles, house x3..16, z2..11 ---------- */
const W=20,D=17,GATE=[7,16],FY=.05;
const inside=(x,z)=>x>=3&&x<=16&&z>=2&&z<=11;
const inLot=(x,z)=>x>=0&&z>=0&&x<W&&z<D;
function roomAt(x,z){if(!inside(x,z))return x>=5&&x<=10&&z>=12&&z<=13?'porch':'garden';if(z<7)return x<9?'bed':x<13?'bath':'study';return x<11?'living':'kitchen'}
const RN={living:'Living room',kitchen:'Kitchen',bed:'Bedroom',bath:'Bathroom',study:'Den',porch:'Porch',garden:'Garden'};
const INR=['living','kitchen','bed','bath','study'];
const hk=(x,z)=>'h'+x+','+z,vk=(x,z)=>'v'+x+','+z;
const WALLS=new Set,WINS=new Set;
for(let x=3;x<17;x++){WALLS.add(hk(x,2));if(x!==7)WALLS.add(hk(x,12));if(x!==5&&x!==10&&x!==14)WALLS.add(hk(x,7))}
for(let z=2;z<12;z++){WALLS.add(vk(3,z));if(z!==9)WALLS.add(vk(17,z))}
for(let z=2;z<7;z++){WALLS.add(vk(9,z));WALLS.add(vk(13,z))}
WALLS.add(vk(11,7));WALLS.add(vk(11,11));
['h5,2','h6,2','h11,2','h15,2','h4,12','h5,12','h9,12','h13,12','h14,12','v3,4','v3,9','v17,4','v17,11'].forEach(k=>WINS.add(k));
const DOORS=[{e:hk(7,12),t:[[7,11],[7,12]],ext:1,x:7.5,z:12,ax:'h'},{e:hk(5,7),t:[[5,6],[5,7]]},{e:hk(10,7),t:[[10,6],[10,7]]},{e:hk(14,7),t:[[14,6],[14,7]]},{e:vk(17,9),t:[[16,9],[17,9]],ext:1,x:17,z:9.5,ax:'v'}];
const RES=new Set;DOORS.forEach(d=>d.t.forEach(([x,z])=>RES.add(x+z*W)));
[[7,13],[7,14],[7,15],[7,16]].forEach(([x,z])=>RES.add(x+z*W));
const occ=new Int32Array(W*D),rugO=new Int32Array(W*D),artE=new Map;
const isBlk=(x,z)=>occ[x+z*W]>0;
function edgeB(x,z,nx,nz){return nx!==x?WALLS.has(vk(Math.max(x,nx),z)):WALLS.has(hk(x,Math.max(z,nz)))}
function canStep(x,z,dx,dz,blk){const nx=x+dx,nz=z+dz;if(!inLot(nx,nz)||blk(nx,nz))return false;if(!dx||!dz)return!edgeB(x,z,nx,nz);
  if(blk(nx,z)||blk(x,nz))return false;return!edgeB(x,z,nx,z)&&!edgeB(x,z,x,nz)&&!edgeB(nx,z,nx,nz)&&!edgeB(x,nz,nx,nz)}
const NB=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.42],[1,-1,1.42],[-1,1,1.42],[-1,-1,1.42]];
const DIST=new Float32Array(W*D),PREV=new Int32Array(W*D),VIS=new Uint8Array(W*D);
function flood(sx,sz,blk=isBlk){DIST.fill(1e9);PREV.fill(-1);VIS.fill(0);const s=sx+sz*W;DIST[s]=0;const open=[s];
  while(open.length){let bi=0;for(let i=1;i<open.length;i++)if(DIST[open[i]]<DIST[open[bi]])bi=i;const c=open[bi];open[bi]=open[open.length-1];open.pop();if(VIS[c])continue;VIS[c]=1;
    const cx=c%W,cz=c/W|0;for(const[dx,dz,k]of NB){if(!canStep(cx,cz,dx,dz,blk))continue;const n=cx+dx+(cz+dz)*W,nd=DIST[c]+k;if(nd<DIST[n]){DIST[n]=nd;PREV[n]=c;open.push(n)}}}}
function pathTo(i){const p=[];while(i>=0){p.push([i%W,i/W|0]);i=PREV[i]}p.reverse();return p}
/* ---------- voxel geometry: boxes baked into one vertex-coloured mesh ---------- */
const FACES=[[[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],[[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],[[0,1,0],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]],
  [[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]]];
const _c=new T.Color(),CCM=new Map;
const col=c=>{let v=CCM.get(c);if(!v){_c.set(c);v=[_c.r,_c.g,_c.b];CCM.set(c,v)}return v};
function vox(parts){const P=[],N=[],Cl=[],I=[];let n=0;
  for(const p of parts){const[x,y,z,w,h,d,c]=p,hw=w/2,hh=h/2,hd=d/2;
    for(let f=0;f<6;f++){const[nr,cs]=FACES[f],cc=col(Array.isArray(c)?c[f]:c),k=f===2?1.05:f===3?.75:1;
      for(const s of cs){P.push(x+s[0]*hw,y+hh+s[1]*hh,z+s[2]*hd);N.push(nr[0],nr[1],nr[2]);Cl.push(cc[0]*k,cc[1]*k,cc[2]*k)}
      I.push(n,n+1,n+2,n,n+2,n+3);n+=4}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(Cl,3));g.setIndex(I);g.computeBoundingSphere();return g}
const VM=new T.MeshLambertMaterial({vertexColors:true});
function mesh(parts,mat=VM,sh=true){const m=new T.Mesh(vox(parts),mat);m.castShadow=sh;m.receiveShadow=true;return m}
/* ---------- renderer, scene, lights ---------- */
const ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.setPixelRatio(Math.min(2,devicePixelRatio||1));
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;
const scene=new T.Scene();scene.background=new T.Color('#bfe6ff');scene.fog=new T.Fog('#bfe6ff',70,150);
const cam=new T.PerspectiveCamera(30,1,1,400);
const hemi=new T.HemisphereLight('#fff6e8','#8fb07a',1.25);scene.add(hemi);
const sun=new T.DirectionalLight('#fff0d8',2.2);sun.castShadow=true;const SMS=Math.min(screen.width,screen.height)>700?2048:1024;sun.shadow.mapSize.set(SMS,SMS);
Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:120});sun.shadow.bias=-.0008;sun.shadow.normalBias=.03;sun.target.position.set(10,0,8.5);scene.add(sun,sun.target);
const roomL={};const RC={bed:[6,4.5],bath:[11,4.5],study:[15,4.5],living:[7,9.5],kitchen:[14,9.5],porch:[8,13.5]};
for(const k in RC){const l=new T.PointLight('#ffc98a',0,k==='porch'?7:9,1.4);l.position.set(RC[k][0],k==='porch'?2.2:1.9,RC[k][1]);scene.add(l);roomL[k]=l}
/* ---------- palette ---------- */
const WALLC=['#f6e7d0','#fde8b0','#e3d5f0','#cfeee8','#f3d6c4','#d6e6f6','#f6d0d8','#e0ecc8','#ffffff','#c9b8a6'];
const FLOORC=[['#c99b6d','#bd8f62'],['#ece5d6','#ddd2bd'],['#b8c9a6','#adc09a'],['#cfe6ea','#bcd8de'],['#a87b55','#9c704c'],['#e8c6a0','#dcb991'],['#9fb3cf','#93a8c6'],['#d8a7a7','#cd9a9a'],['#6f6b73','#66626a']];
const DEFP={living:[0,0],kitchen:[1,1],bed:[2,2],bath:[3,3],study:[4,4]};
/* ---------- static world: ground, street, fence, trees ---------- */
const world=new T.Group();scene.add(world);
{const p=[];const gr=['#93cd6c','#8cc766','#97d070','#88c262'];
  p.push([10,-.6,8.5,90,.5,80,'#86c062']);
  for(let x=0;x<W;x++)for(let z=0;z<D;z++){if(inside(x,z))continue;const r=roomAt(x,z);let c=gr[(x*7+z*13+x*z)%4];
    if(r==='porch')c=(x+z)%2?'#d9d2c3':'#cfc7b6';
    if(x===7&&z>=13)c=(z%2)?'#e3dccd':'#d7cfbe';
    p.push([x+.5,-.1,z+.5,1,r==='porch'?.15:.1,1,c])}
  p.push([10,-.1,17.4,90,.1,.8,'#e6e0d2'],[10,-.12,19.6,90,.1,3.6,'#5d6068']);for(let x=-30;x<50;x+=3)p.push([x,-.02,19.6,1.4,.02,.14,'#f3e9c8']);
  /* fence with a gate gap at x=7 */
  const F='#fffaf0';for(let x=0;x<=W;x++){if(x!==7&&x!==8)p.push([x,0,17,.14,.75,.14,F]);if(x<W&&x!==7)p.push([x+.5,.45,17,1,.08,.06,F],[x+.5,.2,17,1,.08,.06,F])}
  for(let z=0;z<=17;z++){p.push([0,0,z,.14,.75,.14,F],[W,0,z,.14,.75,.14,F]);if(z<17)p.push([0,.45,z+.5,.06,.08,1,F],[0,.2,z+.5,.06,.08,1,F],[W,.45,z+.5,.06,.08,1,F],[W,.2,z+.5,.06,.08,1,F])}
  for(let x=0;x<W;x++)p.push([x+.5,.45,0,1,.08,.06,F],[x+.5,.2,0,1,.08,.06,F]);
  /* mailbox */
  p.push([6.2,0,16.6,.1,.8,.1,'#8d6240'],[6.2,.8,16.6,.32,.26,.42,'#4b8fd6']);
  const tree=(x,z,s)=>{p.push([x,0,z,.35*s,1.4*s,.35*s,'#8a5a35']);const L=['#5aa64f','#4f9b46','#62b357'];p.push([x,1.2*s,z,1.7*s,1.1*s,1.7*s,L[0]],[x+.2*s,2.2*s,z-.1*s,1.2*s,.8*s,1.2*s,L[1]],[x-.3*s,1.5*s,z+.4*s,.9*s,.7*s,.9*s,L[2]])};
  [[-2.5,3,1.2],[-3,12,1],[23,5,1.3],[22.5,14,1],[1.5,15.3,.8],[18.6,1.3,.85],[-6,-3,1.4],[27,-2,1.2],[12,-4,1.3],[-8,8,1.1],[30,10,1.2]].forEach(t=>tree(...t));
  const hedge=(x,z,w,d)=>p.push([x,0,z,w,.7,d,'#4f9b46'],[x,.7,z,w-.1,.1,d-.1,'#5aa64f']);
  hedge(.9,6,.9,4);hedge(19.1,8,.9,5);
  /* a neighbour's house far away for depth */
  p.push([-12,0,4,8,3,7,'#f0c9a8'],[-12,3,4,8.6,.5,7.6,'#a35a46'],[-12,3.5,4,7,.5,6,'#a35a46'],[32,0,6,9,3,8,'#cfe0f0'],[32,3,6,9.6,.5,8.6,'#5f6f8f'],[32,3.5,6,8,.5,7,'#5f6f8f']);
  const g=mesh(p);g.castShadow=false;world.add(g);
  const tr=[];[[-2.5,3,1.2],[-3,12,1],[23,5,1.3],[22.5,14,1],[1.5,15.3,.8],[18.6,1.3,.85]].forEach(([x,z,s])=>tr.push([x,0,z,1.7*s,2.8*s,1.7*s,'#5aa64f']));
  const ts=mesh(tr);ts.material=new T.MeshBasicMaterial({colorWrite:false});ts.castShadow=true;ts.receiveShadow=false;world.add(ts)}
/* ---------- floors (rebuilt when painted) ---------- */
let floorM=null;
function buildFloor(){if(floorM){world.remove(floorM);floorM.geometry.dispose()}const p=[];
  for(let x=3;x<17;x++)for(let z=2;z<12;z++){const r=roomAt(x,z),fc=FLOORC[S.paint[r][1]];let c=fc[(r==='living'||r==='study'?x:x+z)%2];p.push([x+.5,-.1,z+.5,1,.15,1,c])}
  for(const d of DOORS){const[x,z]=d.t[0],[x2,z2]=d.t[1];if(d.ax==='h'||d.e[0]==='h')p.push([(x+x2)/2+.5,.04,Math.max(z,z2),.9,.02,.22,'#a07850']);else p.push([Math.max(x,x2),.04,(z+z2)/2+.5,.22,.02,.9,'#a07850'])}
  floorM=mesh(p);floorM.castShadow=false;world.add(floorM)}
/* ---------- walls: each straight run has a low skirt and an upper part that folds down in cut-away view ---------- */
const WH=2.3,WL=.42,WT=.16;let wallG=new T.Group();world.add(wallG);const runs=[];
const GLASS=new T.MeshLambertMaterial({color:'#bfe3f5',emissive:'#ffb85c',emissiveIntensity:0});
function wallRuns(){const out=[];const seen=new Set;
  for(const k of WALLS){if(seen.has(k))continue;const h=k[0]==='h';const[a,b]=k.slice(1).split(',').map(Number);
    let s=h?a:b;while(WALLS.has(h?hk(s-1,b):vk(a,s-1)))s--;let e=s;const seg=[];while(WALLS.has(h?hk(e,b):vk(a,e))){const kk=h?hk(e,b):vk(a,e);seen.add(kk);seg.push(kk);e++}
    out.push({h,line:h?b:a,s,e,keys:seg})}
  return out}
function sideRoom(h,line,i,side){const x=h?i:line+(side<0?-1:0),z=h?line+(side<0?-1:0):i;return inside(x,z)?roomAt(x,z):null}
function buildWalls(){world.remove(wallG);wallG.traverse(o=>o.geometry&&o.geometry.dispose());wallG=new T.Group();world.add(wallG);runs.length=0;
  const SID='#f2d18b',TRIM='#fffaf0';
  for(const r of wallRuns()){const lo=[],up=[],gl=[];
    for(let i=r.s;i<r.e;i++){const k=r.h?hk(i,r.line):vk(r.line,i);const rA=sideRoom(r.h,r.line,i,-1),rB=sideRoom(r.h,r.line,i,1);
      const cA=rA?WALLC[S.paint[rA][0]]:SID,cB=rB?WALLC[S.paint[rB][0]]:SID;
      /* face colours: +x,-x,+y,-y,+z,-z */
      const fc=r.h?[cB,cB,TRIM,cB,cB,cA]:[cB,cA,TRIM,cB,cB,cB];
      const L=1+(i===r.e-1?WT/2:0)+(i===r.s?WT/2:0),off=(i===r.e-1?WT/4:0)-(i===r.s?WT/4:0),c=i+.5+off;
      const bx=(y,h,f)=>r.h?[c,y,r.line,L,h,WT,f]:[r.line,y,c,WT,h,L,f];
      const base=r.h?[cB,cB,TRIM,cB,shade(cB,.8),shade(cA,.8)]:[shade(cB,.8),shade(cA,.8),TRIM,cB,cB,cB];
      lo.push(bx(0,WL,fc),bx(0,.1,base.map((q,j)=>j===2?TRIM:q)));
      if(WINS.has(k)){up.push(bx(0,.45,fc),bx(1.6,WH-WL-1.6,fc));const g2=r.h?[c,.5,r.line,.8,1.05,.05,'#bfe3f5']:[r.line,.5,c,.05,1.05,.8,'#bfe3f5'];gl.push(g2);
        const fr=(dx,y,w,h)=>r.h?[c+dx,y,r.line,w,h,WT+.04,TRIM]:[r.line,y,c+dx,WT+.04,h,w,TRIM];
        up.push(r.h?[c,.42,r.line,.96,.08,WT+.16,TRIM]:[r.line,.42,c,WT+.16,.08,.96,TRIM],fr(0,.5,.06,1.05),fr(-.44,.45,.12,1.15),fr(.44,.45,.12,1.15),fr(0,1.52,.96,.08),fr(0,1.02,.84,.05));}
      else up.push(bx(0,WH-WL,fc));
      up.push(bx(WH-WL-.06,.06,TRIM))}
    const g=new T.Group();g.add(mesh(lo));const u=new T.Group();u.position.y=WL;u.add(mesh(up));if(gl.length){const gm=new T.Mesh(vox(gl),GLASS);u.add(gm)}g.add(u);wallG.add(g);
    let ext=false,nx=0,nz=0;if(r.h){if(r.line===2){ext=true;nz=-1}if(r.line===12){ext=true;nz=1}}else{if(r.line===3){ext=true;nx=-1}if(r.line===17){ext=true;nx=1}}
    runs.push({u,ext,nx,nz,keys:r.keys,h:1,th:1})}
  /* door frames */
  const fp=[];for(const d of DOORS){const h=d.e[0]==='h';const[a,b]=d.e.slice(1).split(',').map(Number);const c=(h?a:b)+.5;
    const F='#fffaf0';if(h)fp.push([c-.5,0,b,.1,2,WT+.04,F],[c+.5,0,b,.1,2,WT+.04,F],[c,1.95,b,1.1,.12,WT+.04,F]);else fp.push([a,0,c-.5,WT+.04,2,.1,F],[a,0,c+.5,WT+.04,2,.1,F],[a,1.95,c,WT+.04,.12,1.1,F])}
  const df=mesh(fp);df.userData.door=1;wallG.add(df);runs.push({u:df,ext:false,nx:0,nz:0,keys:[],h:1,th:1,frame:1});
  updArt()}
/* front and side doors swing open when someone is close */
const doorP=[];
{for(const d of DOORS.filter(d=>d.ext)){const g=new T.Group();const h=d.ax==='h';g.position.set(h?d.x-.45:d.x,FY,h?d.z:d.z-.45);
  const m=mesh(h?[[.45,0,0,.9,1.92,.08,'#c8553d'],[.78,.9,.06,.06,.06,.06,'#ffc23d'],[.45,1.3,.05,.4,.4,.02,'#bfe3f5']]:[[0,0,.45,.08,1.92,.9,'#7fa6d6'],[.06,.9,.78,.06,.06,.06,'#ffc23d']]);g.add(m);world.add(g);doorP.push({g,d,a:0})}}
/* ---------- roof (house view) ---------- */
const ROOFM=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:0});
const roof=(()=>{const p=[];for(let k=0;k<6;k++){const z0=1.55+k*.9,z1=12.45-k*.9,c=k%2?'#c8553d':'#d2644a';p.push([10,WH+k*.34,(z0+z1)/2,15.1,.34,z1-z0,c])}
  p.push([10,WH+6*.34,7,15.1,.12,.5,'#a8432f'],[14,WH,4,.8,3.2,.8,'#b5715a'],[14,WH+3.2,4,.95,.18,.95,'#8d5a48']);
  const m=new T.Mesh(vox(p),ROOFM);m.castShadow=true;m.visible=false;world.add(m);return m})();
/* ---------- furniture models (local: footprint centred, front is +z) ---------- */
const leg4=(w,d,h,c,t=.08)=>[[-w/2+t/2,0,-d/2+t/2,t,h,t,c],[w/2-t/2,0,-d/2+t/2,t,h,t,c],[-w/2+t/2,0,d/2-t/2,t,h,t,c],[w/2-t/2,0,d/2-t/2,t,h,t,c]];
function bedM(w,fr,bl,pil,tier){const Wd=w-.1,p=[...leg4(Wd,1.9,.18,shade(fr,.8),.1),[0,.16,0,Wd,.12,1.9,fr],[0,.28,.02,Wd-.06,.16,1.84,'#fbf8f2'],[0,0,-.92,Wd+.04,tier>1?.95:.72,.12,fr]];
  const n=w>1?2:1;for(let i=0;i<n;i++){const x=n>1?(i?.45:-.45):0;p.push([x,.44,-.66,.6,.11,.34,pil])}
  p.push([0,.44,.28,Wd+.02,.07,1.26,bl],[0,.44,-.32,Wd+.02,.08,.1,shade(bl,1.25)]);
  if(tier>1)p.push([0,.95,-.92,Wd+.14,.07,.18,shade(fr,1.15)],[0,0,.92,Wd+.04,.5,.1,fr]);
  if(tier>2)for(let i=0;i<4;i++)p.push([-.6+i*.4,.515,.35,.2,.01,.2,i%2?'#ffd98a':'#f6a6b8'],[-.4+i*.4,.515,.65,.2,.01,.2,i%2?'#f6a6b8':'#ffd98a']);
  if(tier===1)p.push([.3,.51,.5,.18,.01,.12,'#5f87c0']);
  return{p}}
function sofaM(c,c2,plush){const p=[...leg4(1.9,.8,.1,'#6b4a30'),[0,.1,0,1.96,.3,.86,c],[0,.4,-.32,1.96,.5,.22,c],[-.89,.4,.04,.18,.24,.78,c],[.89,.4,.04,.18,.24,.78,c],[-.43,.4,.06,.8,.1,.62,c2],[.43,.4,.06,.8,.1,.62,c2]];
  if(plush)p.push([-.43,.5,-.17,.72,.34,.12,c2],[.43,.5,-.17,.72,.34,.12,c2],[-.62,.5,-.05,.26,.26,.1,'#f4c542'],[.66,.5,-.05,.24,.24,.1,'#e8613f'],[0,0,.43,1.96,.1,.02,shade(c,.8)]);
  else p.push([.2,.5,.1,.2,.02,.16,shade(c2,.85)]);
  return{p}}
function chairM(x,z,dir,c){/* dir: which side the back is on: [dx,dz] */const p=[...leg4(.44,.44,.42,shade(c,.8),.07).map(q=>(q[0]+=x,q[2]+=z,q)),[x,.42,z,.46,.07,.46,c]];
  const[bx,bz]=dir;p.push(bx?[x+bx*.2,.49,z,.07,.5,.44,c]:[x,.49,z+bz*.2,.44,.5,.07,c]);return p}
const BOOKC=['#e8613f','#4b8fd6','#f4c542','#3fae6b','#9a7ad6','#f29bb4','#38b2a6','#fffaf0'];
const MODELS={
  cot:()=>bedM(1,'#b98a5e','#7fa6d6','#ffffff',1),
  bed:()=>bedM(1,'#8d6240','#e0735a','#fff6e0',2),
  dbed:()=>bedM(2,'#f3efe6','#9fc6e8','#ffffff',3),
  sofa:()=>sofaM('#9aa58c','#a9b39b',0),
  sofa2:()=>sofaM('#d9825b','#e69a74',1),
  bistro:()=>({p:[[0,0,0,.46,.04,.46,'#3d3f46'],[0,0,0,.1,.72,.1,'#3d3f46'],[0,.72,0,.84,.06,.84,'#fffaf0'],[0,.78,0,.2,.08,.2,'#4b8fd6'],[0,.86,0,.06,.14,.06,'#3fae6b'],[.03,.98,0,.1,.08,.08,'#f29bb4'],...chairM(-1,0,[-1,0],'#c98a5e'),...chairM(1,0,[1,0],'#c98a5e')]}),
  ftable:()=>({p:[...leg4(1.7,.9,.72,'#8d6240',.1),[0,.72,0,1.86,.07,1.02,'#b9875a'],[0,.79,0,1.2,.01,.36,'#fffaf0'],[-.2,.8,0,.24,.12,.24,'#fffaf0'],[-.2,.85,0,.12,.14,.12,'#e8613f'],[.35,.8,0,.3,.04,.3,'#f4c542'],
    ...chairM(-.5,-1,[0,-1],'#7fa6d6'),...chairM(.5,-1,[0,-1],'#7fa6d6'),...chairM(-.5,1,[0,1],'#7fa6d6'),...chairM(.5,1,[0,1],'#7fa6d6')]}),
  fridge:()=>({p:[[0,0,-.08,.82,1.75,.76,'#f2f5f7'],[0,1.05,.3,.8,.02,.02,'#c9d0d8'],[.3,1.15,.31,.05,.32,.05,'#9aa3ad'],[.3,.62,.31,.05,.26,.05,'#9aa3ad'],[-.18,1.32,.305,.1,.1,.02,'#e8613f'],[-.05,1.45,.305,.12,.08,.02,'#f4c542'],[-.2,1.5,.305,.16,.2,.01,'#fffaf0'],[0,1.75,-.1,.4,.18,.3,'#f4c542']]}),
  stove:()=>({p:[[0,0,-.05,.86,.86,.8,'#e9e4da'],[0,.86,-.05,.9,.05,.84,'#3a3d45'],[-.2,.91,-.15,.24,.02,.24,'#666'],[.2,.91,.05,.24,.02,.24,'#666'],[0,.22,.36,.6,.36,.02,'#4a3a33'],[0,.62,.36,.6,.04,.04,'#9aa3ad'],[-.25,.75,.36,.06,.06,.04,'#3a3d45'],[.25,.75,.36,.06,.06,.04,'#3a3d45'],[.2,.93,-.2,.3,.12,.3,'#9aa3ad']]}),
  stove2:()=>({p:[[0,0,-.05,.9,.88,.8,'#d9553d'],[0,.88,-.05,.94,.06,.84,'#2b2d33'],[-.22,.94,-.18,.22,.02,.22,'#777'],[.22,.94,-.18,.22,.02,.22,'#777'],[-.22,.94,.12,.22,.02,.22,'#777'],[.22,.94,.12,.22,.02,.22,'#777'],[0,.2,.36,.64,.4,.02,'#3a2a26'],[0,.66,.37,.7,.05,.05,'#e9e4da'],[-.3,.78,.36,.07,.07,.04,'#fffaf0'],[-.1,.78,.36,.07,.07,.04,'#fffaf0'],[.1,.78,.36,.07,.07,.04,'#fffaf0'],[.3,.78,.36,.07,.07,.04,'#fffaf0'],[0,.94,-.4,.94,.4,.06,'#d9553d'],[-.2,1,-.15,.32,.2,.32,'#c9d0d8']]}),
  counter:()=>({p:[[0,0,-.05,.9,.86,.8,'#9fc2b6'],[0,.86,-.05,.94,.06,.84,'#f6f1e6'],[0,.6,.36,.5,.04,.04,'#fffaf0'],[0,.92,-.1,.34,.06,.34,'#fffaf0'],[-.05,.98,-.1,.12,.12,.12,'#e8613f'],[.08,.98,-.04,.12,.12,.12,'#f4c542'],[.05,.98,-.18,.1,.14,.1,'#3fae6b'],[-.3,.92,-.3,.16,.3,.16,'#c9d0d8']]}),
  sink:()=>({p:[[0,0,-.12,.7,.8,.56,'#eef3f5'],[0,.8,-.12,.76,.08,.62,'#ffffff'],[0,.84,-.08,.48,.05,.38,'#bfe3f5'],[0,.88,-.36,.06,.2,.06,'#c9d0d8'],[0,1.04,-.29,.06,.05,.18,'#c9d0d8'],[-.2,.88,-.36,.1,.04,.06,'#c9d0d8'],[.22,.88,-.3,.1,.06,.08,'#f29bb4']]}),
  toilet:()=>({p:[[0,.35,-.34,.5,.52,.2,'#ffffff'],[0,0,-.05,.38,.42,.5,'#ffffff'],[0,.42,-.03,.44,.05,.52,'#e6eef2'],[0,.87,-.34,.54,.05,.24,'#e6eef2'],[.2,.78,-.24,.08,.03,.06,'#9aa3ad']]}),
  toilet2:()=>({p:[[0,.35,-.34,.52,.6,.2,'#ffffff'],[0,0,-.05,.4,.42,.52,'#ffffff'],[0,.42,-.03,.46,.06,.54,'#f6a6b8'],[0,.95,-.34,.58,.06,.26,'#ffc23d'],[.22,.82,-.23,.08,.04,.06,'#ffc23d'],[-.28,.2,-.2,.12,.4,.12,'#ffc23d'],[-.28,.6,-.2,.2,.12,.2,'#fffaf0']]}),
  shower:()=>({p:[[0,0,0,.94,.08,.94,'#dfe9ee'],[0,.08,-.44,.94,1.95,.06,'#a8d8e8'],[-.44,.08,0,.06,1.95,.94,'#cfeefa'],[.44,.08,0,.06,1.95,.94,'#cfeefa'],[0,1.95,-.28,.18,.06,.22,'#c9d0d8'],[0,1.2,-.38,.05,.8,.05,'#c9d0d8'],[0,2.03,0,.94,.05,.94,'#fffaf0'],[.25,1,-.38,.14,.2,.06,'#f4c542']]}),
  tub:()=>({p:[[0,.06,0,1.9,.5,.9,'#ffffff'],[0,.4,0,1.6,.18,.62,'#a9dcef'],[0,.56,0,1.9,.04,.9,'#f6f8fa'],[-.82,0,-.36,.1,.08,.1,'#ffc23d'],[.82,0,-.36,.1,.08,.1,'#ffc23d'],[-.82,0,.36,.1,.08,.1,'#ffc23d'],[.82,0,.36,.1,.08,.1,'#ffc23d'],[.88,.6,0,.08,.3,.08,'#c9d0d8'],[.8,.86,0,.2,.05,.06,'#c9d0d8'],[.2,.58,0,.3,.05,.3,'#ffffff'],[-.4,.58,.1,.2,.05,.2,'#ffffff']]}),
  tv:()=>({p:[[0,0,-.1,.9,.45,.6,'#b9875a'],[0,.12,.21,.8,.02,.02,'#8d6240'],[0,.45,-.15,.72,.52,.42,'#4a4f5a'],[-.12,.97,-.15,.03,.26,.03,'#3a3d45'],[.12,.97,-.15,.03,.22,.03,'#3a3d45'],[.27,.58,.065,.06,.06,.02,'#e8613f']],g:[[-.05,.52,.065,.52,.38,.01,'#9fe0ff']]}),
  tv2:()=>({p:[[0,0,-.12,1.9,.42,.52,'#5d4a3f'],[0,.42,-.3,.3,.1,.2,'#2b2d33'],[0,.5,-.3,1.66,.9,.08,'#2b2d33'],[-.8,.42,-.12,.18,.5,.3,'#3a3d45'],[.8,.42,-.12,.18,.5,.3,'#3a3d45'],[-.5,.12,.15,.5,.24,.02,'#4a3a33'],[.5,.12,.15,.5,.24,.02,'#4a3a33']],g:[[0,.55,-.255,1.56,.8,.01,'#9fe0ff']]}),
  arcade:()=>({p:[[0,0,-.08,.8,1.75,.66,'#7a5cc4'],[0,.85,.25,.8,.1,.24,'#2b2b33'],[-.15,.95,.28,.05,.14,.05,'#e8613f'],[-.15,1.09,.28,.1,.08,.1,'#e8613f'],[.08,.95,.28,.07,.03,.07,'#f4c542'],[.22,.95,.28,.07,.03,.07,'#3fae6b'],[-.42,0,-.08,.04,1.75,.66,'#f4c542'],[.42,0,-.08,.04,1.75,.66,'#f4c542']],g:[[0,1.08,.255,.62,.44,.01,'#8af0c8'],[0,1.56,.255,.72,.16,.01,'#ffd85a']]}),
  books:()=>{const p=[[-.43,0,-.2,.06,1.8,.46,'#8d6240'],[.43,0,-.2,.06,1.8,.46,'#8d6240'],[0,0,-.42,.92,1.8,.04,'#7a5236']];for(const y of[0,.44,.88,1.32,1.76])p.push([0,y,-.2,.92,.05,.46,'#a07050']);
    let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;for(const y of[.05,.49,.93,1.37]){let x=-.38;while(x<.3){const w=.06+r()*.07,h=.26+r()*.12;p.push([x+w/2,y,-.2,w,h,.34,BOOKC[r()*8|0]]);x+=w+.01}}p.push([.2,1.81,-.2,.2,.18,.2,'#3fae6b']);return{p}},
  desk:()=>({p:[...leg4(1.8,.56,.72,'#8d6240',.08).map(q=>(q[2]-=.18,q)),[0,.72,-.18,1.9,.06,.6,'#c99b6d'],[-.2,.78,-.36,.6,.04,.2,'#3a3d45'],[-.2,.82,-.36,.06,.1,.06,'#3a3d45'],[-.2,.92,-.36,.66,.42,.06,'#3a3d45'],[-.2,.79,-.1,.46,.03,.16,'#e9e4da'],[.15,.79,-.08,.08,.03,.12,'#e9e4da'],[.62,.78,-.3,.14,.18,.14,'#e8613f'],[.62,.96,-.3,.2,.04,.2,'#f4c542'],
    [-.2,0,.28,.06,.42,.06,'#3a3d45'],[-.2,0,.28,.4,.04,.06,'#3a3d45'],[-.2,0,.28,.06,.04,.4,'#3a3d45'],[-.2,.42,.28,.44,.07,.42,'#e8613f'],[-.2,.49,.47,.42,.46,.07,'#e8613f']],g:[[-.2,.96,-.325,.58,.34,.01,'#bfe8ff']]}),
  easel:()=>({p:[[-.26,0,.05,.05,1.45,.05,'#b9875a'],[.26,0,.05,.05,1.45,.05,'#b9875a'],[0,0,-.25,.05,1.35,.05,'#b9875a'],[0,.6,.08,.66,.05,.1,'#b9875a'],[0,.66,.1,.62,.66,.04,'#fffaf0'],[-.12,1.02,.125,.16,.16,.01,'#f4c542'],[0,.7,.125,.62,.2,.01,'#9fd48a'],[.14,.86,.125,.2,.14,.01,'#e8613f'],[.35,.6,.2,.16,.03,.12,'#e9d6b8'],[.32,.63,.18,.04,.02,.04,'#4b8fd6'],[.38,.63,.22,.04,.02,.04,'#e8613f']]}),
  bike:()=>({p:[[0,0,0,.24,.06,.9,'#3a3d45'],[0,.06,.32,.08,.92,.08,'#3a3d45'],[0,.98,.32,.54,.05,.07,'#3a3d45'],[-.27,.98,.32,.07,.05,.14,'#e8613f'],[.27,.98,.32,.07,.05,.14,'#e8613f'],[0,.06,-.22,.07,.6,.07,'#3a3d45'],[0,.66,-.22,.24,.07,.32,'#2b2d33'],[0,.12,.08,.08,.38,.38,'#e8613f'],[0,.24,.08,.12,.12,.12,'#c9d0d8']]}),
  phone:()=>({p:[...leg4(.5,.5,.6,'#8d6240',.06),[0,.6,0,.56,.05,.56,'#b9875a'],[0,.65,0,.26,.1,.2,'#e8613f'],[0,.75,0,.3,.05,.07,'#e8613f'],[0,.75,0,.1,.03,.07,'#c8402a'],[-.16,.65,.12,.12,.02,.16,'#fffaf0']]}),
  plant:()=>({p:[[0,0,0,.42,.36,.42,'#c9683f'],[0,.33,0,.46,.06,.46,'#d8794f'],[0,.36,0,.36,.02,.36,'#5a3d2a'],[0,.38,0,.1,.4,.1,'#3d8540'],[-.12,.6,0,.32,.26,.32,'#4f9f4a'],[.12,.76,.06,.3,.3,.3,'#3d8540'],[0,.98,-.05,.26,.24,.26,'#5aa64f'],[-.08,1.18,.03,.14,.16,.14,'#62b357']]}),
  lamp:()=>({p:[[0,0,0,.34,.05,.34,'#3a3d45'],[0,.05,0,.05,1.25,.05,'#3a3d45']],g:[[0,1.2,0,.46,.34,.46,'#fff1c9']]}),
  rug:()=>({p:[[0,0,0,1.84,.02,1.3,'#e69a74'],[0,0,0,1.3,.02,1.84,'#e69a74'],[0,0,0,1.64,.02,1.64,'#e69a74'],[0,.006,0,1.2,.02,1.2,'#f4c78a'],[0,.012,0,.7,.02,.7,'#e8613f']],flat:1}),
  rug2:()=>({p:[[0,0,0,1.86,.02,.92,'#7fa6d6'],[0,.006,0,1.6,.02,.66,'#d6e6f6'],...[-.6,-.2,.2,.6].map(x=>[x,.012,0,.12,.02,.66,'#7fa6d6'])],flat:1}),
  art:()=>({p:[[0,1.05,-.45,.82,.62,.05,'#8d6240'],[0,1.11,-.42,.7,.5,.02,'#bfe6ff'],[-.16,1.33,-.41,.14,.14,.01,'#f4c542'],[0,1.11,-.41,.7,.16,.01,'#7cc26a'],[.18,1.2,-.41,.24,.12,.01,'#5aa64f']],wall:1}),
  art2:()=>({p:[[0,1.0,-.45,.62,.72,.05,'#ffc23d'],[0,1.06,-.42,.5,.6,.02,'#f6d0d8'],[0,1.12,-.41,.3,.24,.01,'#f08a3c'],[-.11,1.36,-.41,.08,.1,.01,'#f08a3c'],[.11,1.36,-.41,.08,.1,.01,'#f08a3c'],[-.06,1.25,-.405,.04,.04,.01,'#2a2230'],[.06,1.25,-.405,.04,.04,.01,'#2a2230'],[0,1.17,-.405,.04,.03,.01,'#e8613f'],[0,1.06,-.41,.36,.06,.01,'#4b8fd6']],wall:1}),
  flowers:()=>({p:[[0,0,0,.9,.14,.9,'#7a5236'],...[[-.25,-.25,'#e8613f'],[.2,-.2,'#f4c542'],[-.2,.22,'#f29bb4'],[.25,.25,'#9a7ad6'],[0,0,'#fffaf0']].flatMap(([x,z,c])=>[[x,.14,z,.05,.3,.05,'#3d8540'],[x,.44,z,.16,.12,.16,c],[x,.47,z,.06,.08,.18,'#3d8540']])]}),
  hammock:()=>({p:[[-.92,0,0,.12,1.05,.12,'#8d6240'],[.92,0,0,.12,1.05,.12,'#8d6240'],[-.75,.85,0,.3,.04,.04,'#e9d6b8'],[.75,.85,0,.3,.04,.04,'#e9d6b8'],[0,.48,0,1.3,.1,.62,'#f0a25a'],[-.3,.49,0,.16,.1,.63,'#fffaf0'],[.3,.49,0,.16,.1,.63,'#fffaf0'],[-.62,.58,0,.1,.18,.5,'#f0a25a'],[.62,.58,0,.1,.18,.5,'#f0a25a']]}),
  gnome:()=>({p:[[0,0,0,.34,.06,.34,'#9aa3ad'],[0,.06,0,.26,.3,.24,'#4b8fd6'],[0,.26,.08,.22,.18,.1,'#ffffff'],[0,.36,0,.22,.16,.22,'#f6d2b5'],[0,.4,.115,.06,.05,.04,'#f29bb4'],[0,.5,0,.26,.12,.26,'#e8613f'],[0,.62,0,.16,.12,.16,'#e8613f'],[0,.74,-.03,.08,.1,.08,'#e8613f'],[.17,.1,0,.08,.2,.08,'#8d6240']]}),
  grill:()=>({p:[[-.2,0,-.15,.05,.62,.05,'#3a3d45'],[.2,0,-.15,.05,.62,.05,'#3a3d45'],[0,0,.15,.05,.62,.05,'#3a3d45'],[0,.6,0,.62,.24,.5,'#2b2d33'],[0,.84,0,.6,.04,.48,'#777'],[0,.88,-.22,.6,.3,.08,'#2b2d33'],[.44,.72,0,.26,.04,.44,'#b9875a'],[.44,.76,.05,.12,.05,.12,'#e8613f']]}),
};
/* catalogue. s = spots: a = approach tiles (local tile index), p = pose spot, y = seat height, f = facing, po = pose */
const FRONT=[{a:[[0,1]]}],AROUND=[{a:[[0,1],[1,0],[-1,0],[0,-1]]}];
const BEDS=[{a:[[1,0],[1,1],[-1,0],[-1,1],[0,2]],p:[0,.7],y:.58,f:0,po:'lie'}];
const SOFAS=[{a:[[0,1]],p:[-.45,-.05],y:.5,f:0,po:'sit'},{a:[[1,1]],p:[.45,-.05],y:.5,f:0,po:'sit'}];
const K={
  cot:{n:'Creaky cot',c:'sleep',p:90,w:1,d:2,t:1,a:['sleep'],s:BEDS,h:'It creaks. A lot.'},
  bed:{n:'Comfy bed',c:'sleep',p:360,w:1,d:2,t:2,dec:1,a:['sleep'],s:BEDS,h:'Faster sleep, better mornings'},
  dbed:{n:'Cloud double bed',c:'sleep',p:880,w:2,d:2,t:3,dec:2,a:['sleep'],s:[{a:[[-1,0],[-1,1],[0,2]],p:[-.45,.7],y:.58,f:0,po:'lie'},{a:[[2,0],[2,1],[1,2]],p:[.45,.7],y:.58,f:0,po:'lie'}],h:'Sleeps two. Like a cloud.'},
  sofa:{n:'Lumpy sofa',c:'sleep',p:140,w:2,d:1,t:1,a:['nap','dig'],s:SOFAS,seat:1,h:'Seats two, lumps free'},
  sofa2:{n:'Plush sofa',c:'sleep',p:460,w:2,d:1,t:2,dec:2,a:['nap','dig'],s:SOFAS,seat:1,h:'Comfier naps and TV'},
  bistro:{n:'Bistro set',c:'kitchen',p:120,w:3,d:1,t:1,dec:1,a:[],s:[{a:[[0,1],[0,-1],[-1,0]],p:[-.95,0],y:.49,f:PI/2,po:'sit'},{a:[[2,1],[2,-1],[3,0]],p:[.95,0],y:.49,f:-PI/2,po:'sit'}],seat:2,h:'Meals taste better at a table'},
  ftable:{n:'Family table',c:'kitchen',p:420,w:2,d:3,t:2,dec:2,a:[],s:[{a:[[0,-1],[-1,0]],p:[-.5,-.95],y:.49,f:0,po:'sit'},{a:[[1,-1],[2,0]],p:[.5,-.95],y:.49,f:0,po:'sit'},{a:[[0,3],[-1,2]],p:[-.5,.95],y:.49,f:PI,po:'sit'},{a:[[1,3],[2,2]],p:[.5,.95],y:.49,f:PI,po:'sit'}],seat:2,h:'Four seats, extra tasty meals'},
  fridge:{n:'Hum fridge',c:'kitchen',p:150,w:1,d:1,t:1,a:['cook','snack'],s:FRONT,el:1,h:'Snacks, and ingredients for cooking'},
  stove:{n:'Two-ring stove',c:'kitchen',p:170,w:1,d:1,t:1,a:['cook'],s:FRONT,el:1,h:'Cooks meals. Sometimes burns them.'},
  stove2:{n:'Chef range',c:'kitchen',p:560,w:1,d:1,t:2,dec:1,a:['cook'],s:FRONT,el:1,h:'Faster, tastier, rarely burns'},
  counter:{n:'Worktop',c:'kitchen',p:55,w:1,d:1,t:1,dec:1,a:[],h:'A tidy kitchen is a happy kitchen'},
  sink:{n:'Little sink',c:'bath',p:70,w:1,d:1,t:1,a:['wash'],s:FRONT,h:'Quick wash'},
  toilet:{n:'Plain loo',c:'bath',p:110,w:1,d:1,t:1,a:['loo'],s:[{a:[[0,1]],p:[0,.02],y:.47,f:0,po:'sit'}],h:'Does the job'},
  toilet2:{n:'Heated throne',c:'bath',p:380,w:1,d:1,t:2,dec:1,a:['loo'],s:[{a:[[0,1]],p:[0,.02],y:.48,f:0,po:'sit'}],h:'Warm seat, small joy'},
  shower:{n:'Drip shower',c:'bath',p:230,w:1,d:1,t:1,a:['shower'],s:[{a:[[0,1]],p:[0,0],y:.08,f:0,po:'stand'}],h:'Clean in a hurry'},
  tub:{n:'Bubble tub',c:'bath',p:580,w:2,d:1,t:2,dec:2,a:['bath'],s:[{a:[[0,1],[1,1]],p:[-.45,0],y:.22,f:PI/2,po:'sit'}],h:'Clean, calm and a bit of fun'},
  tv:{n:'Tiny TV',c:'fun',p:160,w:1,d:1,t:1,a:['tv'],el:1,tv:1,h:'Fun. Better from a sofa.'},
  tv2:{n:'Big screen',c:'fun',p:640,w:2,d:1,t:2,dec:1,a:['tv'],el:1,tv:1,h:'Much more fun per minute'},
  arcade:{n:'Arcade cabinet',c:'fun',p:480,w:1,d:1,t:2,dec:1,a:['arcade'],s:FRONT,el:1,h:'Loads of fun, a bit loud'},
  books:{n:'Bookshelf',c:'fun',p:130,w:1,d:1,t:1,dec:1,a:['read'],s:FRONT,h:'Reading builds Logic'},
  desk:{n:'Desk + computer',c:'fun',p:320,w:2,d:1,t:1,a:['work','play','chatweb'],s:[{a:[[0,1],[1,1],[-1,0]],p:[-.2,.26],y:.49,f:PI,po:'sit'}],el:1,h:'Freelance for coins, games, chat'},
  easel:{n:'Easel',c:'fun',p:190,w:1,d:1,t:1,dec:1,a:['paint'],s:FRONT,h:'Paint pictures to sell'},
  bike:{n:'Exercise bike',c:'fun',p:240,w:1,d:1,t:1,a:['bike'],s:[{a:[[-1,0],[1,0],[0,-1],[0,1]],p:[0,-.2],y:.72,f:0,po:'bike'}],h:'Gets you fit, makes you sweaty'},
  phone:{n:'Phone table',c:'fun',p:60,w:1,d:1,t:1,a:['call'],s:FRONT,h:'Call a friend'},
  plant:{n:'Leafy plant',c:'decor',p:35,w:1,d:1,t:1,dec:2,a:['water'],s:AROUND,h:'Makes a room feel alive'},
  lamp:{n:'Floor lamp',c:'decor',p:75,w:1,d:1,t:1,dec:2,a:[],el:1,h:'Warm light in the evening'},
  rug:{n:'Round rug',c:'decor',p:90,w:2,d:2,t:1,dec:3,a:[],flat:1,h:'Walk on it, put things on it'},
  rug2:{n:'Stripe runner',c:'decor',p:60,w:2,d:1,t:1,dec:2,a:[],flat:1,h:'Cheerful stripes'},
  art:{n:'Sunny hills print',c:'decor',p:110,w:1,d:1,t:1,dec:3,a:[],wall:1,h:'Hangs on a wall'},
  art2:{n:'Cat portrait',c:'decor',p:160,w:1,d:1,t:2,dec:4,a:[],wall:1,h:'A very serious cat. Hangs on a wall.'},
  flowers:{n:'Flower bed',c:'garden',p:40,w:1,d:1,t:1,dec:2,a:['water'],s:AROUND,out:1,h:'Garden only'},
  gnome:{n:'Garden gnome',c:'garden',p:25,w:1,d:1,t:1,dec:1,a:['gnome'],s:AROUND,out:1,h:'A great listener'},
  hammock:{n:'Hammock',c:'garden',p:280,w:2,d:1,t:2,dec:1,a:['nap'],s:[{a:[[0,1],[1,1],[0,-1],[1,-1]],p:[-.7,0],y:.62,f:-PI/2,po:'lie'}],out:1,h:'Naps with fresh air and fun'},
  grill:{n:'BBQ grill',c:'garden',p:260,w:1,d:1,t:1,a:['grill'],s:FRONT,out:1,h:'Burgers! Garden only.'},
};
const CATS=[['sleep','Sleep & sit'],['kitchen','Kitchen'],['bath','Bathroom'],['fun','Fun & work'],['decor','Decor'],['garden','Garden'],['paint','Paint']];
const TIER=[1,1,1.35,1.7];
const GLOWM={};
function model(kind,ghost){const b=MODELS[kind](),g=new T.Group();const m=mesh(b.p,ghost||VM,!ghost&&!b.flat);if(b.flat)m.castShadow=false;g.add(m);
  if(b.g){const gm=new T.Mesh(vox(b.g),ghost||new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));g.add(gm);g.userData.glow=gm}
  return g}
/* ---------- people ---------- */
const SKINS=['#f6d2b5','#e9b48f','#c98b63','#8d5a3c'],HAIRS=['#3a2a20','#7a4a2a','#e3b860','#c4532d','#2b2b33','#e98bb3'],SHIRTS=['#e8613f','#4b8fd6','#3fae6b','#f4c542','#9a7ad6','#f29bb4'],PANTS=['#3d4a66','#5d4a3f','#4a5a3a','#3a3d45'];
const NAMES=['Ari','Juniper','Mo','Pip','Rosa','Theo','Nell','Kit','Bea','Otto','Lumi','Fern','Ravi','Ivy','Bo','Suki'];
function headP(lk){const hc=lk.hair,p=[[0,0,0,.4,.36,.36,lk.skin],[-.09,.13,.181,.06,.08,.01,'#2a2230'],[.09,.13,.181,.06,.08,.01,'#2a2230'],[-.075,.17,.186,.02,.02,.005,'#ffffff'],[.105,.17,.186,.02,.02,.005,'#ffffff'],
  [-.145,.08,.181,.07,.03,.01,'#f3a0a0'],[.145,.08,.181,.07,.03,.01,'#f3a0a0'],[0,.05,.181,.08,.025,.01,'#9b4a4a']];
  const top=[0,.33,-.01,.44,.1,.4,hc],back=[0,.08,-.19,.44,.28,.06,hc];
  if(lk.style===0)p.push(top,back,[-.21,.16,-.04,.04,.2,.3,hc],[.21,.16,-.04,.04,.2,.3,hc],[-.06,.27,.19,.3,.07,.04,hc]);
  if(lk.style===1)p.push(top,[0,-.1,-.2,.46,.46,.08,hc],[-.22,-.06,-.02,.05,.42,.34,hc],[.22,-.06,-.02,.05,.42,.34,hc],[0,.26,.19,.44,.08,.04,hc]);
  if(lk.style===2)p.push(top,back,[0,.4,-.14,.2,.16,.2,hc],[-.21,.18,-.04,.04,.16,.3,hc],[.21,.18,-.04,.04,.16,.3,hc],[.08,.27,.19,.26,.07,.04,hc]);
  if(lk.style===3)p.push(back,[-.12,.33,0,.18,.13,.36,hc],[.02,.36,.04,.16,.13,.3,hc],[.14,.33,-.03,.16,.12,.36,hc],[-.02,.33,-.1,.4,.1,.2,hc],[-.21,.18,-.04,.04,.2,.3,hc],[.21,.18,-.04,.04,.2,.3,hc]);
  if(lk.style===4)p.push(top,back,[0,.38,-.16,.24,.2,.22,hc],[-.21,.16,-.04,.04,.2,.3,hc],[.21,.16,-.04,.04,.2,.3,hc],[-.18,.18,.12,.1,.06,.12,'#c9d0d8'],[.18,.18,.12,.1,.06,.12,'#c9d0d8'],[0,.18,.19,.16,.03,.02,'#c9d0d8']);
  return p}
function makePerson(lk){const root=new T.Group(),pose=new T.Group();root.add(pose);const hips=new T.Group();hips.position.y=.52;pose.add(hips);
  hips.add(mesh([[0,0,0,.4,.46,.25,lk.shirt],[0,-.06,0,.41,.1,.26,lk.pants],[0,.36,.126,.18,.08,.01,shade(lk.shirt,.82)],[0,.12,.126,.14,.04,.01,shade(lk.shirt,1.2)]]));
  const head=new T.Group();head.position.y=.47;hips.add(head);head.add(mesh(headP(lk)));
  const arm=s=>{const g=new T.Group();g.position.set(s*.265,.42,0);g.add(mesh([[0,-.17,0,.13,.17,.15,lk.shirt],[0,-.4,0,.11,.24,.12,lk.skin]]));hips.add(g);return g};
  const leg=s=>{const g=new T.Group();g.position.set(s*.1,0,0);g.add(mesh([[0,-.26,0,.16,.27,.19,lk.pants]]));const k=new T.Group();k.position.y=-.26;k.add(mesh([[0,-.2,0,.15,.2,.18,lk.pants],[0,-.26,.03,.17,.07,.24,lk.shoe||'#3b3b44']]));g.add(k);hips.add(g);g.k=k;return g};
  const aL=arm(-1),aR=arm(1),lL=leg(-1),lR=leg(1);
  /* props held in the right hand */
  const props={};const prop=(n,parts)=>{const m=mesh(parts);m.visible=false;m.position.set(0,-.52,.08);aR.add(m);props[n]=m};
  prop('book',[[0,0,0,.22,.04,.3,'#4b8fd6'],[0,.04,0,.2,.01,.28,'#fffaf0']]);prop('plate',[[0,0,0,.3,.03,.3,'#ffffff'],[0,.03,0,.14,.06,.14,'#e8a04a']]);
  prop('phone',[[0,0,0,.08,.16,.04,'#2b2d33']]);prop('brush',[[0,0,0,.03,.03,.24,'#b9875a'],[0,0,.13,.05,.05,.05,'#e8613f']]);prop('can',[[0,0,0,.12,.14,.12,'#4b8fd6'],[0,.14,.06,.03,.03,.1,'#4b8fd6']]);prop('pan',[[0,0,0,.28,.05,.28,'#3a3d45'],[0,0,.22,.05,.04,.2,'#3a3d45'],[0,.05,0,.18,.02,.18,'#f4c542']]);
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false}});
  return{root,pose,hips,head,aL,aR,lL,lR,props}}
/* mood heart: pixel heart above the head */
const HEART=['.X.X.','XXXXX','XXXXX','.XXX.','..X..'];
const heartG=(()=>{const p=[];HEART.forEach((r,j)=>[...r].forEach((c,i)=>{if(c==='X')p.push([(i-2)*.07,(4-j)*.07,0,.07,.07,.07,'#ffffff'])}));return vox(p)})();
/* ---------- particles: one instanced mesh of little cubes ---------- */
const PMAX=calm?120:320,pm=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color:'#fff'}),PMAX);pm.instanceMatrix.setUsage(T.DynamicDrawUsage);pm.frustumCulled=false;scene.add(pm);
const parts=[],_m=new T.Matrix4(),_q=new T.Quaternion(),_v=new T.Vector3(),_s=new T.Vector3();
for(let i=0;i<PMAX;i++){pm.setColorAt(i,new T.Color('#fff'));parts.push({l:0})}
let pI=0;
function puff(x,y,z,o){const n=calm?Math.ceil((o.n||1)/2):(o.n||1);for(let k=0;k<n;k++){const ii=pI,p=parts[ii];pI=(pI+1)%PMAX;Object.assign(p,{x:x+(rnd()-.5)*(o.sp||.2),y,z:z+(rnd()-.5)*(o.sp||.2),vx:(rnd()-.5)*(o.v||.4),vy:o.vy??(.5+rnd()*.5),vz:(rnd()-.5)*(o.v||.4),g:o.g||0,l:o.l||1,L:o.l||1,s:o.s||.08,gr:o.gr||0});pm.setColorAt(ii,_c.set(Array.isArray(o.c)?pick(o.c):o.c))}pm.instanceColor.needsUpdate=true}
function tickParts(dt){for(let i=0;i<PMAX;i++){const p=parts[i];let s=0;if(p.l>0){p.l-=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<FY&&p.g){p.y=FY;p.vy*=-.3;p.vx*=.6;p.vz*=.6}s=p.s*(1+p.gr*(1-p.l/p.L))*Math.min(1,p.l*4)}
  _s.set(s,s,s);_v.set(p.x||0,p.y||0,p.z||0);_m.compose(_v,_q,_s);pm.setMatrixAt(i,_m)}pm.instanceMatrix.needsUpdate=true}
/* ---------- state and save ---------- */
const NEEDS=[['hunger','Hunger','🍔'],['energy','Energy','⚡'],['bladder','Bladder','🚽'],['hygiene','Hygiene','🛁'],['fun','Fun','🎈'],['social','Social','💬']];
const DECAY={hunger:.1,energy:.07,bladder:.15,hygiene:.055,fun:.09,social:.055};
const NW={hunger:1.2,energy:1.2,bladder:1,hygiene:.8,fun:1,social:.8};
const TRAITS={foodie:['Foodie','Learns cooking twice as fast and loves a good meal'],owl:['Night owl','Tires slower at night'],neat:['Neat freak','Showers and baths cheer them up'],bookworm:['Bookworm','Reading is twice the fun'],couch:['Couch potato','TV is extra fun, exercise is not'],chatty:['Chatterbox','Needs company more, enjoys it more'],sporty:['Sporty','Loves the exercise bike']};
/* LANE D: career tracks (level name, pay per hour), the skill that gates each promotion, and workday stories */
const TRACKS={
 toy:{n:'Toy Factory',ic:'🧸',sk:'logic',lv:[['Box Opener',15],['Squeak Checker',21],['Toy Tester',29],['Fun Inspector',40],['Head of Play',55]],good:['fixed a squeaky duck','invented a board game','won the paper-plane contest'],bad:['got glitter everywhere','lost a crate of rubber ducks']},
 cafe:{n:'Corner Café',ic:'☕',sk:'cook',lv:[['Dish Rinser',14],['Toast Maker',20],['Line Cook',30],['Sous Chef',42],['Head Chef',58]],good:['nailed the lunch rush','got a five-star review','invented a new muffin'],bad:['dropped a whole cake','set off the smoke alarm']},
 studio:{n:'Sunny Studio',ic:'🎨',sk:'art',lv:[['Brush Washer',14],['Sketcher',22],['Illustrator',31],['Art Lead',43],['Creative Director',60]],good:['finished a mural','sold a poster design','wowed a client'],bad:['spilled paint on the client','lost the sketchbook']}};
const SKN={cook:'Cooking',logic:'Logic',art:'Art',fit:'Fitness',charm:'Charisma'};
const SKT=[0,2,5,9,14,20];
const ML={burnt:['Burnt toast',-6,150],tasty:['Tasty meal',8,240],table:['Ate at a table',4,180],floor:['Slept on the floor',-12,360],oops:['Little accident',-15,240],cozy:['Comfy sleep',6,480],dream:['Dreamy sleep',12,600],
  fresh:['Fresh and clean',6,200],pie:['Pie from a neighbour',8,300],cat:['Met a cat',10,300],promo:['Promoted!',20,720],power:['Power cut',-5,150],art:['Sold a painting',8,240],newstuff:['New stuff!',6,360],gnome:['Gnome wisdom',4,120],
  starving:['Starving',-20,60],stinky:['Stinky',-10,60],bored:['Bored stiff',-8,60],lonely:['Lonely',-8,60],rain:['Cosy rain',5,240],coins:['Found coins',4,120],fit:['Good workout',6,200],throne:['Heated seat',4,90]};
const GOALS=[['meal','Cook a first meal',60],['buy','Buy any new furniture',40],['tv','Get a TV',60],['mood','Reach mood 80',80],['decor','Place 3 decorations',60],['read','Read for a whole hour',50],['bed','Upgrade the bed',80],
  ['bill','Pay a bill yourself',50],['friend','Chat with a visitor',60],['promo','Earn a promotion',150],['garden','Put something in the garden',50],['paint','Paint a room',40],['rich','Save up 1,500 coins',120],['pal','A friend moves in',150]];
let S=null;
const DAYN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const STARTER=[['cot',4,2,0],['toilet',9,2,0],['sink',10,2,0],['shower',12,2,0],['desk',14,2,0],['sofa',3,10,2],['books',8,7,0],['plant',10,11,0],['fridge',11,7,0],['stove',12,7,0],['counter',13,7,0],['bistro',12,10,0],['plant',16,2,0]];
function newTown(){return{seen:0,hint:0,pl:{},ppl:{},pn:1,log:[],auto:{d:-1,n:0,ids:[]},mk:-1}}
function newDl(d){return{d,earn:0,spend:0,meals:0,burnt:0,wantsT:0,wantsD:0,sk:[],rel:{},ev:[]}}
function fresh(){const p={};for(const r of INR)p[r]=[...DEFP[r]];return{v:3,town:newTown(),groc:0,gifts:0,rel:{},part:[],fr:{},pet:null,veg:0,dl:newDl(0),last:null,opt:{big:0,cb:0},invite:null,money:500,min:8*60,objs:STARTER.map(([k,x,z,r],i)=>[k,x,z,r,i+1]),nid:STARTER.length+1,res:[],goals:{},stats:{meals:0,readMin:0,decor:0},bill:null,nextBill:3*1440+9*60,power:0,tut:0,paint:p,mute:false,speed:1,ev:0,cat:0,vis:0,moved:0,wallsUp:false}}
function migrate(s){if(s.v===1){s.rel={};s.part=[];s.fr={};s.pet=null;s.veg=0;s.last=null;s.opt={big:0,cb:0};s.dl=null;s.v=2}
  if(s.v===2){s.town=newTown();s.groc=0;s.gifts=0;s.v=3}
  for(const r of s.res){r.sk={cook:0,logic:0,art:0,fit:0,charm:0,...(r.sk||{})};const j=r.job||{};r.job={tr:TRACKS[j.tr]?j.tr:'toy',lvl:clamp(j.lvl|0,0,4),perf:+j.perf||0};if(!Array.isArray(r.wants))r.wants=[];if(typeof r.bd!=='number')r.bd=-1;if(r.trip===undefined)r.trip=r.away?{g:0,p:null,a:'work',via:'car',ph:'at',t:0,t0:s.min,n:1,paid:0}:null}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&(s.v===1||s.v===2||s.v===3)&&Array.isArray(s.objs)&&Array.isArray(s.res)){migrate(s);const f=fresh();for(const k in f)if(!(k in s))s[k]=f[k];for(const r of INR)if(!s.paint[r])s.paint[r]=[...DEFP[r]];return s}}catch(e){}return null}
let saved=load();S=saved||fresh();if(!S.dl)S.dl=newDl(Math.floor(S.min/1440));
let dirty=false;
function persist(){if(!S||!res.length)return;S.res=res.map(r=>({id:r.id,name:r.name,lk:r.lk,tr:r.tr,n:r.n,sk:r.sk,job:r.job,wants:r.wants,bd:r.bd,x:Math.round(r.x*10)/10,z:Math.round(r.z*10)/10,ml:r.ml,away:r.away,wentDay:r.wentDay,trip:r.trip}));
  S.objs=objs.map(o=>{const ex=objX(o);return ex?[o.k,o.x,o.z,o.r,o.id,ex]:[o.k,o.x,o.z,o.r,o.id]});try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
/* ---------- objects in the world ---------- */
const objs=[],byId=new Map;
function objX(o){return o.k==='veg'?{gr:o.gr||0,wat:o.wat||0}:o.k==='bowl'?{fill:o.fill||0}:null}
function updCrop(o){}
function fp(k,x,z,r){const c=K[k],odd=r&1,w=odd?c.d:c.w,d=odd?c.w:c.d,t=[];for(let i=0;i<w;i++)for(let j=0;j<d;j++)t.push([x+i,z+j]);return{w,d,t,cx:x+w/2,cz:z+d/2}}
function xform(k,x,z,r){const c=K[k],f=fp(k,x,z,r),th=r*PI/2,co=Math.cos(th),si=Math.sin(th);return{f,th,tw:(u,v)=>[f.cx+u*co+v*si,f.cz-u*si+v*co],tile:(i,j)=>{const u=i+.5-c.w/2,v=j+.5-c.d/2;return[Math.floor(f.cx+u*co+v*si+1e-6),Math.floor(f.cz-u*si+v*co+1e-6)]}}}
function spotsFor(k,x,z,r){const c=K[k],X=xform(k,x,z,r);return(c.s||[]).map((s,i)=>({i,a:s.a.map(([a,b])=>X.tile(a,b)),p:s.p?X.tw(s.p[0],s.p[1]):null,y:s.y||0,f:(s.f||0)+X.th,po:s.po||'stand'}))}
function wallEdgeOf(x,z,r){/* the edge behind a wall item (local -z) */return[hk(x,z),vk(x+1,z),hk(x,z+1),vk(x,z)][r]}
function addObj(k,x,z,r,id){const c=K[k];const o={id:id||S.nid++,k,x,z,r,res:{},room:roomAt(x,z)};const X=xform(k,x,z,r);o.cx=X.f.cx;o.cz=X.f.cz;o.tiles=X.f.t;o.sp=spotsFor(k,x,z,r);
  const g=model(k);g.position.set(o.cx,inside(x,z)?FY:0,o.cz);g.rotation.y=X.th;g.userData.obj=o;world.add(g);o.g=g;
  if(c.flat)for(const[a,b]of o.tiles)rugO[a+b*W]=o.id;else if(c.wall){o.edge=wallEdgeOf(x,z,r);artE.set(o.edge,o.id)}else for(const[a,b]of o.tiles)occ[a+b*W]=o.id;
  if(c.tv){o.fx=Math.sin(X.th);o.fz=Math.cos(X.th)}
  objs.push(o);byId.set(o.id,o);return o}
function remObj(o){const c=K[o.k];if(c.flat){for(const[a,b]of o.tiles)if(rugO[a+b*W]===o.id)rugO[a+b*W]=0}else if(c.wall)artE.delete(o.edge);else for(const[a,b]of o.tiles)if(occ[a+b*W]===o.id)occ[a+b*W]=0;
  world.remove(o.g);o.g.traverse(m=>{if(m.geometry)m.geometry.dispose()});objs.splice(objs.indexOf(o),1);byId.delete(o.id);
  for(const r of res)if(r.task&&r.task.objs&&r.task.objs.includes(o))endTask(r,true)}
function furnValue(){return objs.reduce((s,o)=>s+K[o.k].p,0)}
function has(...ks){return objs.some(o=>ks.includes(o.k))}
function updArt(){for(const o of objs)if(K[o.k].wall){const run=runs.find(r=>r.keys.includes(o.edge));o.g.visible=!run||run.h>.5}}
/* ---------- placement rules ---------- */
function check(k,x,z,r,ign){const c=K[k],f=fp(k,x,z,r);
  for(const[a,b]of f.t)if(!inLot(a,b))return'Off the lot';
  const ins=inside(f.t[0][0],f.t[0][1]);for(const[a,b]of f.t)if(inside(a,b)!==ins)return'Half in, half out';
  if(c.out&&ins)return'Garden only';if(!c.out&&!ins&&!c.any)return'Goes indoors';
  for(const[a,b]of f.t){if(inLot(a+1,b)&&f.t.some(t=>t[0]===a+1&&t[1]===b)&&edgeB(a,b,a+1,b))return'A wall is in the way';if(f.t.some(t=>t[0]===a&&t[1]===b+1)&&edgeB(a,b,a,b+1))return'A wall is in the way'}
  if(c.wall){const e=wallEdgeOf(x,z,r);if(!WALLS.has(e))return'Needs a wall behind it';if(WINS.has(e))return'A window is there';const o=artE.get(e);if(o&&o!==ign)return'Something hangs there';return''}
  if(c.flat){for(const[a,b]of f.t){const o=rugO[a+b*W];if(o&&o!==ign)return'Overlaps a rug'}return''}
  for(const[a,b]of f.t){const i=a+b*W;if(occ[i]&&occ[i]!==ign)return'Something is there';if(RES.has(i))return'Keep doorways clear'}
  /* reachability: everything must still be reachable from the gate */
  const T0=new Set(f.t.map(([a,b])=>a+b*W));const blk=(a,b)=>{const i=a+b*W;return T0.has(i)||(occ[i]>0&&occ[i]!==ign)};
  flood(GATE[0],GATE[1],blk);
  for(const d of DOORS)for(const[a,b]of d.t)if(DIST[a+b*W]>=1e9)return'Blocks the way';
  const sp=spotsFor(k,x,z,r);if(sp.length&&!sp.some(s=>s.a.some(([a,b])=>inLot(a,b)&&!blk(a,b)&&DIST[a+b*W]<1e9)))return"Can't be reached";
  for(const o of objs){if(o.id===ign||!o.sp.length)continue;if(!o.sp.some(s=>s.a.some(([a,b])=>inLot(a,b)&&!blk(a,b)&&DIST[a+b*W]<1e9)))return'Blocks the '+K[o.k].n.toLowerCase()}
  for(const rr of res)if(!rr.away){const a=Math.floor(rr.x),b=Math.floor(rr.z);if(!T0.has(a+b*W)&&DIST[a+b*W]>=1e9&&!blk(a,b))return'Traps '+rr.name}
  return''}
/* ---------- time ---------- */
const hourOf=m=>(m%1440)/60,dayOf=m=>Math.floor(m/1440);
const isWork=m=>dayOf(m)%7<5;
const nightAt=h=>h>=22||h<6;
const atWork=r=>r.away&&!(r.trip&&r.trip.a!=='work');
function awayTick(r,dg){}
function townCands(r,c){}
function wpName(r){return'work'}
/* ---------- residents ---------- */
const res=[];let sel=null;
const selRing=new T.Mesh(new T.RingGeometry(.36,.48,28).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#ffc23d',transparent:true,opacity:.85,depthWrite:false}));selRing.visible=false;scene.add(selRing);
function newRes(o){const r={wentDay:o.wentDay??(S?dayOf(S.min):0),id:o.id||Date.now()%1e6+(rnd()*1000|0),name:o.name,lk:o.lk,tr:o.tr||[],n:o.n||{hunger:80,energy:85,bladder:75,hygiene:85,fun:70,social:65},sk:o.sk||{cook:0,logic:0,art:0,fit:0,charm:0},job:o.job||{tr:'toy',lvl:0,perf:0},wants:o.wants||[],bd:o.bd??-1,
  x:o.x??7.5,z:o.z??14.5,f:PI,ml:o.ml||[],away:!!o.away,trip:o.trip||null,q:[],task:null,think:0,po:'stand',an:'idle',bub:null,bubT:0,stuck:0,v:makePerson(o.lk),mood:70,anT:rnd()*10,walkP:0,zT:0,sayT:0,note:0};
  r.v.root.position.set(r.x,FY,r.z);scene.add(r.v.root);
  r.heart=new T.Mesh(heartG,new T.MeshLambertMaterial({color:'#3fae6b',emissive:'#3fae6b',emissiveIntensity:.5}));r.heart.position.y=1.72;r.v.root.add(r.heart);
  r.el=document.createElement('div');r.el.className='bub';fxL.appendChild(r.el);res.push(r);return r}
const fyAt=(x,z)=>{const a=Math.floor(x),b=Math.floor(z);return inside(a,b)||roomAt(a,b)==='porch'?FY:0};
const tileOf=r=>[clamp(Math.floor(r.x),0,W-1),clamp(Math.floor(r.z),0,D-1)];
function moodOf(r){let s=0,w=0;for(const[k]of NEEDS){s+=r.n[k]*NW[k];w+=NW[k]}let m=s/w*.9;m+=decorBonus(roomAt(...tileOf(r)));for(const l of r.ml)m+=ML[l[0]][1];return clamp(m,0,100)}
const decCache={};function decorBonus(room){return decCache[room]||0}
function calcDecor(){for(const k of[...INR,'porch','garden'])decCache[k]=0;for(const o of objs){const c=K[o.k];const v=(c.dec||0)+(c.t>1?1:0);decCache[o.room]=(decCache[o.room]||0)+v}
  for(const k in decCache){const area=k==='garden'?60:k==='porch'?12:25;decCache[k]=Math.min(12,Math.round(decCache[k]*14/Math.sqrt(area*1.6)))};decCache.porch=Math.max(decCache.porch,decCache.garden)}
function addML(r,k){const d=ML[k];const e=r.ml.find(l=>l[0]===k);if(e)e[1]=S.min+d[2];else r.ml.push([k,S.min+d[2]]);if(r===sel)dirtyPanel=1}
function skLvl(xp){let l=0;while(l<5&&xp>=SKT[l+1])l++;return l}
function gainSk(r,k,hrs){const before=skLvl(r.sk[k]);r.sk[k]+=hrs*(k==='cook'&&r.tr.includes('foodie')?2:1);const after=skLvl(r.sk[k]);if(after>before){dlSk(r,k,after);floatAt(r,`${SKN[k]} ${after}!`,'good');sfx.ding();if(r===sel)dirtyPanel=1}}
/* ---------- actions ---------- */
const A={
  sleep:{n:'Sleep',i:'😴',g:{energy:.15},dur:720,full:'energy',an:'sleep'},
  nap:{n:'Take a nap',i:'💤',g:{energy:.15,fun:.03},dur:90,full:'energy',an:'sleep'},
  dig:{n:'Dig in the cushions',i:'🪙',g:{fun:.7},dur:8,an:'dig'},
  snack:{n:'Grab a snack',i:'🥪',cost:3,g:{hunger:3.4},dur:8,an:'eat'},
  cook:{n:'Cook a meal',i:'🍳',cost:8,el:1,g:{hunger:3.2},dur:25,an:'cook'},
  grill:{n:'Grill burgers',i:'🍔',cost:10,g:{hunger:3.4,fun:.5},dur:25,an:'cook'},
  wash:{n:'Wash up',i:'🧼',g:{hygiene:2.6},dur:6,an:'wash'},
  loo:{n:'Use the loo',i:'🚽',g:{bladder:14},dur:7,full:'bladder',an:'sit'},
  shower:{n:'Shower',i:'🚿',g:{hygiene:4.5},dur:20,full:'hygiene',an:'shower'},
  bath:{n:'Bubble bath',i:'🛁',g:{hygiene:2.6,fun:.6,energy:.05},dur:40,full:'hygiene',an:'bath'},
  tv:{n:'Watch TV',i:'📺',el:1,g:{fun:.6},dur:75,full:'fun',an:'tv'},
  arcade:{n:'Play arcade',i:'🕹️',el:1,g:{fun:1.1,social:.05},dur:50,full:'fun',an:'arcade'},
  read:{n:'Read a book',i:'📖',g:{fun:.45},sk:'logic',dur:60,full:'fun',an:'read'},
  work:{n:'Freelance work',i:'💼',el:1,g:{fun:-.06},sk:'logic',dur:120,an:'type'},
  play:{n:'Play games',i:'🎮',el:1,g:{fun:.75},dur:60,full:'fun',an:'type'},
  chatweb:{n:'Chat online',i:'💬',el:1,g:{social:.65,fun:.1},dur:45,full:'social',an:'type'},
  paint:{n:'Paint a picture',i:'🎨',g:{fun:.5},sk:'art',dur:70,an:'paint'},
  bike:{n:'Work out',i:'🚲',g:{fun:.35,energy:-.08,hygiene:-.09},sk:'fit',dur:50,an:'bike'},
  call:{n:'Call a friend',i:'☎️',g:{social:.85,fun:.15},dur:35,full:'social',an:'phone'},
  water:{n:'Water it',i:'💧',g:{fun:.7},dur:5,an:'water'},
  gnome:{n:'Chat with the gnome',i:'🍄',g:{social:.35,fun:.4},dur:15,an:'talk'},
  chat:{n:'Chat',i:'💬',g:{social:1,fun:.25},dur:30,an:'talk'},
  greet:{n:'Greet the visitor',i:'👋',g:{social:1.1,fun:.25},dur:40,an:'talk'},
  pet:{n:'Pet the cat',i:'🐱',g:{fun:1,social:.4},dur:15,an:'pet'},
  walk:{n:'Walk here',i:'👣'},
  idle:{n:'Look around',i:'🙂'},
  work9:{n:'Off to work',i:'🧸'},
  faint:{n:'Passed out',i:'😵'},
};
const powerOn=()=>!(S.power>S.min||S.bill&&S.bill.off);
function avail(r,a,o){const d=A[a];if(d.el&&!powerOn())return'No power';if(d.cost&&S.money<d.cost&&a!=='snack')return'Not enough coins';
  if(a==='cook'&&!(has('stove','stove2')&&has('fridge')))return'Needs a fridge and a stove';return''}
function seatSpots(tableOnly){const out=[];for(const o of objs){const c=K[o.k];if(!c.seat||(tableOnly&&c.seat!==2))continue;for(const s of o.sp)out.push({o,s,bonus:c.seat===2?3:0})}
  for(const o of objs)if(o.k==='desk')out.push({o,s:o.sp[0],bonus:-2});return out}
function tvSpots(o){const out=[];for(const so of objs){if(!K[so.k].seat||K[so.k].seat===2)continue;for(const s of so.sp){const dx=s.p[0]-o.cx,dz=s.p[1]-o.cz,dd=Math.hypot(dx,dz);if(dd<1.4||dd>6.5)continue;
    if((dx*o.fx+dz*o.fz)/dd<.6)continue;const face=Math.atan2(-dx,-dz);out.push({o:so,s:{...s,f:face},bonus:4})}}
  const X=xform(o.k,o.x,o.z,o.r),w=K[o.k].w;for(let i=-1;i<=w;i++)for(const j of[2,3]){const t=X.tile(i,j);if(!inLot(...t)||!inside(...t)!==!inside(o.x,o.z))continue;
    const p=[t[0]+.5,t[1]+.5];out.push({o,s:{i:'tv'+i+j,a:[t],p,y:.1,f:Math.atan2(o.cx-p[0],o.cz-p[1]),po:'floor'},bonus:0})}return out}
function freeSpot(o,s,r){const k=s.i;const u=o.res[k];return!u||u===r.id}
/* pick the best reachable spot from a list; DIST must be filled from r */
function bestSpot(r,list){let b=null,bd=1e9;for(const c of list){if(!freeSpot(c.o,c.s,r))continue;for(const t of c.s.a){if(!inLot(...t)||isBlk(...t))continue;const d=DIST[t[0]+t[1]*W]-(c.bonus||0);if(d<bd&&DIST[t[0]+t[1]*W]<1e9){bd=d;b={...c,t}}}}return b}
/* build the stage list for an action */
function plan(r,a,o,x){const d=A[a];
  if(a==='walk')return[{tile:x,an:'idle',dur:0}];
  if(a==='idle')return[{tile:x,an:pick(['idle','look','dance']),dur:6+rnd()*10}];
  if(a==='cook'){const fr=nearest(r,['fridge']),st=o&&o.k!=='fridge'?o:nearestBest(r,['stove2','stove']);if(!fr||!st)return null;
    return[{o:fr,an:'grab',dur:3},{o:st,an:'cook',dur:30/TIER[K[st.k].t],prop:'pan',cook:st},{seat:1,an:'eat',dur:18,prop:'plate',meal:1}]}
  if(a==='grill')return[{o,an:'cook',dur:25,prop:'pan',cook:o,grill:1},{seat:1,an:'eat',dur:16,prop:'plate',meal:1}];
  if(a==='snack')return[{o,an:'grab',dur:2},{seat:0,an:'eat',dur:8,prop:'plate',snack:1}];
  if(a==='read')return[{o,an:'grab',dur:1},{seat:1,an:'read',dur:d.dur,prop:'book',g:d.g,sk:'logic',full:'fun',read:1}];
  if(a==='tv')return[{tv:o,an:'tv',dur:d.dur,g:d.g,full:'fun'}];
  if(a==='chat'||a==='greet'||a==='pet')return[{who:o,an:d.an,dur:d.dur,g:d.g}];
  return[{o,an:d.an,dur:d.dur,g:d.g,sk:d.sk,full:d.full}]}
function nearest(r,ks){flood(...tileOf(r));let b=null,bd=1e9;for(const o of objs)if(ks.includes(o.k))for(const s of o.sp)for(const t of s.a){const dd=DIST[t[0]+t[1]*W];if(!isBlk(...t)&&dd<bd){bd=dd;b=o}}return b}
function nearestBest(r,ks){for(const k of ks){const o=nearest(r,[k]);if(o)return o}return null}
function mkTask(r,a,o,src,x){const st=plan(r,a,o,x);if(!st)return null;const objsU=st.map(s=>s.o||s.cook||s.tv).filter(Boolean);if(o&&o.k)objsU.push(o);return{a,o,src,st,si:0,ph:'go',t:0,objs:objsU,x}}
function order(r,a,o,x){if(r.away){toast('🧸',`${r.name} is at work until 3 pm.`);return}const t=mkTask(r,a,o,'p',x);if(!t)return;
  if(r.q.length>=5){toast('✋',`${r.name}'s queue is full.`);return}r.q.push(t);if(r.task&&r.task.src!=='p')endTask(r,false);sfx.pop();dirtyPanel=1;
  if(S.tut===1&&(a==='cook'||a==='snack'))tutNext()}
/* utility AI: score every action by how much it fixes the lowest needs, minus walking distance */
const wt=v=>Math.pow(1-v/100,2)*2+(v<30?(30-v)*.07:0)+.02;
function score(r,a,o,extra=0){const d=A[a],h=hourOf(S.min);let s=0;const tm=o&&o.k?TIER[K[o.k].t]:1;
  for(const k in d.g||{}){const g=d.g[k]*tm*(d.dur||10);s+=g>0?wt(r.n[k])*Math.min(100-r.n[k],g):g*.05}
  if(a==='cook'||a==='grill')s=wt(r.n.hunger)*Math.min(100-r.n.hunger,85)*(r.tr.includes('foodie')?1.3:1);
  if(a==='snack')s=wt(r.n.hunger)*Math.min(100-r.n.hunger,28);
  if(a==='sleep'){const late=h>=21.5||h<6;if(!late&&r.n.energy>30)return-1;if(late&&r.n.energy>92)return-1;if(late)s+=30*(1-r.n.energy/100)+10}
  if(a==='nap'&&nightAt(h))s*=.4;
  if(a==='work'){if(r.n.energy<35||r.n.fun<25||h<7||h>22)return-1;s=(S.money<150?22:S.money<500?10:4)+skLvl(r.sk.logic)}
  if(a==='paint'||a==='read')s+=2;
  if(a==='dig')s=(S.stats.dug===dayOf(S.min)?0:4)+wt(r.n.fun)*4;
  if(a==='bike'){s+=4*(r.tr.includes('sporty')?2:1);if(r.n.energy<40||r.n.hygiene<35)return-1}
  const TM={bookworm:['read',1.8],couch:['tv',1.5],chatty:['chat',1.4],neat:['shower',1.4]};for(const t of r.tr){const m=TM[t];if(m&&(m[0]===a||(t==='chatty'&&(a==='call'||a==='chatweb'||a==='greet'))||(t==='neat'&&(a==='bath'||a==='wash'))))s*=m[1]}
  if(r.tr.includes('couch')&&a==='bike')s*=.4;
  if(o&&o.k)s+=(K[o.k].t-1)*3;
  if(s>0)s+=wantBoost(r,a);
  return s+extra}
function think(r){const[tx,tz]=tileOf(r);flood(tx,tz);const c=[];
  for(const o of objs){const ac=K[o.k].a;if(!ac.length)continue;let reach=1e9;
    if(K[o.k].tv){const b=bestSpot(r,tvSpots(o));if(b)reach=DIST[b.t[0]+b.t[1]*W]}
    else for(const s of o.sp)if(freeSpot(o,s,r))for(const t of s.a)if(inLot(...t)&&!isBlk(...t))reach=Math.min(reach,DIST[t[0]+t[1]*W]);
    if(reach>=1e9)continue;
    for(const a of ac){if(avail(r,a,o))continue;const sc=score(r,a,o);if(sc>0)c.push([sc-reach*.3,a,o])}}
  socCands(r,c);townCands(r,c);
  if(visitor&&visitor.state==='wait'&&!visitor.by)c.push([score(r,'greet')+14,'greet',visitor]);
  if(cat&&cat.state!=='gone'&&!cat.by)c.push([score(r,'pet')+3,'pet',cat]);
  if(pet)petCand(r,c);
  const moodNow=r.mood;c.push([moodNow>75?4:2.5,'idle',null]);
  for(const e of c)e[0]*=.82+rnd()*.36;c.sort((a,b)=>b[0]-a[0]);
  for(let i=0;i<Math.min(3,c.length);i++){const[sc,a,o]=c[i];let x=null;
    if(a==='idle'){const opts=[];for(let k=0;k<30;k++){const xx=3+(rnd()*14|0),zz=2+(rnd()*14|0);if(inLot(xx,zz)&&!isBlk(xx,zz)&&DIST[xx+zz*W]<1e9&&DIST[xx+zz*W]<12)opts.push([xx,zz])}x=opts[0]||[tx,tz]}
    const t=mkTask(r,a,o,'a',x);if(t){r.task=t;showBub(r,A[a].i);return}}}
const isR=w=>res.includes(w);
function busyFor(p){return p.task&&(p.task.src==='p'||['sleep','chat','greet','talk','bath','shower','loo'].includes(p.task.a)||p.task.passive)}
/* ---------- task runner ---------- */
const WALK=1.35;
function endTask(r,cancel){const t=r.task;if(!t)return;for(const o of t.objs||[])if(o&&o.res)for(const k in o.res)if(o.res[k]===r.id)delete o.res[k];
    if(t.partner&&t.partner.task&&t.partner.task.partner===r){const p=t.partner;p.task=null;standUp(p)}
  if(t.who&&t.who.by===r)t.who.by=null;
  standUp(r);r.task=null;r.think=cancel?.5:1+rnd()*2;if(r===sel)dirtyPanel=1;
  for(const p of r.v.props?Object.values(r.v.props):[])p.visible=false}
function standUp(r){if(r.app){r.x=r.app[0]+.5;r.z=r.app[1]+.5;r.app=null}r.po='stand';r.an='idle'}
function startStage(r){const t=r.task,st=t.st[t.si];t.ph='go';t.t=0;t.path=null;t.spot=null;t.from=null;r.app=null;
  flood(...tileOf(r));let list=null;
  if(st.tile){const i=st.tile[0]+st.tile[1]*W;if(DIST[i]>=1e9){return fail(r,"can't get there")}t.path=pathTo(i);t.dest=[st.tile[0]+.5,st.tile[1]+.5];return}
  if(st.who){const w=st.who;if(!w||w.state==='gone'||w.away||(isR(w)&&busyFor(w)&&!(w.task&&w.task.partner===r)))return fail(r,'is busy');
    const[wx,wz]=[Math.floor(w.x),Math.floor(w.z)];let best=null,bd=1e9;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const a=wx+dx,b=wz+dz;if(!inLot(a,b)||isBlk(a,b))continue;const dd=DIST[a+b*W];if(dd<bd){bd=dd;best=[a,b]}}
    if(!best)return fail(r,"can't reach them");t.path=pathTo(best[0]+best[1]*W);t.dest=[best[0]+.5,best[1]+.5];if(!isR(w))w.by=r;return}
  if(st.seat===0){t.ph='do';r.an=st.an;showProp(r,st.prop);return}
  if(st.seat){list=seatSpots(false);const b=bestSpot(r,list);if(!b){t.ph='do';r.an=st.an;showProp(r,st.prop);return}t.spot=b}
  else if(st.tv)t.spot=bestSpot(r,tvSpots(st.tv));
  else if(st.o)t.spot=bestSpot(r,st.o.sp.map(s=>({o:st.o,s})));
  if(!t.spot&&st.o&&st.o.sp.some(s=>s.a.some(q=>inLot(...q)&&!isBlk(...q)&&DIST[q[0]+q[1]*W]<1e9))&&(t.wt=(t.wt||0)+1)<100){r.an='idle';if(t.wt===1)showBub(r,'⏳');return}
  if(!t.spot)return fail(r,(st.o?`can't reach the ${K[st.o.k].n.toLowerCase()}`:'no free spot'));
  t.spot.o.res[t.spot.s.i]=r.id;if(!t.objs.includes(t.spot.o))t.objs.push(t.spot.o);
  t.path=pathTo(t.spot.t[0]+t.spot.t[1]*W);t.dest=[t.spot.t[0]+.5,t.spot.t[1]+.5]}
let stuckCount=0,failCount=0;
function fail(r,why){failCount++;const t=r.task;if(t&&t.src==='p')toast('🤔',`${r.name} ${why}.`);showBub(r,'❓');endTask(r,true);r.think=3}
function rescue(r){/* if standing somewhere enclosed, hop to the nearest reachable free tile */flood(GATE[0],GATE[1]);const[tx,tz]=tileOf(r);if(DIST[tx+tz*W]<1e9&&!isBlk(tx,tz))return false;
  let b=null,bd=1e9;for(let x=0;x<W;x++)for(let z=0;z<D;z++){const i=x+z*W;if(DIST[i]<1e9&&!isBlk(x,z)){const dd=Math.hypot(x+.5-r.x,z+.5-r.z);if(dd<bd){bd=dd;b=[x,z]}}}
  if(b){r.x=b[0]+.5;r.z=b[1]+.5;stuckCount++;puff(r.x,FY+.3,r.z,{n:10,c:'#ffffff',s:.12,vy:.6,l:.6});toast('✨',`${r.name} squeezed out of a tight spot.`);return true}return false}
function step(r,dg){const t=r.task;if(!t)return;const st=t.st[t.si];
  if(t.ph==='go'){if(!t.path){startStage(r);if(!r.task||r.task!==t||t.ph!=='go'||!t.path)return}
    if(t.path&&t.path.length){let mv=WALK*dg;while(mv>0&&t.path.length){const[px,pz]=t.path[0];const gx=px+.5,gz=pz+.5,dx=gx-r.x,dz=gz-r.z,dd=Math.hypot(dx,dz);
        if(dd<=mv){r.x=gx;r.z=gz;mv-=dd;t.path.shift()}else{r.x+=dx/dd*mv;r.z+=dz/dd*mv;r.f=Math.atan2(dx,dz);mv=0}}
      r.an='walk';if(t.path.length)return}
    t.ph='in';t.t=0;r.an='idle';
    if(st.who){const w=st.who;if(!w||w.state==='gone'||w.away)return fail(r,'missed them');r.f=Math.atan2(w.x-r.x,w.z-r.z);
      if(isR(w)){if(busyFor(w)&&!(w.task&&w.task.partner===r))return fail(r,'is busy');if(w.task)endTask(w,true);w.task={a:'chat',src:'a',passive:1,partner:r,st:[{an:'talk',dur:st.dur,g:A.chat.g}],si:0,ph:'do',t:0,objs:[]};w.f=Math.atan2(r.x-w.x,r.z-w.z);w.an='talk';t.partner=w;socStart(r,t,w)}
      else{w.by=r;if(w.face)w.face(r)}t.ph='do';r.an=st.an;return}
    if(t.spot){const s=t.spot.s;r.app=t.spot.t;if(s.p){t.from=[r.x,r.z];t.to=s.p}else{t.from=null;const o=t.spot.o;r.f=Math.atan2(o.cx-r.x,o.cz-r.z)}}
    return}
  if(t.ph==='in'){t.t+=dg;const k=Math.min(1,t.t/.5);if(t.from){r.x=lerp(t.from[0],t.to[0],k);r.z=lerp(t.from[1],t.to[1],k);r.f=t.spot.s.f;if(k>.5){r.po=t.spot.s.po;r.seatY=t.spot.s.y}}
    if(k>=1){t.ph='do';t.t=0;r.an=st.an;showProp(r,st.prop);if(st.cook)S.stats.cooking=1}return}
  if(t.ph==='do'){t.t+=dg;const o=t.spot&&t.spot.o,tm=o?TIER[K[o.k].t]:1,tr=r.tr;
    for(const k in st.g||{}){let g=st.g[k];if(g>0){g*=tm;if(k==='fun'&&((tr.includes('bookworm')&&st.read)||(tr.includes('couch')&&st.an==='tv')||(tr.includes('sporty')&&st.an==='bike')))g*=1.6;if(k==='social'&&tr.includes('chatty'))g*=1.3}r.n[k]=clamp(r.n[k]+g*dg,0,100)}
    if(t.a==='sleep'&&st.an==='sleep'){/* wake for work */const h=hourOf(S.min);if(isWork(S.min)&&r.job&&h>=7&&h<8.5&&r.n.energy>45)t.t=st.dur}
    if(st.sk)gainSk(r,st.sk,dg/60*(r.mood>60?1.2:.8));
    if(st.read)S.stats.readMin+=dg;
    if(st.cook&&!t.rolled&&t.t>st.dur*.5){t.rolled=1;const lvl=skLvl(r.sk.cook);let ch=(.22-lvl*.05)*(tr.includes('foodie')?.5:1)*(K[st.cook.k].t>1?.4:1);if(rnd()<ch){t.burnt=1;showBub(r,'🔥');floatAt(r,pick(['Burnt toast!','Oops, crispy!','Smoke alarm!']),'bad');sfx.bad()}}
    if(st.cook)gainSk(r,'cook',dg/60);
    if(t.a==='work'&&rnd()<dg*.02)floatAt(r,'+'+Math.round(4+skLvl(r.sk.logic)*2),'money');
    const wake=t.a==='sleep'&&(r.n.hunger<18||r.n.bladder<15);
    const full=wake||st.full&&r.n[st.full]>=99.5&&t.t>3&&!(t.a==='sleep'&&(hourOf(S.min)>=21||hourOf(S.min)<6.5)&&t.src!=='p');
    if(t.t>=st.dur||full)finishStage(r);return}}
function finishStage(r){const t=r.task,st=t.st[t.si];wantStage(r,t,st);
  if(st.meal){const q=(st.qual||(.75+skLvl(r.sk.cook)*.05))*(t.burnt?.55:1);r.n.hunger=clamp(r.n.hunger+(t.burnt?40:70*q),0,100);if(t.burnt)addML(r,'burnt');else addML(r,'tasty');
    if(t.spot&&K[t.spot.o.k].seat===2)addML(r,'table');S.stats.meals++;goal('meal');if(!t.burnt)floatAt(r,'Yum!','good')}
  if(st.cook){const prev=t.st[t.si+1];if(prev)prev.qual=.8+skLvl(r.sk.cook)*.05+(K[st.cook.k].t-1)*.12+(st.grill?.05:0);if(t.burnt&&prev)t.burnt=1}
  if(st.snack){r.n.hunger=clamp(r.n.hunger+26,0,100)}
  if(t.a==='snack'&&t.si===0)spend(3,r);
  if((t.a==='cook'||t.a==='grill')&&t.si===0)spend(t.a==='grill'?10:8,r);
  if(t.a==='work'&&st.an==='type'){const pay=Math.round(t.t/60*(8+skLvl(r.sk.logic)*4));earn(pay,r)}
  if(t.a==='paint'){const v=Math.round(t.t/st.dur*(10+skLvl(r.sk.art)*14));earn(v,r);addML(r,'art')}
  if(t.a==='shower'||t.a==='bath'){if(r.tr.includes('neat')||r.n.hygiene>95)addML(r,'fresh')}
  if(t.a==='sleep'&&t.spot){const tr=K[t.spot.o.k].t;if(tr>=3)addML(r,'dream');else if(tr===2)addML(r,'cozy')}
  if(t.a==='loo'&&t.spot&&t.spot.o.k==='toilet2')addML(r,'throne');
  if(t.a==='bike')addML(r,'fit');
  if(t.a==='gnome')addML(r,'gnome');
  if(t.a==='pet'){addML(r,'cat');floatAt(r,'❤','em')}
  if(t.a==='greet'&&visitor){goal('friend');visitor.done=1;const nm=visitor.name;setTimeout(()=>{},0);if(rnd()<.6){addML(r,'pie');r.n.hunger=clamp(r.n.hunger+20,0,100);toast('🥧',`${nm} left a lemon pie. Lovely.`)}visitor.state='leave';visitor.by=null}
  if(t.a==='dig'&&S.stats.dug!==dayOf(S.min)){S.stats.dug=dayOf(S.min);const c=3+(rnd()*12|0);earn(c,r);addML(r,'coins')}
  if(st.read&&S.stats.readMin>=60)goal('read');
  if(st.prop)r.v.props[st.prop].visible=false;
  if(t.spot){delete t.spot.o.res[t.spot.s.i]}
  standUp(r);t.si++;if(t.si>=t.st.length){r.task=null;r.think=.5+rnd();if(r===sel)dirtyPanel=1;return}t.ph='go';t.path=null}
function showProp(r,p){for(const k in r.v.props)r.v.props[k].visible=k===p}
function spend(n,r){S.money=Math.max(0,S.money-n);dlAdd('spend',n);if(r)floatAt(r,'-'+n,'bad');bumpMoney()}
function earn(n,r){if(n<=0)return;S.money+=n;dlAdd('earn',n);if(r)floatAt(r,'+'+n,'money');sfx.coin();bumpMoney();if(S.money>=1500)goal('rich')}
/* ---------- visitors, cat, car ---------- */
let visitor=null,cat=null;
const VISN=[['Mrs Plum',{skin:'#f6d2b5',hair:'#c9d0d8',style:2,shirt:'#9a7ad6',pants:'#5d4a3f'}],['Mr Bramble',{skin:'#c98b63',hair:'#e9e4da',style:0,shirt:'#3fae6b',pants:'#3a3d45'}],['Dot from next door',{skin:'#e9b48f',hair:'#c4532d',style:1,shirt:'#f4c542',pants:'#3d4a66'}],['Ray the postie',{skin:'#8d5a3c',hair:'#2b2b33',style:3,shirt:'#4b8fd6',pants:'#3d4a66'}]];
function spawnVisitor(nm){const[name,lk]=(nm&&VISN.find(v=>v[0]===nm))||pick(VISN);const v=makePerson(lk);v.root.position.set(7.5,FY,16.5);scene.add(v.root);
  visitor={name,v,x:7.5,z:16.5,f:PI,state:'come',by:null,until:S.min+180,an:'walk',po:'stand',anT:0,path:[[7,15],[7,14],[8,13]],face(r){this.f=Math.atan2(r.x-this.x,r.z-this.z)}};
  toast('🔔',`${name} is at the door. Say hello?`);sfx.bell();S.vis=dayOf(S.min)}
function makeCat(c1='#f08a3c',c2='#fffaf0'){const p=[[0,.12,0,.22,.2,.46,c1],[0,.26,.26,.24,.2,.2,c1],[-.08,.46,.28,.06,.08,.06,c1],[.08,.46,.28,.06,.08,.06,c1],[-.05,.33,.365,.04,.04,.01,'#2a2230'],[.05,.33,.365,.04,.04,.01,'#2a2230'],[0,.29,.365,.04,.03,.01,'#f29bb4'],
  [0,.2,-.3,.06,.06,.2,c1],[0,.24,-.42,.06,.18,.06,c2],[-.07,0,.15,.06,.12,.06,c2],[.07,0,.15,.06,.12,.06,c2],[-.07,0,-.15,.06,.12,.06,c1],[.07,0,-.15,.06,.12,.06,c1],[0,.12,.05,.2,.04,.2,c2]];
  const g=new T.Group();const m=mesh(p);g.add(m);return g}
function spawnCat(){const g=makeCat();g.position.set(1.5,0,15.5);scene.add(g);cat={name:'the cat',g,x:1.5,z:15.5,f:0,state:'roam',by:null,until:S.min+480,tgt:null,face(r){this.f=Math.atan2(r.x-this.x,r.z-this.z)}};
  toast('🐱','A cat wandered into the garden. It seems to approve.');S.cat=dayOf(S.min)}
function tickVisitor(dg){const v=visitor;if(!v)return;
  if(v.state==='come'){let mv=WALK*dg;while(mv>0&&v.path.length){const[a,b]=v.path[0],gx=a+.5,gz=b+.5,dx=gx-v.x,dz=gz-v.z,dd=Math.hypot(dx,dz);if(dd<=mv){v.x=gx;v.z=gz;mv-=dd;v.path.shift()}else{v.x+=dx/dd*mv;v.z+=dz/dd*mv;v.f=Math.atan2(dx,dz);mv=0}}
    v.an='walk';if(!v.path.length){v.state='wait';v.an='wave';v.f=PI*1.1}}
  else if(v.state==='wait'){v.an=v.by&&v.by.task&&v.by.task.ph==='do'?'talk':'idle';if(S.min>v.until&&!v.by){v.state='leave';toast('🚶',`${v.name} waited a while, then went home.`)}}
  else if(v.state==='leave'){if(!v.path.length&&!v.left){v.path=[[7,14],[7,15],[7,16],[7,17]];v.left=1}let mv=WALK*dg;while(mv>0&&v.path.length){const[a,b]=v.path[0],gx=a+.5,gz=b+.5,dx=gx-v.x,dz=gz-v.z,dd=Math.hypot(dx,dz);if(dd<=mv){v.x=gx;v.z=gz;mv-=dd;v.path.shift()}else{v.x+=dx/dd*mv;v.z+=dz/dd*mv;v.f=Math.atan2(dx,dz);mv=0}}
    v.an='walk';if(!v.path.length){scene.remove(v.v.root);v.state='gone';visitor=null}}}
function tickCat(dg){const c=cat;if(!c)return;if(c.by){c.f=Math.atan2(c.by.x-c.x,c.by.z-c.z);return}
  if(S.min>c.until&&c.state!=='leave'){c.state='leave';c.tgt=[-1.5,15.5]}
  if(!c.tgt||Math.hypot(c.tgt[0]-c.x,c.tgt[1]-c.z)<.1){if(c.state==='leave'){scene.remove(c.g);cat=null;return}
    if(rnd()<dg*.08){let x,z,k=0;do{x=rnd()*W|0;z=rnd()*D|0;k++}while(k<30&&(inside(x,z)||isBlk(x,z)));c.tgt=[x+.5,z+.5]}else{c.sit=1;return}}
  c.sit=0;const dx=c.tgt[0]-c.x,dz=c.tgt[1]-c.z,dd=Math.hypot(dx,dz),mv=Math.min(dd,dg*.9);if(dd<1e-4){c.tgt=null;return}c.x+=dx/dd*mv;c.z+=dz/dd*mv;c.f=Math.atan2(dx,dz)}
const car=(()=>{const g=new T.Group();g.add(mesh([[0,.18,0,2.2,.5,1.1,'#f4c542'],[-.15,.68,0,1.3,.45,1,'#f4c542'],[-.15,.72,.505,1.1,.34,.01,'#bfe3f5'],[-.15,.72,-.505,1.1,.34,.01,'#bfe3f5'],[.51,.72,0,.01,.34,.9,'#bfe3f5'],
  [-.7,0,.5,.4,.36,.14,'#2b2d33'],[.7,0,.5,.4,.36,.14,'#2b2d33'],[-.7,0,-.5,.4,.36,.14,'#2b2d33'],[.7,0,-.5,.4,.36,.14,'#2b2d33'],[1.1,.32,.35,.04,.12,.18,'#fffaf0'],[1.1,.32,-.35,.04,.12,.18,'#fffaf0'],[-.15,1.13,0,.5,.18,.3,'#e8613f'],[0,.4,.56,.6,.08,.01,'#3a3d45']]));
  g.position.set(-30,0,18.6);scene.add(g);return{g,x:-30,state:'off',t:0}})();
/* ---------- work: the carpool comes at 8:40 on weekdays, drops everyone home at 15:00 ---------- */
function tickWork(dg){const h=hourOf(S.min),wd=isWork(S.min);
  if(car.state==='off'&&wd&&h>=8.6&&h<9.2&&res.some(r=>!r.away&&r.job&&r.wentDay!==dayOf(S.min))){car.state='in';toast('🚗','The work carpool is here.');sfx.honk()}
  if(car.state==='off'&&res.some(atWork)&&(h>=15||h<8||!wd)){car.state='back'}
  const tx=7.5;
  if(car.state==='in'||car.state==='back'){car.x=Math.min(tx,car.x+dg*14);if(car.x>=tx){if(car.state==='back'){for(const r of res)if(atWork(r))comeHome(r);car.state='wait2';car.t=S.min+3}else{car.state='wait';car.t=S.min+40}}}
  if(car.state==='wait'){for(const r of res){if(r.away||r.wentDay===dayOf(S.min))continue;const at=Math.hypot(r.x-7.5,r.z-16.5)<.6;
      if(!r.task||r.task.a!=='work9'){if(r.task)endTask(r,true);r.q.length=0;r.task={a:'work9',src:'a',st:[{tile:[7,16],an:'idle',dur:0}],si:0,ph:'go',t:0,objs:[]};showBub(r,'🧸')}
      if(at||S.min>car.t){goWork(r)}}
    if(res.every(r=>r.away||r.wentDay===dayOf(S.min))){car.state='leave'}}
  if(car.state==='wait2'&&S.min>car.t)car.state='leave';
  if(car.state==='leave'){car.x+=dg*14;if(car.x>40){car.x=-30;car.state='off'}}
  car.g.position.x=car.x}
function leaveLot(r){r.away=true;if(r.task)endTask(r,true);r.task=null;r.q.length=0;r.v.root.visible=false;r.el.classList.remove('on');r.x=7.5;r.z=16.5;if(sel===r)dirtyPanel=1;sfx.pop();renderFaces()}
function backLot(r){r.away=false;r.trip=null;r.v.root.visible=true;r.x=7.5;r.z=16.5;r.f=PI}
function goWork(r){r.wentDay=dayOf(S.min);leaveLot(r)}
function comeHome(r){backLot(r);const j=r.job,T=TRACKS[j.tr],pay=T.lv[j.lvl][1]*6;
  r.n.hunger=clamp(r.n.hunger-30,5,100);r.n.energy=clamp(r.n.energy-22,8,100);r.n.fun=clamp(r.n.fun-18,5,100);r.n.social=clamp(r.n.social+20,0,100);r.n.hygiene=clamp(r.n.hygiene-15,5,100);r.n.bladder=70;
  const great=rnd()<.2+Math.max(0,r.mood-60)*.008+skLvl(r.sk[T.sk])*.03,rough=!great&&r.mood<40&&rnd()<.4,wk={};
  j.perf+=14+r.mood*.36+(great?12:0)-(rough?5:0);earn(pay,r);
  if(great){const b=10+j.lvl*8,w=pick(T.good);earn(b,r);addML(r,'goodday');wk.great=`had a great day: ${w}`;toast('🌟',`${r.name} had a great day at ${wpName(r)}: ${w}. +${pay} coins, +${b} bonus.`)}
  else if(rough){const w=pick(T.bad);addML(r,'badday');wk.rough=`had a rough day: ${w}`;toast('😩',`${r.name} had a rough day at ${wpName(r)}: ${w}. +${pay} coins.`)}
  else toast('🧸',`${r.name} is home from ${wpName(r)}: +${pay} coins.`);
  if(j.perf>=100&&j.lvl<4){const miss=promoNeed(r).filter(q=>!q[2]);if(!miss.length){j.lvl++;j.perf=0;addML(r,'promo');goal('promo');sfx.ding();wk.promo=T.lv[j.lvl][0];toast('🎉',`${r.name} is now ${T.lv[j.lvl][0]}! Pay ${T.lv[j.lvl][1]}/h.`);confetti(r)}
    else{j.perf=100;if(r.hintL!==j.lvl){r.hintL=j.lvl;toast('📖',`${r.name} needs ${miss.map(q=>q[0]+' '+q[1]).join(' and ')} for a promotion.`)}}}
  dlWork(r,wk);r.think=.5;renderFaces();if(sel===r)dirtyPanel=1}
/* ---------- events ---------- */
function tickEvents(){const h=hourOf(S.min),d=dayOf(S.min);if(S.min<S.ev||h<9||h>20)return;
  if(rnd()>.0035)return;S.ev=S.min+600;const opts=[];
  if(!visitor&&S.vis!==d&&res.some(r=>!r.away))opts.push('vis','vis');if(!cat&&S.cat!==d)opts.push('cat','cat');if(powerOn())opts.push('power');opts.push('rain');if(has('sofa','sofa2'))opts.push('coins');
  const e=pick(opts);
  if(e==='vis')spawnVisitor();
  if(e==='cat')spawnCat();
  if(e==='power'){S.power=S.min+120;toast('🔌',pick(['Power cut! A squirrel chewed something important.','Power cut! Someone sneezed at the power station.','Power cut. The toaster is a suspect.']));for(const r of res){if(!r.away)addML(r,'power');if(r.task&&A[r.task.a].el)endTask(r,true)}sfx.bad()}
  if(e==='rain'){toast('🌧️','Rain on the roof. Everyone feels cosy.');for(const r of res)if(!r.away)addML(r,'rain');rainT=calm?0:90}
  if(e==='coins'){const r=res.find(r=>!r.away);if(r){toast('🪙',`${r.name} found coins in the sofa. Nobody asks whose.`);earn(10+(rnd()*15|0),r)}}}
let rainT=0;
/* ---------- bills ---------- */
function tickBills(){if(!S.bill&&S.min>=S.nextBill){const amt=30+20*res.length+Math.round(furnValue()*.03);S.bill={amt,due:S.min+2*1440,off:0};S.nextBill=S.min+3*1440;toast('✉️',`Bills arrived: ${amt} coins. Pay in Goals.`,'Pay',payBill);sfx.bell();renderGoalsBadge()}
  if(S.bill&&!S.bill.off&&S.min>=S.bill.due){if(S.money>=S.bill.amt){S.money-=S.bill.amt;dlAdd('spend',S.bill.amt);toast('✉️',`Bills paid automatically: ${S.bill.amt} coins.`);S.bill=null;bumpMoney()}else{S.bill.off=1;toast('💡','The power is off until the bills are paid.');sfx.bad()}}
  if(S.bill&&S.bill.off&&S.money>=S.bill.amt){S.money-=S.bill.amt;dlAdd('spend',S.bill.amt);toast('💡','Bills paid. The power is back!');S.bill=null;bumpMoney()}}
function payBill(){if(!S.bill)return;if(S.money<S.bill.amt){toast('🪙','Not enough coins yet.');return}S.money-=S.bill.amt;dlAdd('spend',S.bill.amt);S.bill=null;goal('bill');sfx.coin();bumpMoney();toast('✉️','Bills paid. Very grown-up.');if(!$('goalsOv').hidden)renderGoals()}
/* ---------- goals ---------- */
function goal(k){if(S.goals[k])return;const g=GOALS.find(g=>g[0]===k);if(!g)return;S.goals[k]=1;S.money+=g[2];dlAdd('earn',g[2]);bumpMoney();sfx.ding();toast('⭐',`Goal: ${g[1]}! +${g[2]} coins`);renderGoalsBadge();
  const r=res.find(r=>!r.away);if(r)confetti(r);
  const n=Object.keys(S.goals).length;if(n>=5&&res.length<2&&!S.offered){S.offered=1;setTimeout(offerPal,2500)}
  if(n>=10&&res.length<3&&!S.offered3&&res.length===2){S.offered3=1;setTimeout(offerPal,2500)}}
function offerPal(){const used=res.map(r=>r.name);const nm=pick(NAMES.filter(n=>!used.includes(n)));
  const lk={skin:pick(SKINS),hair:pick(HAIRS),style:rnd()*5|0,shirt:pick(SHIRTS),pants:pick(PANTS)};
  const tr=Object.keys(TRAITS).sort(()=>rnd()-.5).slice(0,2);
  dialog(`A letter from ${nm}`,`"Hi! Could I move in? I'm ${TRAITS[tr[0]][0].toLowerCase()} and ${TRAITS[tr[1]][0].toLowerCase()}, and I promise to only burn toast sometimes."`,[['Say yes',()=>{const r=newRes({name:nm,lk,tr,x:7.5,z:16.5});r.job={tr:pick(Object.keys(TRACKS)),lvl:0,perf:0};goal('pal');renderFaces();floatAt(r,'Hello!','good');selectRes(r);
    if(!objs.some(o=>K[o.k].a.includes('sleep')&&o.sp.length>1)&&objs.filter(o=>K[o.k].a.includes('sleep')).length<res.length)toast('🛏️','Tip: buy another bed (or a double bed) for two.')}],['Not yet',()=>{S.offered=0;S.offered3=0}]])}
/* ---------- the simulation step (game minutes) ---------- */
let lastHour=-1;
function sim(dg){S.min+=dg;const h=hourOf(S.min);
  for(const r of res){r.ml=r.ml.filter(l=>l[1]>S.min);if(r.away){awayTick(r,dg);continue}
    for(const[k]of NEEDS){let d=DECAY[k];if(k==='energy'&&r.tr.includes('owl')&&nightAt(h))d*=.7;if(k==='social'&&r.tr.includes('chatty'))d*=1.3;if(k==='energy'&&r.task&&r.task.a==='sleep'&&r.task.ph==='do')d=0;if(r.task&&r.task.a==='sleep'&&r.task.ph==='do')d*=k==='hunger'||k==='bladder'?.5:k==='energy'?0:.3;r.n[k]=clamp(r.n[k]-d*dg,0,100)}
    /* gentle failure states */
    if(r.n.energy<=0&&!(r.task&&(r.task.a==='sleep'||r.task.a==='faint'))){if(r.task)endTask(r,true);r.q.length=0;r.task={a:'faint',src:'a',st:[{an:'faint',dur:120,g:{energy:.3}}],si:0,ph:'do',t:0,objs:[]};r.po='lie';r.seatY=.12;r.an='sleep';addML(r,'floor');floatAt(r,'Zonked out!','bad');showBub(r,'😵')}
    if(r.n.bladder<=0){if(r.task&&r.task.a!=='faint')endTask(r,true);r.n.bladder=100;r.n.hygiene=Math.max(0,r.n.hygiene-35);addML(r,'oops');floatAt(r,'Oops...','bad');puff(r.x,FY+.05,r.z,{n:14,c:'#f4e27a',vy:.3,v:1,l:1.2,s:.1,g:2})}
    if(r.n.hunger<4)addML(r,'starving');if(r.n.hygiene<6)addML(r,'stinky');if(r.n.fun<5)addML(r,'bored');if(r.n.social<5)addML(r,'lonely');
    r.mood=moodOf(r);if(r.mood>=80)goal('mood');
    if(!r.task){if(r.q.length){r.task=r.q.shift();r.task.si=0;r.task.ph='go';r.task.path=null;showBub(r,A[r.task.a].i);if(r===sel)dirtyPanel=1}else{r.think-=dg;if(r.think<=0){think(r);r.think=1.5}}}
    if(r.task){const t=r.task,before=t.si;step(r,dg);if(r.task&&r.task.ph==='go'&&r.task.path&&r.task.path.length){r.stuck=0}}
    if(r.n.hygiene<20&&rnd()<dg*.3)puff(r.x,1.2,r.z,{n:1,c:'#9bc26a',vy:.4,v:.3,l:1.2,s:.07})}
  if(Math.floor(h)!==lastHour){lastHour=Math.floor(h);hourly()}
  tickVisitor(dg);tickCat(dg);tickWork(dg);tickEvents();tickBills()}
function hourly(){dlHourly();for(const r of res)if(!r.away&&!r.task&&!r.q.length){const[tx,tz]=tileOf(r);if(isBlk(tx,tz))rescue(r)}
  if(S.min>2*1440&&!S.tipBill){S.tipBill=1}}
/* ---------- audio: soft synth blips and a gentle generative tune ---------- */
let AC=null,master=null,musG=null;
function au(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=S.mute?0:.6;master.connect(AC.destination);musG=AC.createGain();musG.gain.value=.18;musG.connect(master)}catch(e){}}
  if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f,d,type='sine',v=.12,when=0,slide=0,dest){if(!AC||S.mute)return;const t=AC.currentTime+when,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest||master);o.start(t);o.stop(t+d+.05)}
function noise(d,v,f=800){if(!AC||S.mute)return;const b=AC.createBuffer(1,AC.sampleRate*d|0,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(rnd()*2-1)*(1-i/a.length);
  const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();fl.type='lowpass';fl.frequency.value=f;g.gain.value=v;s.buffer=b;s.connect(fl);fl.connect(g);g.connect(master);s.start()}
const sfx={click:()=>tone(1100,.04,'triangle',.05),pop:()=>tone(520,.1,'sine',.09,0,1.7),thunk:()=>{tone(140,.2,'sine',.22,0,.5);noise(.12,.18,500)},coin:()=>{tone(988,.07,'square',.035);tone(1319,.14,'square',.035,.07)},
  ding:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.4,'triangle',.07,i*.08)),bad:()=>tone(240,.25,'sawtooth',.04,0,.7),bell:()=>{tone(1320,.6,'sine',.08);tone(990,.8,'sine',.06,.18)},honk:()=>{tone(392,.16,'square',.04);tone(392,.2,'square',.04,.22)},sell:()=>{tone(700,.08,'triangle',.06,0,.7);noise(.06,.08,1500)}};
const SCALE=[0,2,4,7,9,12,14,16];let musT=0,musStep=0;
function music(){if(!AC||S.mute||document.hidden)return;const now=AC.currentTime;if(musT<now)musT=now+.1;const h=hourOf(S.min),night=nightAt(h),beat=night?.75:.5;
  while(musT<now+.4){const ch=[0,5,3,4][(musStep>>4)%4],root=(night?50:55)+[0,5,-3,-1][ch%4];
    if(musStep%4===0)tone(110*Math.pow(2,(root-45-12)/12)*2,beat*3.5,'sine',.12,musT-now,0,musG);
    if(rnd()<(night?.35:.55)){const n=root+12+pick(SCALE);tone(440*Math.pow(2,(n-69)/12),beat*1.6,'triangle',.07+rnd()*.04,musT-now,0,musG)}
    musT+=beat;musStep++}}
/* ---------- floating text, bubbles, confetti ---------- */
const floats=[];const _p=new T.Vector3();
function scr(x,y,z){_p.set(x,y,z).project(cam);return[(_p.x+1)/2*stage.clientWidth,(1-_p.y)/2*stage.clientHeight,_p.z<1]}
function floatAt(r,txt,cls='',dy=0){if(r.away)return;const el=document.createElement('div');el.className='fl '+cls;el.textContent=txt;fxL.appendChild(el);floats.push({el,x:r.x,y:1.9+dy,z:r.z,t:0,L:1.6})}
function floatW(x,y,z,txt,cls=''){const el=document.createElement('div');el.className='fl '+cls;el.textContent=txt;fxL.appendChild(el);floats.push({el,x,y,z,t:0,L:1.4})}
function tickFloats(dt){for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;if(f.t>f.L){f.el.remove();floats.splice(i,1);continue}const[sx,sy]=scr(f.x,f.y,f.z);const k=f.t/f.L;
  f.el.style.transform=`translate(${sx}px,${sy-k*46}px) translate(-50%,-50%) scale(${calm?1:Math.min(1,.6+f.t*4)})`;f.el.style.opacity=k>.7?(1-k)/.3:1}}
function showBub(r,ic){r.bub=ic;r.bubT=2.6;r.el.textContent=ic;r.el.classList.remove('say');r.el.classList.add('on')}
function confetti(r){if(r.away)return;puff(r.x,1.6,r.z,{n:28,c:['#e8613f','#f4c542','#3fae6b','#4b8fd6','#f29bb4'],vy:2.6,v:2.4,g:5,l:1.6,s:.07})}
/* ---------- toasts ---------- */
function toast(ic,txt,btn,fn){const box=$('toasts');const el=document.createElement('div');el.className='toast';el.innerHTML=`<em>${ic}</em><span></span>`;el.querySelector('span').textContent=txt;
  if(btn){const b=document.createElement('button');b.textContent=btn;b.onclick=()=>{fn();el.remove()};el.appendChild(b)}
  box.appendChild(el);while(box.children.length>(stage.clientWidth<760?2:3))box.firstChild.remove();setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),320)},btn?7000:3600)}
/* ---------- day and night ---------- */
const SKY=[[0,'#1d2440'],[5,'#2a2f55'],[6,'#f6b8a0'],[7.5,'#bfe6ff'],[17,'#bfe6ff'],[18.6,'#ffcf9a'],[19.8,'#c48aa0'],[20.6,'#3c3d6e'],[22,'#1d2440'],[24,'#1d2440']];
const _a=new T.Color(),_b=new T.Color();
function skyAt(h){for(let i=0;i<SKY.length-1;i++)if(h>=SKY[i][0]&&h<SKY[i+1][0]){const k=(h-SKY[i][0])/(SKY[i+1][0]-SKY[i][0]);return _a.set(SKY[i][1]).lerp(_b.set(SKY[i+1][1]),k)}return _a.set(SKY[0][1])}
let nightK=0;
function light(){const h=hourOf(S.min);const c=skyAt(h);scene.background.copy(c);scene.fog.color.copy(c);const e=Math.sin(clamp((h-6)/14,0,1)*PI),day=clamp(e*3,0,1);nightK=1-clamp((e-.02)*4,0,1);
  const a=(h-6)/14*PI;sun.position.set(10+Math.cos(a)*-22,6+e*30,8.5-14+e*4);if(h<6||h>20)sun.position.set(-4,30,-6);
  const gold=day>0?clamp(1-e/.42,0,1):0,nt=nightK;
  sun.intensity=lerp(.3+day*1.95,.22,nt);sun.color.copy(_a.set('#fff0d8').lerp(_b.set('#ff9a52'),gold)).lerp(_b.set('#8fa6ff'),nt);
  hemi.intensity=lerp(1.25-gold*.35,.32,nt);hemi.color.copy(_a.set('#fff6e8').lerp(_b.set('#ffc49a'),gold)).lerp(_b.set('#6272b0'),nt);hemi.groundColor.copy(_a.set('#8fb07a').lerp(_b.set('#a08060'),gold)).lerp(_b.set('#1c2240'),nt);
  ren.toneMappingExposure=1.05;
  const on=powerOn();let any=false;for(const k in roomL){let v=nightK*(on?1:0)*(k==='porch'?1.4:2.2);if(k!=='porch'){const lamps=objs.filter(o=>o.k==='lamp'&&o.room===k).length;v*=1+lamps*.45}roomL[k].intensity=v;any=any||v>0}
  GLASS.emissiveIntensity=nightK*(on?.9:0);
  for(const o of objs){const gm=o.g.userData.glow;if(!gm)continue;let v=1;if(o.k==='lamp')v=on?.75+nightK*.25:.7;else{const used=res.some(r=>r.task&&r.task.spot&&(r.task.spot.o===o||(K[o.k].tv&&r.task.st[r.task.si]&&r.task.st[r.task.si].tv===o))&&r.task.ph==='do');v=on&&used?1:.22}gm.material.color.setScalar(v)}
  $('hSun').classList.toggle('moon',nightK>.5)}
/* ---------- camera ---------- */
const camS={az:PI/4,taz:PI/4,el:.95,tel:.95,dist:46,tdist:46,tx:10,tz:8,ttx:10,ttz:8,offX:0,offY:0,toffX:0,toffY:0};
function fitDist(){const w=stage.clientWidth,h=stage.clientHeight,asp=w/h;return clamp(Math.max(27,27/asp),22,78)}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',()=>{resize();if(!camS.user){camS.tdist=fitDist()}});
function camTick(dt){const k=Math.min(1,dt*7);camS.az+=(camS.taz-camS.az)*k;camS.el+=(camS.tel-camS.el)*k;camS.dist+=(camS.tdist-camS.dist)*k;camS.tx+=(camS.ttx-camS.tx)*k;camS.tz+=(camS.ttz-camS.tz)*k;
  camS.offX+=(camS.toffX-camS.offX)*k;camS.offY+=(camS.toffY-camS.offY)*k;
  const{az,el,dist,tx,tz}=camS;cam.position.set(tx+Math.sin(az)*Math.cos(el)*dist,Math.sin(el)*dist,tz+Math.cos(az)*Math.cos(el)*dist);cam.lookAt(tx,.6,tz);
  const w=stage.clientWidth,h=stage.clientHeight;if(Math.abs(camS.offX)>.5||Math.abs(camS.offY)>.5)cam.setViewOffset(w,h,camS.offX,camS.offY,w,h);else cam.clearViewOffset()}
/* cut-away: only the back outside walls stay up */
function cutTick(dt){const cx=Math.sin(camS.az),cz=Math.cos(camS.az);let changed=false;
  for(const r of runs){const up=S.wallsUp||(r.ext&&(r.nx*cx+r.nz*cz)<-.25);r.th=up?1:0;if(r.frame)r.th=S.wallsUp?1:.0;const old=r.h;r.h+=(r.th-r.h)*Math.min(1,dt*(calm?20:8));if(Math.abs(r.h-r.th)<.01)r.h=r.th;
    if(r.frame){r.u.scale.y=Math.max(.2,r.h);r.u.visible=true}else{r.u.scale.y=Math.max(.001,r.h);r.u.visible=r.h>.01}if((old>.5)!==(r.h>.5))changed=true}
  if(changed)updArt();
  const ro=S.wallsUp?1:0;ROOFM.opacity+=(ro-ROOFM.opacity)*Math.min(1,dt*6);roof.visible=ROOFM.opacity>.02;ROOFM.depthWrite=ROOFM.opacity>.9}
/* ---------- person animation ---------- */
const sinT=(t,f)=>Math.sin(t*f);
function animP(P,an,po,t,dt,seatY,isWalk){const{pose,hips,head,aL,aR,lL,lR}=P;const L=(o,ax,v,k=12)=>{o.rotation[ax]+=(v-o.rotation[ax])*Math.min(1,dt*k)};
  let hy=.52,tl=0,tr=0,kl=0,kr=0,al=0,ar=0,alz=0,arz=0,hx=0,hyaw=0,bob=0,px=0,py=0;
  if(po==='sit'||po==='floor'||po==='bike'){hy=seatY||.5;tl=tr=-1.5;kl=kr=po==='floor'?0:1.5;if(po==='bike'){hy=.74;const c=sinT(t,9);tl=-1.1+c*.35;tr=-1.1-c*.35;kl=1.3-c*.3;kr=1.3+c*.3;al=ar=-1.2}}
  if(po==='lie'){py=seatY||.58;px=-PI/2}
  switch(an){
    case'walk':{const s=sinT(t,11);tl=s*.7;tr=-s*.7;kl=Math.max(0,-s)*.6;kr=Math.max(0,s)*.6;al=-s*.6;ar=s*.6;bob=Math.abs(Math.cos(t*11))*.04;break}
    case'idle':al=ar=sinT(t,2)*.04;alz=-.05;arz=.05;hyaw=Math.sin(t*.7)*.25;break;
    case'look':hyaw=Math.sin(t*1.3)*.6;hx=-.15;break;
    case'dance':{const s=sinT(t,7);al=-2.6+s*.4;ar=-2.6-s*.4;bob=Math.abs(s)*.08;hyaw=s*.2;tl=s*.2;tr=-s*.2;break}
    case'wave':ar=-2.8;arz=Math.sin(t*9)*.35;break;
    case'eat':{ar=-1.2-Math.max(0,sinT(t,3))*.9;al=-.9;hx=Math.max(0,sinT(t,3))*.15;break}
    case'grab':al=ar=-1.4;break;
    case'cook':{al=-1.1;ar=-1.1+Math.sin(t*6)*.25;arz=Math.cos(t*6)*.2;hx=.3;break}
    case'wash':al=ar=-1.1+Math.sin(t*10)*.15;hx=.35;break;
    case'shower':{al=-2.8+Math.sin(t*6)*.3;ar=-2.8-Math.sin(t*6)*.3;hyaw=Math.sin(t*2)*.3;break}
    case'bath':al=ar=-.3;arz=.4;hx=-.2;break;
    case'tv':{al=ar=-.4;const l=(t%7)<1.2;bob=l?Math.abs(sinT(t,18))*.05:0;hx=l?-.3:-.05;break}
    case'arcade':al=ar=-1.3+Math.sin(t*14)*.08;hx=.1;break;
    case'read':al=ar=-1.1;hx=.4;break;
    case'type':{al=-1.25+sinT(t,15)*.07;ar=-1.25-sinT(t,13)*.07;hx=.15;break}
    case'paint':{al=-.2;ar=-1.6+Math.sin(t*3)*.4;arz=Math.cos(t*3)*.3;break}
    case'phone':ar=-2.7;arz=.35;al=-.2;alz=-.4;hyaw=Math.sin(t*.9)*.25;break;
    case'water':ar=-1.3;hx=.4;arz=.2;break;
    case'talk':{const g=Math.sin(t*4);al=-.6+g*.4;ar=-.3-Math.max(0,Math.sin(t*3))*.9;hyaw=Math.sin(t*1.7)*.25;bob=Math.abs(sinT(t,6))*.02;break}
    case'pet':hy=po==='stand'?.3:hy;tl=tr=-1.4;kl=kr=2.4;ar=-1.2;arz=Math.sin(t*5)*.25;hx=.4;break;
    case'sleep':al=ar=.1;hx=0;break;
    case'sit':al=ar=-.25;hyaw=Math.sin(t*.5)*.3;break;
    case'dig':al=ar=-1.2+Math.sin(t*10)*.4;hx=.5;bob=.02;break;
    case'sad':hx=.45;al=ar=.05;break;
  }
  hips.position.y+=(hy+bob-hips.position.y)*Math.min(1,dt*14);
  L(lL,'x',tl);L(lR,'x',tr);L(lL.k,'x',kl);L(lR.k,'x',kr);L(aL,'x',al);L(aR,'x',ar);L(aL,'z',alz);L(aR,'z',arz);L(head,'x',hx,8);L(head,'y',hyaw,5);
  pose.rotation.x+=(px-pose.rotation.x)*Math.min(1,dt*10);pose.position.y+=(py-pose.position.y)*Math.min(1,dt*10);
  if(po!=='lie'&&Math.abs(pose.rotation.x)<.02)pose.rotation.x=0}
function angLerp(a,b,k){let d=b-a;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return a+d*k}
const MOODC=[new T.Color('#e8613f'),new T.Color('#f4c542'),new T.Color('#3fae6b')];
function drawRes(r,dt,sdt){if(r.away){r.el.classList.remove('on');return}const v=r.v;r.anT+=sdt;
  const walking=r.an==='walk';let an=r.an;if(an==='idle'&&r.mood<25)an='sad';
  animP(v,an,r.po,walking?r.walkP+=sdt*1.5:r.anT,dt,r.seatY,walking);
  v.root.position.set(r.x,fyAt(r.x,r.z),r.z);v.root.rotation.y=angLerp(v.root.rotation.y,r.f,Math.min(1,dt*10));
  const m=r.mood,c=m<40?MOODC[0]:m<70?MOODC[1]:MOODC[2];r.heart.material.color.copy(c);r.heart.material.emissive.copy(c);r.heart.rotation.y+=dt*2;r.heart.position.y=(r.po==='lie'?.9:r.po==='sit'?1.6:1.75)+Math.sin(r.anT*2)*.04;
  if(r.po==='lie'){r.heart.position.z=-.9;r.heart.position.y=1.0}else r.heart.position.z=0;
  const sleeping=r.an==='sleep';if(sleeping&&(r.zT-=sdt)<0){r.zT=1.6;const hx=r.x-Math.sin(r.f)*1.1,hz=r.z-Math.cos(r.f)*1.1;floatW(hx,1.1,hz,'z','z')}
  if(r.an==='shower'&&rnd()<dt*25)puff(r.x+(rnd()-.5)*.4,2,r.z+(rnd()-.5)*.4,{n:1,c:['#8fd3f0','#bfe8ff'],vy:-3,v:.1,g:2,l:.6,s:.05});
  if(r.an==='wash'&&rnd()<dt*12)puff(r.x+Math.sin(r.f)*.5,1.05,r.z+Math.cos(r.f)*.5,{n:1,c:'#8fd3f0',vy:-1,v:.2,g:2,l:.4,s:.04});
  if(r.an==='cook'&&rnd()<dt*(calm?3:7)){const b=r.task&&r.task.burnt;puff(r.x+Math.sin(r.f)*.55,1.1,r.z+Math.cos(r.f)*.55,{n:1,c:b?['#4a4a4a','#5a5a5a','#3a3a3a']:['#f7f3ee','#e2ddd6','#cfc9c2'],vy:.7,v:.25,l:1.8,s:b?.16:.12,gr:2.2})}
  if(r.an==='bath'&&rnd()<dt*4)puff(r.x,.75,r.z,{n:1,c:'#ffffff',vy:.4,v:.4,l:1.2,s:.08,gr:.8});
  if(r.an==='talk'&&!isArg(r)&&rnd()<dt*.6)floatW(r.x,1.9,r.z,'❤','em');
  if(r.an==='talk'&&(r.sayT-=sdt)<0){r.sayT=2+rnd()*2;showBub(r,pick(['🍕','🐱','⚽','💡','🎵','🌈','😂','🧸']));r.el.classList.add('say')}
  if(r.an==='bike'&&rnd()<dt*3)puff(r.x,1.4,r.z,{n:1,c:'#bfe8ff',vy:.2,v:.3,g:1,l:.6,s:.04});
  r.bubT-=dt;
  let low=null;for(const[k,,ic]of NEEDS)if(r.n[k]<18&&(!low||r.n[k]<r.n[low[0]]))low=[k,ic];
  if(r.bubT<=0){if(low&&!(r.task&&r.task.ph==='do')){r.el.textContent=low[1];r.el.classList.add('on');r.el.classList.remove('say')}else r.el.classList.remove('on')}
  const hy=r.po==='lie'?1.2:r.po==='sit'?1.95:2.15;const[sx,sy,vis]=scr(r.x,hy,r.z);r.el.style.transform=`translate(${sx}px,${sy}px) translate(-50%,-100%)`;if(!vis)r.el.classList.remove('on')}
function drawNPC(n,dt){if(!n)return;n.anT=(n.anT||0)+dt;const v=n.v;animP(v,n.an,'stand',n.anT,dt,0,n.an==='walk');v.root.position.set(n.x,fyAt(n.x,n.z),n.z);v.root.rotation.y=angLerp(v.root.rotation.y,n.f,Math.min(1,dt*8))}
/* ---------- HUD ---------- */
let shownMoney=S.money,dirtyPanel=1;
function bumpMoney(){const e=$('hMoney');e.classList.remove('bump');void e.offsetWidth;if(!calm)e.classList.add('bump')}
function drawFace(cv2,lk,big){const g=cv2.getContext('2d'),s=cv2.width,u=s/12;g.clearRect(0,0,s,s);g.fillStyle=lk.shirt;g.fillRect(2*u,10*u,8*u,2*u);g.fillStyle=lk.skin;g.fillRect(3*u,3*u,6*u,6.5*u);g.fillRect(5*u,9*u,2*u,1.2*u);
  g.fillStyle=lk.hair;g.fillRect(2.6*u,2*u,6.8*u,2*u);if(lk.style===1){g.fillRect(2.4*u,3*u,1.2*u,6*u);g.fillRect(8.4*u,3*u,1.2*u,6*u)}else{g.fillRect(2.6*u,3*u,.8*u,2.5*u);g.fillRect(8.6*u,3*u,.8*u,2.5*u)}
  if(lk.style===2||lk.style===4)g.fillRect(4.6*u,.6*u,2.8*u,1.6*u);if(lk.style===3){g.fillRect(3*u,1.2*u,1.6*u,1*u);g.fillRect(5.5*u,1*u,1.6*u,1*u);g.fillRect(7.6*u,1.3*u,1.4*u,1*u)}
  g.fillStyle='#2a2230';g.fillRect(4.2*u,5.4*u,1*u,1.3*u);g.fillRect(6.8*u,5.4*u,1*u,1.3*u);g.fillStyle='#f3a0a0';g.fillRect(3.4*u,7*u,1.2*u,.6*u);g.fillRect(7.4*u,7*u,1.2*u,.6*u);g.fillStyle='#9b4a4a';g.fillRect(5.4*u,7.6*u,1.2*u,.45*u)}
function renderFaces(){const f=$('faces');f.innerHTML='';for(const r of res){const b=document.createElement('button');b.className='face'+(r===sel?' on':'')+(r.away?' away':'');b.setAttribute('aria-label',r.name+(r.away?' (at work)':''));
  const c=document.createElement('canvas');c.width=c.height=48;drawFace(c,r.lk);b.appendChild(c);const i=document.createElement('i');b.appendChild(i);r.dot=i;b.onclick=()=>{sfx.click();if(sel===r){selectRes(null)}else{selectRes(r);if(!r.away)focusOn(r.x,r.z)}};f.appendChild(b)}}
function selectRes(r){sel=r;if(r)recapHide();$('panel').hidden=!r;renderFaces();dirtyPanel=1;closeMenu();if(r&&S.tut===0)tutNext()}
function focusOn(x,z){camS.ttx=clamp(x,3,17);camS.ttz=clamp(z,2,15)}
function needCol(v){if(S.opt&&S.opt.cb)return v<25?'repeating-linear-gradient(45deg,#fff5 0 4px,transparent 4px 8px),#9a4fd0':v<55?'#e8a33d':'#3b7dd8';return v<25?'#e8613f':v<55?'#f4b23a':'#3fae6b'}
{const n=$('pNeeds');for(const[k,l,ic]of NEEDS){const d=document.createElement('div');d.className='nd';d.innerHTML=`<span>${ic}</span><span>${l}</span><div class="nb"><i></i></div>`;d.id='n_'+k;n.appendChild(d)}}
function renderPanel(){const r=sel;if(!r)return;wantChips(r);$('pName').textContent=r.name;$('pTraits').textContent=r.tr.map(t=>TRAITS[t][0]).join(' · ')||'No traits';
  const pf=$('pFace');drawFace(pf,r.lk);
  for(const[k]of NEEDS){const d=$('n_'+k),v=r.n[k];const i=d.querySelector('i');i.style.width=v+'%';i.style.background=needCol(v);d.classList.toggle('low',v<20)}
  const m=r.mood;$('pMood').style.width=m+'%';$('pMood').style.background=needCol(m);$('pMoodT').textContent=m>=85?'Glowing':m>=70?'Happy':m>=50?'Fine':m>=30?'Grumpy':'Miserable';
  const j=r.job,rm=roomAt(...tileOf(r));const sk=Object.keys(SKN).filter(k=>skLvl(r.sk[k])>0).map(k=>`${SKN[k]} ${skLvl(r.sk[k])}`).join(', ');
  $('pJob').innerHTML=`<span><b>${TRACKS[j.tr].ic} ${TRACKS[j.tr].n}</b> · ${TRACKS[j.tr].lv[j.lvl][0]} · ${TRACKS[j.tr].lv[j.lvl][1]}/h · ${r.wentDay===dayOf(S.min)&&!r.away&&hourOf(S.min)<15?'next shift tomorrow':'weekdays 9–3'}</span><span>Promotion <b>${Math.min(100,Math.round(j.perf))}%</b></span><span>${nextLine(r)}</span>${sk?`<span>Skills <b>${sk}</b></span>`:''}<span>${RN[rm]} comfort <b>+${decorBonus(rm)}</b></span>${r.ml.length?`<span>${r.ml.map(l=>`${ML[l[0]][0]} ${ML[l[0]][1]>0?'+':''}${ML[l[0]][1]}`).join(', ')}</span>`:''}`;
  const q=$('pQ');q.innerHTML='';
  if(r.away){q.innerHTML=`<span class="lbl">At work until 3 pm ${TRACKS[r.job.tr].ic}</span>`;return}
  const add=(t,now)=>{const b=document.createElement('button');b.className='q'+(now?' now':'');const d=A[t.a]||{n:t.a,i:'•'};b.innerHTML=`<em>${d.i}</em>${now?d.n:''}<s>✕</s>`;b.setAttribute('aria-label','Cancel '+d.n);
    b.onclick=()=>{sfx.click();if(now){if(r.task&&r.task.a!=='faint'&&r.task.a!=='work9')endTask(r,true)}else r.q.splice(r.q.indexOf(t),1);dirtyPanel=1};q.appendChild(b)};
  if(r.task)add(r.task,1);else{const s=document.createElement('span');s.className='lbl';s.textContent='Deciding what to do...';q.appendChild(s)}for(const t of r.q)add(t,0)}
/* ---------- context menu (orders) ---------- */
let menuFor=null,orderWho=null;
function closeMenu(){$('menu').hidden=true;menuFor=null}
function openMenu(target,sx,sy){const m=$('menu');m.innerHTML='';const home=res.filter(r=>!r.away);
  if(!home.length){toast('🧸','Everyone is out right now.');return}
  orderWho=sel&&!sel.away?sel:home[0];if(target.lk&&orderWho===target)orderWho=home.find(h=>h!==target)||orderWho;menuFor=target;
  const isObj=target.k,title=isObj?K[target.k].n:target.lk?target.name:target.name||'Here';
  const t=document.createElement('div');t.className='mt';t.textContent=title;if(isObj&&K[target.k].t>1){const s=document.createElement('small');s.textContent='★'.repeat(K[target.k].t-1)+' upgrade';t.appendChild(s)}m.appendChild(t);
  if(home.length>1){const w=document.createElement('div');w.className='who';for(const r of home){if(target===r)continue;const b=document.createElement('button');b.textContent=r.name;b.className=r===orderWho?'on':'';b.onclick=()=>{orderWho=r;[...w.children].forEach(c=>c.classList.toggle('on',c===b));sfx.click()};w.appendChild(b)}m.appendChild(w)}
  const acts=[];
  if(isObj){for(const a of K[target.k].a)acts.push([a,target]);if(!acts.length){const n=document.createElement('div');n.className='mnote';n.textContent=K[target.k].seat?'Residents sit here to eat and read.':K[target.k].h;m.appendChild(n)}}
  else if(target===visitor)acts.push(['greet',visitor]);else if(target===cat)acts.push(['pet',cat]);else if(target.lk){if(home.length>1)acts.push(['chat',target]);}
  else acts.push(['walk',null,target.t]);
  for(const[a,o,x]of acts){const d=A[a],why=o&&o.k?avail(orderWho,a,o):'';const b=document.createElement('button');b.className='mi';b.innerHTML=`<em>${d.i}</em><span></span><small></small>`;b.querySelector('span').textContent=d.n;
    b.querySelector('small').textContent=why||(d.cost?`${d.cost} coins`:'');b.disabled=!!why;
    b.onclick=()=>{const r=orderWho;if(a==='chat'&&target===r)return;order(r,a,o,x);closeMenu();if(sel!==r)selectRes(r);else dirtyPanel=1};m.appendChild(b)}
  if(target.lk&&home.length<2){const n=document.createElement('div');n.className='mnote';n.textContent=`${target.name} is ${moodWord(target)}. Tap the face below to see needs.`;m.appendChild(n)}
  m.hidden=false;const W0=stage.clientWidth,H0=stage.clientHeight,mw=m.offsetWidth,mh=m.offsetHeight;m.style.left=clamp(sx-mw/2,8,W0-mw-8)+'px';m.style.top=clamp(sy+14,8,H0-mh-80)+'px';sfx.pop()}
const moodWord=r=>r.mood>=70?'happy':r.mood>=45?'doing fine':'not having a great day';
/* ---------- goals overlay ---------- */
function renderGoalsBadge(){$('gN').textContent=`${Object.keys(S.goals).length}/${GOALS.length}`+(S.bill?' ✉️':'')}
function renderGoals(){const l=$('gList');l.innerHTML='';for(const[k,n,rw]of GOALS){const li=document.createElement('li');const d=S.goals[k];li.className=d?'ok':'';li.innerHTML=`<i class="ck">${d?'✓':''}</i><span>${n}</span><small><i class="coin"></i>${rw}</small>`;l.appendChild(li)}
  const b=$('billBox');b.innerHTML='';if(S.bill){const d=document.createElement('div');d.className='bill';const left=Math.max(0,Math.ceil((S.bill.due-S.min)/1440*24));d.innerHTML=`<span>✉️ Bills: <b>${S.bill.amt} coins</b><br><small>${S.bill.off?'Power is off until paid':`Auto-pay in ${left} h`}</small></span>`;const bt=document.createElement('button');bt.className='done';bt.textContent='Pay';bt.onclick=()=>{payBill();renderGoals();renderGoalsBadge()};d.appendChild(bt);b.appendChild(d)}
  else{const d=document.createElement('p');d.className='small';const nd=Math.max(1,Math.ceil((S.nextBill-S.min)/1440));d.textContent=`Next bills in about ${nd} day${nd>1?'s':''}.`;b.appendChild(d)}}
function dialog(t,p,btns){$('dT').textContent=t;$('dP').textContent=p;const b=$('dB');b.innerHTML='';btns.forEach(([l,fn],i)=>{const e=document.createElement('button');e.className='play'+(i?' alt':'');e.textContent=l;e.onclick=()=>{$('dlg').hidden=true;sfx.click();fn&&fn()};b.appendChild(e)});$('dlg').hidden=false;sfx.pop()}
$('goalsB').onclick=()=>{au();recapHide();sfx.click();renderGoals();$('goalsOv').hidden=false;closeMenu()};
$('gClose').onclick=()=>{sfx.click();$('goalsOv').hidden=true};
$('gReset').onclick=()=>dialog('Start over?','This deletes your house, residents and goals. It cannot be undone.',[['Delete save',()=>{try{localStorage.removeItem(KEY)}catch(e){}resetting=1;location.reload()}],['Keep playing',null]]);
let resetting=0;
/* ---------- build mode ---------- */
const B={on:false,tab:'sleep',kind:null,ghost:null,gx:5,gz:5,gr:0,move:null,sel:null,paintRoom:null,bought:new Set,touch:false};
const GHOK=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.7,color:'#b8ffc8',emissive:'#1d6b35',emissiveIntensity:.35,depthWrite:false});
const GHNO=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.6,color:'#ffb0a0',emissive:'#8a1d10',emissiveIntensity:.45,depthWrite:false});
const SELM=new T.MeshLambertMaterial({vertexColors:true,emissive:'#ffc23d',emissiveIntensity:.25});
const tileMarks=new T.Group();scene.add(tileMarks);const TM_OK=new T.MeshBasicMaterial({color:'#3fae6b',transparent:true,opacity:.45,depthWrite:false}),TM_NO=new T.MeshBasicMaterial({color:'#e8613f',transparent:true,opacity:.45,depthWrite:false}),TM_A=new T.MeshBasicMaterial({color:'#4b8fd6',transparent:true,opacity:.6,depthWrite:false}),TM_R=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.22,depthWrite:false});
const planeG=new T.PlaneGeometry(.94,.94).rotateX(-PI/2),dotG=new T.PlaneGeometry(.3,.3).rotateX(-PI/2);
const roomHi=new T.Group();scene.add(roomHi);
function setMarks(k,x,z,r,ok){tileMarks.clear();if(!k)return;const f=fp(k,x,z,r);for(const[a,b]of f.t){const m=new T.Mesh(planeG,ok?TM_OK:TM_NO);m.position.set(a+.5,(inside(a,b)?FY:0)+.03,b+.5);tileMarks.add(m)}
  if(ok)for(const s of spotsFor(k,x,z,r)){const t=s.a[0];if(!t||!inLot(...t))continue;const m=new T.Mesh(dotG,TM_A);m.position.set(t[0]+.5,(inside(...t)?FY:0)+.035,t[1]+.5);tileMarks.add(m)}}
function openBuild(){au();recapHide();B.on=true;closeMenu();$('sheet').hidden=false;$('bot').style.display='none';document.querySelector('.tl').style.visibility='hidden';$('panel').hidden=true;renderTabs();renderItems();sfx.pop();layoutOffset();$('buildB').classList.remove('hint');
  if(S.tut===2)tutNext()}
function closeBuild(){cancelPlace();deselect();B.on=false;$('sheet').hidden=true;$('pbar').hidden=true;$('bot').style.display='';document.querySelector('.tl').style.visibility='';$('panel').hidden=!sel;roomHi.clear();B.paintRoom=null;layoutOffset();B.bought.clear();calcDecor();if(S.tut===3)tutNext();persist()}
function layoutOffset(){const w=stage.clientWidth,h=stage.clientHeight;if(B.on){if(w>=760){camS.toffX=170;camS.toffY=0}else{camS.toffX=0;camS.toffY=Math.min(h*.44,360)/2}return}
  const p=$('panel');if(!p.hidden){if(w>=760){camS.toffX=-110;camS.toffY=0}else{camS.toffX=0;camS.toffY=p.offsetHeight*.42}}else camS.toffX=camS.toffY=0}
$('buildB').onclick=()=>{sfx.click();openBuild()};$('bDone').onclick=()=>{sfx.click();closeBuild()};
function renderTabs(){const t=$('bTabs');t.innerHTML='';for(const[k,l]of CATS){const b=document.createElement('button');b.textContent=l;b.className=k===B.tab?'on':'';b.onclick=()=>{B.tab=k;sfx.click();cancelPlace();deselect();renderTabs();renderItems();roomHi.clear();B.paintRoom=null};t.appendChild(b)}}
const thumbs={};let thR=null;
function thumb(k){if(thumbs[k])return thumbs[k];if(!thR){thR=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});thR.setSize(144,144,false);thR.setPixelRatio(1);thR.outputColorSpace=ren.outputColorSpace}
  const sc=new T.Scene();sc.add(new T.HemisphereLight('#fff6e8','#9a8a7a',1.6));const dl=new T.DirectionalLight('#fff',1.6);dl.position.set(3,5,4);sc.add(dl);const g=model(k);sc.add(g);const c=K[k];
  const bx=new T.Box3().setFromObject(g);const ctr=bx.getCenter(new T.Vector3());const rad=bx.getBoundingSphere(new T.Sphere()).radius;const cm=new T.PerspectiveCamera(30,1,.1,50);const dd=rad*3.3+.3;cm.position.set(ctr.x+dd*.62,ctr.y+dd*.55,ctr.z+dd*.75);cm.lookAt(ctr);
  thR.render(sc,cm);const url=thR.domElement.toDataURL();g.traverse(o=>o.geometry&&o.geometry.dispose());thumbs[k]=url;return url}
function renderItems(){const box=$('bItems');box.innerHTML='';
  if(B.tab==='paint'){const d=document.createElement('div');d.className='paint';const rm=B.paintRoom;
    d.innerHTML=rm?`<span>${RN[rm]}: walls (15 coins)</span><div class="sw" id="swW"></div><span>Floor (20 coins)</span><div class="sw" id="swF"></div>`:'<span>Tap a room in the house to paint it.</span>';box.appendChild(d);
    if(rm){const sw=(id,list,idx,cost,get)=>{const e=$(id);list.forEach((c,i)=>{const b=document.createElement('button');b.style.background=Array.isArray(c)?`linear-gradient(90deg,${c[0]} 50%,${c[1]} 50%)`:c;b.className=S.paint[rm][idx]===i?'on':'';b.setAttribute('aria-label','Colour '+(i+1));
        b.onclick=()=>{if(S.paint[rm][idx]===i)return;if(S.money<cost){toast('🪙','Not enough coins.');sfx.bad();return}S.money-=cost;dlAdd('spend',cost);bumpMoney();S.paint[rm][idx]=i;idx?buildFloor():buildWalls();goal('paint');sfx.thunk();renderItems();for(const k in RC)if(k===rm)puff(RC[k][0],.5,RC[k][1],{n:16,c:Array.isArray(c)?c:[c],vy:1.5,v:2.5,g:3,l:1,s:.1})};e.appendChild(b)})};
      sw('swW',WALLC,0,15);sw('swF',FLOORC,1,20)}return}
  for(const k in K){const c=K[k];if(c.c!==B.tab)continue;const b=document.createElement('button');b.className='it'+(S.money<c.p?' poor':'')+(B.kind===k?' on':'');
    const im=new Image();im.alt='';im.className='ph0';im.src=thumb(k);b.appendChild(im);const n=document.createElement('span');n.textContent=c.n;b.appendChild(n);const p=document.createElement('b');p.innerHTML=`<i class="coin" style="width:14px;height:14px"></i>${c.p}`;b.appendChild(p);
    if(c.t>1){const t=document.createElement('span');t.className='tier';t.textContent='★'.repeat(c.t-1)+' upgrade';b.appendChild(t)}b.title=c.h;b.setAttribute('aria-label',`${c.n}, ${c.p} coins. ${c.h}`);
    b.onclick=()=>{sfx.click();if(S.money<c.p){toast('🪙',`${c.n} costs ${c.p} coins.`);sfx.bad();return}startPlace(k);renderItems()};box.appendChild(b)}}
function startPlace(k,keep){cancelPlace();deselect();B.kind=k;B.gr=keep?keep.r:B.gr;const g=model(k,GHOK);B.ghost=g;scene.add(g);
  if(keep){B.gx=keep.x;B.gz=keep.z}else{/* start near the middle of the view on a valid tile if possible */const c=K[k];const best=findSpotFor(k);if(best){B.gx=best[0];B.gz=best[1];B.gr=best[2]}}
  updGhost();$('pbar').hidden=false;$('pbT').textContent=K[k].n;$('pbMove').hidden=true;$('pbSell').hidden=true;$('pbOk').hidden=false;$('pbRot').hidden=false;cv.classList.add('place')}
function findSpotFor(k){const c=[];for(let x=0;x<W;x++)for(let z=0;z<D;z++)c.push([x,z,Math.hypot(x-camS.ttx,z-camS.ttz)]);c.sort((a,b)=>a[2]-b[2]);for(const[x,z]of c)for(let i=0;i<4;i++){const r=(B.gr+i)%4;if(!check(k,x,z,r,0))return[x,z,r]}return null}
function cancelPlace(){if(B.ghost){scene.remove(B.ghost);B.ghost=null}if(B.move){const o=B.move;o.g.visible=true;if(!byId.has(o.id)){}B.move=null}B.kind=null;tileMarks.clear();$('why').hidden=true;$('pbar').hidden=true;cv.classList.remove('place')}
let ghostOK=false;
function updGhost(){if(!B.ghost)return;const k=B.kind,f=fp(k,B.gx,B.gz,B.gr);const why=check(k,B.gx,B.gz,B.gr,B.move?B.move.id:0)||(!B.move&&S.money<K[k].p?'Not enough coins':'');ghostOK=!why;
  B.ghost.position.set(f.cx,(inside(B.gx,B.gz)?FY:0)+(calm?0:.04),f.cz);B.ghost.rotation.y=B.gr*PI/2;B.ghost.traverse(m=>{if(m.isMesh)m.material=ghostOK?GHOK:GHNO});setMarks(k,B.gx,B.gz,B.gr,ghostOK);
  const w=$('why');w.hidden=false;w.textContent=why||(B.move?'Tap ✓ to drop it here':`${K[k].h} · ✓ to buy`);w.classList.toggle('ok',!why);B.whyAt=[f.cx,1.6,f.cz];$('pbOk').disabled=!ghostOK}
function place(){if(!B.kind||!ghostOK){sfx.bad();if(!calm&&B.ghost)B.ghost.position.x+=.08;return}const k=B.kind;let o;
  if(B.move){const old=B.move;const id=old.id,ex=objX(old);remObj(old);o=addObj(k,B.gx,B.gz,B.gr,id);if(ex){Object.assign(o,ex);updCrop(o)}B.move=null;floatW(o.cx,1.2,o.cz,'Moved','good')}
  else{S.money-=K[k].p;dlAdd('spend',K[k].p);wantBuy();bumpMoney();o=addObj(k,B.gx,B.gz,B.gr);B.bought.add(o.id);goal('buy');if(K[k].tv)goal('tv');if(['bed','dbed'].includes(k))goal('bed');if(K[k].out)goal('garden');if(K[k].c==='decor'){S.stats.decor++;if(S.stats.decor>=3)goal('decor')}
    for(const r of res)if(!r.away)addML(r,'newstuff');floatW(o.cx,1.4,o.cz,'-'+K[k].p,'bad')}
  sfx.thunk();if(!calm){o.g.scale.set(1.15,.7,1.15);o.bounce=0}puff(o.cx,.15,o.cz,{n:14,c:['#e9dcc6','#d8c8ad','#fff'],vy:.8,v:2,g:2.5,l:.7,s:.1});
  nudgeRes(o);calcDecor();for(const r of res)if(r.task&&r.task.ph==='go')r.task.path=null;
  const again=k;cancelPlace();if(S.money>=K[again].p&&!K[again].wall&&['plant','flowers','lamp','counter'].includes(again))startPlace(again);
  if(S.tut===3)tutNext();renderItems()}
function nudgeRes(o){for(const r of res){if(r.away)continue;const[a,b]=tileOf(r);if(isBlk(a,b)&&!(r.task&&r.task.ph!=='go'&&r.task.spot)){if(r.task)endTask(r,true);rescue(r)}}}
function selectObj(o){deselect();B.sel=o;o.g.traverse(m=>{if(m.isMesh&&m.material===VM)m.material=SELM});$('pbar').hidden=false;$('pbT').textContent=K[o.k].n;$('pbMove').hidden=false;$('pbSell').hidden=false;
  const val=B.bought.has(o.id)?K[o.k].p:Math.round(K[o.k].p*.7);$('pbSell').textContent=`Sell +${val}`;$('pbOk').hidden=true;$('pbRot').hidden=false;sfx.click()}
function deselect(){if(B.sel){B.sel.g.traverse(m=>{if(m.isMesh&&m.material===SELM)m.material=VM});B.sel=null}if(!B.kind)$('pbar').hidden=true}
function sellSel(){const o=B.sel;if(!o)return;const val=B.bought.has(o.id)?K[o.k].p:Math.round(K[o.k].p*.7);deselect();remObj(o);S.money+=val;bumpMoney();sfx.sell();floatW(o.cx,1.2,o.cz,'+'+val,'money');puff(o.cx,.3,o.cz,{n:12,c:['#ffc23d','#fff1a0'],vy:1.6,v:1.6,g:3,l:.8,s:.08});calcDecor();renderItems();$('pbar').hidden=true}
function moveSel(rotOnly){const o=B.sel;if(!o)return;deselect();if(rotOnly){for(let i=1;i<4;i++){const r=(o.r+i)%4;if(!check(o.k,o.x,o.z,r,o.id)){const id=o.id,ex=objX(o);remObj(o);const n=addObj(o.k,o.x,o.z,r,id);if(ex){Object.assign(n,ex);updCrop(n)}sfx.thunk();calcDecor();selectObj(n);return}}toast('↻','No room to turn it here.');selectObj(o);return}
  B.move=o;o.g.visible=false;const k=o.k;B.kind=null;startPlace(k,o);B.move=o;o.g.visible=false;updGhost()}
$('pbRot').onclick=()=>{sfx.click();if(B.kind){B.gr=(B.gr+1)%4;updGhost()}else if(B.sel)moveSel(true)};
$('pbOk').onclick=()=>place();$('pbX').onclick=()=>{sfx.click();cancelPlace();deselect()};$('pbSell').onclick=()=>sellSel();$('pbMove').onclick=()=>{sfx.click();moveSel(false)};
function hiRoom(rm){roomHi.clear();if(!rm)return;for(let x=3;x<17;x++)for(let z=2;z<12;z++)if(roomAt(x,z)===rm){const m=new T.Mesh(planeG,TM_R);m.position.set(x+.5,FY+.03,z+.5);roomHi.add(m)}}
/* ---------- picking ---------- */
const ray=new T.Raycaster(),_n=new T.Vector2(),FLOORP=new T.Plane(new T.Vector3(0,1,0),-FY);
function ndc(sx,sy){_n.set(sx/stage.clientWidth*2-1,-(sy/stage.clientHeight)*2+1);ray.setFromCamera(_n,cam)}
function tileAt(sx,sy){ndc(sx,sy);const p=new T.Vector3();if(!ray.ray.intersectPlane(FLOORP,p))return null;return[Math.floor(p.x),Math.floor(p.z)]}
function objAt(sx,sy){ndc(sx,sy);const hits=ray.intersectObjects(objs.map(o=>o.g).filter(g=>g.visible),true);for(const h of hits){let g=h.object;while(g&&!g.userData.obj)g=g.parent;if(g)return g.userData.obj}return null}
function resAt(sx,sy){let b=null,bd=34;for(const r of [...res,visitor,cat]){if(!r||r.away)continue;const[x,y]=scr(r.x,r.po==='lie'?.7:.8,r.z);const d=Math.hypot(x-sx,y-sy);if(d<bd){bd=d;b=r}}return b}
function tap(sx,sy,mouse){au();
  if(B.on){if(B.tab==='paint'){const t=tileAt(sx,sy);if(t&&inside(...t)){B.paintRoom=roomAt(...t);hiRoom(B.paintRoom);renderItems();sfx.click()}return}
    if(B.kind){const t=tileAt(sx,sy);if(!t)return;const c=K[B.kind],f=fp(B.kind,0,0,B.gr);const nx=t[0]-Math.floor((f.w-1)/2),nz=t[1]-Math.floor((f.d-1)/2);
      if(nx===B.gx&&nz===B.gz||mouse){B.gx=nx;B.gz=nz;updGhost();place()}else{B.gx=nx;B.gz=nz;updGhost();sfx.click()}return}
    const o=objAt(sx,sy);if(o)selectObj(o);else deselect();return}
  const r=resAt(sx,sy);if(r){if(r.lk&&res.includes(r)){if(sel!==r)selectRes(r);if(res.filter(q=>!q.away).length>1||r!==sel)openMenu(r,sx,sy);else{closeMenu();sfx.click()}}else openMenu(r,sx,sy);return}
  const o=objAt(sx,sy);if(o){openMenu(o,sx,sy);return}
  if(!$('menu').hidden){closeMenu();return}
  const t=tileAt(sx,sy);if(t&&inLot(...t)&&!isBlk(...t)){openMenu({name:inside(...t)?RN[roomAt(...t)]:'Garden',t},sx,sy)}}
/* ---------- pointer: drag to orbit, two fingers or right-drag to pan, pinch/scroll to zoom ---------- */
const ptrs=new Map();let drag=null,pinch=null;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});B.touch=e.pointerType!=='mouse';
  if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,m:0,pan:e.button===2||e.shiftKey,mouse:e.pointerType==='mouse'};else{drag&&(drag.m=99);const[a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2}}});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);const rc=stage.getBoundingClientRect();
  if(!p){if(B.on&&B.kind&&e.pointerType==='mouse'){const t=tileAt(e.clientX-rc.left,e.clientY-rc.top);if(t){const f=fp(B.kind,0,0,B.gr);const nx=t[0]-Math.floor((f.w-1)/2),nz=t[1]-Math.floor((f.d-1)/2);if(nx!==B.gx||nz!==B.gz){B.gx=nx;B.gz=nz;updGhost()}}}return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2&&pinch){const[a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;camS.tdist=clamp(camS.tdist*pinch.d/Math.max(1,d),12,80);panBy(mx-pinch.mx,my-pinch.my);pinch={d,mx,my};camS.user=1;return}
  if(!drag)return;drag.m+=Math.abs(dx)+Math.abs(dy);if(drag.m<8)return;camS.user=1;
  if(drag.pan)panBy(dx,dy);else{camS.taz-=dx*.008;camS.tel=clamp(camS.tel+dy*.004,.55,1.3)}closeMenu()});
function panBy(dx,dy){const s=camS.dist*.0014,az=camS.az;camS.ttx=clamp(camS.ttx-(Math.cos(az)*dx+Math.sin(az)*dy)*s,1,19);camS.ttz=clamp(camS.ttz-(-Math.sin(az)*dx+Math.cos(az)*dy)*s,1,17)}
function up(e){const p=ptrs.get(e.pointerId);if(!p)return;ptrs.delete(e.pointerId);if(ptrs.size===0){if(drag&&drag.m<8&&!pinch){const rc=stage.getBoundingClientRect();tap(e.clientX-rc.left,e.clientY-rc.top,drag.mouse)}drag=null;pinch=null}}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);drag=null;pinch=null});
cv.addEventListener('wheel',e=>{e.preventDefault();camS.tdist=clamp(camS.tdist*(1+Math.sign(e.deltaY)*Math.min(.25,Math.abs(e.deltaY)*.0015)),12,80);camS.user=1},{passive:false});
const snapAz=d=>{camS.taz=Math.round((camS.taz-PI/4)/(PI/2))*(PI/2)+PI/4+d*PI/2};
$('rotL').onclick=()=>{au();sfx.click();snapAz(-1)};$('rotR').onclick=()=>{au();sfx.click();snapAz(1)};
$('view').onclick=()=>{au();sfx.click();S.wallsUp=!S.wallsUp;$('view').classList.toggle('on',S.wallsUp);$('view').setAttribute('aria-label',S.wallsUp?'Cut away walls':'Show walls and roof')};
$('mute').onclick=()=>{au();S.mute=!S.mute;if(master)master.gain.value=S.mute?0:.6;$('muteW').style.display=S.mute?'none':'';$('mute').setAttribute('aria-label',S.mute?'Unmute sound':'Mute sound');if(!S.mute)sfx.click()};
$('pClose').onclick=()=>{sfx.click();selectRes(null)};
let speed=S.speed??1;const SPD=[0,1.5,4,10];
function setSpeed(s){speed=s;S.speed=s;document.querySelectorAll('.seg button').forEach(b=>b.classList.toggle('on',+b.dataset.s===s))}
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{au();sfx.click();setSpeed(+b.dataset.s)});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(!$('intro').hidden||!$('dlg').hidden)return;const k=e.key.toLowerCase();
  if(k===' '){e.preventDefault();setSpeed(speed?0:1)}else if('0123'.includes(k)&&k.length===1)setSpeed(+k);else if(k==='q')snapAz(-1);else if(k==='e')snapAz(1);
  else if(k==='r'&&B.on){if(B.kind){B.gr=(B.gr+1)%4;updGhost()}else if(B.sel)moveSel(true)}else if(k==='escape'){if(B.kind||B.sel){cancelPlace();deselect()}else if(B.on)closeBuild();else{closeMenu();$('goalsOv').hidden=true}}
  else if(k==='b'){B.on?closeBuild():openBuild()}else if((k==='delete'||k==='backspace')&&B.sel)sellSel();
  else if(k==='w'||k==='arrowup')panBy(0,40);else if(k==='s'||k==='arrowdown')panBy(0,-40);else if(k==='a'||k==='arrowleft')panBy(40,0);else if(k==='d'||k==='arrowright')panBy(-40,0)});
/* ---------- guided tips ---------- */
const TIPS=[['Tap your resident to see how they feel.','res'],['Tap the fridge, then pick Cook a meal.','fridge'],['Open Build to buy furniture.','build'],['Pick something, tap a tile, then ✓. Green means it fits.','sheet']];
let tipToasted=0;
function tutNext(){S.tut++;if(S.tut>=TIPS.length){$('tip').hidden=true;S.tut=99;toast('🏡','Nice! Your resident looks after themselves; you make life better. Check Goals for ideas.')}tipPos()}
$('tipX').onclick=()=>{S.tut=99;$('tip').hidden=true;sfx.click()};
function tipPos(){const tp=$('tip');if(S.tut>=TIPS.length||!$('intro').hidden||!res.length){tp.hidden=true;return}const[txt,at]=TIPS[S.tut];$('tipT').textContent=txt;$('tipS').textContent=`Tip ${S.tut+1} of ${TIPS.length}`;
  if(B.on&&at!=='sheet'){tp.hidden=true;return}if(at==='sheet'&&!B.on){tp.hidden=true;return}
  tp.hidden=false;let x,y,down=false;const W0=stage.clientWidth,H0=stage.clientHeight;
  if(at==='res'){const r=res[0];if(r.away){tp.hidden=true;return}[x,y]=scr(r.x,2.2,r.z);y-=8}
  else if(at==='fridge'){const o=objs.find(o=>o.k==='fridge');if(!o){tutNext();return}[x,y]=scr(o.cx,1.9,o.cz)}
  else{const el=at==='build'?$('buildB'):$('sheet');const rc=el.getBoundingClientRect(),sr=stage.getBoundingClientRect();x=rc.left-sr.left+rc.width/2;y=rc.top-sr.top-8;if(at==='sheet'&&W0>=760){x=rc.left-sr.left-140;y=rc.top-sr.top+150}if(at==='sheet'&&W0<760){tp.hidden=true;if(!tipToasted){tipToasted=1;toast('👆','Pick something, tap a tile, then ✓. Green means it fits.')}return}}
  const tw=tp.offsetWidth,th=tp.offsetHeight;let lx=clamp(x-tw/2,8,W0-tw-8),ly=y-th-10;if(y===-999){ly=112;tp.classList.add('noarr')}else{tp.classList.remove('noarr');if(ly<110){ly=y+40;down=true}}ly=clamp(ly,8,H0-th-8);
  tp.style.left=lx+'px';tp.style.top=ly+'px';tp.style.setProperty('--ax',clamp(x-lx,16,tw-16)+'px');tp.classList.toggle('down',down)}
/* ---------- intro and character creation ---------- */
const CC={name:pick(NAMES),lk:{skin:SKINS[0],hair:HAIRS[0],style:0,shirt:SHIRTS[0],pants:PANTS[0]},tr:[]};
function swatches(id,list,key){const e=$(id);e.innerHTML='';list.forEach((c,i)=>{const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label',key+' '+(i+1));b.className=CC.lk[key]===c?'on':'';b.onclick=()=>{CC.lk[key]=c;sfx.click();swatches(id,list,key);drawFace($('ccFace'),CC.lk)};e.appendChild(b)})}
function styles(){const e=$('ccStyle');e.innerHTML='';['Short','Long','Bun','Curly','Granny'].forEach((n,i)=>{const b=document.createElement('button');b.setAttribute('aria-label',n);b.title=n;b.className=CC.lk.style===i?'on':'';b.style.background='var(--soft)';
  const c=document.createElement('canvas');c.width=c.height=36;c.style.cssText='width:100%;height:100%;display:block';drawFace(c,{...CC.lk,style:i});b.appendChild(c);b.style.padding='0';b.style.overflow='hidden';b.onclick=()=>{CC.lk.style=i;sfx.click();styles();drawFace($('ccFace'),CC.lk)};e.appendChild(b)})}
function traits(){const e=$('ccTraits');e.innerHTML='';for(const k in TRAITS){const b=document.createElement('button');b.textContent=TRAITS[k][0];b.className=CC.tr.includes(k)?'on':'';b.onclick=()=>{sfx.click();if(CC.tr.includes(k))CC.tr=CC.tr.filter(t=>t!==k);else{CC.tr.push(k);if(CC.tr.length>2)CC.tr.shift()}$('ccTD').textContent=TRAITS[k][1];traits()};e.appendChild(b)}}
function openCreator(){$('i1').hidden=true;$('i2').hidden=false;CC.lk={skin:pick(SKINS),hair:pick(HAIRS),style:rnd()*4|0,shirt:pick(SHIRTS),pants:pick(PANTS)};CC.tr=Object.keys(TRAITS).sort(()=>rnd()-.5).slice(0,1);$('ccName').value=CC.name;
  swatches('ccSkin',SKINS,'skin');swatches('ccHair',HAIRS,'hair');swatches('ccShirt',SHIRTS,'shirt');styles();traits();$('ccTD').textContent=TRAITS[CC.tr[0]][1];drawFace($('ccFace'),CC.lk)}
$('ccRnd').onclick=()=>{sfx.click();CC.name=pick(NAMES.filter(n=>n!==CC.name));$('ccName').value=CC.name};
$('go').onclick=()=>{au();sfx.click();if(res.length){$('intro').hidden=true;startPlay()}else openCreator()};
$('newH').onclick=()=>dialog('Start a new house?','Your current house, residents and goals will be deleted.',[['Start over',()=>{try{localStorage.removeItem(KEY)}catch(e){}resetting=1;location.reload()}],['Cancel',null]]);
$('moveIn').onclick=()=>{au();const nm=($('ccName').value||'').trim().slice(0,12)||CC.name;const r=newRes({name:nm,lk:{...CC.lk},tr:[...CC.tr],x:7.5,z:16.5});r.f=PI;
  r.task={a:'walk',src:'a',st:[{tile:[7,10],an:'idle',dur:0},{tile:[7,10],an:'wave',dur:4}],si:0,ph:'go',t:0,objs:[]};
  $('intro').hidden=true;sfx.ding();renderFaces();persist();startPlay();setTimeout(()=>toast('📦',`Moving day! ${nm} starts work tomorrow at 9.`),1200)};
let playing=false;
function startPlay(){playing=true;setSpeed(speed||1);renderGoalsBadge();renderFaces();tipPos();if(S.tut<TIPS.length)$('buildB').classList.toggle('hint',S.tut===2)}
/* ==== LANE A: relationships BEGIN ==== */
Object.assign(TRAITS,{romantic:['Romantic','Falls in love faster, adores hugs'],grumpy:['Grumpy','Argues more, but a joke wins them over']});
Object.assign(ML,{argue:['Had an argument',-10,300],joke:['Good laugh',5,180],hug:['Warm hug',6,200],awkward:['Awkward moment',-5,180],kiss:['A sweet kiss',12,360],love:['In love',15,1440],guest:['Had a friend over',8,300]});
GOALS.push(['bff','Become best friends',100],['love','Two residents become partners',150]);
Object.assign(A,{joke:{n:'Tell a joke',i:'😂',g:{social:.8,fun:.7},dur:20,an:'talk'},hug:{n:'Hug',i:'🤗',g:{social:1.6},dur:6,an:'talk'},flirt:{n:'Flirt',i:'😘',g:{social:1,fun:.4},dur:20,an:'talk'},kiss:{n:'Kiss',i:'💋',g:{social:1.4,fun:.6},dur:6,an:'talk'},invite:{n:'Invite a friend over',i:'📞',g:{social:.4},dur:10,an:'phone'}});
K.phone.a.push('invite');
const NEWSOC=['joke','hug','flirt','kiss'],TOPIC={chat:['🍕','🐱','⚽','💡','🎵','🌈'],joke:['😂','🤡','🥁'],hug:['🤗','💕','☺️'],flirt:['💕','🌹','✨'],kiss:['💕','🌹','✨'],argue:['😠','💢','🙄']};
let socSkip=0,driftD=-1;
const isArg=r=>!!(r.task&&r.task.kind==='argue');
/* relationship data: S.rel[key]=[friendship -100..100, romance 0..100], S.part=[keys], S.fr={visitor:0..100} */
function rk(a,b){return a.id<b.id?a.id+'-'+b.id:b.id+'-'+a.id}
function relOf(a,b){const k=rk(a,b);return S.rel[k]||(S.rel[k]=[0,0])}
function relAdd(a,b,df,dl){const v=relOf(a,b);v[0]=clamp(v[0]+df,-100,100);v[1]=clamp(v[1]+dl,0,100);
  dlRel(a,b,df);return v}
function relWord(f,l,p){return p?'Partners':l>=40?'Crush':f>=70?'Best friends':f>=40?'Good friends':f>=15?'Friends':f>-15?'Getting to know':f>-40?'Frosty':'Rivals'}
/* wrap existing functions instead of editing them */
const _av=avail;avail=function(r,a,o){
  if(o&&o.lk&&res.includes(o)){const v=relOf(r,o);if(a==='hug')return v[0]>=30?'':'Not close enough yet';if(a==='flirt')return v[0]>=40?'':'Not close enough yet';if(a==='kiss')return v[1]>=50?'':'Not that close yet'}
  if(a==='invite'){if(!Object.keys(S.fr).length)return'Meet a neighbour first';if(visitor)return'A visitor is here';if(S.invite)return'Already invited'}
  return _av(r,a,o)};
const _plan=plan;plan=function(r,a,o,x){if(NEWSOC.includes(a))return[{who:o,an:A[a].an,dur:A[a].dur,g:A[a].g}];return _plan(r,a,o,x)};
const _bf=busyFor;busyFor=function(p){return _bf(p)||!!(p.task&&NEWSOC.includes(p.task.a))};
const _score=score;score=function(r,a,o,e){const s=_score(r,a,o,e);return s>0&&(a==='hug'||a==='flirt'||a==='kiss')&&r.tr.includes('romantic')?s*1.5:s};
/* a social walk that cannot finish (partner busy or gone) is skipped quietly, not counted as a failure */
const _fail=fail;fail=function(r,why){const t=r.task,st=t&&t.st&&t.st[t.si];if(t&&t.src==='a'&&st&&st.who&&isR(st.who)){socSkip++;endTask(r,true);r.think=2;return}_fail(r,why)};
const _fin=finishStage;finishStage=function(r){const t=r.task;if(t)socFin(r,t,t.st[t.si]);_fin(r)};
const _dr=drawRes;drawRes=function(r,dt,sdt){const t=r.task;if(!r.away&&r.an==='talk'&&t&&t.kind&&r.sayT-sdt<0){r.sayT=2+rnd()*2;showBub(r,pick(TOPIC[t.kind]));r.el.classList.add('say')}_dr(r,dt,sdt)};
const _te=tickEvents;tickEvents=function(){const iv=S.invite;if(iv){const h=hourOf(S.min);if(!VISN.some(v=>v[0]===iv.name))S.invite=null;else if(S.min>=iv.at&&!visitor&&h>=9&&h<20&&res.some(r=>!r.away)){S.invite=null;spawnVisitor(iv.name);visitor.until=S.min+300}}_te()};
const _hr=hourly;hourly=function(){_hr();if(Math.floor(hourOf(S.min))===0&&driftD!==dayOf(S.min)){driftD=dayOf(S.min);for(const k in S.rel)if(S.rel[k][0]>30)S.rel[k][0]--}};
/* autonomy: one set of social candidates per other resident */
function socCands(r,c){const h=hourOf(S.min);
  for(const p of res){if(p===r||p.away||busyFor(p)||(p.task&&p.task.partner))continue;
    if(isWork(S.min)&&p.wentDay!==dayOf(S.min)&&h>=8.5&&h<9.2)continue;
    const[wx,wz]=tileOf(p);let ok=false;for(const[dx,dz]of NB){const a=wx+dx,b=wz+dz;if(inLot(a,b)&&!isBlk(a,b)&&DIST[a+b*W]<1e9){ok=true;break}}if(!ok)continue;
    const k=-Math.hypot(p.x-r.x,p.z-r.z)*.3,[f,l]=relOf(r,p);
    c.push([score(r,'chat')+k+3,'chat',p]);
    if(r.n.fun<80)c.push([score(r,'joke')+3+k,'joke',p]);
    if(f>=30&&r.n.social<70)c.push([score(r,'hug')+2,'hug',p]);
    if(f>=45&&l<80&&r.mood>=50&&p.mood>=50)c.push([score(r,'flirt')+1,'flirt',p]);
    if(l>=50&&r.mood>=55&&p.mood>=55)c.push([score(r,'kiss')+2,'kiss',p])}}
/* the argument roll happens once, when the talk starts (called from step) */
function socStart(r,t,w){const k=t.a;if(k!=='chat'&&!NEWSOC.includes(k))return;t.kind=w.task.kind=k;w.task.st[0].g=A[k].g;
  if(k==='chat'||k==='joke'){const f=relOf(r,w)[0];let p=0;if(Math.min(r.mood,w.mood)<35)p+=.3;if(f<-20)p+=.25;if(r.tr.includes('grumpy')||w.tr.includes('grumpy'))p+=.1;p=Math.min(.6,p);
    if(p&&rnd()<p){t.kind=w.task.kind='argue';for(const s of[t.st[t.si],w.task.st[0]]){s.dur=12;s.g={}}for(const q of[r,w])puff(q.x,1.7,q.z,{n:6,c:'#e8613f',vy:.5,v:.8,l:.9,s:.09})}}}
function socFin(r,t,st){
  if(t.a==='greet'&&visitor&&st.who===visitor){const nm=visitor.name;S.fr[nm]=Math.min(100,(S.fr[nm]||0)+12+skLvl(r.sk.charm||0)*2);addML(r,'guest');if(S.fr[nm]>=60)toast('🏡',`${nm} says you're the best neighbours.`)}
  if(t.a==='invite'){const nm=Object.keys(S.fr).sort((a,b)=>S.fr[b]-S.fr[a])[0];if(nm&&!S.invite){S.invite={name:nm,at:S.min+60};toast('📞',`${r.name} invited ${nm} over.`)}}
  const w=st&&st.who;if(!(w&&t.partner&&t.kind&&isR(w)&&!w.away))return;
  const k=t.kind,ch=skLvl(r.sk.charm||0),f0=relOf(r,w)[0],both=fn=>{fn(r);fn(w)};
  if(k==='argue'){relAdd(r,w,-12,0);both(x=>{addML(x,'argue');x.n.social=clamp(x.n.social-10,0,100)});floatAt(r,'Argument!','bad');sfx.bad();dlEv('argued')}
  else if(k==='chat'){relAdd(r,w,4+ch,0);floatAt(r,'+Friend','good')}
  else if(k==='joke'){if(rnd()<.65+ch*.07+(w.tr.includes('grumpy')?.15:0)){relAdd(r,w,6,0);both(x=>addML(x,'joke'));floatAt(r,'+Friend','good')}else{relAdd(r,w,-2,0);floatAt(r,'Awkward...','bad')}}
  else if(k==='hug'){relAdd(r,w,5,0);both(x=>addML(x,'hug'));floatAt(r,'+Friend','good')}
  else if(k==='flirt'){if(rnd()<.5+ch*.06+((r.tr.includes('romantic')||w.tr.includes('romantic'))?.15:0)+(f0-40)*.005){relAdd(r,w,2,10);floatAt(r,'💕','em')}else{relAdd(r,w,-3,0);addML(r,'awkward');floatAt(r,'Awkward...','bad')}}
  else if(k==='kiss'){relAdd(r,w,3,12);both(x=>addML(x,'kiss'));floatAt(r,'💕','em')}
  const v=relOf(r,w),key=rk(r,w);if(v[0]>=70)goal('bff');
  if(v[0]>=70&&v[1]>=80&&!S.part.includes(key)){S.part.push(key);toast('💕',`${r.name} and ${w.name} are now partners!`);confetti(r);confetti(w);goal('love');both(x=>addML(x,'love'));dlEv('partners')}
  if(r===sel||w===sel)dirtyPanel=1}
/* menu: extra social rows under Chat when a resident is tapped */
const _om=openMenu;openMenu=function(target,sx,sy){_om(target,sx,sy);const m=$('menu');
  if(m.hidden||menuFor!==target||!res.includes(target)||res.filter(r=>!r.away).length<2)return;
  const rows=[];for(const a of NEWSOC){const d=A[a],b=document.createElement('button');b.className='mi';b.innerHTML=`<em>${d.i}</em><span></span><small></small>`;b.querySelector('span').textContent=d.n;
    b.onclick=()=>{const r=orderWho;order(r,a,target);closeMenu();if(sel!==r)selectRes(r);else dirtyPanel=1};m.appendChild(b);rows.push([a,b])}
  const ref=()=>{for(const[a,b]of rows){const why=avail(orderWho,a,target);b.disabled=!!why;b.querySelector('small').textContent=why}};ref();
  m.querySelectorAll('.who button').forEach(b=>b.addEventListener('click',ref));
  const W0=stage.clientWidth,H0=stage.clientHeight,mw=m.offsetWidth,mh=m.offsetHeight;m.style.left=clamp(sx-mw/2,8,W0-mw-8)+'px';m.style.top=clamp(sy+14,8,H0-mh-80)+'px'};
/* panel: one line per other resident, plus the best visitor pal */
const pRel=document.createElement('div');pRel.className='pjob';pRel.id='pRel';$('pJob').after(pRel);let relKey='';
const _rp=renderPanel;renderPanel=function(){_rp();const r=sel;if(!r)return;const lines=[];
  for(const p of res){if(p===r)continue;const[f,l]=relOf(r,p),pt=S.part.includes(rk(r,p));lines.push([p.name+': ',pt?'Partners 💕':relWord(f,l,0)+' '+Math.round(f)+(l>=40?' ♥':'')])}
  const bv=Object.keys(S.fr).sort((a,b)=>S.fr[b]-S.fr[a])[0];if(bv&&S.fr[bv]>0)lines.push(['Best visitor pal: ',bv]);
  const key=lines.join('|');if(key===relKey)return;relKey=key;pRel.textContent='';
  for(const[a,b]of lines){const s=document.createElement('span');s.append(a);const e=document.createElement('b');e.textContent=b;s.appendChild(e);pRel.appendChild(s)}};
/* ==== LANE A END ==== */
/* ==== LANE B: pet and garden BEGIN ==== */
let pet=null,petStuck=0,vegCheap=0,petReady=0;
const PETN=['Biscuit','Pickle','Noodle','Mochi','Pepper','Waffles'];
Object.assign(K,{
  bowl:{n:'Pet bowl',c:'decor',p:30,w:1,d:1,t:1,a:['feed'],s:AROUND,any:1,h:'Fill it for a hungry pet. Indoors or out.'},
  pbed:{n:'Pet bed',c:'decor',p:60,w:1,d:1,t:1,dec:1,a:[],flat:1,h:'A round cushion. Walk right over it.'},
  veg:{n:'Veg patch',c:'garden',p:60,w:2,d:1,t:1,dec:1,a:['tend','harvest'],s:[{a:[[0,1],[1,1],[0,-1],[1,-1],[-1,0],[2,0]]}],out:1,h:'Water it, wait, harvest. Garden only.'}});
K.phone.a.push('adopt');
Object.assign(A,{
  adopt:{n:'Adopt a pet',i:'🐾',cost:150,dur:6,an:'phone'},
  feed:{n:'Fill the bowl',i:'🥣',cost:4,g:{fun:.1},dur:4,an:'grab'},
  playpet:{n:'Play',i:'🎾',g:{fun:1.1,social:.3},dur:20,an:'pet'},
  tend:{n:'Water and weed',i:'💧',g:{fun:.5},dur:15,an:'water'},
  harvest:{n:'Harvest',i:'🥕',g:{fun:.2},dur:10,an:'water'}});
Object.assign(ML,{fedpet:['Fed the pet',4,180],fedpet2:['Fed the pet',8,180],petplay:['Played with the pet',8,240],petplay2:['Played with the pet',16,240],petsad:['Worried about the pet',-6,120],harvest:['Fresh harvest',8,300],homegrown:['Home-grown dinner',6,300],cat2:['Animal lover joy',10,300]});
TRAITS.petlover=['Animal lover','Pets cheer them up twice as much'];
TRAITS.green=['Green thumb','Plants grow faster and gardening is fun'];
GOALS.push(['pet','Adopt a pet',80],['harvest','Harvest home-grown veg',60]);
/* models */
MODELS.bowl=()=>({p:[[0,0,0,.3,.08,.3,'#e8613f'],[0,.08,0,.4,.1,.4,'#e8613f'],[0,.18,0,.3,.01,.3,'#3a2a22'],[0,.04,.201,.1,.04,.01,'#fffaf0']]});
MODELS.pbed=()=>({p:[[0,0,0,.84,.1,.56,'#e8a0b0'],[0,0,0,.56,.1,.84,'#e8a0b0'],[0,.06,0,.66,.08,.66,'#f6c6d0'],[0,.1,0,.42,.06,.42,'#fff1f4']],flat:1});
MODELS.veg=()=>({p:[[0,0,0,1.9,.12,.9,'#6b4a30'],[0,0,-.47,1.98,.18,.06,'#b9875a'],[0,0,.47,1.98,.18,.06,'#b9875a'],[-.97,0,0,.06,.18,.9,'#b9875a'],[.97,0,0,.06,.18,.9,'#b9875a'],[-.8,.12,.34,.03,.34,.03,'#b9875a'],[.8,.12,.34,.03,.34,.03,'#b9875a'],[-.8,.4,.34,.1,.06,.03,'#fffaf0']]});
function cropParts(s){const p=[];for(const z of[-.2,.2])for(let i=0;i<5;i++){const x=-.7+i*.35;
  if(s===0)p.push([x,.12,z,.06,.03,.06,'#6fbf5a']);
  else if(s===1)p.push([x,.12,z,.06,.15,.06,'#5aa64f'],[x+.05,.12,z,.04,.1,.04,'#62b357']);
  else{p.push([x,.12,z,.18,.16,.18,'#4f9b46'],[x,.26,z,.12,.1,.12,'#62b357']);if(s===3)p.push([x+.02,.33,z,.11,.11,.11,(i+(z>0?1:0))%2?'#e8613f':'#f08a3c'])}}
  return p}
const vegStage=g=>g<25?0:g<50?1:g<85?2:3;
updCrop=function(o){
  if(o.k==='bowl'){if(!o.food){o.food=mesh([[0,.18,0,.28,.05,.28,'#a8683a']],VM,false);o.g.add(o.food)}o.fv=o.fill>0;o.food.visible=o.fv;return}
  if(o.k!=='veg')return;const s=vegStage(o.gr||0);
  if(!o.wetM){o.wetM=mesh([[0,.115,0,1.82,.012,.82,'#3f2a1a']],VM,false);o.g.add(o.wetM);o.wetM.visible=(o.wat||0)>S.min}
  if(o.crop&&o.stg===s)return;
  if(o.crop){o.g.remove(o.crop);o.crop.geometry.dispose()}
  o.crop=mesh(cropParts(s));o.g.add(o.crop);o.stg=s};
function makeDog(){const c='#c98b4a',d='#a8683a',e='#7a4a2a',k='#2a2230';
  const p=[[0,.17,0,.26,.24,.52,c],[0,.27,.36,.26,.26,.26,c],[0,.3,.52,.14,.1,.1,d],[0,.36,.575,.06,.05,.02,k],[-.07,.4,.495,.04,.04,.01,k],[.07,.4,.495,.04,.04,.01,k],[-.16,.3,.36,.06,.16,.1,e],[.16,.3,.36,.06,.16,.1,e],[0,.3,-.28,.06,.22,.06,c],
    [-.08,0,.2,.07,.17,.07,d],[.08,0,.2,.07,.17,.07,d],[-.08,0,-.2,.07,.17,.07,d],[.08,0,-.2,.07,.17,.07,d],[0,.17,.27,.18,.12,.02,'#fffaf0']];
  const g=new T.Group();g.add(mesh(p));return g}
/* the pet */
const petEv=s=>dlEv(s);
const petML=(r,k)=>addML(r,r.tr.includes('petlover')&&ML[k+'2']?k+'2':k);
const petTile=()=>[clamp(Math.floor(pet.x),0,W-1),clamp(Math.floor(pet.z),0,D-1)];
function spawnPet(k,name,n,x,z,walkIn){const g=k==='dog'?makeDog():makeCat('#8a8f99','#fffaf0');g.position.set(x,fyAt(x,z),z);scene.add(g);
  const el=document.createElement('div');el.className='bub';fxL.appendChild(el);
  pet={kind:k,name,n,x,z,f:PI,g,el,state:'roam',path:null,t:3,by:null,hr:Math.floor(hourOf(S.min)),until:0,nap:0,after:null,bub:null,bubT:0,zT:0,bowlId:0,walk:false,face(r){this.f=Math.atan2(r.x-this.x,r.z-this.z)}};
  S.pet={k,name,n,x,z};if(walkIn)petGo(7,14,null)}
function petGo(tx,tz,after,st='go'){const[px,pz]=petTile();flood(px,pz);const i=tx+tz*W;if(DIST[i]>=1e9)return false;const P=pathTo(i);P.shift();pet.path=P;pet.state=st;pet.after=after;return true}
function petNb(x,z){let b=null,bd=1e9;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const a=x+dx,c=z+dz;if(!inLot(a,c)||isBlk(a,c))continue;const d=DIST[a+c*W];if(d<bd){bd=d;b=[a,c]}}return b}
function petWalk(dg){const p=pet,P=p.path;let mv=1.1*dg;while(mv>0&&P.length){const[a,b]=P[0],gx=a+.5,gz=b+.5,dx=gx-p.x,dz=gz-p.z,dd=Math.hypot(dx,dz);if(dd<=mv){p.x=gx;p.z=gz;mv-=dd;P.shift()}else{p.x+=dx/dd*mv;p.z+=dz/dd*mv;p.f=Math.atan2(dx,dz);mv=0}}p.walk=true}
function petRescue(){const p=pet;flood(GATE[0],GATE[1]);let b=null,bd=1e9;for(let x=0;x<W;x++)for(let z=0;z<D;z++){if(DIST[x+z*W]<1e9&&!isBlk(x,z)){const dd=Math.hypot(x+.5-p.x,z+.5-p.z);if(dd<bd){bd=dd;b=[x,z]}}}
  if(b){p.x=b[0]+.5;p.z=b[1]+.5;p.path=null;p.state='roam';p.after=null;p.t=2;petStuck++}}
function petSleep(dur){const p=pet,bed=objs.find(o=>o.k==='pbed');p.nap=dur||0;if(!(bed&&petGo(bed.x,bed.z,'nap'))){p.state='nap';p.until=dur?S.min+dur:petWake();p.path=null}}
function petWake(){let u=Math.floor(S.min/1440)*1440+390;if(u<=S.min)u+=1440;return u}
function petBub(ic){if(!pet)return;pet.bub=ic;pet.bubT=2.6}
function petEat(b){const p=pet,[px,pz]=petTile();flood(px,pz);let t=null,bd=1e9;for(const[a,c]of b.sp[0].a){if(!inLot(a,c)||isBlk(a,c))continue;const d=DIST[a+c*W];if(d<bd){bd=d;t=[a,c]}}
  if(!t||!petGo(t[0],t[1],'eat'))return false;p.bowlId=b.id;petBub('🍖');return true}
function petPick(){const p=pet;p.t=8+rnd()*12;const[tx,tz]=petTile();flood(GATE[0],GATE[1]);if(DIST[tx+tz*W]>=1e9){petRescue();return}
  const r=rnd();flood(tx,tz);
  if(r<.5){for(let k=0;k<24;k++){const x=tx+(rnd()*13|0)-6,z=tz+(rnd()*13|0)-6;if(!inLot(x,z)||isBlk(x,z)||DIST[x+z*W]>=1e9||(x===tx&&z===tz))continue;petGo(x,z,null);return}}
  else if(r<.8){const rs=res.filter(q=>!q.away);if(rs.length){const[qx,qz]=tileOf(pick(rs)),b=petNb(qx,qz);if(b)petGo(b[0],b[1],null,'with')}}}
function petHour(p,night){if(p.n.food<=0)for(const r of res)if(!r.away)addML(r,'petsad');
  if(!objs.some(o=>o.k==='bowl')&&p.nb!==dayOf(S.min)){p.nb=dayOf(S.min);toast('🥣',`${p.name} has no food bowl!`)}
  if(!night&&p.state==='roam'&&rnd()<.2)petSleep(30+(rnd()*30|0))}
function tickPet(dg){const p=pet;if(!p)return;const h=hourOf(S.min),night=h>=22||h<6.5;
  p.n.food=Math.max(0,p.n.food-.05*dg);p.n.fun=Math.max(0,p.n.fun-.04*dg);p.walk=false;
  const hr=Math.floor(h);if(hr!==p.hr){p.hr=hr;petHour(p,night)}
  if(!S.goals.pet&&p.state==='roam')goal('pet');
  const[tx,tz]=petTile();if(isBlk(tx,tz)){petRescue();return}
  if(p.by){const t=p.by.task,st=t&&t.st[t.si];if(!st||st.who!==p)p.by=null;else{p.face(p.by);if(p.state==='nap')p.state='roam';if(t.ph==='do')p.n.fun=Math.min(100,p.n.fun+(t.a==='playpet'?.9:t.a==='pet'?.5:0)*dg);return}}
  const bw=p.bowlId?byId.get(p.bowlId):null;
  if(p.after==='eat'&&(!bw||bw.fill<.5)){p.after=null;p.path=null;p.state='roam';p.t=1}
  if(p.state==='nap'){if(S.min<p.until)return;p.state='roam';p.t=2+rnd()*4}
  if(p.state==='eat'){if(!bw||bw.fill<.5){p.state='roam';p.t=1;return}p.t-=dg;
    if(p.t<=0){p.n.food=Math.min(100,p.n.food+70);bw.fill=0;updCrop(bw);petBub('😋');p.state='roam';p.t=8+rnd()*12}return}
  if(p.state==='go'||p.state==='with'){
    if(p.path&&p.path.length&&isBlk(p.path[0][0],p.path[0][1]))p.path=null;
    if(!p.path){p.state='roam';p.after=null;p.t=1;return}
    petWalk(dg);if(p.path.length)return;
    const a=p.after;p.after=null;
    if(a==='eat'&&bw){p.state='eat';p.t=6;p.f=Math.atan2(bw.cx-p.x,bw.cz-p.z);return}
    if(a==='nap'){p.state='nap';p.until=p.nap?S.min+p.nap:petWake();return}
    p.state='roam';p.t=8+rnd()*12;return}
  if(night){petSleep(0);return}
  if(p.n.food<60){const b=objs.find(o=>o.k==='bowl'&&o.fill>=.5);if(b&&petEat(b))return}
  p.t-=dg;if(p.t<=0)petPick()}
function tickVeg(dg){const gk=res.some(r=>r.tr.includes('green'))?1.4:1;
  for(const o of objs){if(o.k==='veg'){if(o.gr==null){o.gr=0;o.wat=0}const w=o.wat>S.min;if(o.gr<100)o.gr=Math.min(100,o.gr+(w?100/2880:100/8640)*gk*dg);
      if(!o.crop||o.stg!==vegStage(o.gr))updCrop(o);if(o.wetM&&o.wetM.visible!==w)o.wetM.visible=w}
    else if(o.k==='bowl'&&(!o.food||o.fv!==o.fill>0))updCrop(o)}}
/* drawing, picking and the menu */
function drawPet(dt){const p=pet;if(!p)return;const g=p.g;const mv=p.walk&&speed>0;
  g.position.set(p.x,fyAt(p.x,p.z)+(mv&&!calm?Math.abs(Math.sin(performance.now()/90))*.03:0)-(p.state==='nap'?.05:0),p.z);g.rotation.y=angLerp(g.rotation.y,p.f,Math.min(1,dt*8));
  for(const d of doorP)if(Math.hypot(p.x-(d.d.ax==='h'?7.5:16.9),p.z-(d.d.ax==='h'?12:9.5))<1.3){d.a=Math.min(1,d.a+dt*10);d.g.rotation.y=(d.d.ax==='h'?1:-1)*d.a*1.5}
  if(p.state==='nap'&&speed>0&&!calm&&(p.zT-=dt)<0){p.zT=1.8;floatW(p.x,.7,p.z,'z','z')}
  p.bubT-=dt;let ic=null;if(p.bubT>0)ic=p.bub;else if(p.state!=='nap'){if(p.n.food<30)ic='🍖';else if(p.n.fun<30)ic='🎾'}
  if(ic){if(p.el.textContent!==ic)p.el.textContent=ic;p.el.classList.add('on');const[sx,sy,vis]=scr(p.x,.95,p.z);p.el.style.transform=`translate(${sx}px,${sy}px) translate(-50%,-100%)`;if(!vis)p.el.classList.remove('on')}else p.el.classList.remove('on')}
function petCand(r,c){const p=pet;if(p.by||p.state==='nap')return;const[px,pz]=petTile(),nb=petNb(px,pz);if(!nb||DIST[nb[0]+nb[1]*W]>=1e9)return;
  c.push([score(r,'pet')+3,'pet',p],[score(r,'playpet',p),'playpet',p])}
function petMenu(sx,sy){const m=$('menu');m.innerHTML='';const home=res.filter(r=>!r.away);if(!home.length){toast('🧸','Everyone is out right now.');return}
  orderWho=sel&&!sel.away?sel:home[0];menuFor=pet;const ic=pet.kind==='dog'?'🐶':'🐱';
  const t=document.createElement('div');t.className='mt';t.textContent=`${ic} ${pet.name}`;m.appendChild(t);
  if(home.length>1){const w=document.createElement('div');w.className='who';for(const r of home){const b=document.createElement('button');b.textContent=r.name;b.className=r===orderWho?'on':'';b.onclick=()=>{orderWho=r;[...w.children].forEach(c=>c.classList.toggle('on',c===b));sfx.click()};w.appendChild(b)}m.appendChild(w)}
  const n=document.createElement('div');n.className='mnote';n.textContent=`Food ${Math.round(pet.n.food)} · Fun ${Math.round(pet.n.fun)}`;m.appendChild(n);
  for(const[a,lbl,i]of[['pet','Cuddle '+pet.name,'🤗'],['playpet','Play with '+pet.name,'🎾']]){const b=document.createElement('button');b.className='mi';b.innerHTML='<em></em><span></span><small></small>';b.querySelector('em').textContent=i;b.querySelector('span').textContent=lbl;
    b.onclick=()=>{const r=orderWho;if(pet.state==='nap'){pet.state='roam';pet.t=2}order(r,a,pet);closeMenu();if(sel!==r)selectRes(r);else dirtyPanel=1};m.appendChild(b)}
  m.hidden=false;const W0=stage.clientWidth,H0=stage.clientHeight,mw=m.offsetWidth,mh=m.offsetHeight;m.style.left=clamp(sx-mw/2,8,W0-mw-8)+'px';m.style.top=clamp(sy+14,8,H0-mh-80)+'px';sfx.pop()}
/* adopting */
function adopt(k){if(pet||S.pet)return false;if(S.money<150){toast('🪙','Adopting costs 150 coins.');return false}
  let spot=null;if(!has('bowl')){spot=findSpotFor('bowl');if(!spot){toast('🥣','No room for a food bowl.');return false}}
  spend(150);const name=pick(PETN);spawnPet(k,name,{food:80,fun:70},7.5,16.5,1);
  let b=objs.find(o=>o.k==='bowl');if(spot){b=addObj('bowl',spot[0],spot[1],spot[2]);nudgeRes(b);calcDecor();puff(b.cx,.15,b.cz,{n:10,c:['#e9dcc6','#fff'],vy:.8,v:2,g:2.5,l:.7,s:.1})}
  b.fill=1;updCrop(b);sfx.ding();toast(k==='dog'?'🐶':'🐱',`${name} the ${k} has moved in!`);return true}
function petAsk(){dialog('A cat or a dog?','Adopting costs 150 coins and comes with a food bowl.',[['Cat',()=>adopt('cat')],['Dog',()=>adopt('dog')],['Not now',null]])}
function petFinish(r,t,st,a,o){const live=o&&byId.has(o.id);
  if(a==='feed'&&live&&pet){spend(4,r);o.fill=1;updCrop(o);petML(r,'fedpet');petEv('fed pet');floatAt(r,'🥣','em')}
  else if(a==='playpet'){petML(r,'petplay');floatAt(r,'❤','em')}
  else if(a==='pet'&&pet&&st.who===pet&&r.tr.includes('petlover'))addML(r,'cat2');
  else if(a==='tend'&&live){o.wat=S.min+1440;updCrop(o);floatW(o.cx,1,o.cz,'💧','em');if(r.tr.includes('green'))r.n.fun=clamp(r.n.fun+6,0,100)}
  else if(a==='harvest'&&live&&o.gr>=85){o.gr=0;updCrop(o);S.veg=Math.min(9,S.veg+3);addML(r,'harvest');goal('harvest');floatAt(r,'+3 🥕','good');petEv('harvest');if(r.tr.includes('green'))r.n.fun=clamp(r.n.fun+6,0,100)}
  else if(a==='adopt'&&!pet&&!S.pet)petAsk()}
/* hooks: wrap existing functions instead of editing them, so lanes merge cleanly */
{const f=avail;avail=function(r,a,o){let w='';
  if(a==='adopt')w=pet||S.pet?`${pet?pet.name:'A pet'} lives here`:'';
  else if(a==='feed')w=!pet?'No pet yet':o.fill>=.5?'Bowl is full':'';
  else if(a==='tend')w=o.wat>S.min+600?'Already watered':o.gr>=85?'Ready to harvest':'';
  else if(a==='harvest')w=o.gr<85?`Not ripe yet (${o.gr|0}%)`:'';
  return w||f(r,a,o)}}
{const f=score;score=function(r,a,o,x=0){const h=r.tr.includes('petlover'),g=r.tr.includes('green');
  if(a==='adopt')return-1;
  if(a==='feed'){const v=pet&&pet.n.food<70?16+(70-pet.n.food)*.4:3;return(h?v*1.5:v)+x}
  if(a==='tend')return f(r,a,o)+6+(g?6:0)+x;
  if(a==='harvest')return 28+x;
  if(a==='playpet'){const v=f(r,a,o)+(pet?(100-pet.n.fun)*.08:0);return(h?v*1.5:v)+x}
  return f(r,a,o,x)}}
{const f=plan;plan=function(r,a,o,x){if(a==='playpet')return[{who:o,an:'pet',dur:A.playpet.dur,g:A.playpet.g}];return f(r,a,o,x)}}
{const f=mkTask;mkTask=function(r,a,o,src,x){const t=f(r,a,o,src,x);if(t&&t.st[0].who)t.who=t.st[0].who;return t}}
{const f=finishStage,sp=spend;spend=function(n,r){return sp(vegCheap&&n===8?4:n,r)};
  finishStage=function(r){const t=r.task,st=t&&t.st[t.si];if(!st)return f(r);const a=t.a,si=t.si,o=st.o;
    if(a==='cook'&&si===0&&S.veg>0&&!t.veg){S.veg--;t.veg=1}
    vegCheap=a==='cook'&&si===0&&t.veg?1:0;f(r);vegCheap=0;
    if(t.veg&&st.cook){const nx=t.st[si+1];if(nx&&nx.qual!=null)nx.qual+=.15}
    if(t.veg&&st.meal&&!t.burnt)addML(r,'homegrown');
    if(st.who&&st.who.by===r)st.who.by=null;
    petFinish(r,t,st,a,o)}}
{const f=check;check=function(k,x,z,r,ign){const w=f(k,x,z,r,ign);if(w||k!=='pbed')return w;for(const[a,c]of fp(k,x,z,r).t)if(occ[a+c*W]>0&&occ[a+c*W]!==ign)return'Something is there';return''}}
{const f=tickCat;tickCat=function(dg){f(dg);tickPet(dg);tickVeg(dg)}}
{const f=tickFloats;tickFloats=function(dt){f(dt);drawPet(dt)}}
{const f=spawnCat;spawnCat=function(){if(!S.pet)f()}}
{const f=openMenu;openMenu=function(t,sx,sy){if(pet&&t===pet)petMenu(sx,sy);else f(t,sx,sy)}}
{const f=resAt;resAt=function(sx,sy){const r=f(sx,sy);if(!pet)return r;const[x,y]=scr(pet.x,.35,pet.z),d=Math.hypot(x-sx,y-sy);if(d>=40)return r;
  if(!r)return pet;const[rx,ry]=scr(r.x,r.po==='lie'?.7:.8,r.z);return d<Math.hypot(rx-sx,ry-sy)?pet:r}}
{const f=renderPanel;renderPanel=function(){f();if(!sel)return;const h=[];
  if(pet)h.push(`<span>${pet.kind==='dog'?'🐶':'🐱'} <b>${pet.name}</b> · Food <b>${Math.round(pet.n.food)}</b> · Fun <b>${Math.round(pet.n.fun)}</b></span>`);
  if(S.veg>0)h.push(`<span>🥕 Veg in the fridge <b>${S.veg}</b></span>`);if(h.length)$('pJob').insertAdjacentHTML('beforeend',h.join(''))}}
{const f=renderGoals;renderGoals=function(){f();if(S.veg>0||has('veg')){const li=document.createElement('li');li.innerHTML=`<span>🥕 Veg in the fridge: ${S.veg}</span>`;$('gList').appendChild(li)}}}
{const f=persist;persist=function(){if(petReady)S.pet=pet?{k:pet.kind,name:pet.name,n:{food:Math.round(pet.n.food*10)/10,fun:Math.round(pet.n.fun*10)/10},x:Math.round(pet.x*10)/10,z:Math.round(pet.z*10)/10}:null;f()}}
/* ==== LANE B END ==== */
/* ==== LANE D: skills and careers BEGIN ==== */
const stoolM=(x,z,c)=>[...leg4(.34,.34,.42,shade(c,.8),.07).map(q=>(q[0]+=x,q[2]+=z,q)),[x,.42,z,.4,.07,.4,c]];
Object.assign(K,{
  mirror:{n:'Standing mirror',c:'decor',p:90,w:1,d:1,t:1,dec:1,a:['speech'],s:FRONT,h:'Practise speeches. Builds Charisma.'},
  tread:{n:'Treadmill',c:'fun',p:520,w:1,d:2,t:2,a:['run'],s:[{a:[[-1,0],[1,0],[-1,1],[1,1],[0,-1]],p:[0,-.2],y:.1,f:0,po:'stand'}],h:'Run in place. Builds Fitness fast.'},
  chess:{n:'Chess table',c:'fun',p:210,w:3,d:1,t:1,dec:1,a:['chess'],s:[{a:[[0,1],[0,-1],[-1,0]],p:[-.95,0],y:.49,f:PI/2,po:'sit'},{a:[[2,1],[2,-1],[3,0]],p:[.95,0],y:.49,f:-PI/2,po:'sit'}],h:'Quiet, clever fun. Builds Logic.'}});
MODELS.mirror=()=>({p:[[0,0,0,.5,.06,.3,'#8d6240'],[0,.06,-.05,.62,1.56,.04,'#8d6240'],[-.3,.14,0,.07,1.4,.09,'#b9875a'],[.3,.14,0,.07,1.4,.09,'#b9875a'],[0,1.54,0,.44,.08,.09,'#b9875a'],[0,1.62,0,.26,.06,.09,'#b9875a'],[0,.08,0,.44,.08,.09,'#b9875a'],[-.2,1.5,0,.1,.06,.09,'#b9875a'],[.2,1.5,0,.1,.06,.09,'#b9875a']],g:[[0,.16,.05,.54,1.38,.01,'#cfeefa'],[-.12,.9,.056,.06,.5,.005,'#ffffff']]});
MODELS.tread=()=>({p:[[0,0,-.25,.5,.09,1.3,'#2b2d33'],[-.31,0,-.25,.08,.14,1.4,'#c9d0d8'],[.31,0,-.25,.08,.14,1.4,'#c9d0d8'],[-.28,.14,.62,.05,.9,.05,'#3a3d45'],[.28,.14,.62,.05,.9,.05,'#3a3d45'],[0,.78,.55,.62,.04,.05,'#c9d0d8'],[0,1.0,.62,.72,.2,.16,'#4b8fd6'],[0,.09,.42,.5,.03,.04,'#e8613f']],g:[[0,1.06,.535,.46,.08,.01,'#8af0c8'],[0,.94,.535,.3,.03,.01,'#ffd85a']]});
MODELS.chess=()=>{const p=[[0,0,0,.46,.04,.46,'#3d3f46'],[0,0,0,.1,.72,.1,'#3d3f46'],[0,.72,0,.88,.06,.88,'#8d6240']];
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)p.push([-.3+i*.2,.78,-.3+j*.2,.2,.03,.2,(i+j)%2?'#3a3d45':'#fffaf0']);
  p.push([.1,.81,.1,.07,.13,.07,'#3a3d45'],[-.1,.81,-.1,.07,.13,.07,'#fffaf0'],[.3,.81,-.3,.07,.09,.07,'#3a3d45'],[-.3,.81,.1,.07,.09,.07,'#fffaf0'],...stoolM(-1,0,'#c98a5e'),...stoolM(1,0,'#c98a5e'));return{p}};
K.phone.a.push('career');
Object.assign(A,{
  speech:{n:'Practise a speech',i:'🪞',g:{fun:.2},sk:'charm',dur:45,an:'talk'},
  run:{n:'Go for a run',i:'🏃',g:{energy:-.1,hygiene:-.12},sk:'fit',dur:45,an:'walk'},
  chess:{n:'Play chess',i:'♟️',g:{fun:.5},sk:'logic',dur:50,full:'fun',an:'read'},
  career:{n:'Find a new job',i:'💼',dur:0,an:'idle'}});
Object.assign(ML,{goodday:['Great day at work',10,300],badday:['Rough day at work',-8,300]});
/* what the next promotion needs: [label, level, met]; the track skill at the current level, charisma from level 2 */
function promoNeed(r){const j=r.job,T=TRACKS[j.tr],o=[];if(j.lvl>=1)o.push([SKN[T.sk],j.lvl,skLvl(r.sk[T.sk])>=j.lvl]);if(j.lvl>=2)o.push(['Charisma',j.lvl-1,skLvl(r.sk.charm)>=j.lvl-1]);return o}
function nextLine(r){const j=r.job;if(j.lvl>=4)return'Top of the ladder';const n=promoNeed(r);return n.length?`Next: <b>${n.map(q=>`${q[0]} ${q[1]}${q[2]?' ✓':''}`).join(', ')}</b>`:'Next: <b>just keep working</b>'}
function careerDlg(r){const j=r.job,T=TRACKS[j.tr];
  dialog(`${r.name}: find a new job`,`Now: ${T.n}, ${T.lv[j.lvl][0]}. A new track starts one level lower, with a fresh promotion bar.`,
    [...Object.keys(TRACKS).map(k=>[`${TRACKS[k].ic} ${TRACKS[k].n}${k===j.tr?' (now)':''}`,()=>{if(k===j.tr)return;j.tr=k;j.lvl=Math.max(0,j.lvl-1);j.perf=0;r.hintL=undefined;
      toast('💼',`${r.name} starts at ${TRACKS[k].n} on the next workday.`);dlEv(`💼 ${r.name} switched to ${TRACKS[k].n}`);if(r===sel)dirtyPanel=1}]),['Keep my job',null]]);document.querySelectorAll('#dB button').forEach((e,i,l)=>e.className=i<l.length-1?'play alt':'play')}
/* hooks: wrap existing functions instead of editing them */
{const f=order;order=function(r,a,o,x){if(a==='career'){if(r.away)toast('🧸',`${r.name} is at work until 3 pm.`);else{sfx.pop();careerDlg(r)}return}f(r,a,o,x)}}
{const f=score;score=function(r,a,o,x){if(a==='career')return-1;
  if(a==='run'){if(r.n.energy<40||r.n.hygiene<35)return-1;let s=f(r,a,o,x)+2*(r.tr.includes('sporty')?2:1);if(r.tr.includes('couch'))s*=.4;return s}
  const s=f(r,a,o,x);return(a==='speech'||a==='chess')&&s>=0?s+2:s}}
{const f=gainSk,RATE={speech:1,run:1.5,chess:.8};gainSk=function(r,k,h){const t=r.task,m=t&&RATE[t.a];f(r,k,m&&A[t.a].sk===k?h*m:h)}}
{const f=step;step=function(r,dg){f(r,dg);const t=r.task;if(t&&t.ph==='do'&&(t.kind==='chat'||t.kind==='joke'||t.kind==='flirt'))gainSk(r,'charm',dg/60*.3)}}
{const f=finishStage;finishStage=function(r){const t=r.task;if(t&&t.a==='run')addML(r,'fit');f(r)}}
/* the recap card reads these: skill level-ups come from gainSk through dlSk, work days and promotions through dlWork */
{const f=dlWork;dlWork=function(r,wk){wk=wk||{};if(wk.promo)dlEv(`🎉 ${r.name} became ${wk.promo}`);if(wk.great)dlEv(`🌟 ${r.name} ${wk.great}`);else if(wk.rough)dlEv(`😩 ${r.name} ${wk.rough}`);else f(r)}}
/* ==== LANE D END ==== */
/* ---------- load the house ---------- */
function buildHouse(){buildFloor();buildWalls();for(const[k,x,z,r,id,ex]of S.objs){if(!K[k])continue;/* skip anything invalid in an old save */const why=check(k,x,z,r,0);if(why&&!why.startsWith('Traps'))continue;const o=addObj(k,x,z,r,id);if(ex){Object.assign(o,ex);updCrop(o)}}
  S.nid=Math.max(S.nid,...objs.map(o=>o.id+1));calcDecor()}
/* ---------- main loop ---------- */
let viewSc=null;
let frameT=0,panelT=0,uiT=0;
function update(dt){const running=playing&&!hidden&&!B.on&&$('goalsOv').hidden&&$('dlg').hidden;
  const gdt=running?dt*SPD[speed]:0;let left=gdt;while(left>0){const s=Math.min(left,.5);sim(s);left-=s}
  const sdt=running&&speed?dt*SPD[speed]/1.5:0;
  for(const r of res)drawRes(r,dt,Math.min(sdt,dt*3));
  if(visitor)drawNPC(visitor,running?dt:0);
  if(cat){cat.g.position.set(cat.x,0,cat.z);cat.g.rotation.y=angLerp(cat.g.rotation.y,cat.f,Math.min(1,dt*6));cat.g.position.y=cat.sit?0:Math.abs(Math.sin(performance.now()/90))*.03}
  for(const d of doorP){const near=[...res.filter(r=>!r.away),visitor].some(p=>p&&Math.hypot(p.x-(d.d.ax==='h'?7.5:16.9),p.z-(d.d.ax==='h'?12:9.5))<1.3);d.a+=((near?1:0)-d.a)*Math.min(1,dt*6);d.g.rotation.y=(d.d.ax==='h'?1:-1)*d.a*1.5}
  for(const o of objs)if(o.bounce!==undefined){o.bounce+=dt;const k=o.bounce/.35;if(k>=1){o.g.scale.set(1,1,1);delete o.bounce}else{const s=1+Math.sin(k*PI*2)*.12*(1-k);o.g.scale.set(2-s,s,2-s)}}
  if(rainT>0&&running){rainT-=dt;for(let i=0;i<3;i++)puff(rnd()*24-2,9,rnd()*22-3,{n:1,c:'#a9c8e8',vy:-9,v:0,l:1,s:.05})}
  selRing.visible=!!(sel&&!sel.away&&!B.on&&!photoOn());if(selRing.visible){selRing.position.set(sel.x,fyAt(sel.x,sel.z)+.03,sel.z);const k=1+(calm?0:Math.sin(performance.now()/250)*.08);selRing.scale.set(k,1,k)}
  tickParts(dt);tickFloats(dt);camTick(dt);cutTick(dt);
  if(B.on&&B.ghost&&B.whyAt){const[sx,sy]=scr(...B.whyAt);const w=$('why');w.style.transform=`translate(${clamp(sx,90,stage.clientWidth-90)}px,${sy}px) translate(-50%,-100%)`}
  if(B.ghost&&!calm){B.ghost.position.y=(inside(B.gx,B.gz)?FY:0)+.04+Math.sin(performance.now()/180)*.03}
  if(B.sel){SELM.emissiveIntensity=.2+Math.sin(performance.now()/160)*.12}
  uiT+=dt;if(uiT>.1){uiT=0;light();const h=hourOf(S.min),d=dayOf(S.min);$('hTime').textContent=`${(Math.floor(h)+11)%12+1}:${String(Math.floor((h%1)*60/10)*10).padStart(2,'0')} ${h<12?'am':'pm'}`;$('hDay').textContent=`${DAYN[d%7]} · Day ${d+1}`;
    if(Math.round(shownMoney)!==S.money){shownMoney+=(S.money-shownMoney)*.35;if(Math.abs(S.money-shownMoney)<1)shownMoney=S.money}$('hM').textContent=fmt(shownMoney);$('bM').textContent=fmt(S.money);
    for(const r of res)if(r.dot)r.dot.style.background=r.away?'#9aa3ad':needCol(r.mood);
    tipPos();layoutOffset();if(S.tut===2)$('buildB').classList.add('hint')}
  panelT+=dt;if(sel&&(dirtyPanel||panelT>.4)){panelT=0;dirtyPanel=0;renderPanel()}
  if(AC&&running)music()}
let last=performance.now();
function loop(now){const dt=Math.min(.1,(now-last)/1000);last=now;update(dt);ren.render(viewSc||scene,cam);requestAnimationFrame(loop)}
/* ==== LANE C: wants, day log and recap BEGIN ==== */
ML.want=['Got what they wanted',8,360];
const DAYF=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
/* day log: shared calls other lanes use: dlAdd(key,n) for number counters, dlEv(text) for events ('fed pet','harvest','partners','argued'), dlRel(resA,resB,df) for relationship changes */
function dlCur(){const d=dayOf(S.min);if(!S.dl)S.dl=newDl(d);else if(S.dl.d!==d){S.last={...S.dl,shown:0};S.dl=newDl(d)}return S.dl}
function dlAdd(k,n){const d=dlCur();d[k]=(d[k]||0)+n}
function dlEv(t){const d=dlCur();if(d.ev.length<6&&d.ev.filter(e=>e===t).length<3)d.ev.push(t)}
function dlSk(r,k,l){const d=dlCur();if(d.sk.length<8)d.sk.push(`${r.name}: ${SKN[k]||k} ${l}`)}
function dlRel(a,b,df){const d=dlCur(),n=[a.name,b.name].sort().join(' & ');d.rel[n]=(d.rel[n]||0)+df}
function dlWork(r){const m=r.mood;if(m>=75)dlEv(`🧸 ${r.name} had a great day at work`);else if(m<40)dlEv(`🧸 ${r.name} had a rough day at work`)}
/* wants */
const WP=[/* key, label, icon, offered when, trait boosts (entries for features that are missing are skipped) */
 ['cook','Cook a meal','🍳',()=>has('fridge')&&has('stove','stove2'),['foodie']],
 ['read','Read a book','📖',()=>has('books'),['bookworm']],
 ['tv','Watch TV','📺',()=>has('tv','tv2'),['couch']],
 ['chat','Have a chat','💬',()=>res.length>1||has('phone'),['chatty']],
 ['joke','Share a laugh','😂',()=>res.length>1&&!!A.joke,['chatty','grumpy']],
 ['hug','Get a hug','🤗',r=>!!A.hug&&typeof relOf==='function'&&res.some(p=>p!==r&&relOf(r,p)[0]>=30),['romantic']],
 ['guest','See a friend','👋',()=>Object.keys(S.fr||{}).length>0||has('phone'),['chatty']],
 ['workout','Work out','🚲',()=>has('bike','tread'),['sporty']],
 ['paint','Paint something','🎨',()=>has('easel'),[]],
 ['bath','Take a bubble bath','🛁',()=>has('tub'),['neat']],
 ['chess','Play chess','♟️',()=>has('chess')&&!!A.chess,[]],
 ['speech','Practise charm','🪞',()=>has('mirror')&&!!A.speech,[]],
 ['petplay','Play with {pet}','🐶',()=>!!S.pet&&!!A.playpet,['petlover']],
 ['feed','Feed {pet}','🥣',()=>!!S.pet&&has('bowl'),['petlover']],
 ['garden','Do some gardening','🌱',()=>has('veg'),['green']],
 ['buy','Get something new','🛍️',()=>true,[]]];
const WMAP={cook:'cook',grill:'cook',read:'read',tv:'tv',chat:'chat',chatweb:'chat',call:'chat',joke:'joke',hug:'hug',greet:'guest',bike:'workout',run:'workout',paint:'paint',bath:'bath',chess:'chess',speech:'speech',petplay:'petplay',playpet:'petplay',feed:'feed',tend:'garden',harvest:'garden'};
function wantsGen(r){const pool=WP.filter(w=>{try{return w[3](r)}catch(e){return false}}),got=[];
  for(let n=0;n<2&&pool.length;n++){const ws=pool.map(w=>1+2*w[4].filter(t=>r.tr.includes(t)).length);let x=rnd()*ws.reduce((a,b)=>a+b,0),i=0;while(i<ws.length-1&&(x-=ws[i])>0)i++;got.push({k:pool[i][0],done:0});pool.splice(i,1)}
  r.wants=got;r.bd=dayOf(S.min);dlAdd('wantsT',got.length)}
function wantsDue(r){return r.bd<0||(r.bd!==dayOf(S.min)&&hourOf(S.min)>=6)}
function wantDone(r,k){const w=(r.wants||[]).find(w=>w.k===k&&!w.done);if(!w)return;w.done=1;const cur=dlCur(),L=r.bd!==dayOf(S.min)&&S.last&&!S.last.shown?S.last:cur;L.wantsD++;floatAt(r,'Want done!','good');addML(r,'want');earn(15);sfx.ding();if(r===sel)dirtyPanel=1}
function wantStage(r,t,st){if(st.meal){dlAdd('meals',1);if(t.burnt)dlAdd('burnt',1)}
  if(t.si!==t.st.length-1)return;const a=WMAP[t.a],b=t.kind&&WMAP[t.kind];if(a)wantDone(r,a);if(b&&b!==a)wantDone(r,b)}
function wantBuy(){for(const r of res)if(!r.away)wantDone(r,'buy')}
function wantBoost(r,a){const k=WMAP[a];return k&&(r.wants||[]).some(w=>!w.done&&w.k===k)?2:0}
function wantChips(r){if(wantsDue(r))wantsGen(r);const e=$('pWant'),pn=S.pet?S.pet.name:'the pet';
  const h=(r.wants||[]).map(w=>{const x=WP.find(e=>e[0]===w.k);if(!x)return'';const ic=w.k==='petplay'?(S.pet&&S.pet.k==='cat'?'🐱':'🐶'):x[2];return`${w.done?'✓ ':''}${ic} ${x[1].replace('{pet}',pn)}|${w.done?1:0}`}).filter(Boolean).join('~');
  if(e.dataset.h===h)return;e.dataset.h=h;e.textContent='';if(!h)return;const l=document.createElement('span');l.className='wl';l.textContent='Wants:';e.appendChild(l);
  for(const c of h.split('~')){const[t,d]=c.split('|'),sp=document.createElement('span');sp.className='wc'+(d==='1'?' done':'');sp.textContent=t;e.appendChild(sp)}}
/* the morning recap card (never pauses the game) */
let rcAt=0;
function recapLines(L){const o=[],n=(L.ev||[]).filter(e=>e==='fed pet').length,hv=(L.ev||[]).filter(e=>e==='harvest').length;
  if(L.earn||L.spend)o.push(`🪙 Earned ${fmt(L.earn)} · Spent ${fmt(L.spend)}`);
  if(L.meals)o.push(`🍳 ${L.meals} meal${L.meals>1?'s':''}${L.burnt?` (${L.burnt} burnt)`:''}`);
  if(L.wantsT||L.wantsD)o.push(`⭐ ${L.wantsD} of ${Math.max(L.wantsT,L.wantsD)} wants met`);
  if(L.sk&&L.sk.length)o.push(`📈 ${L.sk.slice(0,2).join(' · ')}`);
  let b=null;for(const k in L.rel||{})if(!b||Math.abs(L.rel[k])>Math.abs(b[1]))b=[k,L.rel[k]];
  if(b&&Math.round(b[1])<=-8)o.push(`😠 ${b[0]} argued`);
  else if(b&&Math.round(b[1])!==0){const[x,y]=b[0].split(' & ').map(nm=>res.find(r=>r.name===nm));let w='';if(x&&y&&typeof relOf==='function'&&typeof relWord==='function'&&typeof rk==='function'){const[f,l]=relOf(x,y);w=relWord(f,l,(S.part||[]).includes(rk(x,y)))}
    const v=Math.round(b[1]);o.push(`💬 ${b[0]}: ${w||'friendship'} (${v>0?'+':''}${v})`)}
  else if((L.ev||[]).includes('argued'))o.push('😠 Somebody argued');
  const ev=[];if(n)ev.push(`🐶 ${S.pet?S.pet.name:'The pet'} was fed ${n} time${n>1?'s':''}`);if(hv)ev.push(`🥕 Harvested ${hv*3} veg`);if((L.ev||[]).includes('partners'))ev.push('💞 Two residents became partners');
  for(const e of L.ev||[])if(!['fed pet','harvest','partners','argued'].includes(e)&&!ev.includes(e))ev.push(e);
  return o.concat(ev.slice(0,2)).slice(0,6)}
function recapHide(){$('recap').hidden=true}
function recapTry(){const L=S.last;if(!playing||!L||L.shown||hourOf(S.min)<7)return;
  if(!$('intro').hidden||!$('dlg').hidden||!$('goalsOv').hidden||B.on||(stage.clientWidth<760&&!$('panel').hidden))return;
  L.shown=1;const lines=recapLines(L);if(!lines.length)return;
  $('rcT').textContent=`${DAYF[L.d%7]} recap`;const u=$('rcL');u.textContent='';for(const t of lines){const li=document.createElement('li');li.textContent=t;u.appendChild(li)}
  $('recap').hidden=false;rcAt=Date.now()}
function dlHourly(){dlCur();for(const r of res)if(wantsDue(r))wantsGen(r);recapTry()}
$('rcOk').onclick=()=>{sfx.click();recapHide()};
setInterval(()=>{recapTry();if(!$('recap').hidden&&Date.now()-rcAt>20000)recapHide()},400);
/* ==== LANE C: wants, day log and recap END ==== */
/* ==== LANE C: photo mode and settings BEGIN ==== */
let photoSaved=0;
function photoOn(){return stage.classList.contains('photo')}
function photoStart(){if(B.on||!$('intro').hidden||photoOn())return;au();sfx.click();closeMenu();recapHide();photoSaved=0;stage.classList.add('photo');$('phBar').hidden=false;$('photo').setAttribute('aria-pressed','true')}
function photoExit(){if(!photoOn())return;stage.classList.remove('photo');$('phBar').hidden=true;$('photo').setAttribute('aria-pressed','false');sfx.click();if(photoSaved){photoSaved=0;toast('📸','Saved.')}}
function photoSave(){let url;try{ren.render(viewSc||scene,cam);url=ren.domElement.toDataURL('image/png')}catch(e){toast('📸','This browser would not let me save the photo.');return}
  const a=document.createElement('a');a.href=url;a.download=`home-blocks-day-${dayOf(S.min)+1}.png`;document.body.appendChild(a);a.click();a.remove();photoSaved=1;sfx.pop()}
$('photo').onclick=()=>photoOn()?photoExit():photoStart();$('phDone').onclick=photoExit;$('phSave').onclick=photoSave;
addEventListener('keydown',e=>{if(e.key==='Escape'&&photoOn())photoExit()});
function applyOpt(){const o=S.opt||(S.opt={big:0,cb:0}),cb=!!o.cb;stage.classList.toggle('big',!!o.big);
  MOODC[0].set(cb?'#9a4fd0':'#e8613f');MOODC[1].set(cb?'#e8a33d':'#f4c542');MOODC[2].set(cb?'#3b7dd8':'#3fae6b');
  $('optBig').setAttribute('aria-checked',o.big?'true':'false');$('optCb').setAttribute('aria-checked',cb?'true':'false');dirtyPanel=1}
$('optBig').onclick=()=>{S.opt.big=S.opt.big?0:1;sfx.click();applyOpt();persist()};
$('optCb').onclick=()=>{S.opt.cb=S.opt.cb?0:1;sfx.click();applyOpt();persist()};
applyOpt();
/* ==== LANE C photo END ==== */
