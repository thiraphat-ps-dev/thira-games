import {open} from './tg.mjs';setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},50000);const p=await open('t0.html',{root:'C:/thira-works/projects/eight-billion-src',w:1280,h:720,hash:'',settle:500});
for(let i=0;i<300&&!(await p.ev('!!window.__boot').catch(()=>0));i++)await p.wait(100);console.log(p.logs.map(l=>l.t+' '+l.m.slice(0,900)).join('\n'));
const D=(h)=>Date.UTC(2026,11,27,h-7,(h%1)*60);const L=[['1',{d:2.2e7},14],['2',{d:3e6},10],['3',{d:3.5e5},10],['4',{d:42000},16],['5',{d:7000},16.2],['6',{d:1500},16.2],['7',{d:320,yaw:.9},16],['8',{d:46,yaw:1.35},15.5],['9',{d:2200,yaw:2.2,pit:.35},19.2]].filter(a=>!process.argv[2]||process.argv[2].includes(a[0]));
for(const[n,o,h]of L){await p.ev(`D$.at(${JSON.stringify(o)},${D(h)})`);await p.wait(1100);await p.shot('o/a'+n+'.png');console.log(n,JSON.stringify(await p.fps(1200)),await p.ev('D$.RR.info.render.triangles'))}
console.log(p.errors().slice(0,4).map(e=>e.m.slice(0,1500)).join('\n'));await p.close();process.exit(0)
