/* Painted backdrops for the 2D games: lit mountains, mist, pine woods, aurora, a city or candy hills.
   tgScene(cx,w,h,theme,dark,{dy,land}) paints once per size into a cached canvas, then only copies it.
   dy slides the land down (for games that climb); land:true leaves the game's own sky alone; sun:0 when the game draws its own moon; veil darkens it behind text. */
(()=>{
const H=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const N=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=H(i,j),b=H(i+1,j),c=H(i,j+1),d=H(i+1,j+1);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g};
const F=(x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*N(x,y);x=x*2.03+17;y=y*2.03+9;a*=.5}return s};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=(c,a=1)=>`rgba(${c.map(v=>Math.round(v)).join()},${a})`,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;
/* sky top, sky horizon, rock, lit snow, shaded snow, trees, near snow, sun or moon [x,y,r,colour,isMoon] */
const T={
 day:{s:['#4d9be0','#d5eefc'],m:['#5f7ea6','#ffffff','#93b8dc'],t:'#2f6a68',n:['#f7fcff','#bcd9ee'],o:[.8,.2,.045,'#fff4c9',0]},
 morning:{s:['#5fa6e6','#ffe3cf'],m:['#7583ad','#fff3ea','#a8b4dc'],t:'#3f6d77',n:['#fffaf7','#ccd6ee'],o:[.18,.3,.05,'#ffe2a6',0]},
 dusk:{s:['#40418c','#ffb08e'],m:['#51487f','#ffcbb4','#7a6eae'],t:'#2a3560',n:['#d9cbea','#8b84bd'],o:[.74,.42,.055,'#ffd9a0',0]},
 night:{s:['#0b1434','#33528f'],m:['#22315f','#9fbbea','#41598f'],t:'#132545',n:['#8ea9da','#3d568f'],o:[.82,.17,.035,'#f4f1da',1],a:['#4fe0b0','#7d6bf0'],k:1},
 teal:{s:['#0f4b58','#6cc0b8'],m:['#1f5d68','#c9f1e6','#4c948f'],t:'#0f3f48',n:['#a5d8d0','#4a908f'],o:[.2,.2,.04,'#fff3cf',0]},
 lake:{s:['#0c2c44','#3f8ba6'],m:['#1c4a63','#b9e2ee','#3f7f99'],t:'#0d2f42',n:['#7fb9cc','#2f6b86'],o:[.84,.18,.035,'#f2f3df',1],a:['#59e6c0','#4b9cf0'],k:1},
 candy:{s:['#d9427f','#ffc1cf'],m:['#c24a86','#ffe6ee','#ea8db3'],t:'#a03068',n:['#fff0f4','#f3a9c4'],o:[.8,.2,.05,'#fff0c0',0]}};
const NI={day:'night',morning:'night',dusk:'night',teal:'lake',candy:'candy'};
function pine(c,x,y,s,col,snow,sh){const L=4;for(let k=0;k<L;k++){const w=s*(.40-k*.078),y0=y-s*(.08+k*.215),h=s*.36;
  const jag=(sx,fill)=>{c.fillStyle=fill;c.beginPath();c.moveTo(x,y0-h);const n=4;for(let i=1;i<=n;i++){const q=i/n;c.lineTo(x+sx*w*q,y0-h+h*q+(i<n?0:s*.02));if(i<n)c.lineTo(x+sx*w*(q-.09),y0-h+h*q+s*.022)}c.lineTo(x,y0+s*.045);c.closePath();c.fill()};
  jag(-1,css(mix(col,snow,.13)));jag(1,css(mix(col,[0,0,12],.22)));
  c.fillStyle=css(snow,sh);c.beginPath();c.moveTo(x,y0-h);c.lineTo(x-w*.62,y0-h+h*.62);c.quadraticCurveTo(x-w*.36,y0-h+h*.52,x-w*.22,y0-h+h*.66);c.quadraticCurveTo(x-w*.02,y0-h+h*.44,x+w*.16,y0-h+h*.5);c.closePath();c.fill()}}
function city(c,w,h,P,dark){for(let L=0;L<3;L++){const base=h,co=mix(rgb(P.m[0]),rgb(P.s[1]),.62-L*.27);let x=-20;let i=0;while(x<w+20){const bw=w*(.035+H(i,L)*.045)+14,bh=h*(.20+H(i,L+9)*.34-L*.055);const y=base-bh;const g=c.createLinearGradient(0,y,0,h);g.addColorStop(0,css(co));g.addColorStop(1,css(mix(co,rgb(P.s[1]),.45)));c.fillStyle=g;c.fillRect(x,y,bw,bh);c.fillStyle=css(mix(co,rgb(P.m[1]),.3),.7);c.fillRect(x,y,bw*.12,bh);
   const r=H(i,L+30);if(r<.3){c.fillStyle=css(co);c.fillRect(x+bw*.42,y-h*.05,2,h*.05)}else if(r<.6){c.fillStyle=css(co);c.fillRect(x+bw*.2,y-h*.02,bw*.45,h*.02)}c.fillStyle=css(rgb(P.m[1]),.85);c.beginPath();c.roundRect(x-1,y-3,bw+2,5,2.5);c.fill();
   if(L){const q=7+L*2;for(let yy=y+10;yy<h-6;yy+=q*1.6)for(let xx=x+5;xx<x+bw-6;xx+=q)if(H(xx*7,yy*3+L)<(dark?.42:.24)){c.fillStyle=dark?'rgba(255,205,120,.75)':'rgba(255,238,190,.62)';c.fillRect(xx,yy,q*.42,q*.62)}}
   x+=bw+(H(i,L+5)<.25?w*.02:1);i++}
  const g=c.createLinearGradient(0,h*.55,0,h);g.addColorStop(0,css(rgb(P.s[1]),0));g.addColorStop(1,css(rgb(P.s[1]),.42));c.fillStyle=g;c.fillRect(0,h*.45,w,h*.55)}}
