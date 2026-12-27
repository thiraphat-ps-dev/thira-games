/* ==== the world reaches the kitchen: far events move prices here ==== */
const DS=()=>DAY0+(G.day-1)*864e5;
const evOn=k=>(G.ev||[]).some(e=>EV[e.i][k]);
function pxGoal(){const o={};for(const k of PXK)o[k]=1;for(const e of G.ev)for(const k in EV[e.i].fx)o[k]*=EV[e.i].fx[k];return o}
/* ==== people who come back ==== */
const rentIn=()=>(7-G.day%7)%7;
const TALK={id:'reg',t:'Sit down and talk',d:12,g:{social:26,fun:8}};
function regMenu(p,x,y){const i=p.reg,f=G.fr[i],R_=REG[i];menu(R_.n,`${R_.a}, ${R_.j}`,[{...TALK,who:p,ok:()=>G.met[i]===G.day?'You have talked today':p.path.length?'On the way somewhere':true,end:()=>{G.met[i]=G.day;const k=min(2,floor(f/34));G.fr[i]=min(100,f+34);G.rep=min(100,G.rep+2);say(R_.q[k],R_.n);if(f<100&&G.fr[i]>=100){toast('You have a new friend');snd('good')}}}],x,y)}
/* ==== what she wants ==== */
/* ==== small things that need an answer ==== */
const FEEL=(k,v)=>G.need[k]=cl(G.need[k]+v,0,100);
/* ==== state, and keeping it ==== */
Object.assign(G,LIFE0());
const KEEP=['day','min','money','need','served','earned','got','cooked','ate','ateAt','talks','price','amaKnows','wish','alt','oops','news','d0','storyDay','verseDay','lastEv','came','hadDinner','mdone','late','jobDay','hair','balm',...Object.keys(LIFE0())],SK=Z.save;
function save(min_){if(G.mode==='globe'||G.mode==='dive')return;try{const o={};for(const k of KEEP)o[k]=G[k];if(min_)o.min=min_;localStorage.setItem(SK,JSON.stringify(o))}catch{}}
function restore(){try{const o=JSON.parse(localStorage.getItem(SK));if(!o||!o.day||!o.px||!(o.day>1||o.min>Z.start+5))return 0;for(const k of KEEP)if(o[k]!==undefined)G[k]=o[k];if(G.d0)DAY0=G.d0;if(G.mach)MACH.visible=true;return 1}catch{return 0}}
function spend(n){G.money=max(0,G.money-n);ui();pop('−'+n+' '+CUR,me)}
/* ==== one day to the next ==== */
function rollRain(r){const w=evOn('rain')||r()<.3&&!evOn('hot');G.rain=w?[600+r()*420,70+r()*150]:null}
function firstDay(){G.d0=DAY0;G.news=floor(DAY0/864e5)%3;G.ev=[{i:G.news,left:2,n:1}];G.px=pxGoal();G.price=EV[G.news].p0;rollRain(rng(G.d0/6e4));headline()}
function headline(){const e=G.ev[G.ev.length-1];$('news').textContent=e?EV[e.i].t:'A quiet day in the world. Prices stay where they are.'}
function newDay(late){const r=rng(G.d0/6e4+G.day*977);if(!G.ate)G.bond=max(0,G.bond-6);G.day++;G.min=Z.wake[late?1:0];
 const n=G.need;n.energy=late?58:96;n.hunger=max(22,n.hunger-24);n.bladder=40;n.hygiene=max(10,n.hygiene-22);n.fun=max(15,n.fun-6);n.social=max(15,n.social-8);
 Object.assign(G,{got:1,cooked:0,ate:0,ateAt:0,alt:1,oops:0,warn:0,today:0,inc:0,shut:0,bday:0,idle:0,serve:0,cur:null,queue:[]});nextC=0;
 G.beans+=G.orders;G.came=G.orders;G.orders=0;G.ev=G.ev.map(e=>({i:e.i,left:e.left-1})).filter(e=>e.left>0);
 if(G.ev.length<3&&(r()<.62||!G.ev.length)){const c=EV.map((_,i)=>i).filter(i=>!G.ev.some(e=>e.i===i)&&i!==G.lastEv);const i=c[floor(r()*c.length)];G.lastEv=i;G.ev.push({i,left:EV[i].d,n:1})}
 const g=pxGoal();for(const k of PXK)G.px[k]=k==='tour'||k==='words'||k==='ice'?g[k]:mix(G.px[k],g[k],.65);rollRain(r);G.mom=0;G.momAt=Z.mom0+r()*Z.mom1;G.mdone=0}
