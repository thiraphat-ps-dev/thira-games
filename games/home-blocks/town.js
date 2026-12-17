/* Home Blocks town (Phase 1). Loaded after core.js, before boot.js. New top-level names start with tw or TW. */
/* ---------- places ---------- */
const PLACES={
 home:  {n:'Home',ic:'🏠',kind:'home',pin:[4.5,12.6]},
 shop:  {n:'Corner Shop',ic:'🛒',kind:'shop',open:[7,21],days:[0,1,2,3,4,5,6],price:1,walk:12,ride:5,pin:[12.8,11.0],door:[12.6,10.6],blurb:'Bread, milk and tiny surprises by the till.',acts:['groc','gift','bun']},
 park:  {n:'Park',ic:'🌳',kind:'park',open:[6,21],days:[0,1,2,3,4,5,6],price:0,walk:16,ride:6,pin:[4.2,3.0],door:[5.0,7.6],blurb:'Ducks, benches and a very proud fountain.',acts:['jog','picnic','meet','market']},
 cafe:  {n:'Corner Café',ic:'☕',kind:'cafe',open:[7,20],days:[0,1,2,3,4,5,6],price:2,walk:20,ride:7,pin:[12.6,3.4],door:[12.6,7.6],blurb:'Warm buns and a window seat.',acts:['coffee','stranger']},
 office:{n:'Office',ic:'🏢',kind:'work',open:[9,15],days:[0,1,2,3,4],price:-1,walk:26,ride:8,pin:[17.2,1.8],door:[17.0,7.6],blurb:'Staff only. Toy Factory and Sunny Studio have desks here.',acts:[]},
 lot:   {n:'Empty lot',ic:'🪧',kind:'lot',pin:[16.5,13.0],blurb:'For sale. Somebody should open something here.',acts:[]}};
TRACKS.toy.at='office';TRACKS.studio.at='office';TRACKS.cafe.at='cafe';
const twWorkP=r=>TRACKS[r.job&&r.job.tr]&&TRACKS[r.job.tr].at||'office';
/* ---------- town actions (data; the trip engine arrives in later steps) ---------- */
const TACT={
 groc:{v:'did the grocery shop',p:'shop',n:'Buy groceries',ic:'🧺',cost:30,whole:1,dur:20,g:{fun:.1},ok:()=>!has('fridge')?'Needs a fridge at home':S.groc>=10?'The fridge is full':''},
 gift:{v:'picked out a small gift',p:'shop',n:'Buy a small gift',ic:'🎁',cost:15,whole:1,dur:10,g:{fun:.2},ok:()=>S.gifts>=3?'The gift drawer is full':''},
 bun:{v:'grabbed a warm bun',p:'shop',n:'Grab a warm bun',ic:'🥐',cost:4,dur:10,g:{hunger:2.5}},
 jog:{v:'went for a jog',p:'park',n:'Go for a jog',ic:'🏃',cost:0,dur:45,g:{fun:.3,energy:-.1,hygiene:-.12},sk:['fit',1.2],ok:r=>r&&(r.n.energy<45||r.n.hygiene<40)?'Too tired to jog':''},
 picnic:{v:'had a picnic',p:'park',n:'Have a picnic',ic:'🧺',cost:10,grocFree:1,dur:60,g:{hunger:1,fun:.5,social:.25}},
 meet:{v:'met a neighbour',p:'park',n:'Meet a neighbour',ic:'👋',cost:0,dur:40,g:{social:.9,fun:.2}},
 market:{v:'browsed the market',p:'park',n:'Browse the market',ic:'🍎',cost:12,dur:40,g:{fun:.6,social:.4},ok:()=>twEvent('park')?'':'Only on market day'},
 coffee:{v:'had coffee and a snack',p:'cafe',n:'Coffee and a snack',ic:'☕',cost:12,dur:45,g:{energy:.5,hunger:.6,fun:.3,social:.3}},
 stranger:{v:'chatted with a stranger',p:'cafe',n:'Chat with a stranger',ic:'💬',cost:4,dur:40,g:{social:1,fun:.3},sk:['charm',.5]}};
const TEV=[{k:'market',n:'Market day',ic:'🍎',p:'park',days:[5],from:8,to:14}];
function twEvent(p){const d=dayOf(S.min)%7,h=hourOf(S.min);return TEV.find(e=>e.p===p&&e.days.includes(d)&&h>=e.from&&h<e.to)||null}
/* ---------- save sanity ---------- */
function twFix(){const d=newTown(),t=S.town;if(!t||typeof t!=='object'||Array.isArray(t))S.town=d;const q=S.town;
 for(const k in d)if(!(k in q)||q[k]===null||q[k]===undefined)q[k]=d[k];
 if(typeof q.pl!=='object'||Array.isArray(q.pl))q.pl={};if(typeof q.ppl!=='object'||Array.isArray(q.ppl))q.ppl={};if(!Array.isArray(q.log))q.log=[];
 if(!q.auto||typeof q.auto!=='object'||!Array.isArray(q.auto.ids))q.auto=d.auto;
 for(const k in PLACES){const p=q.pl[k];if(!p||typeof p!=='object')q.pl[k]={v:0,last:null};else{if(typeof p.v!=='number')p.v=0;if(!('last'in p))p.last=null}}
 for(const k in q.ppl){const p=q.ppl[k];if(!p||typeof p.n!=='string')delete q.ppl[k]}
 const num=(v,a,b)=>typeof v==='number'&&isFinite(v)?clamp(Math.round(v),a,b):0;S.groc=num(S.groc,0,12);S.gifts=num(S.gifts,0,3)}
twFix();
/* ---------- wrappers: residents, work trips ---------- */
{const f=newRes;newRes=function(o){const r=f(o),t=r.trip;
  if(r.away&&!t)r.trip={g:0,p:twWorkP(r),a:'work',via:'car',ph:'at',t:0,t0:S.min,n:1,paid:0};
  else if(t&&t.a==='work'&&!PLACES[t.p])t.p=twWorkP(r);
  else if(t&&t.a!=='work'&&(!PLACES[t.p]||!TACT[t.a])){r.away=false;r.trip=null}
  else if(!r.away&&t)r.trip=null;
  return r}}
{const f=goWork;goWork=function(r){f(r);r.trip={g:0,p:twWorkP(r),a:'work',via:'car',ph:'at',t:dayOf(S.min)*1440+900,t0:S.min,n:1,paid:0};renderFaces()}}
{const f=comeHome;comeHome=function(r){const p=r.trip&&PLACES[r.trip.p]?r.trip.p:twWorkP(r),m0=S.money;f(r);const q=S.town.pl[p];if(q){const t=`${r.name}: +${S.money-m0} coins`;q.wl=t;if(p==='office')q.last=t;q.v++}}}
wpName=r=>'the '+(PLACES[r.trip&&r.trip.p||twWorkP(r)]||{n:'work'}).n;
/* ---------- bus timetable and trip legs ---------- */
const BUS={first:7*60,last:20*60+30,every:30,outOff:0,backOff:15,fare:2,line:'Line 1'};
function twNextBus(t,off){const d0=dayOf(t)*1440,m=t-d0,f=BUS.first+off,l=BUS.last+off;if(m>l)return null;if(m<=f)return d0+f;const v=f+Math.ceil((m-f)/BUS.every)*BUS.every;return v>l?null:d0+v}
function twLegs(p,via,ready){const P=PLACES[p];if(via==='bus'){const d=twNextBus(ready,BUS.outOff);if(d!=null)return{dep:d,arr:d+P.ride,via:'bus'}}return{dep:ready,arr:ready+P.walk,via:'walk'}}
function twBack(p,via,ready){const P=PLACES[p];if(via==='bus'){const d=twNextBus(ready,BUS.backOff);if(d!=null)return{dep:d,arr:d+P.ride,via:'bus'}}return{dep:ready,arr:ready+P.walk,via:'walk'}}
/* ---------- little helpers ---------- */
const twEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const twH=h=>`${(h+11)%12+1} ${h<12?'am':'pm'}`;
const twT=m=>{const x=Math.round(m%1440/5)*5,h=Math.floor(x/60)%24,mm=x%60;return`${(h+11)%12+1}:${String(mm).padStart(2,'0')} ${h<12?'am':'pm'}`};
function twOpenAt(p,m){const P=PLACES[p];if(!P.open)return true;const h=m%1440/60;return P.days.includes(dayOf(m)%7)&&h>=P.open[0]&&h<P.open[1]}
const twOpen=p=>twOpenAt(p,S.min);
function twSub(p){const P=PLACES[p];if(P.kind==='work')return`Staff only · weekdays ${twH(P.open[0])} – ${twH(P.open[1])}`;if(!P.open)return'';const o=twOpen(p),cn='<i class="coin sm"></i>',pr=['free',cn+' cheap',cn+cn+' mid'][P.price];
  return(o?`<span class="op">Open now</span> · until ${twH(P.open[1])}`:`<span class="cl">Closed</span> · opens ${twH(P.open[0])}`)+' · '+pr}
