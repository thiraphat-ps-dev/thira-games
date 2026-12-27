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