function resetPeople(){for(const c of[...CUST]){c.o.visible=false;c.act=0;c.sent=0;c.st=0;c.hold=0;c.slot=c.seat=undefined;c.path=[];c.then=null}CUST.length=0;TVON=false;
 Object.assign(me,{fl:2,x:-1.1,z:-5.2,y:0,node:'r2',off:1,path:[],then:null,pose:'idle',dir:PI/2});me.put();Object.assign(ama,{fl:1,x:-2.3,z:-14.62,y:0,node:'gr',off:1,path:[],then:null,pose:'lie',dir:0,hold:0,queue:0,slot:undefined});ama.put();if(kid)kidReset()}
function morning(){G.mdone=1;headline();ui();uiFast();setFloor(2);G.follow=1;const L=[];
 mornLines(L);
 if(!L.length)L.push(Z.quiet());say(L.join(' '));save();
 if(G.aim<0&&G.won.length<AIMS.length)setTimeout(()=>G.mode==='live'&&chooseAim(),2600)}
function nightfall(late){G.hadDinner=G.ate;G.best=max(G.best,G.today);close_();shutLedger();if(G.day===1){G.late=late;return dayEnd()}
 G.mode='night';const e=$('night');e.innerHTML='';e.append(h('h2','',`Night ${G.day}`),h('p','',Z.sum()),h('p','',G.ate?Z.ateY:Z.ateN));e.classList.add('on');tune(12);
 setTimeout(()=>{newDay(late);resetPeople();save();G.mode='live';document.body.className='live';VIEW.floor=2;goHome();e.append(h('p','wk',EV[(G.ev[G.ev.length-1]||{i:0}).i].n));setTimeout(()=>{e.classList.remove('on');morning()},2600)},1700)}
/* ==== cards that stop the clock ==== */
function card(t,x,ch){G.hold=1;close_();const c=$('ask');c.innerHTML='';c.append(h('h2','',t),h('p','',x));for(const q of ch){const b=h('button');b.append(h('span','',q.t));if(q.s)b.append(h('small','',q.s));if(q.off)b.disabled=true;b.onclick=()=>{c.classList.remove('on');G.hold=0;snd('tick');q.f()};c.append(b)}c.classList.add('on');snd('coin')}
function chooseAim(){card(Z.askT,Z.askX,AIMS.map((a,i)=>({t:a.n,s:a.x,i})).filter(a=>!G.won.includes(a.i)).map(a=>({...a,f:()=>{G.aim=a.i;ui();save()}})))}
function moment(){const L=MOM.map((_,i)=>i).filter(i=>!G.seen.includes(i)&&G.min>=(MOM[i].at||0));if(!L.length){if(G.seen.length>=MOM.length-2)G.seen=[];return}const i=L[floor(Math.random()*L.length)],m=MOM[i];G.seen.push(i);card(m.t,m.x,m.c.map(([t,f,r,ok])=>({t,off:ok&&!ok(),s:ok&&!ok()?'Not enough for that today':'',f:()=>{f();G.rep=cl(G.rep,0,100);G.bond=cl(G.bond,0,100);say(r);ui();uiFast()}})))}
/* ==== reached it ==== */
function aimTick(){if(G.aim<0||G.hold||G.cur&&G.cur.on&&G.cur.a.id!=='work')return;const A=AIMS[G.aim];if(!A.st.every(s=>s[2]()))return;if(G.cur)finish(true);G.queue.length=0;const i=G.aim;G.won.push(i);G.aim=-1;G.best=max(G.best,G.today);G.ate=G.ate||i===2?1:0;G.hadDinner=G.ate;dayEnd(A)}
/* ==== what is on her mind today ==== */
/* ==== the notebook ==== */
function ledger(){const l=$('led');if(l.classList.contains('on'))return shutLedger();close_();l.innerHTML='';const row=(a,b,v,s)=>{const r=h('div','rw');r.append(h('span','',a),h('b','',b));if(v!==undefined){const i=h('i'),u=h('u');u.style.transform=`scaleX(${cl(v/100)})`;i.append(u);r.append(i)}if(s)r.append(h('small','',s));return r};
 const X=h('button','x','×');X.setAttribute('aria-label','Close');X.onclick=shutLedger;l.append(X,h('h2','',`Day ${G.day}`));
 if(G.aim>=0)l.append(h('p','',AIMS[G.aim].n));const r=rentIn();l.append(row('Rent and power',(RENT+G.debt).toLocaleString('en-US')+' '+CUR,undefined,r===0?'Paid this morning':r===1?'Due tomorrow':`Due in ${r} days`),...STOCK(row));
 const sg=h('div','seg');['Cheap','Fair','Dear'].forEach((t,i)=>{const b=h('button',G.tag===i?'on':'',t);b.onclick=()=>{G.tag=i;snd('tick');shutLedger();ledger()};sg.append(b)});l.append(h('h3','',Z.priceT),sg);
 l.append(h('h3','','What the world does to your prices'));const P=PXN;for(const[n,k]of P){const v=round((G.px[k]-1)*100);const w=row(n,v===0?'as usual':(v>0?'+':'−')+abs(v)+'%');if(v)w.classList.add((k==='tour'||k==='words'?v<0:v>0)?'bad':'ok');l.append(w)}
 for(const e of G.ev){const b=h('button','src');b.append(h('span','',EV[e.i].n),h('small','','See where'));b.onclick=()=>{shutLedger();seeEvent(e.i)};l.append(b)}
 l.append(h('h3','','People'),row(Z.kin,'',G.bond));REG.forEach((p,i)=>{if(G.fr[i])l.append(row(p.n,'',G.fr[i],G.fr[i]>=100?'Friend':p.j))});
 l.append(h('h3','',Z.canT));for(const[n,k]of SKN)l.append(row(n,'',G.sk[k]));l.append(row('Known on the lane','',G.rep));l.classList.add('on');l.scrollTop=0}