/* ---------- the town view ---------- */
const TW={v:'house',built:0,scene:null,hit:[],pins:{},mk:new Map(),cam:null,card:null,cardT:0,html:'',st:{who:[],act:null,via:null},stalls:null,bus:null,lastList:''};
const TWPY={home:3.6,shop:3.3,park:2.7,cafe:4.5,office:6.5,lot:2.3};
const TWLIVE=new Set(['groc','gift','bun','jog','picnic','meet','coffee','stranger','market']);
function twBuild(){TW.built=1;const sc=TW.scene=new T.Scene();sc.background=scene.background;sc.fog=scene.fog;
  TW.hemi=new T.HemisphereLight('#fff6e8','#8fb07a',1.25);sc.add(TW.hemi);
  const sn=TW.sun=new T.DirectionalLight('#fff0d8',2.2);sn.castShadow=true;sn.shadow.mapSize.set(1024,1024);Object.assign(sn.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:120});sn.shadow.bias=-.0008;sn.shadow.normalBias=.03;sn.target.position.set(10,0,8.5);sc.add(sn,sn.target);
  TW.glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});TW.pool=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,toneMapped:false});const PL=[];
  const G={ground:[],deco:[]},gl=[],ST=[];for(const k in PLACES)G[k]=[];
  const tree=(a,x,z,s)=>a.push([x,0,z,.35*s,1.4*s,.35*s,'#8a5a35'],[x,1.2*s,z,1.7*s,1.1*s,1.7*s,'#5aa64f'],[x+.2*s,2.2*s,z-.1*s,1.2*s,.8*s,1.2*s,'#4f9b46'],[x-.3*s,1.5*s,z+.4*s,.9*s,.7*s,.9*s,'#62b357']);
  const g=G.ground,gr=['#93cd6c','#8cc766','#97d070','#88c262'];
  g.push([10,-.6,8.5,90,.5,80,'#86c062'],[10,-.14,8.5,20,.14,17,'#93cd6c']);
  for(let x=0;x<20;x++)for(let z=0;z<17;z++){if((x>=8&&x<=10)||(z>=8&&z<=9)||(x<8&&z<8))continue;g.push([x+.5,-.1,z+.5,1,.11,1,gr[(x*7+z*13+x*z)%4]])}
  /* roads, dashes, crossings, pavements */
  g.push([10,-.08,9,52,.1,2,'#5d6068'],[9.5,-.08,8.5,2,.1,29,'#5d6068']);
  for(let x=-5;x<25;x+=2)if(x<7.6||x>11.4)g.push([x,.02,9,1,.02,.12,'#f3e9c8']);
  for(let z=-5;z<22;z+=2)if(z<7.6||z>10.4)g.push([9.5,.02,z,.12,.02,1,'#f3e9c8']);
  for(let i=0;i<4;i++)g.push([9.5,.02,10.2+i*.2,2,.02,.1,'#ffffff']);for(let i=0;i<3;i++)g.push([4.4+i*.45,.02,9,.25,.02,1.8,'#ffffff']);
  const pv=(x0,x1,z0,z1)=>g.push([(x0+x1)/2,0,(z0+z1)/2,x1-x0,.12,z1-z0,'#e6e0d2']);
  pv(-6,8.5,7.4,8);pv(10.5,26,7.4,8);pv(-6,8.5,10,10.6);pv(10.5,26,10,10.6);pv(7.9,8.5,-6,7.4);pv(7.9,8.5,10.6,23);pv(10.5,11.1,-6,7.4);pv(10.5,11.1,10.6,23);
  /* park */
  const pk=G.park;pk.push([4,0,3.7,7.9,.03,7.4,'#a4d97c'],[5,.03,3.7,.8,.02,7.4,'#e3dccd'],[4,.03,3.2,7.9,.02,.8,'#e3dccd'],[2.4,.03,5.5,3.2,.04,2.2,'#c9d0d8'],[2.4,.07,5.5,3,.04,2,'#8fd3f0'],
    [5,.05,3.2,1.9,.3,1.9,'#c9d0d8'],[5,.35,3.2,1.2,.3,1.2,'#d8dee4'],[5,.65,3.2,.4,.55,.4,'#c9d0d8'],[5,.3,3.2,1.6,.04,1.6,'#8fd3f0'],[5,1.2,3.2,.7,.08,.7,'#c9d0d8'],
    [1.9,.1,5.5,.32,.2,.22,'#fffaf0'],[1.72,.18,5.5,.1,.06,.1,'#f4a53a'],[3.1,.1,5.8,.3,.2,.22,'#fffaf0'],[2.93,.18,5.8,.1,.06,.1,'#f4a53a'],
    [6.6,.03,4.7,1.1,.4,.4,'#b9875a'],[6.6,.43,4.9,1.1,.45,.1,'#b9875a'],[3.4,.03,2.4,.4,.4,1.1,'#b9875a'],[3.2,.43,2.4,.1,.45,1.1,'#b9875a'],
    [2.2,0,7.2,3.6,.5,.32,'#4f9b46'],[2.2,.5,7.2,3.5,.08,.25,'#5aa64f'],[6.9,0,7.2,2,.5,.32,'#4f9b46'],[6.9,.5,7.2,1.9,.08,.25,'#5aa64f'],
    [.5,0,2.8,.3,.5,.3,'#e8613f'],[7.4,0,5.9,.3,.5,.3,'#f4c542']);
  tree(pk,.8,4,1.1);tree(pk,7.2,.8,1.2);tree(pk,7.1,6.3,.9);tree(pk,.9,.9,1);tree(pk,3.6,.8,.9);
  /* market stalls (shown only on market day) */
  [[1.7,1.7,'#e8613f'],[3.5,1.7,'#4b8fd6'],[6.7,2.1,'#f4c542']].forEach(([x,z,c],i)=>{ST.push([x,0,z,1.2,.5,.65,'#b9875a'],[x-.3,.5,z,.6,.08,.75,c],[x+.3,.5,z,.6,.08,.75,'#fffaf0'],[x-.55,.5,z-.3,.06,1.1,.06,'#8d6240'],[x+.55,.5,z-.3,.06,1.1,.06,'#8d6240'],[x,1.55,z-.3,1.3,.1,.5,c],[x,1.45,z-.3,1.3,.1,.4,'#fffaf0']);
    ['#e8613f','#f4a53a','#5aa64f'].forEach((pc,j)=>ST.push([x-.4+j*.4,.58,z+.05,.2,.2,.2,pc]))});
  /* corner cafe */
  const cf=G.cafe;cf.push([12.6,0,4.5,3,2.4,3,'#f6d0d8'],[12.6,2.4,4.5,3.3,.15,3.3,'#d9a0ae'],[13.4,0,6.03,.65,1.3,.05,'#8d6240'],[12.6,1.72,6.5,3.2,.1,1.1,'#8d6240'],[12.6,1.62,7.02,3.2,.12,.05,'#a67a52'],
    [12.6,2.55,4.5,1.2,.9,1.2,'#fffaf0'],[12.6,3.4,4.5,1.0,.1,1.0,'#8d6240'],[13.35,2.8,4.5,.28,.12,.22,'#fffaf0'],[13.5,2.75,4.5,.12,.5,.22,'#fffaf0'],[13.35,2.7,4.5,.28,.1,.22,'#fffaf0'],[12.2,3.55,4.4,.15,.35,.15,'#ffffffcc'],[12.9,3.6,4.6,.15,.4,.15,'#ffffffcc']);
  [[11.5,6.5],[14.0,6.7]].forEach(([x,z])=>cf.push([x,0,z,.08,.7,.08,'#3a3d45'],[x,.7,z,.7,.06,.7,'#fffaf0'],[x-.55,0,z,.28,.38,.28,'#e8613f'],[x+.55,0,z,.28,.38,.28,'#4b8fd6']));
  gl.push([12.0,.55,6.04,1.2,1.0,.04,'#bfe3f5'],[13.8,.55,6.04,.5,1.0,.04,'#bfe3f5']);
  /* office */
  const of=G.office;of.push([17.2,0,3.3,4.5,.5,5.5,'#6f6b73'],[17.2,.5,3.3,4,5.4,5,'#9fb3cf'],[17.2,5.9,3.3,4.2,.2,5.2,'#7b8794'],[16.2,6.1,2.5,.7,.5,.7,'#6f6b73'],[18.3,6.1,4.2,1,.4,.6,'#6f6b73'],[17.2,0,6.07,.9,1.1,.05,'#3a3d45'],[17.2,1.1,6.4,1.8,.1,.7,'#6f6b73']);
  for(let i=0;i<4;i++)for(let j=0;j<5;j++){if(j===0&&i>=1&&i<=2)continue;gl.push([15.85+i*.9,1.5+j*.9,5.83,.55,.55,.04,'#bfe3f5'])}
  for(let j=0;j<5;j++)for(let i=0;i<4;i++)gl.push([19.23,1.5+j*.9,1.8+i*.9,.04,.55,.55,'#bfe3f5']);
  /* corner shop */
  const sh=G.shop;sh.push([12.7,0,12.1,3.4,2.2,3,'#fffaf0'],[12.7,2.2,12.1,3.6,.16,3.2,'#e8e0cf'],[12.7,2.36,12.1,3.6,.3,.16,'#3fae6b'],[12.7,2.36,13.7,3.6,.3,.16,'#3fae6b'],[11.0,2.36,12.1,.16,.3,3.2,'#3fae6b'],[14.4,2.36,12.1,.16,.3,3.2,'#3fae6b'],[13.4,2.52,12.6,.9,.3,.9,'#7b8794'],[11.8,2.52,11.4,.7,.2,.7,'#e8613f'],[12.7,1.55,13.95,3.4,.1,.7,'#3fae6b'],[12.7,2.1,13.62,2.4,.38,.06,'#3fae6b'],[13.6,0,13.63,.7,1.3,.05,'#3fae6b']);
  for(let i=0;i<11;i++)if(i%2)sh.push([11.1+i*.3,1.56,13.95,.3,.11,.7,'#fffaf0']);
  [['#e8613f',11.0],['#f4a53a',11.45],['#5aa64f',11.9]].forEach(([c,x])=>sh.push([x,0,13.9,.34,.3,.3,c],[x+.05,.3,13.9,.24,.22,.24,c]));
  gl.push([14.43,.6,12.1,.04,1.0,1.2,'#bfe3f5'],[11.6,.55,13.63,1.2,.9,.04,'#bfe3f5'],);
  /* empty lot, for sale sign */
  const lt=G.lot;lt.push([17,0,13,4,.05,4,'#a8683a'],[15.8,.05,12.1,.8,.2,.5,'#8d6240'],[18.2,.05,14.2,.6,.14,.4,'#b57a4a'],[16,0,11.6,.12,1.2,.12,'#8d6240'],[16,.75,11.6,1.1,.6,.06,'#fffaf0'],[16,1.0,11.57,1.1,.14,.05,'#e8613f'],[18.3,0,12,.22,.34,.22,'#f4a53a'],[17.4,0,14.6,.22,.34,.22,'#f4a53a']);
  /* home lot: mini house, picket fence, mailbox */
  const hm=G.home;hm.push([4.5,0,13.3,3,2.2,2.4,'#f2d18b'],[4.5,2.2,13.3,3.5,.3,2.9,'#c8553d'],[4.5,2.5,13.3,2.7,.3,2.1,'#d2644a'],[4.5,2.8,13.3,1.7,.3,1.3,'#c8553d'],[5.4,2.6,13.6,.3,.7,.3,'#b5715a'],[4.5,0,14.53,.65,1.2,.05,'#c8553d'],[6.9,0,11.5,.08,.8,.08,'#8d6240'],[6.9,.8,11.5,.3,.25,.4,'#4b8fd6']);
  gl.push([3.6,.8,14.52,.55,.55,.04,'#bfe3f5'],[5.4,.8,14.52,.55,.55,.04,'#bfe3f5'],[6.03,.8,13.3,.04,.55,.55,'#bfe3f5']);
  const F='#fffaf0';for(let x=1.5;x<=7.5;x+=.5){if(x<4.6||x>5.4)hm.push([x,0,11,.1,.55,.08,F]);hm.push([x,0,16,.1,.55,.08,F])}for(let z=11;z<=16;z+=.5)hm.push([1.5,0,z,.08,.55,.1,F],[7.5,0,z,.08,.55,.1,F]);
  hm.push([4.5,.35,11,3,.07,.05,F],[4.5,.35,16,6,.07,.05,F]);[[2.5,15.2,'#e8613f'],[6.6,15.1,'#f4c542'],[2.3,12.1,'#f29bb4']].forEach(([x,z,c])=>hm.push([x,0,z,.3,.22,.3,'#5aa64f'],[x,.22,z,.2,.12,.2,c]));
  /* neighbour and extras */
  const d=G.deco;d.push([-1.6,-.1,13.5,3.2,2.1,3,'#cfeee8'],[-1.6,2,13.5,3.7,.3,3.5,'#4b8fd6'],[-1.6,2.3,13.5,2.6,.3,2.4,'#3f7bc0'],[22.8,-.1,5,3,2.2,3,'#f0c9a8'],[22.8,2.1,5,3.5,.3,3.5,'#a35a46']);
  [[-2,3,1.2],[-2.5,6,1],[22,10,1.1],[22.4,15.5,1],[-1.5,16.5,.9],[20.8,-1.5,1],[10,-3,1.3],[-5,5,1.3],[26,12,1.2]].forEach(t=>tree(d,...t));
  [[3,10.3],[14.5,10.3],[18.5,10.3],[2.5,7.7],[15,7.7],[10.8,13.5]].forEach(([x,z])=>{d.push([x,0,z,.1,2,.1,'#3a3d45'],[x,1.95,z,.5,.06,.1,'#3a3d45']);gl.push([x,1.75,z,.26,.2,.26,'#ffe9a8']);PL.push([x,.03,z,2.6,.02,2.6,'#ffd98a'],[x,.04,z,1.5,.02,1.5,'#ffe9a8'])});
  [[3.2,10.0,'#e8613f',0],[15.6,8.0,'#3fae9b',1],[1.2,8.0,'#f4c542',0]].forEach(([x,z,c,w])=>{const q=[x,0.1,z];d.push([x,.12,z,1.5,.38,.72,c],[x-.1,.5,z,.8,.3,.62,c],[x-.1,.52,z,.78,.22,.64,'#bfe3f5'],[x-.5,.02,z+.3,.3,.26,.12,'#2b2d33'],[x+.5,.02,z+.3,.3,.26,.12,'#2b2d33'],[x-.5,.02,z-.3,.3,.26,.12,'#2b2d33'],[x+.5,.02,z-.3,.3,.26,.12,'#2b2d33'])});
  [[7.4,10.8,0],[11.5,7.2,1]].forEach(([x,z,k])=>{d.push([x,1.9,z,1.6,.1,.8,'#4b8fd6'],[x-.7,0,z-.3,.07,1.9,.07,'#6f6b73'],[x+.7,0,z-.3,.07,1.9,.07,'#6f6b73'],[x,.45,z-.2,1.2,.07,.35,'#b9875a'],[x,.5,z-.35,1.2,.4,.05,'#bfe3f5'],[x+(k?-1.1:1.1),0,z+.2,.07,1.7,.07,'#4b8fd6'],[x+(k?-1.1:1.1),1.5,z+.2,.4,.3,.05,'#fffaf0'])});
  for(const k in G){const m=mesh(G[k]);if(k==='ground'||k==='deco'){if(k==='ground')m.castShadow=false;sc.add(m);continue}const gp=new T.Group();gp.userData.place=k;gp.add(m);sc.add(gp);TW.hit.push(gp)}
  const gm=new T.Mesh(vox(gl),TW.glow);sc.add(gm);const pm=new T.Mesh(vox(PL),TW.pool);pm.renderOrder=2;sc.add(pm);
  TW.stalls=mesh(ST);TW.stalls.visible=false;sc.add(TW.stalls);
  const bs=new T.Group();bs.add(mesh([[0,.25,0,3.2,1.1,1.2,'#4b8fd6'],[0,.7,0,3.22,.18,1.22,'#fffaf0'],[0,.85,0,3.0,.5,1.24,'#bfe3f5'],[0,1.35,0,3.2,.08,1.2,'#2f6fb0'],[-1.2,0,.5,.5,.4,.14,'#2b2d33'],[1.2,0,.5,.5,.4,.14,'#2b2d33'],[-1.2,0,-.5,.5,.4,.14,'#2b2d33'],[1.2,0,-.5,.5,.4,.14,'#2b2d33'],[1.62,.35,.3,.04,.14,.2,'#fffaf0'],[1.62,.35,-.3,.04,.14,.2,'#fffaf0']]));bs.visible=false;sc.add(bs);TW.bus=bs;
  twPins()}
