import {open} from './tg.mjs';const g=setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},30000);
const p=await open('t0.html',{root:'C:/thira-works/projects/eight-billion-src',w:1280,h:720,hash:'',settle:100});console.log('open');
for(let i=0;i<6;i++){await p.wait(1000);const r=await Promise.race([p.ev('window.__boot||0').catch(e=>'E '+e.message),p.wait(900).then(()=>'busy')]);console.log(i,r,p.logs.splice(0).map(l=>l.t+' '+l.m.slice(0,1200)).join('\n'));if(r===1)break}
clearTimeout(g);await p.close();process.exit(0)
