/* ---- pixels: a buffer, a small palette, and faces drawn on the 2:1 grid ---- */
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2;
const hx=s=>{const n=parseInt(s.slice(1),16);return(255<<24|(n&255)<<16|(n>>8&255)<<8|n>>16)>>>0};
const P=Object.fromEntries(Object.entries({ink:'#1d1428',ink2:'#33213f',sh:'#5a3352',sa0:'#8a4a45',sa1:'#b8663f',sa2:'#d98a4c',sa3:'#ecac64',sa4:'#f8cf8a',sa5:'#fdebb8',
re0:'#5c1f33',re1:'#8f2c38',re2:'#c1443a',re3:'#e57a4e',na0:'#1f2748',na1:'#2f4470',na2:'#4a6f9a',na3:'#86a9bd',ir0:'#26223a',ir1:'#3d3a55',ir2:'#5f5d78',ir3:'#8f8d9f',ir4:'#c7c3c4',
wo0:'#4a2936',wo1:'#74433b',wo2:'#a0653f',wo3:'#c98f57',wo4:'#e6bd82',gr0:'#1f3a44',gr1:'#2f6054',gr2:'#5b8f58',gr3:'#a3bf69',ye:'#ffd75e',ye2:'#fff3a8',or:'#ff9a3c',sk0:'#8f4a3c',sk1:'#c97c55',sk2:'#eeb07c',cr1:'#b89a86',cr2:'#e2cda6',cr3:'#fbf2d8',pu:'#7b3f7a',tl:'#38a39a',tl2:'#86dcc0',bl:'#161021'}).map(([k,v])=>[k,hx(v)]));
let sd=7;const rn=()=>{sd=sd*16807%2147483647;return sd/2147483647},rr=(a,b)=>a+(b-a)*rn(),ri=(a,b)=>Math.floor(rr(a,b+1));
const h2=(x,y,s=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s,69069)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
/* value noise; px wraps x so the desert can loop */
const nz=(x,y,s=0,px=1e6)=>{const X=Math.floor(x),Y=Math.floor(y),w=i=>((i%px)+px)%px;let a=x-X,b=y-Y;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(h2(w(X),Y,s),h2(w(X+1),Y,s),a),mix(h2(w(X),Y+1,s),h2(w(X+1),Y+1,s),a),b)};
class Buf{constructor(w,h,ox=0,oy=0){w=Math.ceil(w);h=Math.ceil(h);ox=Math.round(ox);oy=Math.round(oy);this.w=w;this.h=h;this.ox=ox;this.oy=oy;this.d=new Uint32Array(w*h)}
 p(x,y,c){x|=0;y|=0;if(c&&x>=0&&y>=0&&x<this.w&&y<this.h)this.d[y*this.w+x]=c}
 g(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h?this.d[y*this.w+x]:0}
 r(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.p(x+i,y+j,c)}
 l(x0,y0,x1,y1,c,t=1){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++){const x=Math.round(mix(x0,x1,i/n)),y=Math.round(mix(y0,y1,i/n));t>1?this.r(x,y,t,t,c):this.p(x,y,c)}}
 cv(){const c=document.createElement('canvas');c.width=this.w;c.height=this.h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer),this.w,this.h),0,0);c.ox=this.ox;c.oy=this.oy;return c}
 flip(){const b=new Buf(this.w,this.h,this.w-1-this.ox,this.oy);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)b.d[y*this.w+x]=this.d[y*this.w+this.w-1-x];return b}
 out(c){const s=this.d.slice();for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)if(!s[y*this.w+x]&&((x&&s[y*this.w+x-1])||(x<this.w-1&&s[y*this.w+x+1])||(y&&s[(y-1)*this.w+x])||(y<this.h-1&&s[(y+1)*this.w+x])))this.d[y*this.w+x]=c;return this}}