function twPins(){const f=$('tfx');f.innerHTML='';TW.pins={};for(const k in PLACES){const P=PLACES[k],b=document.createElement('button');b.className='tpin';b.dataset.p=k;b.setAttribute('aria-label',P.n);b.innerHTML=`<span aria-hidden="true">${P.ic}</span>${P.open?'<i></i>':''}<span class="tn">${twEsc(P.n)}</span>`;b.onclick=()=>{sfx.click();twOpenCard(k)};f.appendChild(b);TW.pins[k]=b}}
function twList(){const l=$('tList');const show=TW.v==='town'&&!TW.card&&$('panel').hidden&&$('tRes').hidden&&$('recap').hidden;l.hidden=!show;if(!show)return;
  const h=['shop','park','cafe','office'].map(k=>{const P=PLACES[k],o=twOpen(k);return`<button data-p="${k}"${o?'':' class="shut"'}><em>${P.ic}</em>${twEsc(P.n)}<small>${o?'open':'closed'}</small></button>`}).join('');if(h!==TW.lastList){TW.lastList=h;l.innerHTML=h}}
$('tList').onclick=e=>{const b=e.target.closest('button');if(b){sfx.click();twOpenCard(b.dataset.p)}};
/* ---------- view switching ---------- */
/* the smallest camera distance at which every pin sits inside the stage and clear of the HUD buttons */
function twFitCam(){const w=stage.clientWidth,h=stage.clientHeight,wide=w>=760,az=PI/4,el=.92,keep=cam.position.clone(),kq=cam.quaternion.clone(),rx=Math.cos(az),rz=-Math.sin(az);let best=null;cam.clearViewOffset();
  const okAt=(d,tx,tz)=>{cam.position.set(tx+Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d,tz+Math.cos(az)*Math.cos(el)*d);cam.lookAt(tx,.6,tz);cam.updateMatrixWorld();
    for(const k in PLACES){const P=PLACES[k],[x,y]=scr(P.pin[0],TWPY[k],P.pin[1]);if(x<28||x>w-28||y<(wide?104:60)||y>h-(wide?90:84)||(x>w-74&&y<340)||(x<240&&y<(wide?340:170))||(wide&&x<200&&y<420))return 0}return 1};
  search:for(let d=24;d<=95;d++)for(const sf of[0,1,2,3,4,-1])for(const sr of[0,1,2,3,4,5,6,-1,-2]){const tx=10+rx*sr-Math.sin(az)*sf,tz=8.5+rz*sr-Math.cos(az)*sf;if(okAt(d,tx,tz)){best={az,d,tx,tz};break search}}
  cam.position.copy(keep);cam.quaternion.copy(kq);cam.updateMatrixWorld();return best||{az,d:95,tx:10,tz:8.5}}
