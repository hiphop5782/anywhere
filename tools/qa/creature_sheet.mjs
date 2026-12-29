// 바다 생물 접사 모음: 실제 바다와 같은 재질·빛으로 한 마리씩 크게 찍어 한 장에 모음
//   node tools/qa/creature_sheet.mjs <생물,생물|all> --out=파일.jpg [--view=side|front|top|q] [--cols=4] [--tile=480x320] [--t=1.3] [--zoom=1] [--opt=lite=1]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find((q) => q.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ids = args.find((a) => !a.startsWith('--')) || 'all';
const OUT = opt('out', 'sheet.jpg'), [TW, TH] = opt('tile', '480x320').split('x').map(Number);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const index = fs.readFileSync(path.join(ROOT, 'app.html'), 'utf8');
const V = index.match(/main\.js\?v=(\d+)/)[1], MAP = index.match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
const page = `<!doctype html><meta charset=utf-8>${MAP}<body style="margin:0;background:#000"><script type=module>
import * as THREE from 'three';
import * as M from './src/ocean-models.js?v=${V}';
const TW=${TW},TH=${TH},T=${+opt('t', 1.3)},ZOOM=${+opt('zoom', 1)},VIEWS='${opt('view', 'q')}'.split(',');
let ids='${ids}'==='all'?Object.keys(M.CREATURE_BUILDERS):'${ids}'.split(',');
const cols=${+opt('cols', 4)}, tiles=ids.flatMap(id=>VIEWS.map(v=>[id,v])), rows=Math.ceil(tiles.length/cols);
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(TW,TH);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.1;
const out=document.createElement('canvas');out.width=cols*TW;out.height=rows*TH;const g=out.getContext('2d');g.font='bold 18px sans-serif';
const scene=new THREE.Scene();scene.background=new THREE.Color('#2a9fc0');scene.fog=new THREE.FogExp2('#2a9fc0',0.001);
const sun=new THREE.DirectionalLight(0xfff4dc,2.4);sun.position.set(.35,1,.22);scene.add(sun,new THREE.HemisphereLight(0xc6f6ff,new THREE.Color('#e8d9b0'),1.1));
const list=()=>({value:Array.from({length:M.OCEAN_NEAR},()=>new THREE.Vector4(0,-999,0,0))});
const shared={uTime:{value:T},uCaustic:{value:1},uPush:list(),uShadeA:list(),uShadeB:list(),water:{uWTop:{value:new THREE.Color('#7fd8ee')},uWMid:{value:new THREE.Color('#2a9fc0')},uWLow:{value:new THREE.Color('#1b6f90')},uWEat:{value:new THREE.Vector3()},uWDense:{value:0.0001}}};
await M.loadCreatureModels();await M.loadSiteModels(ids);
const info=[];
let n=0;for(const [id,view] of tiles){
  const m=M.CREATURE_BUILDERS[id]();m.motion={beat:{value:T},effort:{value:1},bend:{value:0}};let tris=0;
  m.group.traverse(o=>{if(!o.isMesh)return;if(o.isInstancedMesh&&m.school)o.count=1;const gg=o.geometry;tris+=(gg.index?gg.index.count:gg.attributes.position.count)/3;for(const k of [].concat(o.material)){if(!k.isMeshStandardMaterial)continue;M.dressSkin(k);M.patchOceanMaterial(k,shared,{detail:'skin',motion:m.motion,face:gg.userData.faceLen||0,...o.userData.fx})}});
  const h=new THREE.Group();h.add(m.group);h.position.y=-4;scene.add(h);m.animate(T-0.02);m.animate(T);h.updateMatrixWorld(true);
  const b=new THREE.Box3();m.group.traverse(o=>{if(!o.isMesh)return;if(o.isInstancedMesh){o.boundingBox=null;o.computeBoundingBox()}b.expandByObject(o)});
  const c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());
  const d={side:[1,.12,0],q:[.8,.32,-.75],front:[.12,.12,-1],top:[.25,1,-.05],back:[.7,.4,.8]}[view];
  const dir=new THREE.Vector3(...d).normalize();const cam=new THREE.PerspectiveCamera(24,TW/TH,.002,400);
  cam.position.copy(c).add(dir);cam.lookAt(c);cam.updateMatrixWorld();
  let hx=0,hy=0;const e=new THREE.Vector3(),q=cam.quaternion.clone().invert();for(let i=0;i<8;i++){e.set((i&1?1:-1)*s.x/2,(i&2?1:-1)*s.y/2,(i&4?1:-1)*s.z/2).applyQuaternion(q);hx=Math.max(hx,Math.abs(e.x));hy=Math.max(hy,Math.abs(e.y))}
  const D=Math.max(hx/(TW/TH),hy)/Math.tan(12*Math.PI/180)*0.98/ZOOM+(ZOOM===1?s.length()*.2:0);
  if(ZOOM!==1&&view!=='top'){c.z=b.min.z+s.z*${+opt('at', 0.2)}}
  cam.position.copy(c).addScaledVector(dir,D);cam.updateProjectionMatrix();r.render(scene,cam);
  const X=n%cols*TW,Y=Math.floor(n/cols)*TH;g.drawImage(r.domElement,X,Y,TW,TH);g.fillStyle='#fff';g.fillText(id+' '+Math.round(tris),X+8,Y+22);n++;scene.remove(h);
}
window.__out=out.toDataURL('image/jpeg',.88);
</script>`;
const MIME = { js: 'text/javascript', glb: 'model/gltf-binary', json: 'application/json' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (u === '/__sheet') return r.writeHead(200, { 'Content-Type': 'text/html' }).end(page); const f = path.join(ROOT, u); if (!f.startsWith(ROOT)) return r.writeHead(403).end(); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': MIME[path.extname(f).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(d))); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const sleep = (t) => new Promise((r) => setTimeout(r, t)), port = 9900 + Math.floor(Math.random() * 90);
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(os.tmpdir(), 'ocam-sheet' + opt('slot', ''))}`, '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let bad = 0;
try {
  let tab; for (let k = 0; k < 60 && !tab; k++) { await sleep(200); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const w = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { w.get(d.id)?.(d.result || d); w.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') { bad = 1; console.log(d.params.exceptionDetails.exception?.description?.slice(0, 600)); } else if (d.method === 'Runtime.consoleAPICalled' && /error|warning/.test(d.params.type)) console.log(d.params.args.map((a) => a.value || a.description).join(' ').slice(0, 500)); };
  const cmd = (method, params = {}) => new Promise((r) => { w.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/__sheet?${opt('opt', '')}` });
  let v; for (let k = 0; k < 160 && !v && !bad; k++) { await sleep(300); v = (await cmd('Runtime.evaluate', { expression: 'window.__out', returnByValue: true })).result?.value; }
  if (v) { fs.writeFileSync(OUT, Buffer.from(v.split(',')[1], 'base64')); console.log('ok', OUT); } else bad = 1;
} finally { ch.kill(); server.close(); }
process.exit(bad);
