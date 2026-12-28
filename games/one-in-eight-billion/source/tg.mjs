// Headless Edge driver over CDP with the real GPU. No dependencies.
// import {open} from '<this file>'; const p=await open('games/x/',{root,w:1280,h:720,dpr:1,touch:false,hash:'#dev'});
// p.ev(js) p.shot(file.png) p.key(code,'down'|'up'|'tap',ms) p.mouse('move'|'down'|'up',x,y) p.tap(x,y) p.touch('Start'|'Move'|'End',[{x,y,id}])
// p.wait(ms) p.fps(ms) p.size(w,h,dpr,touch) p.reload() p.logs (console+errors) p.errors() p.close()
import {spawn,spawnSync} from 'node:child_process';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Edge keeps profile files locked for a moment after it exits, so retry for up to 5 s.
const rmDir=d=>{for(let i=0;i<50;i++){try{fs.rmSync(d,{recursive:true,force:true})}catch{}if(!fs.existsSync(d))return;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,100)}};
// Profiles left by runs that were killed outright (no exit handler): drop our own once they are a day old.
const sweep=pre=>{for(const n of fs.readdirSync(os.tmpdir())){if(!n.startsWith(pre))continue;const d=path.join(os.tmpdir(),n);try{if(Date.now()-fs.statSync(d).mtimeMs>864e5)fs.rmSync(d,{recursive:true,force:true})}catch{}}};
export async function open(rel,o={}){
  o={root:process.cwd(),w:1280,h:720,dpr:1,touch:false,hash:'#dev',reduced:false,...o};
  const root=path.resolve(o.root);
  const srv=http.createServer((q,s)=>{let f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root)){s.writeHead(403);return s.end()}
    if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){s.writeHead(404);return s.end()}
    s.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(s)});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;
  sweep('e8-edge-');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'e8-edge-'));
  const pr=spawn(EDGE,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--use-angle=d3d11','--ignore-gpu-blocklist','--no-first-run','--no-default-browser-check','--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--window-size='+o.w+','+o.h,'about:blank'],{stdio:'ignore'});
  const bye=()=>{process.off('exit',bye);if(pr.exitCode===null)try{spawnSync('taskkill',['/PID',String(pr.pid),'/T','/F'],{stdio:'ignore'})}catch{}rmDir(dir)};process.on('exit',bye);
  const pf=path.join(dir,'DevToolsActivePort');for(let i=0;i<150&&!(fs.existsSync(pf)&&fs.readFileSync(pf,'utf8').includes('\n'));i++)await sleep(100);
  const dp=fs.readFileSync(pf,'utf8').split('\n')[0].trim();
  let list;for(let i=0;i<50;i++){try{list=await(await fetch(`http://127.0.0.1:${dp}/json`)).json();if(list.some(t=>t.type==='page'))break}catch{}await sleep(100)}
  const ws=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0;const pend=new Map(),logs=[];
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){const p=pend.get(d.id);pend.delete(d.id);if(p)d.error?p[1](new Error(d.error.message)):p[0](d.result);return}
    if(d.method==='Runtime.consoleAPICalled')logs.push({t:d.params.type,m:d.params.args.map(a=>a.value??a.description??'').join(' ')});
    if(d.method==='Runtime.exceptionThrown')logs.push({t:'error',m:d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text});
    if(d.method==='Log.entryAdded')logs.push({t:d.params.entry.level,m:d.params.entry.text+' '+(d.params.entry.url||'')})};
  const send=(method,params={})=>new Promise((r,j)=>{const i=++id;pend.set(i,[r,j]);ws.send(JSON.stringify({id:i,method,params}))});
  await send('Page.enable');await send('Runtime.enable');await send('Log.enable');
  const p={logs,send,url:`http://127.0.0.1:${port}/${rel}`,wait:sleep,
    errors:()=>logs.filter(l=>l.t==='error'),
    async size(w,h,dpr=1,touch=false){await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:dpr,mobile:touch});await send('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:5});await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:o.reduced?'reduce':'no-preference'},{name:'pointer',value:touch?'coarse':'fine'},{name:'hover',value:touch?'none':'hover'}]})},
    async ev(js){const r=await send('Runtime.evaluate',{expression:js,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value},
    async shot(f){const r=await send('Page.captureScreenshot',{format:'png'});fs.mkdirSync(path.dirname(path.resolve(f)),{recursive:true});fs.writeFileSync(f,Buffer.from(r.data,'base64'));return f},
    async key(code,how='tap',ms=60){const K={Space:[' ',32],ArrowLeft:['ArrowLeft',37],ArrowUp:['ArrowUp',38],ArrowRight:['ArrowRight',39],ArrowDown:['ArrowDown',40],Escape:['Escape',27],Enter:['Enter',13],Tab:['Tab',9],ShiftLeft:['Shift',16]}[code]||(code.startsWith('Digit')?[code[5],code.charCodeAt(5)]:[code.slice(-1).toLowerCase(),code.charCodeAt(code.length-1)]);
      const e=t=>send('Input.dispatchKeyEvent',{type:t,code,key:K[0],windowsVirtualKeyCode:K[1],...(t==='keyDown'&&K[0].length===1?{text:K[0]}:{}),...(t==='keyDown'&&code==='Enter'?{text:'\r'}:{})});
      if(how!=='up')await e('keyDown');if(how==='tap')await sleep(ms);if(how!=='down')await e('keyUp')},
    _b:0,async mouse(t,x,y){if(t==='down')p._b=1;await send('Input.dispatchMouseEvent',{type:{move:'mouseMoved',down:'mousePressed',up:'mouseReleased'}[t],x,y,button:t==='move'&&!p._b?'none':'left',buttons:t==='up'?0:p._b,clickCount:t==='move'?0:1});if(t==='up')p._b=0},
    async tap(x,y){if(p.isTouch){await p.touch('Start',[{x,y}]);await sleep(50);await p.touch('End',[])}else{await p.mouse('move',x,y);await p.mouse('down',x,y);await sleep(50);await p.mouse('up',x,y)}},
    async touch(t,pts){await send('Input.dispatchTouchEvent',{type:'touch'+t,touchPoints:pts})},
    async fps(ms=3000){return p.ev(`new Promise(r=>{const d=[];let l=performance.now(),s=l;const f=n=>{d.push(n-l);l=n;if(n-s<${ms})requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);r({fps:Math.round(1000*d.length/d.reduce((a,b)=>a+b,0)),p95ms:+d[Math.floor(d.length*.95)].toFixed(1),max:+d[d.length-1].toFixed(1)})}};requestAnimationFrame(f)})`)},
    async reload(){await send('Page.navigate',{url:'about:blank'});await sleep(100);await send('Page.navigate',{url:p.url+o.hash});await sleep(o.settle??2500)},
    async close(){try{await Promise.race([send('Browser.close'),sleep(1500)])}catch{}ws.close();srv.close();srv.closeAllConnections?.();await sleep(400);bye()}};
  p.isTouch=o.touch;await p.size(o.w,o.h,o.dpr,o.touch);await p.reload();return p}
