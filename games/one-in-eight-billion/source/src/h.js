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