function twView(v){if(v===TW.v)return;const b=$('townB');
  if(v==='town'){closeMenu();recapHide();$('tip').hidden=true;if(B.on)closeBuild();if(!TW.built)twBuild();
    TW.cam={taz:camS.taz,tel:camS.tel,tdist:camS.tdist,ttx:camS.ttx,ttz:camS.ttz,user:camS.user};
    const fc=twFitCam();camS.taz=camS.az=fc.az;camS.tel=camS.el=.92;camS.ttx=camS.tx=fc.tx;camS.ttz=camS.tz=fc.tz;camS.tdist=fc.d;camS.dist=calm?camS.tdist:camS.tdist*1.3;camS.user=0;
    viewSc=TW.scene;stage.classList.add('town');TW.v='town';if(!S.town.seen)toast('👆','Tap a place to see what\'s on. Walk for free, or take the bus for 2 coins.');S.town.seen=1;b.classList.remove('hint');
    b.setAttribute('aria-label','Back to the house');b.setAttribute('aria-pressed','true');$('townI').innerHTML='<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>';
    $('tfx').hidden=false;twList();
    if(!calm){const f=$('tFade');f.style.transition='none';f.style.opacity=1;f.hidden=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity .25s';f.style.opacity=0;setTimeout(()=>{f.hidden=true},300)}))}
    twFrame(0);layoutOffset()}
  else{const c=TW.cam;if(c){camS.taz=camS.az=c.taz;camS.tel=camS.el=c.tel;camS.tdist=camS.dist=c.tdist;camS.ttx=camS.tx=c.ttx;camS.ttz=camS.tz=c.ttz;camS.user=c.user}
    viewSc=null;stage.classList.remove('town');TW.v='house';TW.card=null;TW.ov=null;TW.html='';$('tCard').hidden=true;$('tfx').hidden=true;$('tList').hidden=true;$('tFade').hidden=true;
    b.setAttribute('aria-label','Go to town');b.setAttribute('aria-pressed','false');$('townI').innerHTML='<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>';layoutOffset()}}
$('townB').onclick=()=>{au();sfx.click();twView(TW.v==='town'?'house':'town')};
function twTap(sx,sy){ndc(sx,sy);const h=ray.intersectObjects(TW.hit,true)[0];if(h){let g=h.object;while(g&&!g.userData.place)g=g.parent;if(g){twOpenCard(g.userData.place);return}}if(TW.card){twClose();sfx.click()}}
const TWC={shop:[12.7,12.1],park:[4,3.7],cafe:[12.6,4.5],office:[17.2,3.3],lot:[17,13]};
function twFocus(p){if(!TW.ov)TW.ov={tx:camS.ttx,tz:camS.ttz,d:camS.tdist};const c=TWC[p];if(!c)return;camS.ttx=c[0];camS.ttz=c[1];camS.tdist=Math.max(26,TW.ov.d*(stage.clientWidth>=760?.72:.6))}
function twUnfocus(){if(TW.ov){camS.ttx=TW.ov.tx;camS.ttz=TW.ov.tz;camS.tdist=TW.ov.d;TW.ov=null}}
function twClose(){TW.card=null;TW.html='';$('tCard').hidden=true;twUnfocus();twList();layoutOffset()}
{const f=tap;tap=function(sx,sy,m){if(TW.v==='town'){au();twTap(sx,sy);return}f(sx,sy,m)}}
{const f=openBuild;openBuild=function(){if(TW.v==='town')twView('house');f()}}
{const f=tipPos;tipPos=function(){if(TW.v==='town'){$('tip').hidden=true;return}f()}}
{const f=layoutOffset;layoutOffset=function(){if(TW.v==='town'){const w=stage.clientWidth,c=$('tCard');camS.toffX=camS.toffY=0;if(!c.hidden){if(w>=760)camS.toffX=-(c.offsetWidth+20)/2;else camS.toffY=(c.offsetHeight-98)/2}return}f()}}
{const f=focusOn;focusOn=function(x,z){if(TW.v==='town')return;f(x,z)}}
{const f=recapTry;recapTry=function(){if(!$('tCard').hidden||!$('tRes').hidden)return;f()}}
{const f=selectRes;selectRes=function(r){if(r&&TW.card)twClose();f(r)}}
{const f=update;update=function(dt){f(dt);twFrame(dt)}}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;if(!$('intro').hidden||!$('dlg').hidden||!playing)return;const k=e.key.toLowerCase();
  if(k==='t')twView(TW.v==='town'?'house':'town');else if(k==='escape'&&TW.v==='town'&&TW.card)twClose()});
/* ---------- place cards ---------- */
function twAwayWord(r){return r.trip&&r.trip.a==='work'?'at work':'out'}
function twDefaults(p){const P=PLACES[p],home=res.filter(r=>!r.away),w=sel&&!sel.away?sel:home[0];TW.st={who:w?[w.id]:[],act:null,via:null};
  for(const k of P.acts)if(!twActWhy(k,TW.st)){TW.st.act=k;break}if(!TW.st.act)TW.st.act=P.acts[0]||null}
function twActWhy(k,st){if(TWLIVE.size&&!TWLIVE.has(k))return'Coming soon';const a=TACT[k];if(a.ok){const ids=st.who.length?st.who:[0];for(const id of ids){const w=a.ok(res.find(r=>r.id===id));if(w)return w}}return''}
function twPlan(p,st){const a=TACT[st.act],n=Math.max(1,st.who.length),ready=S.min+4,wl=twLegs(p,'walk',ready),bl=twLegs(p,'bus',ready);let via=st.via;
  if(!via)via=bl.via==='bus'&&bl.arr<wl.arr&&S.money>=BUS.fare*2*n?'bus':'walk';
  const L=via==='bus'?bl:wl,dur=a?a.dur:0,doneAt=L.arr+dur,Bk=twBack(p,L.via,doneAt);
  const cost=a?(a.grocFree&&S.groc>0?0:a.whole?a.cost:a.cost*n):0,fares=(L.via==='bus'?BUS.fare*n:0)+(Bk.via==='bus'?BUS.fare*n:0);
  return{via:L.via,L,Bk,wl,bl,doneAt,cost,fares,total:cost+fares,end:Bk.arr,n}}
function twWhy(p,st){const home=res.filter(r=>!r.away),P=PLACES[p],a=TACT[st.act];if(!home.length)return'Everyone is out right now';
  const h=hourOf(S.min);if(h>=20)return'Too late to head out. Try tomorrow.';if(h<6)return'Too early. Everyone is still asleep.';
  if(!st.who.length)return'Pick who is going';if(!a)return'Pick something to do';
  const w=twActWhy(st.act,st);if(w)return w;
  const pl=twPlan(p,st);if(!twOpenAt(p,pl.L.arr)){const hh=pl.L.arr%1440/60;return hh<P.open[0]&&P.days.includes(dayOf(pl.L.arr)%7)?`Opens at ${twH(P.open[0])}`:'Closed by the time they get there'}
  if(!twOpenAt(p,pl.doneAt-1))return'Closed by the time they get there';if(pl.total>S.money)return`Needs ${pl.total} coins`;return''}
