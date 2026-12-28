// Paste into the console of a page opened with #dev, then call fuzz(60, 10000): 60 game seconds, or 10 real ones.
window.F=(t)=>{for(let i=0;i<t*60;i++)DR.frame(1/60);DR.stage.render()};window.near=(f,min=0)=>{let b=null,bd=1e9;for(let j=2;j<298;j++)for(let i=2;i<298;i++){if(f(i,j)){const d=Math.hypot(i-150,j-150);if(d>min&&d<bd){bd=d;b=[i,j]}}}return b};window.region=(b,min=0)=>{const fr=(i,j)=>{for(let y=-3;y<4;y++)for(let x=-3;x<4;x++){if(DR.D[DR.at(i+x,j+y)].s||DR.lqAt(i+x,j+y)||DR.bioAt(i+x,j+y)!==b)return false}return true};const p=near(fr,min);if(!p)return null;DR.P.x=p[0]+.5;DR.P.z=p[1]+.5;DR.CA.snap=true;return p};window.snap=()=>{DR.stage.build(true);DR.stage.render();const u=document.getElementById('c').toDataURL('image/jpeg',.9);let im=document.getElementById('zz');if(!im){im=new Image();im.id='zz';im.style='position:fixed;inset:0;width:100%;height:100%;z-index:99';document.body.append(im)}im.src=u};window.G=t=>{for(let i=0;i<t*60;i++){DR.P.inv=99;DR.P.hp=100;DR.frame(1/60)}};
/* a restless player: walks, swings, opens things, places, crafts, for `sec` seconds of game time or `ms` of real time */
window.fuzz=(sec,ms)=>{const R=Math.random,t0=performance.now(),pick=a=>a[Math.floor(R()*a.length)],ks=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft'];let t=0,sum=0,max=0,n=0,log={};const say=(k)=>log[k]=(log[k]||0)+1;
 while(t<sec&&performance.now()-t0<ms){if(R()<.04){for(const k of ks)DR.keys[k]=0;DR.keys[pick(ks)]=1;if(R()<.5)DR.keys[pick(ks)]=1}
  if(R()<.05){DR.ptr.on=true;DR.ptr.x=R()*innerWidth;DR.ptr.y=R()*innerHeight;DR.ptr.down=R()<.75}
  if(R()<.02)DR.select(Math.floor(R()*8));if(R()<.01){try{DR.interact()}catch(e){say('interact '+e.message)}}
  if(R()<.004){const k=pick(['gloop','husk','bat','spore','scarab','shardling','wisp','cinder','rime','gnaw','shade','thorn']);DR.spawn(k,DR.P.x+R()*8-4,DR.P.z+R()*8-4);say('spawn')}
  if(R()<.004)DR.give(pick(Object.keys(DR.I)),1+Math.floor(R()*5),1);
  if(R()<.002){const b=Math.floor(R()*7);region(b,R()*60);say('region'+b)}
  if(R()<.002&&!DR.boss){DR.summon(DR.deep?5:Math.floor(R()*5));if(DR.boss)say('boss')}
  if(R()<.003){DR.openPanel(pick(['bag','map']));DR.frame(1/60);DR.closePanel()}
  if(R()<.004){const r=pick(DR.REC);try{DR.make(r)}catch(e){say('make '+e.message)}}
  if(R()<.004){for(let k=0;k<8;k++)if(DR.bag[k]&&(R()<.5?['rod']:['staff','spear','gear','keg','can','pet']).includes(DR.I[DR.bag[k].id].k)){DR.select(k);break}}
  if(R()<.002)DR.travel(Math.floor(R()*4));if(R()<.003)DR.takeOff(pick(['body','head','hand','feet']));
  if(R()<.003){const g=pick(DR.SETS)[3];DR.give(pick(g),1,1)}
  if(R()<.003){DR.openPanel('bag');DR.frame(1/60);const b=[...document.querySelectorAll('#dye button')];if(b.length)pick(b).click();DR.closePanel()}
  if(R()<.004){DR.give(pick(['keg','can','coin','turnip','oats','pepper','pup','mole','mothling','cot']),3,1)}
  if(R()<.002)DR.call(pick(['pup','mole','mothling']));
  if(R()<.003&&DR.folk.length){DR.openTrade(pick(DR.folk));DR.frame(1/60);const b=[...document.querySelectorAll('#tradep [data-b]:not(:disabled),#tradep [data-s]:not(:disabled)')];if(b.length)pick(b).click();DR.closePanel();say('trade')}
  if(R()<.0015&&!DR.boss){DR.hearts.fill(1);for(let k=0;k<5;k++)DR.bossDown[k]=DR.bossDown[k]||1;DR.travel(DR.spots().length-1);if(R()<.8){const p=DR.P;for(let n=0;n<400;n++){const i=60+Math.floor(R()*180),j=60+Math.floor(R()*180);if(!DR.at(i,j)&&!DR.lqAt(i,j)){p.x=i+.5;p.z=j+.5;DR.CA.snap=true;break}}}say('climb'+DR.deep)}
  if(R()<.002&&!DR.ev){const k=pick(['star','oda','gold','horde','dark']);DR.known.furnace=1;if(DR.startEvent(k))say('ev '+k);if(DR.ev&&R()<.5){DR.P.x=DR.ev.x+.8;DR.P.z=DR.ev.z}}
  if(R()<.0015&&!DR.trial&&!DR.deep){const h=DR.unspent();if(h.length){const [i,j]=pick(h);DR.P.x=i+.5;DR.P.z=j+2;DR.CA.snap=true;DR.startTrial(i,j);say('trial')}}
  if(DR.trial&&R()<.02)for(const m of [...DR.trial.mobs])DR.hurtMob(m,1e4,0,0,'');
  if(R()<.003){const k=Math.floor(R()*3);DR.asks[k].on=1;DR.asks[k].got=DR.askOf(k)[3];if(DR.askOf(k)[1]==='bring')DR.give(DR.askOf(k)[2],DR.askOf(k)[3],1);DR.askClick(k);say('ask')}
  if(R()<.003){DR.openPanel(pick(['book','set']));const b=[...document.querySelectorAll('#bookp .pan button:not(:disabled):not(.x),#sl button:not(:disabled)')].filter(e=>e.offsetParent);if(b.length)pick(b).click();DR.closePanel();say('book')}
  if(R()<.006){const t=pick([1,3,4,8,9,10,16,67]),a=Math.floor(DR.P.x)+pick([-1,1,2]),b=Math.floor(DR.P.z)+pick([-1,1,2]);if(!DR.at(a,b)&&!DR.lqAt(a,b)){for(let n=0;n<9;n++)DR.upset(a,b,t);say('upset'+t)}}
  if(R()<.003){const a=Math.floor(DR.P.x)+2,b=Math.floor(DR.P.z);DR.setTile(a,b,pick([76,77]));DR.listen(a,b);DR.breakTile(a,b);say('buried')}
  if(R()<.004){const a=Math.floor(DR.P.x)+pick([-2,2]),b=Math.floor(DR.P.z)+pick([-2,2]);if(!DR.D[DR.at(a,b)].s&&!DR.lqAt(a,b)){DR.setTile(a,b,90+Math.floor(R()*9));say('nest');if(R()<.4){DR.breakTile(a,b);say('rout')}}}
  if(R()<.004&&DR.mobs.length)DR.daze(pick(DR.mobs),2,1);
  if(R()<.0008){DR.save();if(!DR.loadWorld())say('load failed');say('save')}
  if(DR.P.hp<30&&R()<.5)DR.P.hp=100;if(DR.P.dead>0)say('dead');
  const a=performance.now();DR.frame(1/60);const d=performance.now()-a;sum+=d;n++;if(d>max)max=d;t+=1/60;
  if(n%30===0)DR.stage.render();
  const P=DR.P;if(![P.x,P.z,P.hp,P.vx].every(Number.isFinite)){say('NaN player');break}for(const m of DR.mobs)if(![m.x,m.z,m.hp,m.vx||0].every(Number.isFinite)){say('NaN '+m.k);m.x=P.x+5;m.z=P.z;m.vx=m.vz=0}
 }return JSON.stringify({game:t.toFixed(0),avg:(sum/n).toFixed(2),max:max.toFixed(0),log,mobs:DR.mobs.length,parts:DR.parts.length,mode:DR.mode,geo:DR.stage.view.gl.info.memory,kids:DR.stage.scene.children.length})};
window.addEventListener('error',e=>(window.ERR=window.ERR||[]).push(e.message));
