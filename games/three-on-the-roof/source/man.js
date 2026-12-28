/* ---- people: paper dolls, one pixel at a time. Feet stand at 0,0; f faces down-right, b faces up-right ---- */
const M={skin:['sk0','sk1','sk2'],dsk:['wo0','wo1','wo2'],hair:['ink','ink2','wo0'],red:['re0','re1','re2'],hot:['re1','re2','re3'],cream:['cr1','cr2','cr3'],navy:['ink2','na0','na1'],blue:['na0','na1','na2'],brown:['wo0','wo1','wo2'],tan:['wo1','wo2','wo3'],black:['bl','ink2','ir1'],grey:['ir1','ir2','ir3'],teal:['gr0','gr1','tl'],mint:['gr1','tl','tl2'],gold:['wo2','or','ye'],plum:['ink2','sh','pu'],steel:['ir2','ir3','ir4'],sand:['sa1','sa3','sa4']};
const CREW={bull:{skin:'dsk',shirt:'cream',coat:'plum',legs:'brown',hat:'black',band:'gold',scarf:'hot',boots:'black',big:1},gun:{skin:'skin',shirt:'cream',coat:'teal',legs:'navy',hat:'tan',band:'red',scarf:'hot',boots:'brown'},rope:{skin:'skin',shirt:'hot',coat:'',legs:'sand',hat:'cream',band:'teal',scarf:'mint',boots:'brown',hair:'brown',braid:1},
 dutch:{skin:'dsk',shirt:'mint',coat:'',legs:'black',hat:'plum',band:'gold',scarf:'gold',boots:'brown',big:1,bowler:1},
 marks:{skin:'skin',shirt:'cream',coat:'tan',legs:'black',hat:'brown',band:'black',scarf:'',boots:'black',rifle:1},ash:{skin:'skin',shirt:'cream',coat:'black',legs:'black',hat:'black',band:'hot',scarf:'hot',boots:'black',tash:1},
 guard:{skin:'skin',shirt:'blue',coat:'navy',legs:'grey',hat:'navy',band:'gold',scarf:'',boots:'black',cap:1,rifle:1,tash:1},thug:{skin:'skin',shirt:'grey',coat:'brown',legs:'black',hat:'black',band:'grey',scarf:'',boots:'black',bowler:1,club:1,big:1,tash:1}};
const MW=64,MH=64,MX=30,MY=50;
/* pose: legs [backfoot dx,dy, frontfoot dx,dy], up: body lift, lean, ra/la hands relative to shoulder, tool */
const POSE={idle:{f:[-3,0,2,0],u:0,r:[3,7],l:[-2,7]},idle2:{f:[-3,0,2,0],u:-1,r:[3,7],l:[-2,7]},w0:{f:[-6,-1,5,-1],u:0,r:[-2,6],l:[4,5]},w1:{f:[-2,-2,2,0],u:-1,r:[1,7],l:[1,6]},w2:{f:[4,-1,-5,-1],u:0,r:[5,4],l:[-4,6]},w3:{f:[2,0,-1,-2],u:-1,r:[2,7],l:[0,6]},
 aim:{f:[-5,0,4,0],u:0,aim:1},fire:{f:[-5,0,3,0],u:0,lean:-1,aim:2},wind:{f:[-5,0,3,0],u:1,lean:-2,r:[-6,2],l:[-5,4],back:1},hit:{f:[-5,0,5,0],u:1,lean:3,push:1},throwr:{f:[-4,0,4,0],u:0,lean:1,r:[5,-9],l:[-4,6]},hurt:{f:[-6,0,1,0],u:1,lean:-3,r:[6,-1],l:[-7,1]},jump:{f:[-5,-4,5,-3],u:-1,r:[6,-3],l:[-6,-2]},pull:{f:[-4,0,3,0],u:3,lean:2,r:[4,8],l:[2,9]}};