function twCardHTML(p){const P=PLACES[p],st=TW.st,home=res.filter(r=>!r.away);st.who=st.who.filter(id=>home.some(r=>r.id===id));if(!st.who.length&&home.length&&P.acts.length)st.who=[(sel&&!sel.away?sel:home[0]).id];
  let h=`<div class="tbody"><div class="tph"><span class="te" aria-hidden="true">${P.ic}</span><div><b>${twEsc(P.n)}</b><small>${twSub(p)}</small></div><button class="x" data-a="close" aria-label="Close">✕</button></div><p class="tbl${P.acts.length?' tb2':''}">${twEsc(P.blurb)}</p>`;
  const ev=twEvent(p);if(ev)h+=`<div class="tban">${ev.ic} ${ev.n} until ${twH(ev.to)}</div>`;
  const staff=res.filter(r=>twWorkP(r)===p);
  if(P.kind==='work'||p==='cafe'){if(staff.length){h+='<div class="tsec">Who works here</div><div class="tstaff">'+staff.map(r=>{const T2=TRACKS[r.job.tr];return`<div>${T2.ic} ${twEsc(r.name)}${p==='cafe'?' works here':''}<small>${T2.n} · ${T2.lv[r.job.lvl][0]}</small></div>`}).join('')+'</div>'}
    const wl=(S.town.pl[p]||{}).wl||(p==='office'?S.town.pl.office.last:'');if(P.kind==='work'||wl&&staff.length){h+='<div class="tbl">'+(P.kind==='work'?'🚗 The carpool leaves home at 8:40':'')+(wl?(P.kind==='work'?'<br>':'')+`Last shift: ${twEsc(wl)}`:'')+'</div>'}}
  if(p==='lot')h+='<p class="tbl">Who knows what could open here one day.</p>';
  if(!P.acts.length){return h+'</div>'}
  h+=`<div class="tsec">Who's going</div><div class="twho">`+res.map(r=>{const aw=r.away,on=st.who.includes(r.id);return`<button data-a="who" data-id="${r.id}" aria-pressed="${on}" class="${on?'on':''}"${aw?' disabled':''}>${twEsc(r.name)}${aw?' · '+twAwayWord(r):on?' ✓':''}</button>`}).join('')+'</div>';
  h+='<div class="tsec">What to do</div>'+P.acts.map(k=>{const a=TACT[k],w=twActWhy(k,st),on=st.act===k,c=a.grocFree&&S.groc>0?'1 grocery':a.cost?a.cost+' coins':'free';return`<button class="mi${on?' on':''}" data-a="act" data-k="${k}"${w?' disabled':''} aria-pressed="${on}"><em>${a.ic}</em><span>${a.n}</span><small>${w||`${c} · ${a.dur} min`}</small></button>`}).join('');
  const pl=st.act?twPlan(p,st):null;
  h+='</div><div class="tfoot">';
  if(pl){const bus=pl.bl.via==='bus';h+=`<div class="tgo"><button data-a="via" data-v="walk" class="${pl.via==='walk'?'on':''}">🚶 Walk · ${P.walk} min<small>free</small></button><button data-a="via" data-v="bus" class="${pl.via==='bus'?'on':''}"${bus?'':' disabled'}>🚌 Bus · ${P.ride} min<small>${bus?BUS.fare+' coins · next '+twT(pl.bl.dep):'no more buses today'}</small></button></div>`}
  const why=twWhy(p,st),names=st.who.map(id=>res.find(r=>r.id===id).name).map(twEsc).join(' and ');
  if(pl)h+=`<p class="tback">Back by about ${twT(pl.end)} · total ${pl.total} coins</p>`;
  const lab=!TWLIVE.size?'Trips open soon':why||`Send ${names}`;
  h+=`<button class="done tsend" data-a="send"${!TWLIVE.size||why?' disabled':''}>${lab}</button></div>`;return h}
function twRender(force){const c=$('tCard');if(!TW.card){c.hidden=true;return}const html=twCardHTML(TW.card);if(!force&&html===TW.html&&!c.hidden)return;
  const ob=c.querySelector('.tbody'),sc=ob?ob.scrollTop:0,ae=document.activeElement,key=e=>e.dataset.a+(e.dataset.k||e.dataset.id||e.dataset.v||''),fk=ae&&c.contains(ae)&&ae.dataset.a?key(ae):null;
  TW.html=html;c.innerHTML=html;c.hidden=false;const nb=c.querySelector('.tbody');if(nb)nb.scrollTop=sc;if(fk){const t=[...c.querySelectorAll('[data-a]')].find(x=>key(x)===fk);if(t)t.focus({preventScroll:true})}}
function twOpenCard(p){const P=PLACES[p];if(P.kind==='home'){twView('house');return}selectRes(null);recapHide();$('tRes').hidden=true;TW.card=p;twDefaults(p);twRender(true);twFocus(p);twList();layoutOffset();sfx.pop()}
$('tCard').onclick=e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,st=TW.st;sfx.click();
  if(a==='close'){twClose();return}
  if(a==='who'){const id=+b.dataset.id,i=st.who.indexOf(id);if(i>=0){if(st.who.length>1)st.who.splice(i,1)}else{st.who.push(id);if(st.who.length>2)st.who.shift()}}
  else if(a==='act')st.act=b.dataset.k;else if(a==='via')st.via=b.dataset.v;else if(a==='send'){twSend(st.who.slice(),TW.card,st.act,twPlan(TW.card,st).via);return}
  twRender(true)};
/* ---------- per frame ---------- */
function twBusPos(m){m=m%1440;for(const[off,east]of[[BUS.outOff,1],[BUS.backOff,0]]){const f=BUS.first+off,l=BUS.last+off;for(let d=f;d<=l;d+=BUS.every){const q=m-d;if(q<-4||q>5)continue;
    const sx=east?7.4:11.4;let x;if(q<-1)x=-6+(q+4)/3*(sx+6);else if(q<=0)x=sx;else x=sx+q/5*(east?18.6:-17.4);return east?{x,z:8.6,r:0}:{x:q<-1?26+(q+4)/3*(sx-26):x,z:9.4,r:PI}}}return null}
function twFrame(dt){if(TW.v!=='town')return;cam.updateMatrixWorld();
  TW.hemi.color.copy(hemi.color);TW.hemi.groundColor.copy(hemi.groundColor);TW.hemi.intensity=Math.max(hemi.intensity,.62);TW.sun.color.copy(sun.color);TW.sun.intensity=Math.max(sun.intensity,.4);TW.pool.opacity=nightK*.55;TW.sun.position.copy(sun.position);TW.glow.color.setScalar(.35+nightK*.65);
  const bp=twBusPos(S.min);TW.bus.visible=!!bp;if(bp){TW.bus.position.set(bp.x,0,bp.z);TW.bus.rotation.y=bp.r}
  TW.stalls.visible=!!twEvent('park');
  const t=performance.now()/1000;let i=0;for(const k in PLACES){const P=PLACES[k],b=TW.pins[k],[x,y,v]=scr(P.pin[0],TWPY[k],P.pin[1]);b.style.display=v?'':'none';b.style.transform=`translate(${x}px,${y+(calm?0:Math.sin(t*2+i)*3)}px) translate(-50%,-100%)`;i++}
  twMarkers(dt);
  TW.cardT+=dt;if(TW.cardT>.5){TW.cardT=0;twRefresh()}}
function twRefresh(){for(const k in PLACES){const P=PLACES[k],b=TW.pins[k];if(!P.open)continue;const o=twOpen(k),d=b.querySelector('i');d.classList.toggle('on',o);const lab=P.n+', '+(o?'open until '+twH(P.open[1]):'closed');if(b.getAttribute('aria-label')!==lab)b.setAttribute('aria-label',lab)}
  if(TW.card)twRender(false);twList()}

