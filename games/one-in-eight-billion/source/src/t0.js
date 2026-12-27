/* test page: look at one place */
const D={C,CT,T,U,RR,SC,cam};window.D$=D;
(async()=>{const t0=performance.now(),X={};const S=window.TX;await Promise.all([['day',1,{wrap:1}],['nit',0,{wrap:1}],['cld',0,{wrap:1}],['reg',1],['rnit',0],['gulf',1],['mid',1],['midm',0]].map(async([k,s,o])=>X[k]=await tex(S[k],s,o)));
 await unpack(S.city);console.log('data',round(performance.now()-t0));[X.core,X.corem]=paintMap(8600,PHONE?2048:4096,X.mid.image,0);[X.near,X.nearm]=paintMap(640,PHONE?2048:4096,X.mid.image,1);console.log('maps',round(performance.now()-t0));
 buildGround(X);await buildCity(async()=>{});console.log('city',round(performance.now()-t0));decks();trees();traffic();console.log('all',round(performance.now()-t0));
 D.at=(o,ms)=>{Object.assign(C,{la:LAT0,lo:LON0,yaw:0,h:0},o);if(o.pit===undefined)C.pit=basePit(C.d);if(o.x!==undefined)[C.la,C.lo]=llOf(o.x,o.z);D.ms=ms};D.at({d:2.2e7},Date.UTC(2026,11,27,5));
 eval0();const size=()=>{RR.setPixelRatio(min(devicePixelRatio,1.5));RR.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight};size();let l=0;const f=n=>{const dt=min(.05,(n-l)/1000);l=n;U.t.value=n/1000;placeCam();light(D.ms);CITYG.visible=C.d<17000;CITYG.scale.y=mix(1,.02,sm(9000,16000,C.d));moveTraffic(dt,C.d);D.tick&&D.tick(dt);sinkNear(VIEW.on,dt);cutHome(dt);RR.render(SC,cam);requestAnimationFrame(f)};requestAnimationFrame(f);setTimeout(()=>window.__boot=1,900)})();
function eval0(){
buildHome();D.at2=(f,yaw,d,pit,ms,x=0,z=-7.5)=>{const p=fromH(x,z);D.at({x:p[0],z:p[1],d,yaw,pit,h:FY[f]+.8},ms);VIEW.on=d<60;VIEW.floor=f};D.VIEW=VIEW;
const ps=[KAEW,AMA,{f:0,h:1.74,skin:'#c98a5e',top:'#7f94b8',bottom:'#34404f',shoe:'#eee',hair:'short',hc:'#1c1411'},{f:1,h:1.66,skin:'#f0c6a2',top:'#e2b04a',bottom:'#5a5148',skirt:.42,hem:.5,shoe:'#23262b',hair:'bob',hc:'#3a2016'},{f:0,h:1.70,w:1.12,skin:'#b87850',top:'#c4583a',bottom:'#23262b',shoe:'#333',hair:'short',hc:'#15100e',cap:'#2f3f55',belly:.2},{f:1,h:1.6,skin:'#dca077',top:'#8a4f5c',bottom:'#4a5f7a',shoe:'#ddd',hair:'long',hc:'#1c1411'}].map((l,i)=>{const p=new Person(l);FLO[0].add(p.o);p.o.position.set(-1+i*.62,0,-1.6-((i%2)*.5));p.dir=0;return p});D.ps=ps;
D.pose=(a)=>ps.forEach((p,i)=>p.pose=a[i%a.length]);const old=D.at2;D.tick=dt=>ps.forEach(p=>p.update(dt,p.pose==='walk'?1.2:0));
}