function man(o,view,pn){const p=POSE[pn],W=MW,H=MH,id=new Array(W*H).fill(0),f=view==='f',up=f?1:-1;const S=(x,y,m)=>{x=Math.round(x)+MX;y=Math.round(y)+MY;if(x>=0&&y>=0&&x<W&&y<H)id[y*W+x]=m};const R=(x,y,w,h,m)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)S(x+i,y+j,m)};const L=(x0,y0,x1,y1,m,t=2)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)R(Math.round(mix(x0,x1,i/n)),Math.round(mix(y0,y1,i/n)),t,t,m)};
 const B=o.big?1:0,u=p.u-B,ln=p.lean||0,hipY=-9+Math.max(0,p.u),shY=-17+u,hx0=ln;const sk=o.skin,sl=o.coat||o.shirt;
 const leg=(dx,dy,x)=>{const fx=x+dx,fy=-2+dy+(dx*.5*0);L(x,hipY,fx,fy-1,o.legs,3);R(fx,fy-1,3,3,o.boots);S(fx+3,fy+1,o.boots)};
 const arm=(sx,h,m,tool)=>{const sy=shY+2,x=sx+hx0,hxx=x+h[0],hy=sy+h[1];const ex=(x+hxx)/2+(h[1]>3?(h[0]>=0?-1:1):0),ey=(sy+hy)/2+1;L(x,sy,ex,ey,m,B?3:2);L(ex,ey,hxx,hy,m,2);R(hxx,hy,2,2,sk);return[hxx,hy]};
 const tool=(q)=>{const[x,y]=q;if(o.rifle){L(x-5,y+3,x+9,y-6,'brown',2);L(x+3,y-3,x+11,y-8,'steel',1)}else if(o.club){L(x,y,x+5,y-8,'tan',2);R(x+4,y-10,3,3,'tan')}};
 const rs=f?-4-B:2+B,ls=f?3+B:-5-B;/* right hand is nearest when facing us from the left */
 const aimV=[13,6*up];const gunAt=(sx,rec)=>{const sy=shY+2,x=sx+hx0,kx=rec?-3:0,ky=rec?-2:0;if(o.rifle){const hx1=x+6+kx,hy1=sy+2*up+ky+1;L(x-3+kx,sy+1+ky-up,x+16+kx,sy+7*up+ky+(f?0:2),'brown',2);L(x+7+kx,sy+3*up+ky,x+20+kx,sy+9*up+ky+(f?0:2),'steel',1);L(x,sy,hx1,hy1,sl,2);R(hx1,hy1,2,2,sk)}else{const hx1=x+8+kx,hy1=sy+4*up+ky;L(x,sy,hx1,hy1,sl,2);R(hx1,hy1,2,2,sk);L(hx1+1,hy1-1,hx1+6,hy1-1+2*up,'steel',2);S(hx1+1,hy1+1,'brown')}};
 const far=f?ls:rs,near=f?rs:ls;const fh=f?p.l:p.r,nh=f?p.r:p.l;const pushA=s=>{const x=s+hx0,y=shY+3;L(x,y,x+9,y+4*up,sl,B?3:2);R(x+9,y+4*up,3,3,sk)};
 /* behind */
 if(!f&&p.aim)gunAt(far,p.aim>1);else if(p.push)pushA(far);else if(fh){const q=arm(far,fh,sl);if(!f)tool(q)}
 if(f&&o.braid&&0)0;
 leg(p.f[0],p.f[1]-(f?1:0),-3-B);leg(p.f[2],p.f[3]+(f?0:-1),0+B);
 /* body */
 const w=8+B*3,x0=-4-(B?2:0)+hx0;for(let j=0;j<9+Math.min(0,-u)*0;j++){const s=j===0?1:0;R(x0+s-(j>4?Math.round(ln*.5):0),shY+j,w-s*2,1,o.shirt)}R(x0-Math.round(ln*.5),shY+8,w,hipY-shY-7,o.legs);R(x0-Math.round(ln*.5),shY+8,w,1,o.boots);if(f)S(1,shY+8,'gold');
 if(o.coat){if(f){R(x0,shY,3,9,o.coat);R(x0+w-2,shY,2,9,o.coat);if(o.cap){R(x0,shY,w,8,o.coat);for(let j=1;j<8;j+=2)S(x0+w-4,shY+j,'gold')}}else R(x0,shY,w,8,o.coat);R(x0-Math.round(ln*.5),shY+9,3,B?4:2,o.coat);if(!f)R(x0-Math.round(ln*.5),shY+9,w,2,o.coat)}
 /* head */
 const hx1=hx0-3+(f?1:0),hy=shY-7;R(hx1,hy,7,7,sk);R(hx1+1,hy+7,5,1,sk);const hr=o.hair||'hair';
 if(f){R(hx1-1,hy,2,5,hr);S(hx1+3,hy+3,'hair');S(hx1+6,hy+3,'hair');S(hx1+3,hy+2,hr);if(o.scarf){R(hx1,hy+4,8,2,o.scarf);R(hx1+1,hy+6,6,1,o.scarf);R(hx1+2,hy+7,4,1,o.scarf);R(hx1-2,hy+5,2,1,o.scarf)}if(o.tash)R(hx1+3,hy+5,4,1,hr)}
 else{R(hx1,hy,6,5,hr);if(o.scarf){R(hx1,hy+5,7,2,o.scarf);L(hx1+1,hy+6,hx1-1,hy+9,o.scarf,2)}}
 if(o.braid){const bx=f?hx1-2:hx1+1;L(bx,hy+4,bx-(f?1:0),hy+11,hr,2);R(bx-(f?1:0),hy+12,2,1,o.band)}
 const ty=hy-1;if(o.cap){R(hx1-1,ty-3,9,4,o.hat);R(hx1,ty-4,8,1,o.hat);R(hx1-1,ty,9,1,o.band);if(f){R(hx1+3,ty+1,6,1,'black');S(hx1+5,ty-2,'gold')}}
 else if(o.bowler){R(hx1-2,ty,11,1,o.hat);R(hx1,ty-1,7,1,o.band);R(hx1,ty-4,7,3,o.hat);R(hx1+1,ty-5,5,1,o.hat)}
 else{R(hx1-4,ty,15,1,o.hat);R(hx1-3,ty+1,12,1,o.hat);if(f){R(hx1+4,ty+2,5,1,o.hat)}S(hx1-5,ty-1,o.hat);S(hx1+11,ty-1,o.hat);R(hx1,ty-1,7,1,o.band);R(hx1,ty-5,7,4,o.hat);R(hx1+1,ty-6,2,1,o.hat);R(hx1+4,ty-6,2,1,o.hat)}
 /* in front */
 if(f&&p.aim)gunAt(near,p.aim>1);else if(p.push)pushA(near);else if(nh){const q=arm(near,nh,sl);if(f)tool(q)}
 const ch={hair:1};const out=[new Buf(W,H,MX,MY),new Buf(W,H,W-1-MX,MY)];for(let q=0;q<2;q++){const b=out[q],g=(x,y)=>x<0||y<0||x>=W||y>=H?0:id[y*W+(q?W-1-x:x)];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const m=g(x,y);if(!m)continue;const c=M[m];let k=1;if(g(x-1,y)!==m)k=0;if(g(x,y-1)!==m||g(x+1,y)!==m)k=2;if(g(x-1,y)!==m&&g(x+1,y)!==m)k=1;if(g(x,y+1)!==m&&g(x,y-1)===m&&k===2)k=1;b.p(x,y,P[c[k]])}b.out(P.ink)}
 return out}