/* ---------- trips: the engine ---------- */
Object.assign(A,{trip:{n:'Head into town',i:'🚶',dur:0,an:'walk'},gift:{n:'Give a gift',i:'🎁',g:{social:.6},dur:8,an:'talk'}});
Object.assign(ML,{parkjog:['Fresh-air jog',7,300],picnic:['Picnic in the park',8,300],coffee:['Café treat',6,240],newpal:['Made a new acquaintance',6,360],outing:['Day out together',6,300],gift:['A little gift',8,360],market:['Market finds',6,240]});
const TWAW={hunger:.8,energy:.8,bladder:.5,hygiene:.6,fun:.5,social:.5};
const TWROUTE={shop:[[5,10.7],[8.2,10.7],[10.8,10.7],[12.6,10.7]],park:[[5,10.7],[5,7.6]],cafe:[[5,10.7],[8.2,10.7],[8.2,7.6],[12.6,7.6]],office:[[5,10.7],[8.2,10.7],[8.2,7.6],[17,7.6]]};
const twRoute=p=>TWROUTE[p]||TWROUTE.park;
const twGrp=r=>{const t=r.trip;return t&&t.g?res.filter(q=>q.trip&&q.trip.g===t.g&&q.trip.a!=='work'):[r]};
const twNames=a=>{const n=a.map(r=>r.name);return n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0]};
function twWhere(r){const t=r.trip;if(!t)return'at home';const P=PLACES[t.p]||{n:'town'};
  if(t.a==='work')return`at ${wpName(r)} until 3 pm`;
  if(t.ph==='wait')return t.via==='bus'?'waiting for the bus':'waiting at the gate';
  if(t.ph==='go')return`on the way to the ${P.n} · there by ${twT(t.t)}`;
  if(t.ph==='at')return`at the ${P.n} until ${twT(t.t)}`;
  return`on the way home · back by ${twT(t.t)}`}
{const f=order;order=function(r,a,o,x){if(r.away&&r.trip&&r.trip.a!=='work'){toast(PLACES[r.trip.p]?PLACES[r.trip.p].ic:'🚶',`${r.name} is ${twWhere(r)}.`);return}f(r,a,o,x)}}
{const f=plan;plan=function(r,a,o,x){if(a==='trip')return[{tile:[7,16],an:'idle',dur:0,trip:o}];if(a==='gift')return[{who:o,an:'talk',dur:8,g:A.gift.g}];return f(r,a,o,x)}}
{const f=score;score=function(r,a,o,extra){if(a==='trip'||a==='gift')return-1;return f(r,a,o,extra)}}
{const f=busyFor;busyFor=function(p){return f(p)||!!(p.task&&(p.task.a==='trip'||p.task.a==='gift'))}}
let twGrocFree=0;
{const sp=spend;spend=function(n,r){return sp(twGrocFree&&n===8?0:n,r)}}
{const f=finishStage;finishStage=function(r){const t=r.task,st=t&&t.st[t.si];
  if(t&&t.a==='cook'&&t.si===0&&!(S.veg>0)&&!t.veg&&S.groc>0&&!t.groc){S.groc--;t.groc=1}
  twGrocFree=t&&t.a==='cook'&&t.si===0&&t.groc?1:0;f(r);twGrocFree=0;
  if(t&&st&&st.trip&&t.a==='trip')twLeave(r,st.trip);
  if(t&&t.a==='gift'&&st&&st.who&&S.gifts>0){const w=st.who;S.gifts--;
   if(isR(w)){relAdd(r,w,8,2);addML(w,'gift');addML(r,'gift');floatAt(r,'🎁','good')}
   else if(w===visitor){const nm=w.name;S.fr[nm]=Math.min(100,(S.fr[nm]||0)+15);addML(r,'gift');floatAt(r,'🎁','good')}
   dlEv(`🎁 ${r.name} gave ${w.name} a gift`);dirtyPanel=1}}}
{const f=openMenu;openMenu=function(target,sx,sy){f(target,sx,sy);const m=$('menu');if(!m.hidden&&target&&target.k==='fridge'&&S.groc>0){const n=document.createElement('div');n.className='mnote';n.textContent=`🧺 ${S.groc} meals from the shop. Cooking uses them first.`;m.appendChild(n)}if(m.hidden||S.gifts<1||!target||(!(target.lk&&isR(target)&&!target.away)&&target!==visitor)||!orderWho||orderWho===target)return;
  const b=document.createElement('button');b.className='mi';b.innerHTML='<em>🎁</em><span>Give a gift</span><small>'+S.gifts+' left</small>';
  b.onclick=()=>{const r=orderWho;order(r,'gift',target);closeMenu();if(sel!==r)selectRes(r);else dirtyPanel=1};const n=m.querySelector('.mnote');n?m.insertBefore(b,n):m.appendChild(b);
  const W0=stage.clientWidth,H0=stage.clientHeight;m.style.top=clamp(parseFloat(m.style.top),8,H0-m.offsetHeight-80)+'px'}}
WP.push(['town','Go into town','🏙️',()=>true,['chatty','sporty']]);
Object.assign(WMAP,{jog:'workout',coffee:'chat',stranger:'chat',meet:'guest',gift:'buy',groc:'buy'});
GOALS.push(['town','Visit a place in town',50],['explore','Visit the shop, the park and the café',100]);
{const f=renderPanel;renderPanel=function(){f();if(!sel)return;const h=[];if(S.groc>0)h.push(`<span>🧺 Groceries <b>${S.groc} meals</b></span>`);if(S.gifts>0)h.push(`<span>🎁 Gifts <b>${S.gifts}</b></span>`);
  const pp=Object.values(S.town.ppl).sort((a,b)=>b.f-a.f).slice(0,2);if(pp.length)h.push(`<span>Town pals <b>${pp.map(p=>p.n+' '+p.f).join(', ')}</b></span>`);if(h.length)$('pJob').insertAdjacentHTML('beforeend',h.join(''))}}
{const f=renderGoals;renderGoals=function(){f();if(S.groc>0){const li=document.createElement('li');li.innerHTML=`<span>🧺 Groceries in the fridge: ${S.groc}</span>`;$('gList').appendChild(li)}}}
function twSend(ids,p,a,via){const why=twWhy(p,{who:ids,act:a,via});if(why){toast('🤔',why);return false}
  const rs=ids.map(id=>res.find(r=>r.id===id)).filter(Boolean),g=rs.length>1?S.town.pn++:0;
  for(const r of rs)order(r,'trip',{g,p,a,via,n:rs.length},null);
  toast(via==='bus'?'🚌':'🚶',`${twNames(rs)} ${rs.length>1?'are':'is'} heading to the ${PLACES[p].n}.`);twClose();return true}
function twLeave(r,q){leaveLot(r);r.trip={g:q.g,p:q.p,a:q.a,via:q.via,ph:'wait',t:S.min,t0:S.min,s:S.min,n:q.n,paid:0};
  if(q.auto){const u=S.town.auto,d=dayOf(S.min);if(u.d!==d){u.d=d;u.n=0;u.ids=[]}u.n++;u.ids.push(r.id);toast('🚶',`${r.name} fancied a trip to the ${PLACES[q.p].n}.`)}renderFaces()}
function twGoBack(r,why){const t=r.trip;if(!t||t.a==='work')return;
  if(t.ph==='wait'){twHome(r);return}
  const was=t.ph,d=S.min-t.s;t.ph='back';t.s=S.min;t.bf=0;t.bd=0;
  if(was==='go'){t.via='walk';t.t=S.min+d}
  else{const L=twBack(t.p,t.via,S.min);t.via=L.via;t.t=L.arr;t.bd=L.via==='bus'?L.dep:0}
  renderFaces();if(r===sel)dirtyPanel=1}
function twHome(r){const t=r.trip,ms=twGrp(r).filter(q=>q===r||(q.trip.ph==='back'&&S.min>=q.trip.t));
  if(!t.hn){ms.forEach(q=>q.trip.hn=1);toast('🏠',`${twNames(ms)} ${ms.length>1?'are':'is'} home.`)}
  backLot(r);r.think=.5;r.n.bladder=Math.max(r.n.bladder,40);renderFaces();dirtyPanel=1}
function twHomeNow(r){const t=r.trip;if(!t||t.a==='work')return;if(t.ph==='wait'||t.ph==='go'||t.ph==='at')twGoBack(r,'early')}
awayTick=function(r,dg){const t=r.trip;if(!t||t.a==='work')return;const h=hourOf(S.min);
  for(const[k]of NEEDS){let d=DECAY[k]*TWAW[k];if(k==='energy'&&r.tr.includes('owl')&&nightAt(h))d*=.7;if(k==='social'&&r.tr.includes('chatty'))d*=1.3;const o=r.n[k];let v=clamp(o-d*dg,0,100);if(k==='hunger'||k==='energy'||k==='bladder')v=Math.max(v,Math.min(o,10));r.n[k]=v}
  r.mood=moodOf(r);
  if(isWork(S.min)&&h>=8.55&&h<9.2&&r.job&&r.wentDay!==dayOf(S.min)&&t.ph!=='back'){const P=PLACES[t.p];r.wentDay=dayOf(S.min);r.trip={g:0,p:twWorkP(r),a:'work',via:'car',ph:'at',t:dayOf(S.min)*1440+900,t0:S.min,n:1,paid:0};toast('💼',`${r.name} went straight to work from the ${P.n}.`);renderFaces();dirtyPanel=1;return}
  if((h>=21||h<6)&&(t.ph==='wait'||t.ph==='go'||t.ph==='at')){twGoBack(r,'late');return}
  if(t.ph==='wait'){const grp=twGrp(r);let dep=t.t0;if(t.via==='bus'){const nb=twNextBus(t.t0,BUS.outOff);if(nb==null)t.via='walk';else dep=nb}
    if(S.min<dep)return;const t0=Math.min(...grp.map(q=>q.trip.t0)),ready=grp.some(q=>q.trip.ph!=='wait')||grp.length>=t.n;if(t.g&&!ready&&S.min<t0+30)return;
    const P=PLACES[t.p];if(t.via==='bus'){spend(BUS.fare,r);t.paid+=BUS.fare}t.ph='go';t.s=S.min;t.t=S.min+(t.via==='bus'?P.ride:P.walk);renderFaces();if(r===sel)dirtyPanel=1;return}
  if(t.ph==='go'){if(S.min<t.t)return;const P=PLACES[t.p],a=TACT[t.a],grp=twGrp(r);
    if(!t.ann){grp.forEach(q=>q.trip.ann=1);toast(P.ic,`${twNames(grp)} arrived at the ${P.n}.`);sfx.pop()}
    if(a.whole){if(!grp.some(q=>q.trip.pw)){grp.forEach(q=>q.trip.pw=1);spend(a.cost,r);t.paid+=a.cost}}else if(a.grocFree&&S.groc>0){S.groc--;t.gf=1}else if(a.cost){spend(a.cost,r);t.paid+=a.cost}
    t.ph='at';t.s=S.min;t.t=S.min+a.dur;t.gn={};t.sk0=a.sk?skLvl(r.sk[a.sk[0]]):0;renderFaces();if(r===sel)dirtyPanel=1;return}
  if(t.ph==='at'){const a=TACT[t.a];
    for(const k in a.g){let g=a.g[k];if(g>0&&k==='social'&&r.tr.includes('chatty'))g*=1.3;const o=r.n[k];r.n[k]=clamp(o+g*dg,0,100);if(g>0)t.gn[k]=(t.gn[k]||0)+r.n[k]-o}
    if(twGrp(r).filter(q=>q.trip.ph==='at').length>1){const o=r.n.social;r.n.social=clamp(o+.3*dg,0,100);t.gn.social=(t.gn.social||0)+r.n.social-o}
    if(a.sk)gainSk(r,a.sk[0],a.sk[1]*dg/60);
    if(S.min>=t.t){if(!t.rs)twResolve(twGrp(r).filter(q=>q.trip.ph==='at'));if(r.trip&&r.trip.ph==='at')twGoBack(r,'done')}return}
  if(t.ph==='back'){if(t.via==='bus'&&t.bd&&!t.bf&&S.min>=t.bd){t.bf=1;spend(BUS.fare,r);t.paid+=BUS.fare}if(S.min>=t.t)twHome(r)}}
