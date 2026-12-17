/* boot: runs after every feature file */
buildHouse();
for(const d of S.res)newRes(d);
for(const r of res){const[a,b]=tileOf(r);if(!r.away&&(isBlk(a,b)||!inLot(a,b))){r.x=7.5;r.z=14.5}if(r.away){r.v.root.visible=false}}
if(res.length){$('welcome').hidden=false;$('welcome').textContent=`Welcome back! ${res.map(r=>r.name).join(' and ')} kept the kettle warm. Day ${dayOf(S.min)+1}.`;$('go').textContent='Continue';$('newH').hidden=false}
/* intro logo: a tiny house drawn with boxes */
{const L=$('logo');const add=(x,y,w,h,c)=>{const i=document.createElement('i');i.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${c};border-radius:3px`;L.appendChild(i)};
  add(18,34,76,46,'#f2d18b');add(10,26,92,12,'#c8553d');add(22,16,68,12,'#d2644a');add(36,6,40,12,'#c8553d');add(48,50,18,30,'#c8553d');add(26,44,16,14,'#bfe3f5');add(72,44,16,14,'#bfe3f5');add(78,6,8,16,'#b5715a');add(0,78,112,6,'#86c062')}
resize();camS.dist=camS.tdist=fitDist();setSpeed(speed);renderGoalsBadge();
$('view').classList.toggle('on',!!S.wallsUp);if(S.mute)$('muteW').style.display='none';
/* ==== LANE B: boot BEGIN ==== */
if(S.pet&&typeof S.pet==='object'&&(S.pet.k==='cat'||S.pet.k==='dog')){const q=S.pet,n=q.n||{};let x=+q.x,z=+q.z;if(!(x>=0&&x<W&&z>=0&&z<D)||isBlk(Math.floor(x),Math.floor(z))){x=7.5;z=14.5}
  spawnPet(q.k,String(q.name||'Biscuit').replace(/[^A-Za-z0-9 ]/g,'').slice(0,12)||'Biscuit',{food:clamp(+n.food>=0?+n.food:80,0,100),fun:clamp(+n.fun>=0?+n.fun:70,0,100)},x,z,0)}else S.pet=null;
petReady=1;
/* ==== LANE B: boot END ==== */
/* ---------- autosave, hidden tab = paused ---------- */
let hidden=false;
document.addEventListener('visibilitychange',()=>{hidden=document.hidden;if(hidden){persist();if(AC)AC.suspend()}else{last=performance.now();if(AC&&!S.mute)AC.resume()}});
addEventListener('pagehide',()=>{if(!resetting)persist()});
setInterval(()=>{if(playing&&!hidden&&!resetting)persist()},10000);
requestAnimationFrame(loop);
