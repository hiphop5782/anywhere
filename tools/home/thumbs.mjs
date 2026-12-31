// 목록 썸네일 찍기: 앱을 화면 없이 띄워 캔버스만 찍음 (Chrome 필요, UI 는 숨김). 찍은 뒤 480x270 webp 로 줄여 home/list/<space|sea|cities>/<id>.webp 에 둠
// 예) node tools/home/thumbs.mjs . <저장폴더> 9700 4 7 "kr-new=tour=cities&id=kr-new"   (기다릴 초를 5,12,20 처럼 적으면 여러 장)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';
const [ROOT,OUT,CP,CONC,WAIT,...JOBS]=process.argv.slice(2);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.wasm':'application/wasm','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);fs.readFile(f,(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'max-age=600'});r.end(d)})});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const PORT=srv.address().port;const sleep=ms=>new Promise(r=>setTimeout(r,ms));const q=[...JOBS];
await Promise.all(Array.from({length:+CONC},async(_,k)=>{const prof=fs.mkdtempSync(path.join(os.tmpdir(),'sea-sim-')),cp=+CP+k;
 const ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new',`--remote-debugging-port=${cp}`,`--user-data-dir=${prof}`,'--window-size=1280,720','--mute-audio','--no-first-run','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','about:blank'],{stdio:'ignore'});
 try{let tab;for(let i=0;i<60&&!tab;i++){await sleep(300);try{tab=(await(await fetch(`http://127.0.0.1:${cp}/json`)).json()).find(t=>t.type==='page')}catch{}}
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));let n=0,open=0,last=0;const pend=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}if(m.method==='Network.requestWillBeSent'){open++;last=Date.now()}if(m.method==='Network.loadingFinished'||m.method==='Network.loadingFailed'){open--;last=Date.now()}});
 const send=(method,params={})=>new Promise(r=>{const id=++n;pend.set(id,r);ws.send(JSON.stringify({id,method,params}))});
 await send('Page.enable');await send('Network.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 while(q.length){const j=q.shift(),i=j.indexOf('='),name=j.slice(0,i),t0=Date.now();open=0;last=Date.now();
  await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/app.html?${j.slice(i+1)}`});await sleep(2500);
  while(Date.now()-t0<40000&&(Date.now()-last<2500))await sleep(300);
  await send('Runtime.evaluate',{expression:`(()=>{const s=document.createElement('style');s.textContent='body *{visibility:hidden!important}canvas.__c{visibility:visible!important}';document.head.append(s);[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0].classList.add('__c')})()`});await sleep(300);
  const ws0=WAIT.split(',').map(Number);let gone=0;for(const w of ws0){await sleep((w-gone)*1000);gone=w;const r=await send('Page.captureScreenshot',{format:'jpeg',quality:92});fs.writeFileSync(path.join(OUT,name+(ws0.length>1?'_'+w:'')+'.jpg'),Buffer.from(r.result.data,'base64'))}console.log(name,((Date.now()-t0)/1000).toFixed(0)+'s')}
 ws.close()}catch(e){console.log('실패',e.message)}ch.kill();await sleep(800);try{fs.rmSync(prof,{recursive:true,force:true})}catch{}}));process.exit(0);
