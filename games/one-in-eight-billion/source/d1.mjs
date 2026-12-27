import {open} from './tg.mjs';setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},30000);
const p=await open('t0.html',{root:'C:/thira-works/projects/eight-billion-src',w:1280,h:720,hash:'',settle:100});
await p.send('Profiler.enable');await p.send('Profiler.start');await p.wait(5000);const r=await Promise.race([p.send('Profiler.stop'),p.wait(12000)]);
if(r){const n=r.profile.nodes.sort((a,b)=>b.hitCount-a.hitCount).slice(0,10);for(const x of n)console.log(x.hitCount,x.callFrame.functionName,x.callFrame.url.slice(-30),x.callFrame.lineNumber)}
console.log(p.logs.map(l=>l.m.slice(0,300)).join('\n'));process.exit(0)