const TWSK={fit:'Fitness',charm:'Charm'};
const TWNAMES=['Juno','Wren','Otis','Pearl','Milo','Hazel','Basil','Nia','Ezra','Cleo','Fig','Rue','Tove','Sol','Moss','Lark','Dara','Bram'];
function twNewPal(r,lines){const used=Object.values(S.town.ppl).map(p=>p.n),nm=TWNAMES.filter(n=>!used.includes(n)),n=(nm.length?pick(nm):pick(TWNAMES)+' Jr');
  const lk={skin:pick(SKINS),hair:pick(HAIRS),style:Math.floor(Math.random()*4),shirt:pick(SHIRTS),pants:pick(PANTS)};
  const ks=Object.keys(S.town.ppl);if(ks.length>=12){const lo=ks.sort((a,b)=>S.town.ppl[a].f-S.town.ppl[b].f)[0];delete S.town.ppl[lo]}
  S.town.ppl['p'+S.town.pn++]={n,lk,f:10+skLvl(r.sk.charm||0)*2,met:dayOf(S.min),at:'cafe'};addML(r,'newpal');lines.push(`💬 ${r.name} met ${n}, a new acquaintance`);dlEv(`💬 ${r.name} met ${n} at the café`)}
const TWRES={
 groc:(L,lines)=>{S.groc=Math.min(12,S.groc+6);lines.push(`🧺 ${S.groc} meals in the fridge`)},
 gift:(L,lines)=>{S.gifts=Math.min(3,S.gifts+1);lines.push(`🎁 ${S.gifts} gift${S.gifts>1?'s':''} in the drawer`)},
 jog:L=>L.forEach(q=>addML(q,'parkjog')),
 picnic:L=>L.forEach(q=>addML(q,'picnic')),
 market:(L,lines)=>{S.veg=Math.min(9,S.veg+3);L.forEach(q=>addML(q,'market'));lines.push(`🍎 ${S.veg} veg in the fridge`)},
 coffee:L=>L.forEach(q=>addML(q,'coffee')),
 meet:(L,lines)=>{const nm=Object.keys(S.fr).concat(VISN.map(v=>v[0])).filter((n,i,a)=>a.indexOf(n)===i).sort((a,b)=>(S.fr[a]||0)-(S.fr[b]||0)||Math.random()-.5)[0];
  for(const q of L){S.fr[nm]=Math.min(100,(S.fr[nm]||0)+10+skLvl(q.sk.charm||0)*2);addML(q,'guest')}lines.push(`👋 Friendship with ${nm}: ${S.fr[nm]}`)},
 stranger:(L,lines)=>{for(const q of L){const known=Object.values(S.town.ppl).filter(p=>p.at==='cafe');
  if(!known.length||Math.random()<.6)twNewPal(q,lines);else{const p=pick(known);p.f=Math.min(100,p.f+8);addML(q,'newpal');lines.push(`💬 ${q.name} chatted with ${p.n} again (${p.f})`)}}}};
function twResolve(L){const t0=L[0].trip,P=PLACES[t0.p],a=TACT[t0.a],lines=[],nm=twNames(L);L.forEach(q=>q.trip.rs=1);
  lines.push(`${nm} ${a.v}.`);const gn=t0.gn||{},parts=NEEDS.filter(([k])=>(gn[k]||0)>=5).map(([k,l,ic])=>`${ic} ${l} +${Math.round(gn[k])}`);if(parts.length)lines.push(parts.join(' · '));
  const spent=L.reduce((n,q)=>n+(q.trip.paid||0),0);if(spent>0)lines.push(`💰 Spent ${spent} coins`);
  if(TWRES[t0.a])TWRES[t0.a](L,lines);
  if(a.sk)for(const q of L){const lv=skLvl(q.sk[a.sk[0]]);lines.push(lv>q.trip.sk0?`📈 ${q.name}: ${TWSK[a.sk[0]]} level ${lv}!`:`📈 ${q.name}: ${TWSK[a.sk[0]]} practice`)}
  if(L.length>1){relAdd(L[0],L[1],3,0);L.forEach(q=>addML(q,'outing'))}
  const pl=S.town.pl[t0.p];pl.v++;pl.last=lines[0];S.town.log.push({d:dayOf(S.min),p:t0.p,t:lines[0]});if(S.town.log.length>6)S.town.log.shift();dlAdd('trips',1);dlEv(`${a.ic} ${nm} ${a.v} at the ${P.n}`);
  L.forEach(q=>{wantDone(q,'town');if(WMAP[t0.a])wantDone(q,WMAP[t0.a])});goal('town');if(['shop','park','cafe'].every(k=>S.town.pl[k].v>0))goal('explore');
  twShowRes(`${P.ic} ${P.n}`,lines.slice(0,5))}
/* ---------- result card ---------- */
function twShowRes(t,lines){const c=$('tRes'),L=$('trL');let all=lines;if(!c.hidden)all=lines.concat([...L.children].map(x=>x.textContent)).slice(0,5);TW.rq={t,lines:all};twResTick()}
function twResTick(){const c=$('tRes'),q=TW.rq;
  if(!c.hidden&&(Date.now()-TW.rt>12000||(stage.clientWidth<760&&!$('panel').hidden)||!$('goalsOv').hidden||B.on||!$('tCard').hidden)){c.hidden=true;twList()}
  if(q&&c.hidden&&$('goalsOv').hidden&&!B.on&&$('tCard').hidden&&$('intro').hidden&&(stage.clientWidth>=760||$('panel').hidden)){TW.rq=null;$('trT').textContent=q.t;const u=$('trL');u.textContent='';for(const x of q.lines){const li=document.createElement('li');li.textContent=x;u.appendChild(li)}recapHide();c.hidden=false;TW.rt=Date.now();twList()}
  else if(q&&q.at===undefined)q.at=Date.now();else if(q&&Date.now()-q.at>90000)TW.rq=null}
TW.rq=null;TW.rt=0;
$('trOk').onclick=()=>{sfx.click();$('tRes').hidden=true;twList()};
setInterval(twResTick,400);
/* ---------- faces, panel ---------- */
{const f=renderFaces;renderFaces=function(){f();const fs=$('faces').children;res.forEach((r,i)=>{const b=fs[i],t=r.trip;if(!b||!t)return;const P=PLACES[t.p]||{n:'town',ic:'🏙️'};
  const ic=t.a==='work'||t.ph==='at'?P.ic:(t.via==='bus'&&t.ph!=='back')||(t.ph==='back'&&t.via==='bus')||(t.ph==='wait'&&t.via==='bus')?'🚌':'🚶';
  const e=document.createElement('b');e.className='fb';e.setAttribute('aria-hidden','true');e.textContent=ic;b.appendChild(e);
  b.setAttribute('aria-label',`${r.name} (${t.a==='work'?'at work':t.ph==='at'?'at the '+P.n:t.ph==='back'?'on the way home':t.ph==='wait'?'leaving for the '+P.n:'on the way to the '+P.n})`)})}}
{const f=renderPanel;renderPanel=function(){f();const r=sel;if(!r||!r.away||!r.trip)return;const q=$('pQ');q.innerHTML='';const s=document.createElement('span');s.className='lbl';s.textContent=twWhere(r);q.appendChild(s);
  if(r.trip.a!=='work'&&r.trip.ph!=='back'){const b=document.createElement('button');b.className='q tq';b.textContent='Come home now';b.onclick=()=>{sfx.click();twHomeNow(r);dirtyPanel=1};q.appendChild(b)}}}

