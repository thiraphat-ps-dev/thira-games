/* Thira Games finishing pass for the 2D and 3D canvas games.
   Reads the game's own canvas each frame and draws it again through WebGL with glow, local contrast, soft light and a vignette.
   It never touches game state: without WebGL 2, or if it runs slowly, it removes itself and the plain canvas shows.
   Tune per game on the script tag: data-glow, data-depth, data-light, data-vig (0 to 2, default 1). Add ?fx=0 to a game's URL to compare. */
(()=>{
const me=document.currentScript,cv=document.getElementById('cv');
if(!cv||/[?&]fx=0/.test(location.search))return;
const is3d=me.hasAttribute('data-3d'),src3=is3d?cv.getContext('webgl2'):null;if(is3d&&!src3)return;
const num=(k,d=1)=>{const v=parseFloat(me.dataset[k]);return isNaN(v)?d:v};
const out=document.createElement('canvas');out.setAttribute('aria-hidden','true');
const gl=out.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});
if(!gl)return;
out.style.cssText='position:absolute;pointer-events:none;touch-action:none;background:none;box-shadow:none;border:0;margin:0;padding:0;inset:auto';
const VS=`#version 300 es
out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const H=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t,b,g;uniform vec2 px;uniform float k,tm;uniform vec4 amt;
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}`;
const DOWN=H+`void main(){vec3 c=texture(t,v).rgb*4.;for(int i=0;i<4;i++)c+=texture(t,v+vec2(i<2?-1.:1.,i%2==0?-1.:1.)*px).rgb;o=vec4(c/8.,1.);}`;
/* glow comes from what is brighter or more saturated than its surroundings, so white snow scenes do not wash out */
const PICK=H+`void main(){vec3 c=texture(t,v).rgb,a=texture(b,v).rgb;float l=L(c),m=L(a),s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
float w=smoothstep(.06,.42,l-m)*smoothstep(.35,.8,l)+smoothstep(.55,.95,s)*smoothstep(.3,.7,max(c.r,max(c.g,c.b)))*.45;o=vec4(c*w*(1.-m*.75),1.);}`;
const UP=H+`void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=texture(t,v+vec2(i<2?-1.:1.,i%2==0?-1.:1.)*px*.5).rgb*2.;c+=texture(t,v+vec2(px.x,0)).rgb+texture(t,v-vec2(px.x,0)).rgb+texture(t,v+vec2(0,px.y)).rgb+texture(t,v-vec2(0,px.y)).rgb;o=vec4(c/12.*k,1.);}`;
const FIN=H+`void main(){vec3 c=texture(t,v).rgb;vec3 a=texture(b,v).rgb;vec3 near=texture(b,v+vec2(-.004,.007)).rgb;float l=L(c);
/* local contrast: things lift off the ground behind them, with the light coming from the top left */
float d=clamp(l-L(a),-.35,.16);c*=1.+d*.42*amt.y;float shd=max(L(near)-l,0.);c*=1.-shd*.38*amt.y;
/* one soft light from above */
float key=1.-length((v-vec2(.38,.92))*vec2(.85,.8));c*=1.+(key*.17-.045)*amt.z;c+=vec3(1.,.86,.62)*max(key,0.)*.022*amt.z*(1.-l);
/* richer mid tones, cooler shadows */
float s=l*l*(3.-2.*l);c*=mix(1.,(s+.02)/(l+.02),.22);float n=L(c);c=mix(vec3(n),c,1.10);c+=vec3(-.010,-.002,.016)*(1.-n)*(1.-n);
/* screen blend, held back on pixels that are already bright so colours keep their hue */
vec3 gw=min(texture(g,v).rgb*.75*amt.x,.8)*(1.-.75*smoothstep(.35,.9,max(c.r,max(c.g,c.b))));c=1.-(1.-min(c,1.))*(1.-gw);
vec2 q=v-.5;c*=1.-dot(q,q)*.42*amt.w;
vec3 z=fract(vec3(gl_FragCoord.xyx)*.1031+tm*.013);z+=dot(z,z.yzx+33.33);c+=(fract((z.x+z.y)*z.z)-.5)*.010;o=vec4(c,1.);}`;
const prog=fs=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 gl.linkProgram(p);const u={};for(const n of['t','b','g','px','k','tm','amt'])u[n]=gl.getUniformLocation(p,n);return{p,u}};
let P;try{P={down:prog(DOWN),pick:prog(PICK),up:prog(UP),fin:prog(FIN)}}catch(e){console.warn('fx off:',e.message);return}
const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,q]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,q);return t};
const src=tex();gl.bindVertexArray(gl.createVertexArray());let W=0,HH=0,A=[],G=[];
const target=(w,h)=>{const t=tex();gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
const kill=a=>a.forEach(r=>{gl.deleteTexture(r.t);gl.deleteFramebuffer(r.f)});
function size(){W=cv.width;HH=cv.height;out.width=W;out.height=HH;kill(A);kill(G);A=[];G=[];for(let i=1;i<=5;i++){const w=Math.max(2,W>>i),h=Math.max(2,HH>>i);A.push(target(w,h));G.push(target(w,h))}}
function run(p,to,t,w,h,b,g,k=1){gl.useProgram(p.p);gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.f:null);gl.viewport(0,0,to?to.w:W,to?to.h:HH);[t,b,g].forEach((q,i)=>{if(q){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,q)}});gl.uniform1i(p.u.t,0);gl.uniform1i(p.u.b,1);gl.uniform1i(p.u.g,2);gl.uniform2f(p.u.px,1/w,1/h);gl.uniform1f(p.u.k,k);gl.drawArrays(gl.TRIANGLES,0,3)}
const amt=[num('glow'),num('depth'),num('light'),num('vig')];let dead=false,box='';
function place(){const s=[cv.offsetLeft,cv.offsetTop,cv.offsetWidth,cv.offsetHeight].join();if(s===box)return;box=s;const st=getComputedStyle(cv);out.style.left=cv.offsetLeft+'px';out.style.top=cv.offsetTop+'px';out.style.width=cv.offsetWidth+'px';out.style.height=cv.offsetHeight+'px';out.style.borderRadius=st.borderRadius}
function off(){dead=true;out.remove()}
function render(){if(!cv.width||!cv.height)return;if(cv.width!==W||cv.height!==HH)size();place();
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
 let t=src,w=W,h=HH;for(const r of A){run(P.down,r,t,w,h);t=r.t;w=r.w;h=r.h}
 run(P.pick,G[0],A[0].t,A[0].w,A[0].h,A[4].t);for(let i=1;i<5;i++)run(P.down,G[i],G[i-1].t,G[i-1].w,G[i-1].h);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=4;i>0;i--)run(P.up,G[i-1],G[i].t,G[i].w,G[i].h,null,null,.8);gl.disable(gl.BLEND);
 gl.useProgram(P.fin.p);gl.uniform4fv(P.fin.u.amt,amt);gl.uniform1f(P.fin.u.tm,performance.now()%997);run(P.fin,null,src,W,HH,A[3].t,G[0].t)}
/* watch the frame rate: if frames stay slow with the pass on, turn it off for good */
let last=0,sum=0,n=0,strikes=0;
function tick(t){if(dead)return;if(!is3d)requestAnimationFrame(tick);const d=t-last;if(d===0){try{render()}catch(e){off()}return}last=t;if(document.hidden)return;if(d<200){sum+=d;if(++n===60){strikes=sum/n>27?strikes+1:0;sum=n=0;if(strikes>=3){off();return}}}
 try{render();if(!out.isConnected)cv.after(out);window.tgFx.after?.()}catch(e){console.warn('fx off:',e.message);off()}}
out.addEventListener('webglcontextlost',off);
window.tgFx={render,out,amt};
if(is3d){
 /* a WebGL canvas can only be read in the frame that drew it, so follow the game's own callbacks and copy right after a real draw to the screen */
 let drawn=false;const raf=window.requestAnimationFrame.bind(window);
 for(const n of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const o=src3[n];src3[n]=function(...a){drawn=true;return o.apply(this,a)}}
 window.requestAnimationFrame=cb=>raf(t=>{cb(t);if(drawn){drawn=false;tick(t)}});
}else requestAnimationFrame(tick);
})();
