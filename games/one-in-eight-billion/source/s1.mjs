import {open} from './tg.mjs';setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},45000);const p=await open('t0.html',{root:'C:/thira-works/projects/eight-billion-src',w:1280,h:720,hash:'',settle:300});
for(let i=0;i<250&&!(await p.ev('!!window.__boot').catch(()=>0));i++)await p.wait(100);
const D=h=>Date.UTC(2026,11,27,h-7,(h%1)*60);const Y=1.85;const L={b1:`D$.at2(0,${Y},24,.72,${D(9)})`,b2:`D$.at2(1,${Y},24,.72,${D(16)})`,b3:`D$.at2(2,${Y},24,.72,${D(8)})`,b4:`D$.at2(0,${Y},24,.72,${D(20)})`,b5:`D$.at2(1,${Y-.3},70,.4,${D(15.8)})`,b6:`D$.at({d:2200,yaw:2.2,pit:.35},${D(18.5)});D$.VIEW.on=false`,b7:`D$.at({d:9e6},${D(20)});D$.VIEW.on=false`,b8:`D$.at2(0,${Y},9,.6,${D(9)},-.5,-4)`};
for(const n of process.argv.slice(2)){await p.ev(L[n]);await p.wait(1300);await p.shot('o/'+n+'.png');console.log(n,JSON.stringify(await p.fps(700)))}
console.log(p.errors().filter(e=>!/favicon/.test(e.m)).slice(0,4).map(e=>e.m.slice(0,1500)).join('\n'));await p.close();process.exit(0)