const shutLedger=()=>$('led').classList.remove('on');
/* ==== rise up and see where it comes from ==== */
let seeN=0,yaw0=null,SEE=-1;function seeEvent(i){const e=EV[i],a=toW(ecef(rad(e.la),rad(e.lo))),b=toW(ecef(LAT0,LON0)),an=a.angleTo(b),m=a.clone().add(b).normalize(),v=V().addScaledVector(E0,m.x).addScaledVector(U0,m.y).addScaledVector(N0,-m.z);CT.la=cl(asin(v.y),-1,1);CT.lo=lonNear(atan2(v.z,v.x));CT.d=cl(an*RE*2.4,3.2e6,2.0e7)*(innerWidth<innerHeight?1.7:1);if(yaw0===null)yaw0=CT.yaw;CT.yaw=round(C.yaw/(2*PI))*2*PI;SEE=i;G.follow=0;close_();snd('tick')}
const SVG=(t,a={})=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);return e};const ARC=[];
function arcTick(){const b=$('arcs'),on=G.mode==='live'&&C.d>1.6e6;b.style.display=on?'':'none';if(!on)return;const key=G.ev.map(e=>e.i).join();if(b.dataset.k!==key){b.dataset.k=key;b.querySelectorAll('div').forEach(x=>x.remove());const s=b.querySelector('svg');s.innerHTML='';ARC.length=0;for(const e of G.ev){const E=EV[e.i],p=SVG('path',{class:'arc'}),q=SVG('path',{class:'arc hd'}),d=h('div','evt');d.dataset.i=e.i;d.append(h('b','',E.n),h('span','',E.t));s.append(q,p);b.append(d);ARC.push({p,q,d,a:toW(ecef(rad(E.la),rad(E.lo))),z:toW(ecef(LAT0,LON0))})}}
 const cc=CP.clone().sub(EARTH),R2=RE*RE*.995;for(const A of ARC){const an=A.a.angleTo(A.z);let s='',pen=0;for(let i=0;i<=48;i++){const u=i/48,k=sin(an)||1;_w.copy(A.a).multiplyScalar(sin((1-u)*an)/k).addScaledVector(A.z,sin(u*an)/k).multiplyScalar(RE*(1+sin(u*PI)*an*.10));const dx=_w.clone().sub(cc),L=dx.length();dx.divideScalar(L);const t=-cc.dot(dx),m=cc.lengthSq()-t*t,hid=m<R2&&t>0&&t-sqrt(R2-m)<L-RE*.004;_w.add(EARTH).project(cam);const x=(_w.x*.5+.5)*innerWidth,y=(-_w.y*.5+.5)*innerHeight;if(i===0){A.d.style.transform=`translate(${cl(x,-4,innerWidth-A.d.offsetWidth-20)}px,${cl(y,60,innerHeight-190)}px)`;A.d.classList.toggle('hid',hid)}if(hid){pen=0;continue}s+=(pen?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);pen=1}A.p.setAttribute('d',s);A.q.setAttribute('d',s)}
 const B=[];for(const A of [...ARC].sort((a,b)=>(+b.d.dataset.i===SEE)-(+a.d.dataset.i===SEE))){A.d.classList.toggle('foc',+A.d.dataset.i===SEE);if(A.d.classList.contains('hid'))continue;A.d.style.marginTop='12px';let r=A.d.getBoundingClientRect(),dy=0;for(let n=0;n<4;n++){const o=B.find(q=>r.left<q.r&&r.right>q.l&&r.top+dy<q.b&&r.bottom+dy>q.t);if(!o)break;dy=o.b-r.top+6}if(dy)A.d.style.marginTop=12+dy+'px';B.push({l:r.left,r:r.right,t:r.top+dy,b:r.bottom+dy})}}