function paint(w,h,d,name,dark,sun){const isCity=name==='city';let key=isCity?'morning':name;if(dark)key=NI[key]||key;const P=T[key],mk=()=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*d));c.height=Math.max(1,Math.round(h*d));const g=c.getContext('2d');g.scale(d,d);return[c,g]};
 const dim=name==='candy'&&dark?.45:0,seed=name.length*31+7;
 const[sc,s]=mk(),[lc,l]=mk(),S0=rgb(P.s[0]),S1=rgb(P.s[1]);
 let g=s.createLinearGradient(0,0,0,h*.78);g.addColorStop(0,css(S0));g.addColorStop(.55,css(mix(S0,S1,.55)));g.addColorStop(1,css(S1));s.fillStyle=g;s.fillRect(0,0,w,h);
 if(P.k)for(let i=0;i<150;i++){s.fillStyle=`rgba(255,255,255,${.25+H(i,3)*.6})`;s.beginPath();s.arc(H(i,1)*w,H(i,2)*h*.6,.5+H(i,4)*1.1,0,7);s.fill()}
 if(P.a){s.save();s.globalCompositeOperation='lighter';for(let x=0;x<w;x+=3)for(let q=0;q<2;q++){const y=h*(.30-q*.09)+Math.sin(x/w*7+q*2)*h*.05+(F(x*.006,q*5+1)-.5)*h*.22,ht=h*(.12+F(x*.02,q+8)*.2),a=(.10+N(x*.06,q+3)*.16);const z=s.createLinearGradient(0,y-ht,0,y);z.addColorStop(0,css(rgb(P.a[1]),0));z.addColorStop(.6,css(rgb(P.a[1]),a*.6));z.addColorStop(.93,css(rgb(P.a[0]),a));z.addColorStop(1,css(rgb(P.a[0]),0));s.fillStyle=z;s.fillRect(x,y-ht,3,ht)}s.restore()}
 if(sun){const[ox,oy,or,oc,mo]=P.o,m=Math.min(w,h*1.3),R=m*or,x=w*ox,y=h*oy,C=rgb(oc);g=s.createRadialGradient(x,y,R*.4,x,y,R*(mo?7:11));g.addColorStop(0,css(C,mo?.42:.75));g.addColorStop(.25,css(C,mo?.14:.24));g.addColorStop(1,css(C,0));s.fillStyle=g;s.fillRect(0,0,w,h);s.fillStyle=css(C);s.beginPath();s.arc(x,y,R,0,7);s.fill();if(mo){s.save();s.clip();s.fillStyle='rgba(120,130,170,.22)';for(const[a,b,r]of[[-.3,-.2,.26],[.32,.1,.2],[-.05,.42,.17],[.2,-.48,.13]]){s.beginPath();s.arc(x+a*R,y+b*R,r*R,0,7);s.fill()}s.restore()}}
 /* clouds */
 for(let i=0;i<7;i++){const x=H(i,40)*w,y=h*(.08+H(i,41)*.34),q=w*(.05+H(i,42)*.07);for(let k=0;k<9;k++){const a=(k-4)/4,rx=q*(.34+H(i,k+50)*.2)*(1-Math.abs(a)*.5),px=x+a*q,py=y-rx*.32*(1-a*a);g=s.createRadialGradient(px-rx*.2,py-rx*.3,0,px,py,rx);const cc=mix(rgb(P.m[1]),S1,.25);g.addColorStop(0,css(cc,P.k?.10:.34));g.addColorStop(1,css(cc,0));s.fillStyle=g;s.beginPath();s.ellipse(px,py,rx,rx*.52,0,0,7);s.fill()}}
 if(isCity)city(l,w,h,P,dark);else{
 /* mountains: each pixel is lit from ridge noise that runs downhill */
 const iw=Math.min(620,Math.max(160,Math.round(w*.55))),ih=Math.round(iw*h/w),im=l.createImageData(iw,ih),D=im.data,asp=w/h,sunL=P.o[0]<.5?1:-1;
 const LY=[{b:.60,a:.36,f:1.9,z:.62,r:1},{b:.74,a:.30,f:2.7,z:.34,r:2}],M0=rgb(P.m[0]),M1=rgb(P.m[1]),M2=rgb(P.m[2]);
 for(const q of LY){const top=new Float32Array(iw);const rg=x=>{let v=0,a=.6,f=1;for(let o=0;o<5;o++){const n=1-Math.abs(N(x*f+seed*q.r+o*7,q.r*3.3+o)*2-1);v+=n*n*a;a*=.46;f*=2.1}return v};
  for(let x=0;x<iw;x++)top[x]=ih*(q.b-(rg(x/iw*q.f*asp)-.42)*q.a*1.25);
  for(let x=0;x<iw;x++)for(let y=Math.max(0,top[x]|0);y<ih;y++){const dp=(y-top[x])/ih,u=x/iw*asp,k=u*13+Math.sin(dp*19+u*6)*.55,e=.05;
   const r0=1-Math.abs(N(k,dp*7+q.r*9)*2-1),r1=1-Math.abs(N(k+e*3,dp*7+q.r*9)*2-1);const sl=(top[Math.min(iw-1,x+2)]-top[Math.max(0,x-2)])/4;let li=cl(.5+(r1-r0)*2.4*sunL*-1+sl*.35*sunL);li=li*li*(3-2*li);
   const snow=cl(1.25-dp*5.2+(F(u*22,dp*34+q.r)-.5)*1.9);let c=mix(mix(M0,M2,.30+li*.35),mix(M2,M1,li),snow);c=mix(c,S1,cl(q.z+dp*1.15,0,.94));const i=(y*iw+x)*4,al=D[(y*iw+x)*4+3]?cl(y-top[x]):1,av=cl(y-top[x]);D[i]=c[0]*al+D[i]*(1-al);D[i+1]=c[1]*al+D[i+1]*(1-al);D[i+2]=c[2]*al+D[i+2]*(1-al);D[i+3]=Math.max(D[i+3],av*255)}}
 const tc=document.createElement('canvas');tc.width=iw;tc.height=ih;tc.getContext('2d').putImageData(im,0,0);l.imageSmoothingQuality='high';l.drawImage(tc,0,0,w,h);
 const hill=(b,a,f,q,c0,c1)=>{const y=x=>h*(b+(F(x/w*f*asp+q,q)-.47)*a);l.beginPath();l.moveTo(0,h);for(let x=0;x<=w+8;x+=8)l.lineTo(x,y(x));l.lineTo(w,h);l.closePath();const z=l.createLinearGradient(0,h*(b-a*.3),0,h);z.addColorStop(0,css(c0));z.addColorStop(1,css(c1));l.fillStyle=z;l.fill();return y};
 const mist=(y,a)=>{const z=l.createLinearGradient(0,y-h*.13,0,y+h*.05);z.addColorStop(0,css(S1,0));z.addColorStop(.7,css(S1,a));z.addColorStop(1,css(S1,0));l.fillStyle=z;l.fillRect(0,y-h*.13,w,h*.18)};
 const n0=rgb(P.n[0]),n1=rgb(P.n[1]),t0=rgb(P.t),u=Math.min(h,w*1.1);mist(h*.74,.55);
 for(const[b,cnt,sz,z,q]of[[.80,1.5,.075,.55,3],[.87,1.0,.125,.28,5],[.945,.55,.21,.04,8]]){const y=hill(b,.10,1.5,q,mix(n0,S1,z*.9),mix(n1,S1,z*.8));const n=Math.round(cnt*w/(u*sz*.62)),A=[];for(let i=0;i<n;i++){const x=(i+H(i,q))/n*w;if(F(x/w*asp*2.6+q*3,q*2)<.44)continue;A.push([x,y(x)+u*sz*.10*H(i,q+3),u*sz*(.65+H(i,q+1)*.6)])}A.sort((a,c)=>a[1]-c[1]);for(const[x,yy,s0]of A){l.fillStyle=css(mix(n1,t0,.35),.35);l.beginPath();l.ellipse(x+s0*.16*-sunL,yy,s0*.36,s0*.05,0,0,7);l.fill();pine(l,x,yy,s0,mix(t0,S1,z),mix(n0,S1,z*.8),.82-z*.5)}if(z>.1)mist(h*(b+.065),.34)}}
 if(dim)for(const c of[s,l]){c.globalCompositeOperation='source-atop';c.fillStyle=`rgba(30,6,24,${dim})`;c.fillRect(0,0,w,h)}
 return{sky:sc,land:lc}}
let key='',C=null;
window.tgScene=(cx,w,h,theme='day',dark=false,o={})=>{if(w<2||h<2)return;const d=Math.min(1.5,cx.getTransform().a||1),k=[Math.round(w),Math.round(h),d.toFixed(2),theme,dark,o.sun].join();if(k!==key){try{C=paint(w,h,d,theme,dark,o.sun!==0)}catch(e){console.warn('scene off:',e.message);C=null}key=k}
 if(!C)return;cx.save();cx.globalAlpha=o.a??1;if(!o.land)cx.drawImage(C.sky,0,0,w,h);const dy=o.dy||0;if(dy<h){cx.drawImage(C.land,0,dy,w,h)}if(o.veil){cx.globalAlpha=1;cx.fillStyle=`rgba(8,16,40,${o.veil})`;cx.fillRect(0,0,w,h)}cx.restore()};
})();