/* world to screen: x runs up the train, y across it, z in pixels */
const SX=(x,y)=>(x+y)*16,SY=(x,y,z=0)=>(y-x)*8-z;
/* faces. textures get whole pixels: u along the edge, v up or across */
Buf.prototype.top=function(x0,x1,y0,y1,z,t){const X0=Math.floor(this.ox+SX(x0,y0)),X1=Math.ceil(this.ox+SX(x1,y1)),Y0=Math.floor(this.oy+SY(x1,y0,z)),Y1=Math.ceil(this.oy+SY(x0,y1,z));for(let Y=Y0;Y<=Y1;Y++)for(let X=X0;X<=X1;X++){const a=(X+.5-this.ox)/16,b=(Y+.5-this.oy+z)/8,x=(a-b)/2,y=(a+b)/2;if(x>=x0&&x<x1&&y>=y0&&y<y1)this.p(X,Y,t((x-x0)*16|0,(y-y0)*16|0,x,y))}};
Buf.prototype.side=function(x0,x1,y,z0,z1,t){const X0=Math.round(this.ox+SX(x0,y)),X1=Math.round(this.ox+SX(x1,y));for(let X=X0;X<X1;X++){const x=(X+.5-this.ox)/16-y,B=Math.floor(this.oy+(y-x)*8);for(let z=z0;z<z1;z++)this.p(X,B-z-1,t(X-X0,z-z0,X1-X0,z1-z0))}};
Buf.prototype.end=function(x,y0,y1,z0,z1,t){const X0=Math.round(this.ox+SX(x,y0)),X1=Math.round(this.ox+SX(x,y1));for(let X=X0;X<X1;X++){const y=(X+.5-this.ox)/16-x,B=Math.floor(this.oy+(y-x)*8);for(let z=z0;z<z1;z++)this.p(X,B-z-1,t(X-X0,z-z0,X1-X0,z1-z0))}};
Buf.prototype.box=function(x0,x1,y0,y1,z0,z1,c){/* [end, side, top, edge] */const f=q=>typeof q==='function'?q:()=>q;this.end(x0,y0,y1,z0,z1,f(c[0]));this.side(x0,x1,y1,z0,z1,f(c[1]));this.top(x0,x1,y0,y1,z1,f(c[2]));if(c[3]){this.side(x0,x1,y1,z1-1,z1,()=>c[3]);this.end(x0,y0,y1,z1-1,z1,()=>c[3])}};
/* upright round things: stacks, barrels, posts */
Buf.prototype.vc=function(x,y,z0,z1,r,ramp,cap){const cx=this.ox+SX(x,y),cy=this.oy+SY(x,y);const row=(z,c)=>{const R=typeof r==='function'?r((z-z0)/(z1-z0)):r,a=R*22.6,b=R*11.3;for(let j=-Math.ceil(b);j<=b;j++){const q=1-(j/b)**2;if(q<0)continue;const w=Math.round(a*Math.sqrt(q));for(let i=-w;i<w;i++){const k=(i+.5)/a;this.p(Math.floor(cx+i),Math.round(cy+j-z),c||ramp[cl(Math.floor((k*.5+.5)*ramp.length),0,ramp.length-1)])}}};for(let z=z0;z<z1;z++)row(z);if(cap)row(z1,cap)};
/* 3x5 letters for the side of a carriage */
const G35={A:'757 5',B:'65656',C:'74447',D:'65556',E:'74647',F:'74644',G:'74557',H:'55755',I:'72227',K:'55655',L:'44447',M:'57755',N:'65555',O:'75557',P:'75744',R:'75765',S:'74717',T:'72222',U:'55557',V:'55552',X:'55255',J:'11157',Z:'71247',W:'55775',Y:'55722','&':'25253','0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71122','8':'75757','9':'75717',' ':'00000','-':'00700','+':'02720','.':'00002',"'":'22000'};G35.A='75755';
const txt=(s,u,v)=>{const i=Math.floor(u/4),c=u%4;if(i<0||i>=s.length||c>2||v<0||v>4)return 0;return+(G35[s[i]]||'00000')[v]>>2-c&1};

P.shd=(255<<24|150<<16|112<<8|150)>>>0;