/* lying flat along the roof, head up the train or down it */
function flat(o){const out=[];const W=MW,H=MH;for(const q of[0,1]){const b=new Buf(W,H,MX,MY),D=(x,y,w,h,m)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)b.p(MX+x+i,MY+y+j,P[M[m][j===0?2:i===0?0:1]])};const s=q?1:-1;const at=(t,m,w,h,z=0)=>D(Math.round(t*2)-(w>>1),Math.round(-t*s*1)-h-z,w,h,m);for(let t=-6;t<0;t+=.5)at(t,t<-4.5?o.boots:o.legs,4,4);for(let t=0;t<4.6;t+=.5)at(t,o.coat||o.shirt,6,5);at(5.2,o.skin,6,5,1);at(6,o.hat,9,3,4);at(6,o.hat,6,3,6);at(6,o.band,6,1,5);out.push(b.out(P.ink))}return out}

/* a dog, seen from the side: nose down-right for f, up-right for b */
function hound(v,p){const b=new Buf(MW,MH,MX,MY),up=v==='b'?-1:1,ph=p==='w0'||p==='w2'||p==='jump'?1:p==='w1'||p==='w3'?-1:0,D=(x,y,w,h,c)=>b.r(MX+x,MY+y,w,h,P[c]);const k=t=>Math.round(t*.5*up);const low=p==='wind'?2:0;
 for(const[x,o]of[[-8,ph*2],[-5,-ph*2],[4,-ph*2],[7,ph*2]])D(x+o,-6+k(x)+3,2,6,x===-5||x===7?'wo2':'wo0');
 for(let x=-9;x<9;x++){const y=k(x)-11+low;D(x,y,1,7-(x>-3&&x<3?1:0),'wo1');D(x,y,1,2,'wo2');D(x,y+5,1,1,'wo0')}
 D(-12,k(-11)-15+low,2,5,'wo1');D(-11,k(-11)-11+low,3,2,'wo1');const hy=k(10)-17+low*2+(p==='hit'?2:0);D(7,hy+3,5,6,'wo1');D(8,hy,7,7,'wo2');D(13,hy+3,5,3,'wo3');D(17,hy+3,1,1,'bl');D(8,hy-2,3,4,'wo0');if(up>0)D(13,hy+2,1,1,'bl');D(8,hy+7,4,1,'re2');if(p==='hit'||p==='wind')D(14,hy+6,4,1,'cr3');b.out(P.ink);return[b,mir(b)]}
const mir=b=>{const f=b.flip();return f};
/* six barrels on a post, and the man who turns them */
function gatling(v,p){const m=man(CREW.guard,'f','pull')[1],b=new Buf(MW,MH,MX,MY);for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const c=m.g(x-8,y+5);if(c)b.d[y*MW+x]=c}const q=new Buf(MW,MH,MX,MY);const s=p==='fire'?3:0;q.vc(0,0,0,9,.2,[P.ir0,P.ir1,P.ir2,P.ir3]);for(let i=0;i<4;i++)q.l(MX-22+s,MY-6+i*2+9-8,MX+4+s,MY-19+i*2+9-8,[P.ir4,P.ir2,P.ir3,P.ir1][i]);q.r(MX-1+s,MY-21,8,10,P.wo2);q.r(MX-1+s,MY-21,8,2,P.ye);q.r(MX+1+s,MY-27,4,6,P.ir3);q.r(MX-23+s,MY-7,3,8,P.ye);q.out(P.ink);for(let i=0;i<q.d.length;i++)if(q.d[i])b.d[i]=q.d[i];return[b,b]}