/* ---------- traveller markers and chips ---------- */
function twPt(rt,f){let L=0;const seg=[];for(let i=1;i<rt.length;i++){const d=Math.hypot(rt[i][0]-rt[i-1][0],rt[i][1]-rt[i-1][1]);seg.push(d);L+=d}let m=clamp(f,0,1)*L;
  for(let i=0;i<seg.length;i++){if(m<=seg[i]||i===seg.length-1){const k=seg[i]?clamp(m/seg[i],0,1):1;return[rt[i][0]+(rt[i+1][0]-rt[i][0])*k,rt[i][1]+(rt[i+1][1]-rt[i][1])*k,rt[i+1][0]-rt[i][0],rt[i+1][1]-rt[i][1]]}m-=seg[i]}return[rt[0][0],rt[0][1],0,1]}
const TWAN={coffee:'talk',stranger:'talk',meet:'talk',picnic:'eat',bun:'eat',jog:'walk'};
function twMkPos(r,i){const t=r.trip,P=PLACES[t.p],rt=twRoute(t.p),off=i*.4;
  if(t.a==='work')return{x:P.door[0]+off,z:P.door[1]+.35,an:'type',ic:'💼'};
  if(t.ph==='wait')return t.via==='bus'?{x:7.2+off,z:10.5,an:'idle',ic:'🚌'}:{x:rt[0][0]+off,z:rt[0][1],an:'idle',ic:'🚶'};
  if(t.ph==='at'){const d=P.door,a=TWAN[t.a]||'idle';return{x:d[0]+off*(d[1]>9?1:1),z:d[1]+(d[1]>9?-.35:.35),an:a,ic:P.ic}}
  const f=(S.min-t.s)/Math.max(1,t.t-t.s);
  if(t.via==='bus'){if(t.ph==='back'&&t.bd&&S.min<t.bd)return{x:11.0+off,z:7.7,an:'idle',ic:'🚌'};return{ride:1,ic:'🚌'}}
  const q=twPt(t.ph==='back'?rt.slice().reverse():rt,f);return{x:q[0]+off*.3,z:q[1],an:'walk',ic:'🚶',dx:q[2],dz:q[3]}}
function twMarkers(dt){const live=new Set;let n=0;const placed=[];
  const hr=hourOf(S.min);for(const r of res){const t=r.trip;if(!r.away||!t||(t.a==='work'&&(hr<9||hr>=15||!isWork(S.min))))continue;live.add(r.id);let m=TW.mk.get(r.id);
    if(!m){const v=makePerson(r.lk);v.root.scale.setScalar(.01);TW.scene.add(v.root);const chip=document.createElement('span');chip.className='tag';$('tfx').appendChild(chip);m={v,chip,w:0,k:0,f:0};TW.mk.set(r.id,m)}
    const idx=t.a==='work'?res.filter(q=>q.away&&q.trip&&q.trip.a==='work'&&q.trip.p===t.p).indexOf(r):Math.max(0,twGrp(r).indexOf(r)),p=twMkPos(r,idx);let x,z,show=true;
    if(p.ride){show=false;const b=TW.bus;if(b.visible){x=b.position.x;z=b.position.z}else{x=t.ph==='back'?11.4:7.4;z=t.ph==='back'?7.5:10.5;show=false}}else{x=p.x;z=p.z}
    m.k+=dt;const sc=calm?1.05:1.05*Math.min(1,m.k/.3);m.v.root.visible=show;m.v.root.scale.setScalar(sc);
    if(show){m.v.root.position.set(x,.1,z);if(!m.ring){const g=new T.Mesh(new T.CylinderGeometry(.55,.55,.04,16),new T.MeshBasicMaterial({color:'#ffd35a'}));g.position.y=.02;m.v.root.add(g);m.ring=g};if(p.dx!==undefined)m.f=Math.atan2(p.dx,p.dz);m.v.root.rotation.y=angLerp(m.v.root.rotation.y,m.f,Math.min(1,dt*10));m.w+=dt*(p.an==='walk'?2.2:1);animP(m.v,p.an,'stand',m.w,dt,0,p.an==='walk')}
    const[sx,sy,vis]=scr(x,1.3,z);let yy=sy;for(const q of placed)if(Math.hypot(q[0]-sx,q[1]-yy)<20)yy-=22;placed.push([sx,yy]);
    m.chip.style.display=vis?'':'none';m.chip.style.transform=`translate(${sx}px,${yy}px) translate(-50%,-100%)`;
    const txt=`${p.ic} ${r.name}`;if(m.chip.textContent!==txt)m.chip.textContent=txt}
  for(const[id,m]of TW.mk)if(!live.has(id)){TW.scene.remove(m.v.root);m.chip.remove();TW.mk.delete(id)}}

/* ---------- autonomy ---------- */
const TWAUTO={k:.75};
townCands=function(r,c){const h=hourOf(S.min),d=dayOf(S.min),we=d%7>=5;
  if(!(we?h>=9.5&&h<18:h>=15.5&&h<18))return;
  if(r.away||res.some(q=>(q.trip&&q.trip.a!=='work')||(q.task&&q.task.a==='trip')))return;
  const u=S.town.auto;if(u.d!==d){u.d=d;u.n=0;u.ids=[]}if(u.n>=2||u.ids.includes(r.id))return;
  const n=r.n;if(n.hunger<35||n.bladder<45||n.energy<40||n.hygiene<30)return;
  if(isWork(S.min)&&r.wentDay!==d&&h>=8.5&&h<9.2)return;
  let best=null;
  for(const p of['shop','park','cafe'])for(const k of PLACES[p].acts){const a=TACT[k];if(!a||!TWLIVE.has(k)||(k==='groc'&&S.groc>4))continue;
   if(a.ok&&a.ok(r))continue;
   const st={who:[r.id],act:k,via:'walk'},pw=twPlan(p,st),pb=twPlan(p,{who:[r.id],act:k,via:'bus'}),ready=S.min+4;
   const tw=(pw.L.arr-ready)+(pw.Bk.arr-pw.doneAt),tb=(pb.L.arr-ready)+(pb.Bk.arr-pb.doneAt);
   const via=tw<=tb+4||r.tr.includes('sporty')||S.money<150?'walk':'bus',pl=via==='bus'?pb:pw;if(via==='bus'&&pl.via!=='bus')continue;
   if(!twOpenAt(p,pl.L.arr)||!twOpenAt(p,pl.doneAt-1)||pl.end>dayOf(S.min)*1440+20.5*60)continue;
   const need=pl.cost+pl.fares+80+(S.bill?S.bill.amt:0);if(S.money<need)continue;
   let sc=0;for(const g in a.g){const v=a.g[g]*a.dur;sc+=v>0?wt(n[g])*Math.min(100-n[g],v):v*.05}
   sc+=6-(via==='bus'?tb:tw)*.12-(pl.cost+pl.fares)*.25;
   if(r.tr.includes('sporty')&&k==='jog')sc*=1.5;if(r.tr.includes('chatty')&&['stranger','meet','coffee'].includes(k))sc*=1.3;if(r.tr.includes('foodie')&&['picnic','coffee','bun'].includes(k))sc*=1.2;if(r.tr.includes('couch'))sc*=.7;
   if(k==='groc'&&has('fridge'))sc+=(4-S.groc)*3;
   const ws=r.wants||[];if(ws.some(w=>w.k==='town'&&!w.done))sc+=5;if(ws.some(w=>WMAP[k]&&w.k===WMAP[k]&&!w.done))sc+=3;
   sc*=TWAUTO.k;if(sc>0&&(!best||sc>best[0]))best=[sc,'trip',{g:0,p,a:k,via:pl.via,n:1,auto:1}]}
  if(best)c.push(best)};

/* ---------- first look, market day ---------- */
{const f=hourly;hourly=function(){f();if(!playing||!$('intro').hidden||!res.length)return;const d=dayOf(S.min),h=hourOf(S.min),t=S.town;
  if(d%7===5&&h>=8&&h<14&&t.mk!==d){t.mk=d;toast('🍎',"It's market day in the Park!",'Take a look',()=>{twView('town');twOpenCard('park')})}
  else if(S.tut>=TIPS.length&&!t.hint&&TW.v==='house'){t.hint=1;toast('🚌',"A little town is down the road.",'Take a look',()=>twView('town'))}}}
setInterval(()=>{const b=$('townB');if(b)b.classList.toggle('hint',!!S.town&&!!S.town.hint&&!S.town.seen)},1000);