/* ==== rain ==== */
const _dust=new T.Color(.95,.66,.36);let RAIN,rainK=0;function buildRain(){const n=PHONE?1100:2600,p=new Float32Array(n*6),e=new Float32Array(n*2),r=rng(5);for(let i=0;i<n;i++){const x=r(),y=r(),z=r();p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,1));
 RAIN=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,k:{value:0},c:{value:V()},s:{value:20},hm:{value:new T.Matrix4()},on:{value:0},hb:{value:new T.Matrix4().makeTranslation(1e5,0,0)}},vertexShader:`attribute float e;uniform float t,s,k,on;uniform vec3 c;uniform mat4 hm,hb;varying float a;void main(){vec3 q=position;q.y=fract(q.y-t*(13.+q.x*4.)/(s*.8));vec3 w=vec3((fract(q.x-c.x/s)-.5)*s+c.x,q.y*s*.8,(fract(q.z-c.z/s)-.5)*s+c.z);${Z.cai?'w.y=q.y*s*.5;w.x=(fract(q.x+t*(.35+q.z*.5)-c.x/s)-.5)*s+c.x;w.x+=e*(.35+s*.012);w.y+=sin(t*2.+q.z*40.)*.2;':'w.y+=e*(.28+s*.006);w.x+=e*.03;'}vec3 l=(hm*vec4(w,1.)).xyz;float in_=step(abs(l.x),3.2)*step(l.z,.3)*step(-16.8,l.z);a=k*(1.-in_*on)*(1.-on*step(4.5,w.y))*(e*.6+.25);vec3 b=(hb*vec4(w,1.)).xyz;a*=1.-step(abs(b.x),1.3)*step(b.z,.2)*step(-12.1,b.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`varying float a;void main(){gl_FragColor=vec4(${Z.cai?'.86,.70,.48,a*.42':'.80,.87,.93,a*.5'});}`}));RAIN.frustumCulled=false;RAIN.renderOrder=4;RAIN.visible=false;SC.add(RAIN);HOME.updateMatrixWorld();RAIN.material.uniforms.hm.value.copy(HOME.matrixWorld).invert()}
function rainTick(dt){const w=G.rain&&G.mode==='live'?sm(G.rain[0],G.rain[0]+12,G.min)*sm(G.rain[0]+G.rain[1],G.rain[0]+G.rain[1]-14,G.min):0;rainK=mix(rainK,w,1-exp(-dt*2));if(rainK<.002)rainK=0;U.rain.value=rainK*(Z.cai?.45:1);RAIN.visible=rainK>.02&&C.d<260;const u=RAIN.material.uniforms;u.k.value=rainK;u.c.value.copy(TG);u.s.value=max(22,C.d*1.5);u.on.value=VIEW.on?1:0;
 if(w>.5&&!G.wetSaid){G.wetSaid=1;if(G.mode==='live')say(Z.rainSay())}if(w<.01)G.wetSaid=0;if(Z.cai)HEM.color.lerp(_dust,rainK*.75);SUN.intensity*=1-(Z.cai?.62:.8)*rainK;HEM.intensity*=1-.22*rainK}
